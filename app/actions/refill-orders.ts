"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyAndLog } from "@/lib/push-server";
import { addDaysToDate, scheduleRefillReminder } from "@/lib/refill-reminders";

export type RefillOrderState = { message?: string; success?: boolean; order?: { status: string; private_price_amount: number | null; private_price_currency: string; updated_at?: string } | null } | null;
export type MessageState = { message?: string; success?: boolean; sentMessage?: { id: string; sender_id: string; body: string; created_at: string } } | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function requestRefill(
  _previousState: RefillOrderState,
  formData: FormData,
): Promise<RefillOrderState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const patientId = claimsData?.claims?.sub;
  if (!patientId) redirect("/login");

  const planId = text(formData, "plan_id");
  if (!planId) return { message: "We could not identify that refill plan." };

  const { data: plan } = await supabase
    .from("refill_plans")
    .select("id, patient_id, medicine_id, instructions, next_refill_date, status")
    .eq("id", planId)
    .eq("patient_id", patientId)
    .eq("status", "active")
    .maybeSingle();

  if (!plan) return { message: "That refill plan is no longer active." };

  const { data: existingOrder } = await supabase
    .from("refill_orders")
    .select("id, status")
    .eq("plan_id", plan.id)
    .eq("patient_id", patientId)
    .in("status", ["requested", "reviewing", "ready"])
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingOrder) {
    return { message: "This refill is already in progress.", success: true };
  }

  const { error } = await supabase.from("refill_orders").insert({
    patient_id: patientId,
    plan_id: plan.id,
    medicine_id: plan.medicine_id,
    patient_note: plan.instructions,
    requested_for: plan.next_refill_date,
    status: "requested",
  });

  if (error) {
    // A 23505 here means another open order already exists for this plan.
    if (error.code === "23505") {
      return { message: "This refill is already in progress.", success: true };
    }
    console.error("Refill order creation failed", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return { message: "We could not send the refill request. Please try again." };
  }

  // Let the pharmacist know a request just landed in the queue.
  const { data: medicine } = await supabase.from("medicines").select("name, strength").eq("id", plan.medicine_id).maybeSingle();
  await notifyAndLog({ pharmacist: true }, {
    type: "order_update",
    title: "New refill request",
    body: `${medicine?.name ?? "A medicine"} refill request is waiting in the Mani queue.`,
    url: "/pharmacy",
  });

  // Return the created order so the client can show "Request sent" without
  // waiting for a realtime event.
  return { message: "Refill request sent to Mani.", success: true, order: { status: "requested", private_price_amount: null, private_price_currency: "NGN", updated_at: new Date().toISOString() } };
}

