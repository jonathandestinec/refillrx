"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowUpRight } from "@/app/components/icons";
import StageBar from "@/app/components/stage-bar";
import { requestRefill, type RefillOrderState } from "@/app/actions/refill-orders";
import { createClient } from "@/lib/supabase/client";

const initialState: RefillOrderState = null;

export default function RequestRefill({ planId, status, price, currency }: { planId: string; status?: string | null; price?: number | null; currency?: string | null }) {
  const [state, action, pending] = useActionState(requestRefill, initialState);
  const [liveOrder, setLiveOrder] = useState({ status, price, currency, updatedAt: null as string | null });
  const [liveState, setLiveState] = useState<"connecting" | "connected" | "error">("connecting");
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

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`refillrx-plan-${planId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "refill_orders", filter: `plan_id=eq.${planId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setLiveOrder({ status: null, price: null, currency: null, updatedAt: null });
            return;
          }
          const order = payload.new as { status?: string; private_price_amount?: number | null; private_price_currency?: string | null; updated_at?: string | null };
          setLiveOrder((current) => {
            // Ignore out-of-order realtime events; the server result and the
            // database are the source of truth, realtime only mirrors them.
            if (current.updatedAt && order.updated_at && order.updated_at <= current.updatedAt) return current;
            return {
              status: order.status ?? current.status,
              price: order.private_price_amount ?? null,
              currency: order.private_price_currency ?? null,
              updatedAt: order.updated_at ?? current.updatedAt,
            };
          });
          router.refresh();
        },
      )
      .subscribe((subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") setLiveState("connected");
        if (subscriptionStatus === "CHANNEL_ERROR" || subscriptionStatus === "TIMED_OUT") setLiveState("error");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [planId, router]);

  if (liveOrder.status) {
    const label = liveOrder.status === "ready" ? "Ready for pickup" : liveOrder.status === "reviewing" ? "In review" : liveOrder.status === "completed" ? "Collected" : liveOrder.status === "cancelled" ? "Cancelled" : "Requested";
    const message = liveOrder.status === "ready" && liveOrder.price !== null && liveOrder.price !== undefined
      ? `Your medicine is ready. Confirmed medicine price: ${liveOrder.currency === "NGN" ? "₦" : ""}${liveOrder.price.toLocaleString()}.`
      : liveOrder.status === "ready"
        ? "Your medicine is ready for pickup. Message Mani if you need to confirm anything."
        : liveOrder.status === "reviewing"
          ? "Mani is reviewing availability and private pricing."
          : liveOrder.status === "completed"
            ? "This refill was collected."
            : liveOrder.status === "cancelled"
              ? "This refill request was cancelled."
              : "Mani has received your request and will review it privately.";
    return (
      <div className="plan-action plan-action--live" role="status">
        <div className="plan-action__top">
          <h3>Your refill request</h3>
          <span className={`pill ${liveOrder.status === "ready" ? "pill--lime" : liveOrder.status === "cancelled" ? "pill--grey" : "pill--outline"}`}>{label}</span>
        </div>
        {liveOrder.status !== "cancelled" && <StageBar status={liveOrder.status} />}
        <p>{message}</p>
        <div className="plan-action__foot">
          <Link className="plan-action__link" href={`/dashboard/messages#conversation-${planId}`}>Open conversation <ArrowUpRight size={16} /></Link>
          <small className={`plan-action__live plan-action__live--${liveState}`}>{liveState === "connected" ? "Updates appear automatically." : liveState === "error" ? "Refresh to check for updates." : "Connecting to live updates…"}</small>
        </div>
      </div>
    );
  }

  return (
    <div className="plan-action">
      <div>
        <small>Next action</small>
        <h3>Request your next refill</h3>
        <p>Send the request when you want Mani to check availability.</p>
        {state?.message && <p className={state.success ? "form-success" : "form-error"} role="status">{state.message}</p>}
      </div>
      <form action={action}>
        <input type="hidden" name="plan_id" value={planId} />
        <button className="start-cta start-cta--compact start-cta--ink" disabled={pending} type="submit">
          <span className="start-cta__label">{pending ? "Sending request…" : "Request this refill"}</span>
          <span className="start-cta__arrow"><ArrowUpRight /></span>
        </button>
      </form>
    </div>
  );
}
