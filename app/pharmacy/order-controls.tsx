"use client";

import { startTransition, useActionState, useEffect, useState } from "react";

import { reviewAndMarkReady, updateRefillOrderStatus, type OrderStatusState } from "@/app/actions/refill-orders";
import { isOlder, useLiveChannel } from "@/app/components/use-live-channel";
import { formatDateTime } from "@/lib/date-format";

type OrderControlsProps = {
  orderId: string;
  status: string;
  availabilityConfirmed: boolean;
  privatePriceAmount: number | null;
  reviewedAt: string | null;
  referencePrice: number | null;
  readyAt: string | null;
  patientFirst: string;
  /** Called when this request leaves the open list (collected or cancelled). */
  onClosed?: (message: string) => void;
};

const naira = (amount: number) => `₦${amount.toLocaleString()}`;

function Primary({ label, pending, disabled }: { label: string; pending?: boolean; disabled?: boolean }) {
  return (
    <button className="app-pri" type="submit" disabled={pending || disabled}>
      <span className="app-pri__l">{pending ? "Saving…" : label}</span>
      <span className="app-pri__c" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
      </span>
    </button>
  );
}

/**
 * The "Next" box on a request: one clear step for each status, written for the
 * pharmacist, plus a quieter way to cancel.
 */
export default function OrderControls({ orderId, status, availabilityConfirmed, privatePriceAmount, reviewedAt, referencePrice, readyAt, patientFirst, onClosed }: OrderControlsProps) {
  const [statusState, statusAction, statusPending] = useActionState(updateRefillOrderStatus, null as OrderStatusState);
  const [readyState, readyAction, readyPending] = useActionState(reviewAndMarkReady, null as OrderStatusState);
  const [liveOrder, setLiveOrder] = useState({ status, availabilityConfirmed, privatePriceAmount, reviewedAt, updatedAt: null as string | null });
  const [availability, setAvailability] = useState(() => (reviewedAt && availabilityConfirmed ? "confirmed" : ""));

  // The pharmacist's own action is the fastest truth; realtime covers the rest.
  useEffect(() => {
    for (const result of [statusState, readyState]) {
      if (!result?.success || !result.order) continue;
      const order = result.order;
      startTransition(() => {
        setLiveOrder((current) => ({
          status: order.status,
          availabilityConfirmed: order.availability_confirmed,
          privatePriceAmount: order.private_price_amount,
          reviewedAt: current.reviewedAt ?? new Date().toISOString(),
          updatedAt: order.updated_at ?? current.updatedAt,
        }));
      });
      if (order.status === "completed" || order.status === "cancelled") onClosed?.(result.message ?? "");
    }
    // onClosed is a fresh closure each render; only results should re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusState, readyState]);

  type OrderRow = { status?: string; availability_confirmed?: boolean; private_price_amount?: number | null; reviewed_at?: string | null; updated_at?: string | null };
  const applyOrder = (order: OrderRow, force = false) =>
    setLiveOrder((current) => {
      // Realtime can replay events out of order; a stale event must not
      // revert an order the pharmacist has already moved on from.
      if (!force && isOlder(order.updated_at, current.updatedAt)) return current;
      return {
        status: order.status ?? current.status,
        availabilityConfirmed: order.availability_confirmed ?? current.availabilityConfirmed,
        privatePriceAmount: order.private_price_amount ?? null,
        reviewedAt: order.reviewed_at ?? current.reviewedAt,
        updatedAt: order.updated_at ?? current.updatedAt,
      };
    });

  useLiveChannel(
    `refillrx-pharmacy-order-${orderId}`,
    (channel) => channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "refill_orders", filter: `id=eq.${orderId}` },
      (payload) => {
        if (payload.eventType !== "DELETE") applyOrder(payload.new as OrderRow);
      },
    ),
    async (supabase) => {
      const { data } = await supabase
        .from("refill_orders")
        .select("status, availability_confirmed, private_price_amount, reviewed_at, updated_at")
        .eq("id", orderId)
        .maybeSingle();
      if (data) applyOrder(data, true);
    },
  );

  const current = liveOrder.status;
  const feedback = (result: OrderStatusState) =>
    result?.message ? <p className={result.success ? "ph-feedback" : "form-error"} role={result.success ? "status" : "alert"}>{result.message}</p> : null;
  const outOfStock = availability === "unavailable";

  return (
    <div className="ph-next" aria-labelledby={`next-${orderId}`}>
      {current === "requested" && (
        <>
          <h3 id={`next-${orderId}`}>Next: start checking this request</h3>
          <p>{patientFirst} will see that Mani is checking stock and price.</p>
          <form className="ph-actions" action={statusAction}>
            <input type="hidden" name="order_id" value={orderId} />
            <input type="hidden" name="status" value="reviewing" />
            <Primary label="Start checking" pending={statusPending} />
          </form>
        </>
      )}

      {current === "reviewing" && (
        <>
          <h3 id={`next-${orderId}`}>Next: confirm stock and price</h3>
          <p>Answer both, then mark it ready. {patientFirst} gets a notification with the price.</p>
          <form action={readyAction}>
            <input type="hidden" name="order_id" value={orderId} />
            <fieldset className="ph-q">
              <legend>Is it in stock?</legend>
              <div className="ph-opts">
                {[
                  { value: "confirmed", label: "Yes, in stock" },
                  { value: "unavailable", label: "No, out of stock" },
                ].map((option) => (
                  <label className={`ph-opt${availability === option.value ? " is-on" : ""}`} key={option.value}>
                    <input
                      type="radio"
                      name="availability"
                      value={option.value}
                      checked={availability === option.value}
                      onChange={(event) => setAvailability(event.target.value)}
                      required
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {outOfStock ? (
              <p className="ph-warn">This cancels the request and tells {patientFirst} the medicine is out of stock. You can still message them about alternatives.</p>
            ) : (
              <div className="ph-field">
                <label htmlFor={`price-${orderId}`}>Price for the patient (₦)</label>
                <input
                  id={`price-${orderId}`}
                  name="private_price_amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  defaultValue={liveOrder.privatePriceAmount ?? referencePrice ?? ""}
                  aria-describedby={`price-hint-${orderId}`}
                  required
                />
                <small id={`price-hint-${orderId}`}>
                  {referencePrice ? `Reference price ${naira(referencePrice)}. ` : ""}{patientFirst} sees this price.
                </small>
              </div>
            )}
            <div className="ph-actions">
              <Primary label={outOfStock ? `Tell ${patientFirst} it’s out of stock` : "Mark ready for pickup"} pending={readyPending} />
            </div>
          </form>
          {feedback(readyState)}
        </>
      )}

      {current === "ready" && (
        <>
          <h3 id={`next-${orderId}`}>Next: hand it over</h3>
          <p>
            Ready{readyAt ? ` since ${formatDateTime(readyAt)}` : ""}
            {liveOrder.privatePriceAmount !== null ? ` at ${naira(liveOrder.privatePriceAmount)}` : ""}. When {patientFirst} collects it, mark it collected.
          </p>
          <form className="ph-actions" action={statusAction}>
            <input type="hidden" name="order_id" value={orderId} />
            <input type="hidden" name="status" value="completed" />
            <Primary label="Mark as collected" pending={statusPending} />
          </form>
        </>
      )}

      {(current === "requested" || current === "reviewing" || current === "ready") && (
        <form
          className="ph-cancel-row"
          action={statusAction}
          onSubmit={(event) => {
            if (!window.confirm(`Cancel this request? ${patientFirst} will be told it was cancelled.`)) event.preventDefault();
          }}
        >
          <input type="hidden" name="order_id" value={orderId} />
          <input type="hidden" name="status" value="cancelled" />
          <button className="ph-cancel" type="submit" disabled={statusPending}>Cancel this request</button>
        </form>
      )}
      {feedback(statusState)}
    </div>
  );
}
