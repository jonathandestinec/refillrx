"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { requestRefill, type RefillOrderState } from "@/app/actions/refill-orders";
import { isOlder, useLiveChannel } from "@/app/components/use-live-channel";

import { useDashboardScreen } from "./dashboard-screens";

const initialState: RefillOrderState = null;

type PlanCardProps = {
  planId: string;
  medicine: string;
  form?: string | null;
  frequencyDays: number;
  nextRefill: string;
  status?: string | null;
  price?: number | null;
  currency?: string | null;
  requestedAt?: string | null;
  reviewedAt?: string | null;
  readyAt?: string | null;
  /** True when this plan's chat is the panel beside the card. */
  chatHere: boolean;
  unread: number;
};

const ChatIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" /></svg>
);

const timeFormat = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const when = (value?: string | null) => (value ? timeFormat.format(new Date(value)) : null);

/**
 * One medicine plan: what it is, the four steps of the current refill with
 * the one that is happening now, what to do next, and the plan's facts.
 * Order updates from Mani arrive live.
 */
export default function RequestRefill({ planId, medicine, form, frequencyDays, nextRefill, status, price, currency, requestedAt, reviewedAt, readyAt, chatHere, unread }: PlanCardProps) {
  const [state, action, pending] = useActionState(requestRefill, initialState);
  const [liveOrder, setLiveOrder] = useState({ status, price, currency, updatedAt: null as string | null });
  const router = useRouter();
  const { openChat } = useDashboardScreen();

  // The action result is the fastest source of truth for the patient's own
  // submit; the refresh brings in the new conversation beside the card.
  useEffect(() => {
    if (!state?.success) return;
    if (state.order) {
      const order = state.order;
      startTransition(() => {
        setLiveOrder({ status: order.status, price: order.private_price_amount, currency: order.private_price_currency, updatedAt: order.updated_at ?? new Date().toISOString() });
      });
    }
    router.refresh();
  }, [state, router]);

  type OrderRow = { status?: string; private_price_amount?: number | null; private_price_currency?: string | null; updated_at?: string | null };
  const applyOrder = (order: OrderRow, force = false) =>
    setLiveOrder((current) => {
      // Realtime can deliver events out of order; an older row must not
      // revert a newer state. A direct database read (force) is always current.
      if (!force && isOlder(order.updated_at, current.updatedAt)) return current;
      return {
        status: order.status ?? current.status,
        price: order.private_price_amount ?? null,
        currency: order.private_price_currency ?? null,
        updatedAt: order.updated_at ?? current.updatedAt,
      };
    });

  const liveState = useLiveChannel(
    `refillrx-plan-${planId}`,
    (channel) => channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "refill_orders", filter: `plan_id=eq.${planId}` },
      (payload) => {
        if (payload.eventType === "DELETE") {
          setLiveOrder({ status: null, price: null, currency: null, updatedAt: null });
          return;
        }
        applyOrder(payload.new as OrderRow);
        router.refresh();
      },
    ),
    async (supabase) => {
      const { data: latest } = await supabase
        .from("refill_orders")
        .select("status, private_price_amount, private_price_currency, updated_at")
        .eq("plan_id", planId)
        .order("requested_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!latest) return;
      // Only touch the card when something actually changed.
      if (latest.status !== liveOrder.status || latest.private_price_amount !== (liveOrder.price ?? null)) {
        applyOrder(latest, true);
        router.refresh();
      }
    },
  );

  const current = liveOrder.status;
  const open = current === "requested" || current === "reviewing" || current === "ready";
  const priceText = liveOrder.price !== null && liveOrder.price !== undefined
    ? `${liveOrder.currency === "NGN" || !liveOrder.currency ? "₦" : `${liveOrder.currency} `}${liveOrder.price.toLocaleString()}`
    : null;

  const stepIndex = !open ? -1 : { requested: 0, reviewing: 1, ready: 2 }[current as "requested" | "reviewing" | "ready"];
  const steps = [
    { label: "Requested", sub: when(requestedAt) ?? (open ? "Sent to Mani" : "Not yet") },
    { label: "Checking", sub: when(reviewedAt) ?? "Stock and price" },
    { label: "Ready", sub: when(readyAt) ?? "Pick up at Mani" },
    { label: "Collected", sub: "All done" },
  ];

  const now = !open
    ? {
        title: current === "cancelled" ? "Your last request was cancelled" : `Your next refill is due ${nextRefill}`,
        text: current === "cancelled"
          ? "Mani could not complete it. You can request it again, or message Mani about alternatives."
          : "When you want it, ask Mani to prepare it. You will see each step here.",
      }
    : current === "requested"
      ? { title: "Mani has your request", text: "Next, Mani checks the medicine is in stock and confirms the price. You will get a notification." }
      : current === "reviewing"
        ? { title: "Mani is checking stock and price", text: "You will get a notification as soon as your refill is ready to collect." }
        : { title: "Ready to collect", text: `Pick it up at Mani, Benin City.${priceText ? ` Price confirmed by Mani: ${priceText}.` : ""}` };

  const titleId = `plan-title-${planId}`;

  return (
    <section className="app-card pa-plan" aria-labelledby={titleId}>
      <p className="app-label">Your refill</p>
      <h2 className="app-med" id={titleId}>{medicine}</h2>
      <p className="pa-form">{[form, `refill every ${frequencyDays} days`].filter(Boolean).join(" · ")}</p>

      <ol className="app-steps" aria-label="Refill steps">
        {steps.map((step, index) => {
          const stepState = index < stepIndex ? "done" : index === stepIndex ? "now" : "later";
          return (
            <li className={`app-step is-${stepState}`} key={step.label} aria-current={stepState === "now" ? "step" : undefined}>
              <span className="app-dot" aria-hidden="true">{stepState === "done" ? "✓" : index + 1}</span>
              <span className="app-step__text">
                <b>{step.label}</b>
                {stepState === "done" && <span className="sr-only"> (done)</span>}
                <span>{step.sub}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className={`pa-now${current === "ready" ? " is-ready" : ""}`} role="status">
        <div className="pa-now__text">
          <h3>{now.title}</h3>
          <p>{now.text}</p>
          {state?.message && !state.success && <p className="form-error">{state.message}</p>}
          {open && liveState === "offline" && <p className="pa-now__live">Live updates paused. Checking every 25 seconds.</p>}
        </div>
        {!open && (
          <form action={action}>
            <input type="hidden" name="plan_id" value={planId} />
            <button className="app-pri" disabled={pending} type="submit">
              <span className="app-pri__l">{pending ? "Sending request…" : "Request this refill"}</span>
              <span className="app-pri__c" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M9.5 9.5l5 5" /></svg>
              </span>
            </button>
          </form>
        )}
      </div>

      {open && (chatHere ? (
        <button className="app-chatbtn" type="button" onClick={openChat}>
          <ChatIcon />Chat with Mani
          {unread > 0 && <span className="app-badge app-badge--wide">{unread} new</span>}
        </button>
      ) : (
        <Link className="app-chatbtn app-chatbtn--always" href={`/dashboard/messages#conversation-${planId}`}>
          <ChatIcon />Chat with Mani about this refill
          {unread > 0 && <span className="app-badge app-badge--wide">{unread} new</span>}
        </Link>
      ))}

      <dl className="app-facts">
        <div><dt>Next refill</dt><dd>{nextRefill}</dd></div>
        <div><dt>How often</dt><dd>Every {frequencyDays} days</dd></div>
        <div><dt>Pharmacy</dt><dd>Mani, Benin City</dd></div>
      </dl>
    </section>
  );
}
