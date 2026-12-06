"use client";

import { startTransition, useEffect, useState, type ReactNode } from "react";

import { createClient } from "@/lib/supabase/client";
import { formatDate, formatDateTime } from "@/lib/date-format";

import OrderControls from "./order-controls";

type Patient = { id: string; full_name: string | null };
type Medicine = { id: string; name: string; brand: string | null; strength: string | null; dosage_form: string | null; reference_price_ngn: number | null };
type PharmacyOrder = {
  id: string;
  patient_id: string;
  medicine_id: string;
  status: string;
  patient_note: string | null;
  requested_for: string;
  requested_at: string;
  availability_confirmed: boolean;
  private_price_amount: number | null;
  private_price_currency: string | null;
  reviewed_at: string | null;
  updated_at: string | null;
  patient?: Patient;
  medicine?: Medicine;
};

const openStatuses = ["requested", "reviewing", "ready"];

const statusLabel = (status: string) => (status === "ready" ? "Ready for pickup" : status === "reviewing" ? "In review" : "Requested");

export default function PharmacyQueue({ initialOrders, initialHistory, intro }: { initialOrders: PharmacyOrder[]; initialHistory: PharmacyOrder[]; intro: ReactNode }) {
  const [orders, setOrders] = useState(initialOrders);
  const [selectedId, setSelectedId] = useState<string | null>(initialOrders[0]?.id ?? null);
  const [history, setHistory] = useState(initialHistory);
  const [liveState, setLiveState] = useState<"connecting" | "connected" | "error">("connecting");

  // A server action re-renders this page with fresh data; client-only rows
  // (received live but not yet in a server payload) are kept alongside it.
  useEffect(() => {
    startTransition(() => {
      setOrders((current) => {
        const serverIds = new Set(initialOrders.map((order) => order.id));
        const clientOnly = current.filter((order) => !serverIds.has(order.id));
        return clientOnly.length ? [...initialOrders, ...clientOnly] : initialOrders;
      });
    });
  }, [initialOrders]);

  useEffect(() => {
    const supabase = createClient();
    const loadOrder = async (orderId: string): Promise<PharmacyOrder | null> => {
      const { data: order } = await supabase
        .from("refill_orders")
        .select("id, patient_id, medicine_id, status, patient_note, requested_for, requested_at, availability_confirmed, private_price_amount, private_price_currency, reviewed_at, updated_at")
        .eq("id", orderId)
        .maybeSingle();
      if (!order || !openStatuses.includes(order.status)) return null;

      const [{ data: patient }, { data: medicine }] = await Promise.all([
        supabase.from("profiles").select("id, full_name").eq("id", order.patient_id).maybeSingle(),
        supabase.from("medicines").select("id, name, brand, strength, dosage_form, reference_price_ngn").eq("id", order.medicine_id).maybeSingle(),
      ]);

      return { ...order, patient: patient ?? undefined, medicine: medicine ?? undefined };
    };

    const channel = supabase
      .channel("refillrx-pharmacy-queue")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "refill_orders" }, (payload) => {
        const orderId = String(payload.new.id);
        void loadOrder(orderId).then((order) => {
          if (!order) return;
          setOrders((current) => current.some((item) => item.id === order.id) ? current : [...current, order].sort((a, b) => a.requested_at.localeCompare(b.requested_at)));
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "refill_orders" }, (payload) => {
        const orderId = String(payload.new.id);
        const incoming = payload.new as PharmacyOrder;
        setOrders((current) => {
          const existing = current.find((item) => item.id === orderId);
          // Ignore out-of-order realtime events so a stale update cannot
          // resurrect or revert an order the server already moved on from.
          if (existing?.updated_at && incoming.updated_at && incoming.updated_at <= existing.updated_at) return current;
          if (!openStatuses.includes(String(payload.new.status))) {
            const completedOrder = existing;
            if (completedOrder) setHistory((currentHistory) => [{ ...completedOrder, ...incoming } as PharmacyOrder, ...currentHistory.filter((item) => item.id !== orderId)].slice(0, 8));
            return current.filter((item) => item.id !== orderId);
          }
          return current.map((item) => item.id === orderId ? { ...item, ...incoming } as PharmacyOrder : item);
        });
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "refill_orders" }, (payload) => {
        setOrders((current) => current.filter((item) => item.id !== String(payload.old.id)));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLiveState("connected");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setLiveState("error");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  // On narrow screens the ticket sits below the list, so bring it into view.
  const selectOrder = (orderId: string) => {
    setSelectedId(orderId);
    if (!window.matchMedia("(max-width: 1080px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => document.getElementById("queue-ticket")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  const selected = orders.find((order) => order.id === selectedId) ?? orders[0];
  const medicineLabel = (order: PharmacyOrder) =>
    order.medicine ? `${order.medicine.name}${order.medicine.strength ? ` ${order.medicine.strength}` : ""}` : "Medicine unavailable";
  const patientName = (order: PharmacyOrder) => order.patient?.full_name ?? "Patient record unavailable";

  return (
    <div className="queue">
      <div className="queue__aside">
        {intro}
        <section className="queue__open" aria-labelledby="queue-title">
          <div className="queue__open-head">
            <h2 id="queue-title">Open requests · {orders.length}</h2>
            <span className={`queue__live queue__live--${liveState}`}>
              {liveState === "connected" ? "Live queue" : liveState === "error" ? "Refresh for new requests" : "Connecting…"}
            </span>
          </div>
          {orders.length ? (
            <ul className="queue__list">
              {orders.map((order) => (
                <li key={order.id}>
                  <button
                    className="queue__row"
                    type="button"
                    aria-pressed={order.id === selected?.id}
                    aria-controls="queue-ticket"
                    onClick={() => selectOrder(order.id)}
                  >
                    <span className="queue__row-text">
                      <strong>{medicineLabel(order)}</strong>
                      <span>{patientName(order)} · for {formatDate(order.requested_for)}</span>
                    </span>
                    <span className={`pill ${order.status === "reviewing" ? "pill--lime" : order.status === "ready" ? "pill--outline" : "pill--grey"}`}>{statusLabel(order.status)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="queue__empty">No open requests. New ones appear here as soon as a patient asks for a refill.</p>
          )}
        </section>
        <section className="queue__history" id="history" aria-labelledby="pharmacy-history-title">
          <p className="account-eyebrow">Request history</p>
          <h2 id="pharmacy-history-title">Recent outcomes</h2>
          {history.length ? (
            <ul>
              {history.map((order) => (
                <li key={order.id}>
                  <span>
                    <strong>{medicineLabel(order)}</strong>
                    <span>{patientName(order)} · requested {formatDate(order.requested_at)}</span>
                  </span>
                  <span className={`pill ${order.status === "completed" ? "pill--lime" : "pill--grey"}`}>{order.status === "completed" ? "Collected" : "Cancelled"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="queue__empty">Collected and cancelled requests will appear here.</p>
          )}
        </section>
      </div>
      {selected ? (
        <article className="ticket" id="queue-ticket" aria-labelledby={`ticket-${selected.id}`} key={selected.id}>
          <div className="ticket__info">
            <div className="ticket__head">
              <span>Patient refill request</span>
              <span className={`pill ${selected.status === "reviewing" ? "pill--lime" : selected.status === "ready" ? "pill--outline" : "pill--grey"}`}>{statusLabel(selected.status)}</span>
            </div>
            <div>
              <h2 id={`ticket-${selected.id}`}>{medicineLabel(selected)}</h2>
              {(selected.medicine?.brand || selected.medicine?.dosage_form) && (
                <span className="ticket__form">{[selected.medicine?.brand, selected.medicine?.dosage_form].filter(Boolean).join(" · ")}</span>
              )}
            </div>
            <dl className="ticket__details">
              <div><dt>Patient</dt><dd>{patientName(selected)}</dd></div>
              <div><dt>Requested for</dt><dd>{formatDate(selected.requested_for)}</dd></div>
              <div><dt>Requested</dt><dd>{formatDateTime(selected.requested_at)}</dd></div>
            </dl>
            {selected.patient_note && (
              <p className="ticket__note"><small>Patient note</small>{selected.patient_note}</p>
            )}
            <a className="ticket__chat" href={`/pharmacy/messages#conversation-${selected.id}`}>Message {selected.patient?.full_name ?? "the patient"}</a>
          </div>
          <div className="ticket__review">
            <OrderControls
              orderId={selected.id}
              status={selected.status}
              availabilityConfirmed={selected.availability_confirmed}
              privatePriceAmount={selected.private_price_amount}
              reviewedAt={selected.reviewed_at}
              referencePrice={selected.medicine?.reference_price_ngn ?? null}
            />
          </div>
        </article>
      ) : (
        <section className="ticket ticket--empty" aria-labelledby="queue-empty-title">
          <h2 id="queue-empty-title">The queue is clear.</h2>
          <p>When a patient requests a refill, it opens here for you to confirm availability and the private price.</p>
        </section>
      )}
    </div>
  );
}
