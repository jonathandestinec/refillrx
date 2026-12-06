import { connection } from "next/server";
import { redirect } from "next/navigation";

import Link from "next/link";

import AccountNavigation from "@/app/components/account-navigation";
import { Calendar, Check, Close, Plus, Repeat } from "@/app/components/icons";
import PushNotificationOptIn from "@/app/components/push-notification-opt-in";
import { MONTHLY_PLAN_PAYMENT_LABEL } from "@/lib/payments";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { addDaysToDate } from "@/lib/refill-reminders";
import { createClient } from "@/lib/supabase/server";

import PaymentCheckout from "./payment-checkout";
import RequestRefill from "./request-refill";
import NewPlanModal from "./plan-modal";
import AskMani from "./ask-mani";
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

function dueChip(days: number) {
  if (days < 0) return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} overdue`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

function shortDate(value: string) {
  return formatDate(value).replace(/\s\d{4}$/, "");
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
  const unreadRows = openOrderIds?.length
    ? await supabase.from("refill_order_messages").select("id").in("order_id", openOrderIds.map(order => order.id)).neq("sender_id", claims.sub).is("read_at", null)
    : { data: [] as { id: string }[] };
  const unreadMessages = unreadRows?.data?.length ?? 0;
  const { data: latestNotifications } = await supabase
    .from("notifications")
    .select("id, type, title, body, scheduled_for, sent_at")
    .eq("patient_id", claims.sub)
    .lte("scheduled_for", new Date().toISOString())
    .order("scheduled_for", { ascending: false })
    .limit(3);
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

  const params = await searchParams;
  const passwordUpdated = (Array.isArray(params.password) ? params.password[0] : params.password) === "updated";
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];
  const nextMedicine = nextPlan ? medicineLabel(activeMedicineById.get(nextPlan.medicine_id)) : null;
  const nextOrder = nextPlan ? activeOrderByPlan.get(nextPlan.id) : undefined;
  const nextDays = nextPlan ? daysUntil(nextPlan.next_refill_date) : null;
  const subline = nextPlan
    ? `Next refill ${formatDate(nextPlan.next_refill_date)} at Mani, Benin City.`
    : draft
      ? "Your refill details are saved. Pay to activate the plan."
      : "Your refill plans and messages appear here.";

  // Where the soonest plan's current request has got to, with real times.
  const stageIndex = !nextOrder ? 0 : { requested: 1, reviewing: 2, ready: 3 }[nextOrder.status as "requested" | "reviewing" | "ready"] ?? 0;
  const stages = nextPlan
    ? [
        { label: "Scheduled", when: nextReminder ? `Reminder ${shortDate(nextReminder)}` : "Plan saved", note: `Refill every ${nextPlan.frequency_days} days at Mani, Benin City.` },
        { label: "Requested", when: nextOrder ? formatDateTime(nextOrder.requested_at) : null, note: nextOrder ? "Mani received your request." : "Send a request when you want this refill." },
        { label: "In review", when: nextOrder?.reviewed_at ? formatDateTime(nextOrder.reviewed_at) : null, note: "Mani checks availability and private pricing." },
        {
          label: "Ready for pickup",
          when: nextOrder?.ready_at ? formatDateTime(nextOrder.ready_at) : null,
          note: nextOrder?.status === "ready" && nextOrder.private_price_amount != null
            ? `Confirmed medicine price: ₦${nextOrder.private_price_amount.toLocaleString()}.`
            : "You’ll get a notification when it’s ready.",
        },
        { label: "Collected", when: null, note: "Collect at Mani, Benin City." },
      ]
    : [];

  return (
    <div className="account account--paper">
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="patient" userId={claims.sub} unreadMessages={unreadMessages} unreadNotifications={unreadNotifications} />
      <main className="account-main dash" id="account-main" tabIndex={-1}>
        <div className="dash__head">
          <div>
            <h1>{firstName ? `Welcome, ${firstName}.` : "Welcome."}</h1>
            <p className="account-lede">{subline}</p>
          </div>
          {!draft && (
            <Link className="start-cta" href="/dashboard/plans/new">
              <span className="start-cta__label">New refill plan</span>
              <span className="start-cta__arrow start-cta__arrow--soft"><Plus /></span>
            </Link>
          )}
        </div>
        {passwordUpdated && <p className="form-success" role="status">Your new password is saved. Use it next time you sign in.</p>}
        <PushNotificationOptIn />
        <div className="dash__grid">
          <div className="dash__col">
            {activePlans.map((plan) => {
              const medicine = activeMedicineById.get(plan.medicine_id);
              const activeOrder = activeOrderByPlan.get(plan.id);
              return (
                <RequestRefill
                  key={plan.id}
                  planId={plan.id}
                  medicine={medicineLabel(medicine)}
                  form={[medicine?.brand, medicine?.dosage_form].filter(Boolean).join(" · ") || null}
                  nextRefill={formatDate(plan.next_refill_date)}
                  status={activeOrder?.status}
                  price={activeOrder?.private_price_amount}
                  currency={activeOrder?.private_price_currency}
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
              <section className="plan-hero" aria-labelledby="empty-title">
                <span className="chip">No refill plan yet</span>
                <h2 id="empty-title">Register a medicine to begin.</h2>
                <p className="plan-hero__lede">Add the medicine and the date you want Mani to prepare your next refill for.</p>
                <NewPlanModal medicines={medicineOptions} />
              </section>
            )}

            {nextPlan && nextDays !== null && (
              <div className="dash__stats">
                <div className="dash-card">
                  <div className="dash-card__top"><span className="dash-card__icon" aria-hidden="true"><Calendar size={18} /></span><span className="chip chip--small" style={{ background: "var(--pink-soft)" }}>{dueChip(nextDays)}</span></div>
                  <p className="dash-card__big">{shortDate(nextPlan.next_refill_date)}</p>
                  <p className="dash-card__label">Next refill{activePlans.length > 1 && nextMedicine ? ` · ${nextMedicine}` : ""}</p>
                </div>
                <div className="dash-card">
                  <div className="dash-card__top"><span className="dash-card__icon" aria-hidden="true"><Repeat /></span></div>
                  <p className="dash-card__big">{nextPlan.frequency_days} days</p>
                  <p className="dash-card__label">Refill frequency</p>
                </div>
                <div className="dash-card">
                  <div className="dash-card__top"><span className="dash-card__icon dash-card__icon--m" aria-hidden="true">M</span></div>
                  <p className="dash-card__big">Mani</p>
                  <p className="dash-card__label">Pharmacy · Benin City</p>
                </div>
              </div>
            )}

            {nextPlan && (
              <section className="dash-card" aria-labelledby="progress-title">
                <div className="dash-card__head">
                  <h2 id="progress-title">Refill progress</h2>
                  <span className="chip chip--grey">{nextMedicine}</span>
                </div>
                <ol className="stages">
                  {stages.map((stage, index) => {
                    const state = index < stageIndex ? "done" : index === stageIndex ? "now" : "next";
                    return (
                      <li className={`stage stage--${state}`} key={stage.label} aria-current={state === "now" ? "step" : undefined}>
                        <span className="stage__when">{state === "next" ? "Next" : stage.when ?? "Done"}</span>
                        <span className="stage__bar" aria-hidden="true" />
                        <span className="stage__text"><b>{stage.label}</b><span>{stage.note}</span></span>
                        <span className="chip chip--small stage__tag">{state === "now" ? "Now" : state === "done" ? "Done" : "Upcoming"}</span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
          </div>

          <div className="dash__col">
            <section className="dash-card" aria-labelledby="updates-title">
              <div className="dash-card__head">
                <h2 id="updates-title">Latest updates</h2>
                <span className="chip chip--grey chip--small">Notifications</span>
              </div>
              {latestNotifications?.length ? (
                <ul className="updates">
                  {latestNotifications.map((note) => (
                    <li key={note.id}>
                      <span className="updates__icon" aria-hidden="true" style={{ background: note.type === "order_update" ? "var(--pink-soft)" : note.type === "plan_expired" ? "var(--sand)" : "var(--blue)" }}><Check size={14} /></span>
                      <span>
                        <b>{note.title}</b> {note.body}
                        <time dateTime={note.sent_at ?? note.scheduled_for ?? undefined}>{formatDateTime(note.sent_at ?? note.scheduled_for)}</time>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dash-card__empty">Reminders and pickup updates from Mani will appear here.</p>
              )}
              <Link className="dash-card__more" href="/dashboard/notifications">View all notifications <span aria-hidden="true">→</span></Link>
            </section>

            <section className="dash-card" id="history" aria-labelledby="history-title">
              <div className="dash-card__head">
                <h2 id="history-title">Refill history</h2>
                <span className="chip chip--grey chip--small">{safeHistoryOrders.length === 1 ? "1 refill" : `${safeHistoryOrders.length} refills`}</span>
              </div>
              {safeHistoryOrders.length ? (
                <ul className="history">
                  {safeHistoryOrders.map((order) => {
                    const medicine = historyMedicineById.get(order.medicine_id);
                    const completed = order.status === "completed";
                    return (
                      <li key={order.id}>
                        <span className={`history__tick${completed ? " history__tick--done" : ""}`} aria-hidden="true">{completed ? <Check size={12} /> : <Close size={12} />}</span>
                        <span className="history__text">
                          {medicine ? medicineLabel(medicine) : "Medicine unavailable"}
                          <span>{completed ? `Collected ${formatDate(order.completed_at ?? order.updated_at)}` : `Cancelled ${formatDate(order.updated_at)}`}</span>
                        </span>
                        <span className="chip chip--small" style={{ background: completed ? "var(--pink-soft)" : "var(--sand)" }}>{completed ? "Collected" : "Cancelled"}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="dash-card__empty">Collected and cancelled refills will appear here.</p>
              )}
            </section>

            {nextOrder && <AskMani orderId={nextOrder.id} />}
          </div>
        </div>
      </main>
    </div>
  );
}
