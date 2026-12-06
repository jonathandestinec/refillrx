import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import MessagesLayout, { MessagesBackdrop, type ThreadSummary } from "@/app/components/messages-layout";
import OrderChat from "@/app/components/order-chat";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function PharmacyMessagesPage() {
  await connection();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const pharmacistId = claimsData?.claims?.sub;
  if (!pharmacistId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", pharmacistId).maybeSingle();
  if (profile?.role !== "pharmacist") redirect("/dashboard/messages");

  const { data: orders } = await supabase
    .from("refill_orders")
    .select("id, patient_id, medicine_id, status, requested_for, requested_at")
    .in("status", ["requested", "reviewing", "ready"])
    .order("requested_at", { ascending: true });

  const patientIds = [...new Set((orders ?? []).map((order) => order.patient_id))];
  const medicineIds = [...new Set((orders ?? []).map((order) => order.medicine_id))];
  const orderIds = (orders ?? []).map((order) => order.id);
  const [{ data: patients }, { data: medicines }, { data: messages }] = await Promise.all([
    patientIds.length ? supabase.from("profiles").select("id, full_name").in("id", patientIds) : Promise.resolve({ data: [] }),
    medicineIds.length ? supabase.from("medicines").select("id, name, brand, strength").in("id", medicineIds) : Promise.resolve({ data: [] }),
    orderIds.length ? supabase.from("refill_order_messages").select("id, order_id, sender_id, body, created_at, read_at").in("order_id", orderIds).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
  ]);
  const patientById = new Map((patients ?? []).map((patient) => [patient.id, patient]));
  const medicineById = new Map((medicines ?? []).map((medicine) => [medicine.id, medicine]));
  const messagesByOrder = new Map<string, Array<{ id: string; sender_id: string; body: string; created_at: string; read_at: string | null }>>();
  for (const message of messages ?? []) {
    const current = messagesByOrder.get(message.order_id) ?? [];
    current.push(message);
    messagesByOrder.set(message.order_id, current);
  }
  const unreadByOrder = new Map<string, number>();
  let unreadMessages = 0;
  for (const [orderId, list] of messagesByOrder) {
    const unread = list.filter((message) => message.sender_id !== pharmacistId && !message.read_at).length;
    unreadByOrder.set(orderId, unread);
    unreadMessages += unread;
  }

  const label = (medicine?: { name: string; strength: string | null } | null) =>
    medicine ? `${medicine.name}${medicine.strength ? ` ${medicine.strength}` : ""}` : "Medicine unavailable";
  const activeOrders = orders ?? [];
  const threads: ThreadSummary[] = activeOrders.map((order) => ({
    id: order.id,
    anchor: `conversation-${order.id}`,
    medicine: label(medicineById.get(order.medicine_id)),
    status: order.status,
    person: patientById.get(order.patient_id)?.full_name ?? "Patient record unavailable",
    unread: unreadByOrder.get(order.id) ?? 0,
  }));

  return (
    <div className="account account--dark">
      <MessagesBackdrop />
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="pharmacist" tone="dark" userId={pharmacistId} unreadMessages={unreadMessages} />
      <MessagesLayout
        eyebrow="Pharmacy messages"
        title="Conversations attached to active refills."
        lede="Reply to availability and pickup questions without losing the order context."
        threads={threads}
        empty={
          <section className="messages__empty" aria-labelledby="no-conversation">
            <h2 id="no-conversation">No open requests to talk about.</h2>
            <p>A patient conversation opens here when a refill request arrives in the queue.</p>
          </section>
        }
      >
        {activeOrders.map((order) => {
          const patient = patientById.get(order.patient_id);
          const medicine = medicineById.get(order.medicine_id);
          return (
            <section className="messages__thread" id={`conversation-${order.id}`} aria-label={`Conversation with ${patient?.full_name ?? "patient"} about ${label(medicine)}`} key={order.id}>
              <OrderChat
                orderId={order.id}
                viewerId={pharmacistId}
                viewer="pharmacist"
                participantLabel={patient?.full_name ?? "Patient"}
                title={`${patient?.full_name ?? "Patient"} · ${label(medicine)}`}
                messages={messagesByOrder.get(order.id) ?? []}
              />
            </section>
          );
        })}
      </MessagesLayout>
    </div>
  );
}
