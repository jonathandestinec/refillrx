import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import PushNotificationOptIn from "@/app/components/push-notification-opt-in";
import { createClient } from "@/lib/supabase/server";

import PharmacyQueue from "./pharmacy-queue";

export const instant = false;

const orderColumns = "id, patient_id, medicine_id, status, patient_note, requested_for, requested_at, availability_confirmed, private_price_amount, private_price_currency, reviewed_at, ready_at, updated_at";

export default async function PharmacyPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .maybeSingle();

  if (profile?.role !== "pharmacist") redirect("/dashboard");

  const { data: orders, error: ordersError } = await supabase
    .from("refill_orders")
    .select(orderColumns)
    .in("status", ["requested", "reviewing", "ready"])
    .order("requested_at", { ascending: true });

  if (ordersError) {
    console.error("Pharmacist refill queue query failed", {
      code: ordersError.code,
      message: ordersError.message,
      details: ordersError.details,
      hint: ordersError.hint,
    });
  }

  const openOrders = orders ?? [];
  const patientIds = [...new Set(openOrders.map((order) => order.patient_id))];
  const medicineIds = [...new Set(openOrders.map((order) => order.medicine_id))];
  const orderIds = openOrders.map((order) => order.id);
  const [{ data: patients }, { data: medicines }, { data: messages }, { data: unreadNotificationRows }] = await Promise.all([
    patientIds.length ? supabase.from("profiles").select("id, full_name").in("id", patientIds) : Promise.resolve({ data: [] }),
    medicineIds.length ? supabase.from("medicines").select("id, name, brand, strength, dosage_form, reference_price_ngn").in("id", medicineIds) : Promise.resolve({ data: [] }),
    orderIds.length
      ? supabase.from("refill_order_messages").select("id, order_id, sender_id, body, created_at, read_at").in("order_id", orderIds).order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase.from("notifications").select("id").eq("patient_id", claims.sub).is("read_at", null),
  ]);

  const patientById = new Map((patients ?? []).map((patient) => [patient.id, patient]));
  const medicineById = new Map((medicines ?? []).map((medicine) => [medicine.id, medicine]));
  const initialOrders = openOrders.map((order) => ({
    ...order,
    patient: patientById.get(order.patient_id) ?? undefined,
    medicine: medicineById.get(order.medicine_id) ?? undefined,
  }));

  // Each open request's conversation, and how many patient messages are unread.
  const messagesByOrder: Record<string, Array<{ id: string; sender_id: string; body: string; created_at: string }>> = {};
  const unreadByOrder: Record<string, number> = {};
  for (const message of messages ?? []) {
    (messagesByOrder[message.order_id] ??= []).push({ id: message.id, sender_id: message.sender_id, body: message.body, created_at: message.created_at });
    if (message.sender_id !== claims.sub && !message.read_at) unreadByOrder[message.order_id] = (unreadByOrder[message.order_id] ?? 0) + 1;
  }
  const unreadMessages = Object.values(unreadByOrder).reduce((total, count) => total + count, 0);

  return (
    <div className="account account--paper app">
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="pharmacist" userId={claims.sub} unreadMessages={unreadMessages} unreadNotifications={unreadNotificationRows?.length ?? 0} />
      <main className="app-main app-main--wide" id="account-main" tabIndex={-1}>
        <PushNotificationOptIn variant="pharmacist" />
        {ordersError ? (
          <section className="app-card" aria-labelledby="queue-error">
            <h1 id="queue-error">Refill requests</h1>
            <p className="form-error" role="alert">We could not load refill requests. Refresh this page to try again. No request has been changed.</p>
          </section>
        ) : (
          <PharmacyQueue initialOrders={initialOrders} messagesByOrder={messagesByOrder} unreadByOrder={unreadByOrder} viewerId={claims.sub} />
        )}
      </main>
    </div>
  );
}
