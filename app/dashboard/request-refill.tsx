"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Calendar, Capsule, Pin } from "@/app/components/icons";
import { requestRefill, type RefillOrderState } from "@/app/actions/refill-orders";
import { isOlder, useLiveChannel } from "@/app/components/use-live-channel";

const initialState: RefillOrderState = null;

type PlanCardProps = {
  planId: string;
  medicine: string;
  form?: string | null;
  nextRefill: string;
  status?: string | null;
  price?: number | null;
  currency?: string | null;
};

const statusChip: Record<string, { label: string; tone: string }> = {
  requested: { label: "Requested", tone: "#fff" },
  reviewing: { label: "In review", tone: "#fff" },
  ready: { label: "Ready for pickup", tone: "var(--pink-soft)" },
  completed: { label: "Collected", tone: "#fff" },
  cancelled: { label: "Cancelled", tone: "var(--sand)" },
};

/**
 * The plan's hero card: what the medicine is, when it is next due, where the
 * current request stands and the next thing to do. Order updates arrive live.
 */
export default function RequestRefill({ planId, medicine, form, nextRefill, status, price, currency }: PlanCardProps) {
  const [state, action, pending] = useActionState(requestRefill, initialState);
  const [liveOrder, setLiveOrder] = useState({ status, price, currency, updatedAt: null as string | null });
  const router = useRouter();

  // The action result is the fastest source of truth for the patient's own
  // submit; realtime keeps the view in sync with pharmacist-side updates.
  useEffect(() => {
    if (state?.success) {
      if (state.order) {
        startTransition(() => {
          setLiveOrder({ status: state.order!.status, price: state.order!.private_price_amount, currency: state.order!.private_price_currency, updatedAt: state.order!.updated_at ?? new Date().toISOString() });
        });
      }
      else router.refresh();
    }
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
      // Only touch the panel when something actually changed.
      if (latest.status !== liveOrder.status || latest.private_price_amount !== (liveOrder.price ?? null)) {
        applyOrder(latest, true);
        router.refresh();
      }
    },
  );

  const current = liveOrder.status;
  const chip = current ? statusChip[current] ?? statusChip.requested : { label: "Scheduled", tone: "#fff" };
  const priceText = current === "ready" && liveOrder.price !== null && liveOrder.price !== undefined
    ? `${liveOrder.currency === "NGN" || !liveOrder.currency ? "₦" : `${liveOrder.currency} `}${liveOrder.price.toLocaleString()}`
    : null;
  const message = !current
    ? "Request your next refill when you want Mani to check availability."
    : current === "ready"
      ? priceText ? `Your medicine is ready. Confirmed medicine price: ${priceText}.` : "Your medicine is ready for pickup. Message Mani if you need to confirm anything."
      : current === "reviewing"
        ? "Mani is reviewing availability and private pricing. Updates appear automatically."
        : current === "completed"
          ? "This refill was collected."
          : current === "cancelled"
            ? "This refill request was cancelled. You can request it again."
            : "Mani received your request and will review it privately.";
  const canRequest = !current || current === "completed" || current === "cancelled";
  const titleId = `plan-title-${planId}`;

  return (
    <section className="plan-hero" aria-labelledby={titleId}>
      <div className="plan-hero__chips">
        <span className="chip" style={{ background: chip.tone }}><span className="chip__dot" aria-hidden="true" />{chip.label}</span>
        <span className="chip">Plan active</span>
      </div>
      <h2 id={titleId}>{medicine}</h2>
      {form && <p className="plan-hero__form">{form}</p>}
      <p className="plan-hero__meta">
        <span><Calendar />Next refill {nextRefill}</span>
        <span><Pin />Mani, Benin City</span>
      </p>
      <div className="plan-hero__foot">
        <div className="plan-hero__status" role="status">
          <p>{message}</p>
          {state?.message && !state.success && <p className="form-error">{state.message}</p>}
          {current && current !== "completed" && current !== "cancelled" && (
            <small className={`plan-hero__live plan-hero__live--${liveState}`}>
              {liveState === "connected" ? "Live" : liveState === "offline" ? "Live updates paused; checking every 25 seconds." : "Connecting to live updates…"}
            </small>
          )}
        </div>
        <div className="plan-hero__actions">
          {current && <Link className="btn-sec" href={`/dashboard/messages#conversation-${planId}`}>Open conversation</Link>}
          {canRequest && (
            <form action={action}>
              <input type="hidden" name="plan_id" value={planId} />
              <button className="start-cta start-cta--compact" disabled={pending} type="submit">
                <span className="start-cta__label">{pending ? "Sending request…" : "Request this refill"}</span>
                <span className="start-cta__arrow"><Capsule size={20} /></span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
