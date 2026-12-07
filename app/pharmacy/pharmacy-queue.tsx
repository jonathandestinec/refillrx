"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";

import type { SupabaseClient } from "@supabase/supabase-js";

import OrderChat from "@/app/components/order-chat";
import { isOlder, useLiveChannel } from "@/app/components/use-live-channel";
import { usePhone } from "@/app/components/use-phone";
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
  ready_at: string | null;
  updated_at: string | null;
  patient?: Patient;
  medicine?: Medicine;
};
type ChatMessage = { id: string; sender_id: string; body: string; created_at: string };

const openStatuses = ["requested", "reviewing", "ready"];
const orderColumns = "id, patient_id, medicine_id, status, patient_note, requested_for, requested_at, availability_confirmed, private_price_amount, private_price_currency, reviewed_at, ready_at, updated_at";
const groups = [
  { status: "requested", title: "New" },
  { status: "reviewing", title: "Checking stock and price" },
  { status: "ready", title: "Ready for pickup" },
];
const stepLabels = ["New", "Checking", "Ready", "Collected"];

const BackIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
);
const ChatIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" /></svg>
);

const medicineLabel = (order: PharmacyOrder) =>
  order.medicine ? `${order.medicine.name}${order.medicine.strength ? ` ${order.medicine.strength}` : ""}` : "Medicine unavailable";
const patientName = (order: PharmacyOrder) => order.patient?.full_name?.trim() || "Patient";
const firstName = (order: PharmacyOrder) => patientName(order).split(/\s+/)[0];
const newMessages = (count: number) => `${count} new ${count === 1 ? "message" : "messages"}`;

/**
 * The pharmacy workspace: open requests grouped by what they need next, the
 * selected request with its one next step, and the chat with that patient.
 * On phones the three panels become three screens.
 */