const allowedStatuses = ["requested", "reviewing", "ready", "completed", "cancelled"] as const;
type RefillOrderStatus = (typeof allowedStatuses)[number];
export type OrderStatusState = { message?: string; success?: boolean; order?: { status: string; availability_confirmed: boolean; private_price_amount: number | null; updated_at?: string } | null } | null;
// A refill order may only move forward through this chain (or be cancelled
// while it is still open). This keeps patients from tricks like re-opening a
// completed order and forces availability confirmation before pickup.
const allowedTransitions: Record<RefillOrderStatus, RefillOrderStatus[]> = {
  requested: ["reviewing", "cancelled"],
  reviewing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const statusPushCopy: Record<RefillOrderStatus, string> = {
  requested: "Your refill request has reached Mani.",
  reviewing: "Mani is reviewing your refill request.",
  ready: "Your refill is ready for pickup at Mani.",
  completed: "Your refill has been collected.",
  cancelled: "Your refill request was cancelled.",
};

const statusNotificationTitles: Record<RefillOrderStatus, string> = {
  requested: "Refill request received",
  reviewing: "Refill under review",
  ready: "Refill ready for pickup",
  completed: "Refill collected",
  cancelled: "Refill request cancelled",
};

async function loadActorProfile(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return profile?.role ?? null;
}

// After a collection the plan's next refill date moves forward one cycle and
// the next reminder is scheduled. This runs with the service role because
// patients and pharmacists cannot write refill_plans directly. A failure is
// logged, not thrown: the collection itself is already recorded.
async function advancePlanAfterCollection(planId: string, patientId: string) {
  try {
    const admin = createAdminClient();
    const { data: plan, error: planLookupError } = await admin
      .from("refill_plans")
      .select("id, patient_id, next_refill_date, frequency_days, reminder_days")
      .eq("id", planId)
      .eq("patient_id", patientId)
      .maybeSingle<{ id: string; patient_id: string; next_refill_date: string; frequency_days: number; reminder_days: number | null }>();
    if (planLookupError || !plan) {
      console.error("Completed refill plan lookup failed", planLookupError);
      return;
    }
    const nextRefillDate = addDaysToDate(plan.next_refill_date, plan.frequency_days);
    if (!nextRefillDate) {
      console.error("Completed refill plan has an invalid next refill date", { planId: plan.id });
      return;
    }
    const { error: planUpdateError } = await admin
      .from("refill_plans")
      .update({ next_refill_date: nextRefillDate, updated_at: new Date().toISOString() })
      .eq("id", plan.id)
      .eq("patient_id", plan.patient_id);
    if (planUpdateError) {
      console.error("Next refill date update failed", planUpdateError);
      return;
    }
    const reminderError = await scheduleRefillReminder(admin, {
      patientId: plan.patient_id,
      planId: plan.id,
      nextRefillDate,
      reminderDays: plan.reminder_days ?? 3,
    });
    if (reminderError) console.error("Next refill reminder scheduling failed", reminderError);
  } catch (error) {
    console.error("Advancing the plan after collection failed", { planId, message: error instanceof Error ? error.message : String(error) });
  }
}

export async function updateRefillOrderStatus(
  _previousState: OrderStatusState,
  formData: FormData,
): Promise<OrderStatusState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const pharmacistId = claimsData?.claims?.sub;
  if (!pharmacistId) redirect("/login");

  const role = await loadActorProfile(supabase, pharmacistId);
  if (role !== "pharmacist") redirect("/dashboard");

  const orderId = text(formData, "order_id");
  const nextStatus = text(formData, "status") as RefillOrderStatus;
  if (!orderId || !allowedStatuses.includes(nextStatus)) return { message: "That order status is not valid." };

  const { data: existingOrder } = await supabase
    .from("refill_orders")
    .select("patient_id, plan_id, status, availability_confirmed, private_price_amount")
    .eq("id", orderId)
    .maybeSingle();

  if (!existingOrder) return { message: "That refill order could not be found." };

  const currentStatus = existingOrder.status as RefillOrderStatus;
  if (currentStatus === nextStatus && nextStatus === "completed") {
    return { message: "This refill is already marked completed.", success: true };
  }
  if (!allowedTransitions[currentStatus]?.includes(nextStatus)) {
    return { message: `A refill order in "${currentStatus.replace("_", " ")}" cannot move to "${nextStatus.replace("_", " ")}".` };
  }

  // Availability must be confirmed with a private price before the order is
  // either marked ready or completed, so pricing is never skipped.
  if ((nextStatus === "ready" || nextStatus === "completed") && (!existingOrder.availability_confirmed || existingOrder.private_price_amount === null)) {
    return { message: "Save the availability and private price before marking this order ready." };
  }

  const updates: Record<string, string> = { status: nextStatus, updated_at: new Date().toISOString() };
  if (nextStatus === "ready") updates.ready_at = new Date().toISOString();
  if (nextStatus === "completed") updates.completed_at = new Date().toISOString();
  const { error } = await supabase.from("refill_orders").update(updates).eq("id", orderId);
  if (error) {
    console.error("Refill order status update failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    return { message: "We could not update this refill order. Please try again." };
  }

  if (existingOrder.patient_id) {
    const body = statusPushCopy[nextStatus] ?? "There is an update about your refill.";
    const title = statusNotificationTitles[nextStatus];
    await notifyAndLog({ userId: existingOrder.patient_id }, { type: "order_update", title, body, url: "/dashboard" });
  }

  if (nextStatus === "completed" && existingOrder.plan_id) {
    await advancePlanAfterCollection(existingOrder.plan_id, existingOrder.patient_id);
  }
  return {
    message: nextStatus === "completed" ? "Refill marked collected." : "Order status updated.",
    success: true,
    order: {
      status: nextStatus,
      availability_confirmed: existingOrder.availability_confirmed,
      private_price_amount: existingOrder.private_price_amount,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function reviewRefillOrder(
  _previousState: OrderStatusState,
  formData: FormData,
): Promise<OrderStatusState> {
  return saveReview(formData, true);
}

/**
 * The pharmacist's single "Mark ready for pickup" step: saves stock and price,
 * then moves the order to ready. The patient gets one notification (ready)
 * rather than two. An out-of-stock answer cancels the request as before.
 */
export async function reviewAndMarkReady(
  _previousState: OrderStatusState,
  formData: FormData,
): Promise<OrderStatusState> {
  const confirmed = text(formData, "availability") === "confirmed";
  const review = await saveReview(formData, !confirmed);
  if (!review?.success || !confirmed) return review;
  const next = new FormData();
  next.set("order_id", text(formData, "order_id"));
  next.set("status", "ready");
  const ready = await updateRefillOrderStatus(null, next);
  return ready?.success
    ? { ...ready, message: "Marked ready. The patient has been told the price." }
    : { ...ready, message: `Stock and price are saved, but the order is not ready yet: ${ready?.message ?? "please try again."}` };
}

async function saveReview(formData: FormData, notify: boolean): Promise<OrderStatusState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const pharmacistId = claimsData?.claims?.sub;
  if (!pharmacistId) redirect("/login");

  const role = await loadActorProfile(supabase, pharmacistId);
  if (role !== "pharmacist") redirect("/dashboard");

  const orderId = text(formData, "order_id");
  const availability = text(formData, "availability");
  const priceText = text(formData, "private_price_amount");
  const price = Number(priceText);

  if (!orderId) return { message: "That refill order could not be found." };
  if (!["confirmed", "unavailable"].includes(availability)) return { message: "Choose an availability result first." };
  if (availability === "confirmed" && (!Number.isSafeInteger(price) || price <= 0)) {
    return { message: "Enter the confirmed medicine price." };
  }

  const { data: order } = await supabase
    .from("refill_orders")
    .select("patient_id, plan_id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) return { message: "That refill order could not be found." };
  if (!["requested", "reviewing"].includes(order.status)) {
    return { message: "Only requests under review can be updated." };
  }

  const updates: Record<string, unknown> = {
    availability_confirmed: availability === "confirmed",
    private_price_amount: availability === "confirmed" ? price : null,
    private_price_currency: "NGN",
    reviewed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // "Unavailable" takes the request out of the queue. Otherwise a confirmed
  // review starts the review state so the queue never shows reviewed work as new.
  if (availability === "unavailable") {
    updates.status = "cancelled";
    updates.completed_at = new Date().toISOString();
  } else if (order.status === "requested") {
    updates.status = "reviewing";
  }

  const { error } = await supabase.from("refill_orders").update(updates).eq("id", orderId);
  if (error) {
    console.error("Refill order review failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    if (error.code === "23505") {
      return { message: "That refill order just changed. Refresh the queue and try again." };
    }
    return { message: "We could not save that review. Please try again." };
  }

  if (notify && order.patient_id) {
    const body = availability === "confirmed"
      ? "Mani confirmed availability and set a private price on your refill."
      : "Mani could not source this medicine. Your request was cancelled; message Mani for alternatives.";
    const reviewTitle = availability === "confirmed" ? "Availability confirmed" : "Medicine unavailable";
    await notifyAndLog({ userId: order.patient_id }, { type: "order_update", title: reviewTitle, body, url: "/dashboard" });
  }

  const reviewedStatus = Boolean(updates.status) ? (updates.status as string) : order.status;
  return {
    message: availability === "confirmed"
      ? "Availability saved. Mark the order ready when it is packed."
      : "Request cancelled because the medicine is unavailable.",
    success: true,
    order: {
      status: reviewedStatus,
      availability_confirmed: availability === "confirmed",
      private_price_amount: availability === "confirmed" ? price : null,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function sendOrderMessage(
  _previousState: MessageState,
  formData: FormData,
): Promise<MessageState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const senderId = claimsData?.claims?.sub;
  if (!senderId) redirect("/login");

  const orderId = text(formData, "order_id");
  const body = text(formData, "body");
  if (!orderId || !body) return { message: "Write a message before sending." };
  if (body.length > 1000) return { message: "Keep messages under 1,000 characters." };

  const { data: sentMessage, error } = await supabase
    .from("refill_order_messages")
    .insert({ order_id: orderId, sender_id: senderId, body })
    .select("id, sender_id, body, created_at")
    .single();
  if (error) {
    console.error("Order message creation failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    return { message: "We could not send that message. Please try again." };
  }

  // Notify the other side of the conversation, never the sender: the patient is
  // on the order, and the pharmacist is the pharmacy's single pharmacist.
  const { data: order } = await supabase.from("refill_orders").select("patient_id").eq("id", orderId).maybeSingle();
  if (order) {
    const preview = body.length > 90 ? `${body.slice(0, 90)}…` : body;
    if (senderId !== order.patient_id) {
      await notifyAndLog({ userId: order.patient_id }, { type: "message", title: "New message from Mani", body: preview, url: "/dashboard/messages" });
    } else {
      await notifyAndLog({ pharmacist: true, excludeUserId: senderId }, { type: "message", title: "New patient message", body: preview, url: "/pharmacy/messages" });
    }
  }

  return { message: "Message sent.", success: true, sentMessage };
}

// Marks every other party message in an order conversation as read. Called by
// the chat UI when the conversation is opened or a new message arrives.
export async function markOrderMessagesRead(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const viewerId = claimsData?.claims?.sub;
  if (!viewerId) return;

  const orderId = text(formData, "order_id");
  if (!orderId) return;

  const { error } = await supabase
    .from("refill_order_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("order_id", orderId)
    .neq("sender_id", viewerId)
    .is("read_at", null);
  if (error) {
    console.error("Mark order messages read failed", { code: error.code, message: error.message });
  }
}
