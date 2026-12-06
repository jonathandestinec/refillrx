import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import { ArrowUpRight } from "@/app/components/icons";
import MessagesLayout, { MessagesBackdrop, type ThreadSummary } from "@/app/components/messages-layout";
import OrderChat from "@/app/components/order-chat";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function PatientMessagesPage() {
  await connection();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const patientId = claimsData?.claims?.sub;
  if (!patientId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", patientId).maybeSingle();
  if (profile?.role === "pharmacist") redirect("/pharmacy/messages");

  const { data: orders } = await supabase
    .from("refill_orders")
    .select("id, plan_id, status, medicine_id, requested_at")
    .eq("patient_id", patientId)
    .in("status", ["requested", "reviewing", "ready"])
    .order("requested_at", { ascending: false });

  const activeOrders = orders ?? [];
  const orderIds = activeOrders.map((order) => order.id);
  const medicineIds = [...new Set(activeOrders.map((order) => order.medicine_id))];
  const [{ data: medicines }, { data: messages }] = await Promise.all([
    medicineIds.length
      ? supabase.from("medicines").select("id, name, strength, brand").in("id", medicineIds)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? supabase
          .from("refill_order_messages")
          .select("id, order_id, sender_id, body, created_at, read_at")
          .in("order_id", orderIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const medicineById = new Map((medicines ?? []).map((medicine) => [medicine.id, medicine]));
  const messagesByOrder = new Map<string, Array<{ id: string; sender_id: string; body: string; created_at: string; read_at: string | null }>>();
  for (const message of messages ?? []) {
    const current = messagesByOrder.get(message.order_id) ?? [];
    current.push(message);
    messagesByOrder.set(message.order_id, current);
  }
  const unreadMessages = [...messagesByOrder.values()]
    .flat()
    .filter((message) => message.sender_id !== patientId && !message.read_at).length;
  const { data: unreadNotificationRows } = await supabase
    .from("notifications")
    .select("id")
    .eq("patient_id", patientId)
    .is("read_at", null);
  const unreadNotifications = unreadNotificationRows?.length ?? 0;

  const label = (medicine?: { name: string; strength: string | null } | null) =>
    medicine ? `${medicine.name}${medicine.strength ? ` ${medicine.strength}` : ""}` : "Medicine unavailable";
  const threads: ThreadSummary[] = activeOrders.map((order) => ({
    id: order.id,
    anchor: `conversation-${order.plan_id ?? order.id}`,
    medicine: label(medicineById.get(order.medicine_id)),
    status: order.status,
  }));

  return (
    <div className="account account--dark">
      <MessagesBackdrop />
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="patient" tone="dark" userId={patientId} unreadMessages={unreadMessages} unreadNotifications={unreadNotifications} />
      <MessagesLayout
        eyebrow="Patient messages"
        title="Messages about your active refills."
        lede="Keep availability, private pricing and pickup questions with the refill they belong to."
        threads={threads}
        empty={
          <section className="messages__empty" aria-labelledby="no-conversation">
            <h2 id="no-conversation">No open refill to talk about yet.</h2>
            <p>A conversation with Mani opens when you request a refill. Request one from your overview when you need to ask about availability or pickup.</p>
            <Link className="start-cta start-cta--compact" href="/dashboard">
              <span className="start-cta__label">Go to your overview</span>
              <span className="start-cta__arrow"><ArrowUpRight /></span>
            </Link>
          </section>
        }
      >
        {activeOrders.map((order) => {
          const medicine = medicineById.get(order.medicine_id);
          return (
            <section className="messages__thread" id={`conversation-${order.plan_id ?? order.id}`} aria-label={`Conversation about ${label(medicine)}`} key={order.id}>
              <OrderChat
                orderId={order.id}
                viewerId={patientId}
                participantLabel="Mani, Benin City"
                title={`${label(medicine)} · requested ${formatDate(order.requested_at)}`}
                messages={messagesByOrder.get(order.id) ?? []}
              />
            </section>
          );
        })}
      </MessagesLayout>
    </div>
  );
}