export default function PharmacyQueue({
  initialOrders,
  messagesByOrder,
  unreadByOrder,
  viewerId,
}: {
  initialOrders: PharmacyOrder[];
  messagesByOrder: Record<string, ChatMessage[]>;
  unreadByOrder: Record<string, number>;
  viewerId: string;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [selectedId, setSelectedId] = useState<string | null>(initialOrders[0]?.id ?? null);
  const [screen, setScreen] = useState<"list" | "request" | "chat">("list");
  const [notice, setNotice] = useState("");
  const phone = usePhone();

  // A server action re-renders this page with fresh data; client-only rows
  // (received live but not yet in a server payload) are kept alongside it.
  useEffect(() => {
    startTransition(() => {
      setOrders((current) => {
        const serverIds = new Set(initialOrders.map((order) => order.id));
        const clientOnly = current.filter((order) => !serverIds.has(order.id) && openStatuses.includes(order.status));
        return clientOnly.length ? [...initialOrders, ...clientOnly] : initialOrders;
      });
    });
  }, [initialOrders]);

  // Adds patient and medicine details to raw order rows.
  const withDetails = async (supabase: SupabaseClient, rows: PharmacyOrder[]) => {
    if (rows.length === 0) return [];
    const [{ data: patients }, { data: medicines }] = await Promise.all([
      supabase.from("profiles").select("id, full_name").in("id", [...new Set(rows.map((row) => row.patient_id))]),
      supabase.from("medicines").select("id, name, brand, strength, dosage_form, reference_price_ngn").in("id", [...new Set(rows.map((row) => row.medicine_id))]),
    ]);
    return rows.map((row) => ({
      ...row,
      patient: patients?.find((patient) => patient.id === row.patient_id),
      medicine: medicines?.find((medicine) => medicine.id === row.medicine_id),
    }));
  };

  const removeOrder = (orderId: string) => setOrders((current) => current.filter((item) => item.id !== orderId));

  const liveState = useLiveChannel(
    "refillrx-pharmacy-queue",
    (channel, supabase) => channel
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "refill_orders" }, (payload) => {
        const row = payload.new as PharmacyOrder;
        if (!openStatuses.includes(row.status)) return;
        void withDetails(supabase, [row]).then(([order]) => {
          setOrders((current) => current.some((item) => item.id === order.id) ? current : [...current, order].sort((a, b) => a.requested_at.localeCompare(b.requested_at)));
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "refill_orders" }, (payload) => {
        const incoming = payload.new as PharmacyOrder;
        if (!openStatuses.includes(incoming.status)) {
          removeOrder(incoming.id);
          return;
        }
        setOrders((current) => current.map((item) => {
          if (item.id !== incoming.id) return item;
          // Ignore out-of-order events so a stale update cannot revert an order.
          return isOlder(incoming.updated_at, item.updated_at) ? item : { ...item, ...incoming, patient: item.patient, medicine: item.medicine };
        }));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "refill_orders" }, (payload) => {
        removeOrder(String(payload.old.id));
      }),
    // Reads the open queue directly: drops orders that left it, adds new
    // ones and refreshes the rest.
    async (supabase) => {
      const { data } = await supabase
        .from("refill_orders")
        .select(orderColumns)
        .in("status", openStatuses)
        .order("requested_at", { ascending: true });
      if (!data) return;
      const openRows = data as PharmacyOrder[];
      const knownIds = new Set(orders.map((order) => order.id));
      const added = await withDetails(supabase, openRows.filter((row) => !knownIds.has(row.id)));
      setOrders((current) => {
        const byId = new Map(openRows.map((row) => [row.id, row]));
        const kept = current.filter((item) => byId.has(item.id)).map((item) => ({ ...item, ...byId.get(item.id), patient: item.patient, medicine: item.medicine }));
        const merged = [...kept, ...added.filter((order) => !kept.some((item) => item.id === order.id))];
        return merged.sort((a, b) => a.requested_at.localeCompare(b.requested_at));
      });
    },
  );

  const selected = orders.find((order) => order.id === selectedId) ?? orders[0] ?? null;

  // When the open request disappears (collected, cancelled elsewhere), a
  // phone goes back to the list rather than silently showing another patient.
  const selectedGone = Boolean(selectedId) && !orders.some((order) => order.id === selectedId);
  useEffect(() => {
    if (!selectedGone) return;
    startTransition(() => {
      setSelectedId(orders[0]?.id ?? null);
      setScreen("list");
    });
  }, [selectedGone, orders]);

  const go = (next: "list" | "request" | "chat") => {
    setScreen(next);
    if (phone) window.scrollTo({ top: 0 });
  };
  const pick = (orderId: string) => {
    setSelectedId(orderId);
    setNotice("");
    go("request");
  };

  const unread = (order: PharmacyOrder) => unreadByOrder[order.id] ?? 0;
  const stepIndex = selected ? { requested: 0, reviewing: 1, ready: 2 }[selected.status as "requested" | "reviewing" | "ready"] ?? 0 : 0;

  return (
    <div className={`ph-grid scr-${screen}`}>
      <section className="app-card ph-list" aria-labelledby="ph-list-title">
        <div className="ph-listhead">
          <h1 id="ph-list-title">Refill requests</h1>
          <span className={`ph-live ph-live--${liveState}`} role="status">
            <i aria-hidden="true" />
            {liveState === "connected" ? "Updates live" : liveState === "offline" ? "Checking every 25 seconds" : "Connecting…"}
          </span>
        </div>
        {notice && <p className="ph-notice" role="status">{notice}</p>}
        {orders.length === 0 && (
          <p className="ph-empty">No open requests. A new one appears here as soon as a patient asks for a refill.</p>
        )}
        {groups.map((group) => {
          const items = orders.filter((order) => order.status === group.status);
          if (!items.length) return null;
          return (
            <div className="ph-group" key={group.status}>
              <h2>{group.title}<span>{items.length}</span></h2>
              <ul className="ph-reqs">
                {items.map((order) => (
                  <li key={order.id}>
                    <button className="ph-req" type="button" aria-pressed={order.id === selected?.id} onClick={() => pick(order.id)}>
                      <b>{patientName(order)}</b>
                      <span className="ph-req__med">{medicineLabel(order)}</span>
                      <span className="ph-req__when">Wants it by {formatDate(order.requested_for)}</span>
                      {unread(order) > 0 && <span className="app-badge app-badge--wide">{newMessages(unread(order))}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <Link className="app-sec ph-past" href="/pharmacy/history">Past requests</Link>
      </section>

      {selected ? (
        <>
          <section className="app-card ph-detail" aria-labelledby="ph-med" key={selected.id}>
            <button className="app-back" type="button" onClick={() => go("list")}><BackIcon />All requests</button>
            <p className="app-label">Refill request</p>
            <h2 className="app-med" id="ph-med">{medicineLabel(selected)}</h2>
            <p className="ph-patient">
              For <b>{patientName(selected)}</b>
              {(selected.medicine?.brand || selected.medicine?.dosage_form) && ` · ${[selected.medicine?.brand, selected.medicine?.dosage_form].filter(Boolean).join(" · ")}`}
            </p>
            <ol className="app-steps" aria-label="Request steps">
              {stepLabels.map((label, index) => {
                const state = index < stepIndex ? "done" : index === stepIndex ? "now" : "later";
                return (
                  <li className={`app-step is-${state}`} key={label} aria-current={state === "now" ? "step" : undefined}>
                    <span className="app-dot" aria-hidden="true">{state === "done" ? "✓" : index + 1}</span>
                    <span className="app-step__text"><b>{label}</b>{state === "done" && <span className="sr-only"> (done)</span>}</span>
                  </li>
                );
              })}
            </ol>
            <dl className="app-facts app-facts--two">
              <div><dt>Wants it by</dt><dd>{formatDate(selected.requested_for)}</dd></div>
              <div><dt>Asked on</dt><dd>{formatDateTime(selected.requested_at)}</dd></div>
              <div className="is-wide"><dt>Patient’s note</dt><dd>{selected.patient_note?.trim() || "No note"}</dd></div>
            </dl>
            <OrderControls
              key={`${selected.id}-${selected.status}`}
              orderId={selected.id}
              status={selected.status}
              availabilityConfirmed={selected.availability_confirmed}
              privatePriceAmount={selected.private_price_amount}
              reviewedAt={selected.reviewed_at}
              readyAt={selected.ready_at}
              referencePrice={selected.medicine?.reference_price_ngn ?? null}
              patientFirst={firstName(selected)}
              onClosed={(message) => {
                setNotice(`${medicineLabel(selected)} for ${patientName(selected)}: ${message || "request closed."}`);
                removeOrder(selected.id);
              }}
            />
            <button className="app-chatbtn" type="button" onClick={() => go("chat")}>
              <ChatIcon />Chat with {firstName(selected)}
              {unread(selected) > 0 && <span className="app-badge app-badge--wide">{newMessages(unread(selected))}</span>}
            </button>
          </section>

          <section className="app-card app-chat ph-chat" aria-labelledby="ph-chat-title">
            <button className="app-back" type="button" onClick={() => go("request")}><BackIcon />Back to the request</button>
            <div className="app-chat__head">
              <span className="app-face app-face--blue" aria-hidden="true">{patientName(selected).charAt(0).toUpperCase()}</span>
              <div>
                <h2 id="ph-chat-title">Chat with {patientName(selected)}</h2>
                <p>About {medicineLabel(selected)}</p>
              </div>
            </div>
            <OrderChat
              key={selected.id}
              orderId={selected.id}
              viewerId={viewerId}
              viewer="pharmacist"
              participantLabel={patientName(selected)}
              writeLabel={`Write to ${firstName(selected)}`}
              messages={messagesByOrder[selected.id] ?? []}
              markRead={phone === false || (phone === true && screen === "chat")}
            />
          </section>
        </>
      ) : (
        <section className="app-card ph-detail ph-detail--empty" aria-labelledby="ph-clear">
          <h2 id="ph-clear">No request to work on</h2>
          <p>When a patient requests a refill, it opens here so you can confirm stock and price, and chat with them.</p>
        </section>
      )}
    </div>
  );
}
