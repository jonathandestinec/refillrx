import { connection } from "next/server";
import { redirect } from "next/navigation";

import Image from "next/image";
import Link from "next/link";

import AccountNavigation from "@/app/components/account-navigation";
import PushNotificationOptIn from "@/app/components/push-notification-opt-in";
import { MONTHLY_PLAN_PAYMENT_LABEL } from "@/lib/payments";
import { formatDate } from "@/lib/date-format";
import { addDaysToDate } from "@/lib/refill-reminders";
import { createClient } from "@/lib/supabase/server";

import PaymentCheckout from "./payment-checkout";
import RequestRefill from "./request-refill";
import NewPlanModal from "./plan-modal";
import type { MedicineOption } from "./plans/new/new-plan-form";

const openStatuses = ["requested", "reviewing", "ready"];

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", claims.sub)
    .maybeSingle();

  if (profile?.role === "pharmacist") redirect("/pharmacy");

  const { data: activePlansData } = await supabase
    .from("refill_plans")
    .select("id, draft_id, medicine_id, frequency_days, next_refill_date, reminder_days, status")
    .eq("patient_id", claims.sub)
    .eq("status", "active")
    .order("updated_at", { ascending: false });
  const activePlans = activePlansData ?? [];
  const activePlanIds = activePlans.map((plan) => plan.id);
  const activeMedicineIds = [...new Set(activePlans.map((plan) => plan.medicine_id))];
  const [{ data: activeMedicines }, { data: activeOrders }] = await Promise.all([
    activeMedicineIds.length
      ? supabase.from("medicines").select("id, name, brand, strength, dosage_form").in("id", activeMedicineIds)
      : Promise.resolve({ data: [] }),
    activePlanIds.length
      ? supabase
          .from("refill_orders")
          .select("id, plan_id, status, availability_confirmed, private_price_amount, private_price_currency")
          .eq("patient_id", claims.sub)
          .in("plan_id", activePlanIds)
          .in("status", openStatuses)
          .order("requested_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);
  const activeMedicineById = new Map((activeMedicines ?? []).map((medicine) => [medicine.id, medicine]));
  const activeOrderByPlan = new Map<string, NonNullable<typeof activeOrders>[number]>();
  for (const order of activeOrders ?? []) {
    if (order.plan_id && !activeOrderByPlan.has(order.plan_id)) activeOrderByPlan.set(order.plan_id, order);
  }

  // The latest saved draft still waiting for payment. Drafts are kept after
  // payment (verification re-runs look them up), so one that already became
  // an active plan is not shown again; expired drafts cannot be paid for.
  const { data: latestDraft } = await supabase
    .from("refill_plan_drafts")
    .select("id, medicine_id, frequency_days, next_refill_date, expires_at")
    .eq("patient_id", claims.sub)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const draft = latestDraft && !activePlans.some((plan) => plan.draft_id === latestDraft.id) ? latestDraft : null;

  const { data: draftMedicine } = draft
    ? await supabase
        .from("medicines")
        .select("name, brand, strength, dosage_form")
        .eq("id", draft.medicine_id)
        .maybeSingle()
    : { data: null };

  const { data: recentPayments } = draft
    ? await supabase
        .from("payments")
        .select("status, metadata")
        .eq("patient_id", claims.sub)
        .order("created_at", { ascending: false })
        .limit(10)
    : { data: [] };
  const draftPayment = (recentPayments ?? []).find(
    (payment) => (payment.metadata as { draft_id?: string } | null)?.draft_id === draft?.id,
  );
  const { data: historyOrders } = await supabase
    .from("refill_orders")
    .select("id, medicine_id, status, requested_at, completed_at")
    .eq("patient_id", claims.sub)
    .in("status", ["completed", "cancelled"])
    .order("requested_at", { ascending: false })
    .limit(8);
  const historyMedicineIds = [...new Set((historyOrders ?? []).map((order) => order.medicine_id))];
  const { data: historyMedicines } = historyMedicineIds.length
    ? await supabase.from("medicines").select("id, name, strength").in("id", historyMedicineIds)
    : { data: [] };
  const historyMedicineById = new Map((historyMedicines ?? []).map((medicine) => [medicine.id, medicine]));
  const safeHistoryOrders = historyOrders ?? [];

  // Unread chat messages belong to the patient's open refill conversations.
  const [{ data: openOrderIds }, { data: unreadNotificationRows }] = await Promise.all([
    supabase.from("refill_orders").select("id").eq("patient_id", claims.sub).in("status", openStatuses),
    supabase.from("notifications").select("id").eq("patient_id", claims.sub).is("read_at", null),
  ]);
  const unreadRows = openOrderIds?.length
    ? await supabase.from("refill_order_messages").select("id").in("order_id", openOrderIds.map(order => order.id)).neq("sender_id", claims.sub).is("read_at", null)
    : { data: [] as { id: string }[] };
  const unreadMessages = unreadRows?.data?.length ?? 0;
  const unreadNotifications = unreadNotificationRows?.length ?? 0;

  const paymentConfigured = Boolean(
    process.env.PAYSTACK_SECRET_KEY &&
    (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
  );

  // Medicines are needed by the dashboard registration modal.
  const { data: medicines } = await supabase
    .from("medicines")
    .select("id, name, brand, strength, dosage_form, pack_size, category, requires_prescription")
    .eq("active", true)
    .order("category")
    .order("name");
  const medicineOptions: MedicineOption[] = medicines ?? [];

  const medicineLabel = (medicine?: { name: string; strength: string | null } | null) =>
    medicine ? `${medicine.name}${medicine.strength ? ` ${medicine.strength}` : ""}` : "Medicine plan";
  // The soonest refill across active plans, with the reminder that precedes it.
  const nextPlan = [...activePlans].sort((a, b) => a.next_refill_date.localeCompare(b.next_refill_date))[0];
  const nextReminder = nextPlan ? addDaysToDate(nextPlan.next_refill_date, -(nextPlan.reminder_days ?? 3)) : null;

  return (
    <div className="account account--paper">
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="patient" userId={claims.sub} unreadMessages={unreadMessages} unreadNotifications={unreadNotifications} />
      <main className="account-main dash" id="account-main" tabIndex={-1}>
        <div className="dash__primary">
          <div className="account-intro">
            <p className="account-eyebrow">Refill plan</p>
            <h1>Your refill plans.</h1>
            <p className="account-lede">{profile?.full_name ? `Welcome, ${profile.full_name}.` : "Your refill plans and messages appear here."} Mani confirms availability and medicine pricing privately.</p>
          </div>
          <PushNotificationOptIn />
          {activePlans.map((plan) => {
            const medicine = activeMedicineById.get(plan.medicine_id);
            const activeOrder = activeOrderByPlan.get(plan.id);
            const titleId = `active-plan-title-${plan.id}`;
            return (
              <section className="plan-card" aria-labelledby={titleId} key={plan.id}>
                <div className="plan-card__head">
                  <span className="plan-card__kind"><span aria-hidden="true">✱</span>Active plan</span>
                  <span className="pill pill--lime">Plan active</span>
                </div>
                <div>
                  <h2 id={titleId}>{medicineLabel(medicine)}</h2>
                  {(medicine?.brand || medicine?.dosage_form) && (
                    <span className="plan-card__form">{[medicine?.brand, medicine?.dosage_form].filter(Boolean).join(" · ")}</span>
                  )}
                </div>
                <dl className="plan-card__details">
                  <div><dt>Next refill</dt><dd>{formatDate(plan.next_refill_date)}</dd></div>
                  <div><dt>Refill frequency</dt><dd>Every {plan.frequency_days} days</dd></div>
                  <div><dt>Pharmacy</dt><dd>Mani, Benin City</dd></div>
                </dl>
                <RequestRefill planId={plan.id} status={activeOrder?.status} price={activeOrder?.private_price_amount} currency={activeOrder?.private_price_currency} />
              </section>
            );
          })}
          {draft ? (
            <section className="plan-card" aria-labelledby="draft-title">
              <div className="plan-card__head">
                <span className="plan-card__kind"><span aria-hidden="true">✱</span>Refill details saved</span>
                <span className={`pill ${draftPayment?.status === "failed" ? "pill--red" : "pill--yellow"}`}>
                  {draftPayment?.status === "failed" ? "Payment needs attention" : "Payment required"}
                </span>
              </div>
              <div>
                <h2 id="draft-title">{draftMedicine ? medicineLabel(draftMedicine) : "Medicine details saved"}</h2>
                {(draftMedicine?.brand || draftMedicine?.dosage_form) && (
                  <span className="plan-card__form">{[draftMedicine?.brand, draftMedicine?.dosage_form].filter(Boolean).join(" · ")}</span>
                )}
              </div>
              <dl className="plan-card__details">
                <div><dt>Next refill</dt><dd>{formatDate(draft.next_refill_date)}</dd></div>
                <div><dt>Refill frequency</dt><dd>Every {draft.frequency_days} days</dd></div>
                <div><dt>Pharmacy</dt><dd>Mani, Benin City</dd></div>
              </dl>
              <div className="plan-action plan-action--stack">
                <p>Your medicine and refill date are saved. Pay {MONTHLY_PLAN_PAYMENT_LABEL} to activate the plan; Mani confirms availability and medicine pricing privately.</p>
                <PaymentCheckout configured={paymentConfigured} failedBefore={draftPayment?.status === "failed"} />
              </div>
            </section>
          ) : activePlans.length === 0 ? (
            <section className="account-empty" aria-labelledby="empty-title">
              <h2 id="empty-title">Register a medicine to begin.</h2>
              <p>Add the medicine and the date you want Mani to prepare your next refill for.</p>
              <NewPlanModal medicines={medicineOptions} />
            </section>
          ) : null}
        </div>
        <aside className="dash__aside" aria-label="Refill summary">
          {nextPlan && (
            <div className="next-refill">
              <Image src="/photos/pill-organiser.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 380px" />
              <div className="next-refill__card">
                <small>Next refill</small>
                <strong>{formatDate(nextPlan.next_refill_date)}</strong>
                <span>
                  {medicineLabel(activeMedicineById.get(nextPlan.medicine_id))}
                  {nextReminder ? ` · reminder ${formatDate(nextReminder)}` : ""}
                </span>
              </div>
            </div>
          )}
          {(safeHistoryOrders.length > 0 || activePlans.length > 0) && (
          <section className="history" id="history" aria-labelledby="history-title">
            <h2 id="history-title">Your refill history</h2>
            {safeHistoryOrders.length ? (
              <>
                <p className="history__count"><span>Last {safeHistoryOrders.length} {safeHistoryOrders.length === 1 ? "order" : "orders"}</span></p>
                <ul className="history__list">
                  {safeHistoryOrders.map((order) => {
                    const medicine = historyMedicineById.get(order.medicine_id);
                    const completed = order.status === "completed";
                    return (
                      <li key={order.id}>
                        <span>
                          <span className="history__name">{medicine ? medicineLabel(medicine) : "Medicine unavailable"}</span>
                          <span className="history__date">Requested {formatDate(order.requested_at)}</span>
                        </span>
                        <span className={`pill ${completed ? "pill--lime" : "pill--grey"}`}>{completed ? "Collected" : "Cancelled"}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="history__empty">Collected and cancelled refills will appear here.</p>
            )}
          </section>
          )}
          {activePlans.length > 0 && !draft && (
            <Link className="dash__new-plan" href="/dashboard/plans/new">+ New refill plan</Link>
          )}
        </aside>
      </main>
    </div>
  );
}
