import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import { Calendar, Repeat } from "@/app/components/icons";
import PushNotificationOptIn from "@/app/components/push-notification-opt-in";
import { MONTHLY_PLAN_PAYMENT_LABEL } from "@/lib/payments";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";

import PaymentCheckout from "./payment-checkout";
import RequestRefill from "./request-refill";
import NewPlanModal from "./plan-modal";
import DashboardScreens from "./dashboard-screens";
import DashboardChat from "./dashboard-chat";
import type { MedicineOption } from "./plans/new/new-plan-form";

const openStatuses = ["requested", "reviewing", "ready"];

export const instant = false;

type DashboardSearchParams = Promise<{ password?: string | string[] }>;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from today (in Lagos) until a YYYY-MM-DD date. */
function daysUntil(date: string) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

function dueLine(days: number) {
  if (days < 0) return `Your next refill was due ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ago.`;
  if (days === 0) return "Your next refill is due today.";
  if (days === 1) return "Your next refill is due tomorrow.";
  return `Your next refill is due in ${days} days.`;
}

export default async function DashboardPage({ searchParams }: { searchParams: DashboardSearchParams }) {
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
          .select("id, plan_id, status, availability_confirmed, private_price_amount, private_price_currency, requested_at, reviewed_at, ready_at")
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
    .select("id, medicine_id, status, requested_at, completed_at, updated_at")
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
  const { data: unreadRows } = openOrderIds?.length
    ? await supabase.from("refill_order_messages").select("id, order_id").in("order_id", openOrderIds.map((order) => order.id)).neq("sender_id", claims.sub).is("read_at", null)
    : { data: [] as { id: string; order_id: string }[] };
  const unreadByOrder = new Map<string, number>();
  for (const row of unreadRows ?? []) unreadByOrder.set(row.order_id, (unreadByOrder.get(row.order_id) ?? 0) + 1);
  const unreadMessages = unreadRows?.length ?? 0;
  const unreadNotifications = unreadNotificationRows?.length ?? 0;

  const paymentConfigured = Boolean(
    process.env.PAYSTACK_SECRET_KEY &&
    (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
  );

  // Medicines are needed by the registration modal.
  const { data: medicines } = await supabase
    .from("medicines")
    .select("id, name, brand, strength, dosage_form, pack_size, category, requires_prescription")
    .eq("active", true)
    .order("category")
    .order("name");
  const medicineOptions: MedicineOption[] = medicines ?? [];

  const medicineLabel = (medicine?: { name: string; strength: string | null } | null) =>
    medicine ? `${medicine.name}${medicine.strength ? ` ${medicine.strength}` : ""}` : "Medicine plan";
  const nextPlan = [...activePlans].sort((a, b) => a.next_refill_date.localeCompare(b.next_refill_date))[0];
  const nextOrder = nextPlan ? activeOrderByPlan.get(nextPlan.id) : undefined;

  // The chat beside the cards follows the soonest plan with an open request,
  // or the soonest plan if none has one yet.
  const chatPlan = (nextOrder ? nextPlan : activePlans.find((plan) => activeOrderByPlan.has(plan.id))) ?? nextPlan;
  const chatOrder = chatPlan ? activeOrderByPlan.get(chatPlan.id) : undefined;
  const { data: chatMessages } = chatOrder
    ? await supabase
        .from("refill_order_messages")
        .select("id, sender_id, body, created_at")
        .eq("order_id", chatOrder.id)
        .order("created_at", { ascending: true })
        .limit(200)
    : { data: [] };

  const params = await searchParams;
  const passwordUpdated = (Array.isArray(params.password) ? params.password[0] : params.password) === "updated";
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];
  const helloLine = nextOrder?.status === "ready"
    ? "Your refill is ready to collect."
    : nextOrder?.status === "reviewing"
      ? "Mani is preparing your refill."
      : nextOrder
        ? "Mani has your refill request."
        : nextPlan
          ? dueLine(daysUntil(nextPlan.next_refill_date))
          : draft
            ? "Your refill details are saved. Pay to activate the plan."
            : "Add the medicine you take, and Mani will prepare each refill for you.";

  const home = (
    <>
      <div className="pa-hello">
        <h1>{firstName ? `Hello, ${firstName}.` : "Hello."}</h1>
        <p>{helloLine}</p>
      </div>
      {passwordUpdated && <p className="form-success" role="status">Your new password is saved. Use it next time you sign in.</p>}
      <PushNotificationOptIn />

      {activePlans.map((plan) => {
        const medicine = activeMedicineById.get(plan.medicine_id);
        const order = activeOrderByPlan.get(plan.id);
        return (
          <RequestRefill
            key={plan.id}
            planId={plan.id}
            medicine={medicineLabel(medicine)}
            form={[medicine?.brand, medicine?.dosage_form].filter(Boolean).join(" · ") || null}
            frequencyDays={plan.frequency_days}
            nextRefill={formatDate(plan.next_refill_date)}
            status={order?.status}
            price={order?.private_price_amount}
            currency={order?.private_price_currency}
            requestedAt={order?.requested_at}
            reviewedAt={order?.reviewed_at}
            readyAt={order?.ready_at}
            chatHere={plan.id === chatPlan?.id}
            unread={order ? unreadByOrder.get(order.id) ?? 0 : 0}
          />
        );
      })}

      {draft && (
        <section className="plan-hero" aria-labelledby="draft-title">
          <div className="plan-hero__chips">
            <span className="chip" style={{ background: draftPayment?.status === "failed" ? "#ffd9cf" : "var(--gold)" }}>
              <span className="chip__dot" aria-hidden="true" />{draftPayment?.status === "failed" ? "Payment needs attention" : "Payment required"}
            </span>
            <span className="chip">Not active yet</span>
          </div>
          <h2 id="draft-title">{draftMedicine ? medicineLabel(draftMedicine) : "Medicine details saved"}</h2>
          {(draftMedicine?.brand || draftMedicine?.dosage_form) && (
            <p className="plan-hero__form">{[draftMedicine?.brand, draftMedicine?.dosage_form].filter(Boolean).join(" · ")}</p>
          )}
          <p className="plan-hero__meta">
            <span><Calendar />Next refill {formatDate(draft.next_refill_date)}</span>
            <span><Repeat size={16} />Every {draft.frequency_days} days</span>
          </p>
          <div className="plan-hero__foot plan-hero__foot--stack">
            <p className="plan-hero__status">Refill details saved. Pay {MONTHLY_PLAN_PAYMENT_LABEL} to activate the plan; Mani confirms availability and medicine pricing privately.</p>
            <PaymentCheckout configured={paymentConfigured} failedBefore={draftPayment?.status === "failed"} />
          </div>
        </section>
      )}

      {!draft && activePlans.length === 0 && (
        <section className="app-card pa-start" aria-labelledby="empty-title">
          <h2 id="empty-title">Add your first medicine</h2>
          <p>Tell Mani what you take and when you will next need it. Mani then prepares each refill and tells you when it is ready.</p>
          <NewPlanModal medicines={medicineOptions} label="Add a medicine" />
        </section>
      )}

      {!draft && activePlans.length > 0 && (
        <NewPlanModal medicines={medicineOptions} label="Add another medicine" variant="secondary" />
      )}

      <section className="app-card" id="history" aria-labelledby="history-title">
        <h2 id="history-title">Past refills</h2>
        {safeHistoryOrders.length ? (
          <ul className="app-hist">
            {safeHistoryOrders.map((order) => {
              const medicine = historyMedicineById.get(order.medicine_id);
              const completed = order.status === "completed";
              return (
                <li key={order.id}>
                  <span>
                    <b>{medicine ? medicineLabel(medicine) : "Medicine unavailable"}</b>
                    <span className="app-hist__d">{completed ? `Collected ${formatDate(order.completed_at ?? order.updated_at)}` : `Cancelled ${formatDate(order.updated_at)}`}</span>
                  </span>
                  <span className={`app-pill${completed ? " app-pill--pink" : ""}`}>{completed ? "Collected" : "Cancelled"}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="app-empty">Refills you collect, or that are cancelled, will be listed here.</p>
        )}
      </section>
    </>
  );

  return (
    <div className="account account--paper app">
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="patient" userId={claims.sub} unreadMessages={unreadMessages} unreadNotifications={unreadNotifications} />
      <main className="app-main" id="account-main" tabIndex={-1}>
        <DashboardScreens
          home={home}
          chat={chatPlan ? (
            <DashboardChat
              orderId={chatOrder?.id ?? null}
              viewerId={claims.sub}
              medicine={medicineLabel(activeMedicineById.get(chatPlan.medicine_id))}
              messages={chatMessages ?? []}
            />
          ) : null}
        />
      </main>
    </div>
  );
}
