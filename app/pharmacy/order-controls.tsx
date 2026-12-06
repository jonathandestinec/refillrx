"use client";

import { startTransition, useActionState, useEffect, useState } from "react";

import { ArrowUpRight } from "@/app/components/icons";
import { reviewRefillOrder, updateRefillOrderStatus, type OrderStatusState } from "@/app/actions/refill-orders";
import { isOlder, useLiveChannel } from "@/app/components/use-live-channel";

type OrderControlsProps = {
  orderId: string;
  status: string;
  availabilityConfirmed: boolean;
  privatePriceAmount: number | null;
  reviewedAt: string | null;
  referencePrice: number | null;
};

export default function OrderControls({ orderId, status, availabilityConfirmed, privatePriceAmount, reviewedAt, referencePrice }: OrderControlsProps) {
  const [statusState, statusAction, statusPending] = useActionState(updateRefillOrderStatus, null as OrderStatusState);
  const [reviewState, reviewAction, reviewPending] = useActionState(reviewRefillOrder, null as OrderStatusState);
  const [liveOrder, setLiveOrder] = useState({ status, availabilityConfirmed, privatePriceAmount, reviewedAt, updatedAt: null as string | null });
  const [availability, setAvailability] = useState(() => {
    if (reviewedAt) return availabilityConfirmed ? "confirmed" : "unavailable";
    return "";
  });

  // The pharmacist's own actions are the fastest truth: reflect the returned
  // order state immediately; realtime covers the patient-side view.
  useEffect(() => {
    if (reviewState?.success && reviewState.order) {
      startTransition(() => {
        setLiveOrder((current) => ({
          status: reviewState.order!.status,
          availabilityConfirmed: reviewState.order!.availability_confirmed,
          privatePriceAmount: reviewState.order!.private_price_amount,
          reviewedAt: current.reviewedAt ?? new Date().toISOString(),
          updatedAt: reviewState.order!.updated_at ?? current.updatedAt,
        }));
      });
    }
  }, [reviewState]);
  useEffect(() => {
    if (statusState?.success && statusState.order) {
      startTransition(() => {
        setLiveOrder((current) => ({
          status: statusState.order!.status,
          availabilityConfirmed: current.availabilityConfirmed,
          privatePriceAmount: current.privatePriceAmount,
          reviewedAt: current.reviewedAt,
          updatedAt: statusState.order!.updated_at ?? current.updatedAt,
        }));
      });
    }
  }, [statusState]);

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

  const nextStatus = liveOrder.status === "requested" ? "reviewing" : liveOrder.status === "reviewing" ? "ready" : "completed";
  const nextLabel = liveOrder.status === "requested" ? "Start review" : liveOrder.status === "reviewing" ? "Mark ready for pickup" : "Mark collected";
  const reviewComplete = Boolean(liveOrder.reviewedAt && liveOrder.availabilityConfirmed && liveOrder.privatePriceAmount !== null);

  return (
    <>
      <span className="ticket__chip">Pharmacist review</span>
      {["requested", "reviewing"].includes(liveOrder.status) ? (
        <form className="review" action={reviewAction}>
          <p>Confirm availability and the private medicine price before marking this request ready.</p>
          <input type="hidden" name="order_id" value={orderId} />
          <fieldset className="review__choice">
            <legend>Availability</legend>
            <div>
              {[
                { value: "confirmed", label: "Available" },
                { value: "unavailable", label: "Unavailable" },
              ].map((option) => (
                <label className="review__radio" key={option.value}>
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
          <label className="review__field" htmlFor={`price-${orderId}`}>
            <span>Confirmed medicine price (₦){referencePrice ? ` · reference ₦${referencePrice.toLocaleString()}` : ""}</span>
            <input
              id={`price-${orderId}`}
              name="private_price_amount"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              defaultValue={liveOrder.privatePriceAmount ?? referencePrice ?? ""}
              placeholder="Enter confirmed price"
              disabled={availability !== "confirmed"}
              required
            />
          </label>
          <button className="review__save" type="submit" disabled={reviewPending}>
            {reviewPending ? "Saving review…" : "Save private review"}
          </button>
          {reviewState?.message && <p className={reviewState.success ? "review__feedback" : "form-error"} role="status">{reviewState.message}</p>}
        </form>
      ) : (
        <p className="review__ready">
          {liveOrder.privatePriceAmount !== null ? `Ready at ₦${liveOrder.privatePriceAmount.toLocaleString()}. ` : "Ready for pickup. "}
          Mark it collected when the patient picks it up.
        </p>
      )}
      <form className="review__actions" action={statusAction}>
        <input type="hidden" name="order_id" value={orderId} />
        {nextStatus === "ready" && !reviewComplete ? (
          <button className="review__next" disabled type="button">Save the review before pickup</button>
        ) : (
          <button className="review__next" name="status" value={nextStatus} type="submit" disabled={statusPending}>
            {statusPending ? "Saving…" : nextLabel} {!statusPending && <ArrowUpRight size={18} />}
          </button>
        )}
        <button className="review__cancel" name="status" value="cancelled" type="submit" disabled={statusPending}>Cancel request</button>
      </form>
      {statusState?.message && <p className={statusState.success ? "review__feedback" : "form-error"} role="status">{statusState.message}</p>}
    </>
  );
}
