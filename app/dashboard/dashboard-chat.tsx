"use client";

import OrderChat from "@/app/components/order-chat";

import { ChatBack, useChatVisible } from "./dashboard-screens";

type ChatMessage = { id: string; sender_id: string; body: string; created_at: string };

/** The chat panel beside the refill card: Mani's conversation about the open refill. */
export default function DashboardChat({ orderId, viewerId, medicine, messages }: { orderId: string | null; viewerId: string; medicine: string; messages: ChatMessage[] }) {
  const visible = useChatVisible();
  return (
    <section className="app-card app-chat pa-chat" aria-labelledby="pa-chat-title">
      <ChatBack />
      <div className="app-chat__head">
        <span className="app-face" aria-hidden="true">M</span>
        <div>
          <h2 id="pa-chat-title">Chat with Mani</h2>
          <p>About your {medicine} refill</p>
        </div>
      </div>
      {orderId ? (
        <OrderChat key={orderId} orderId={orderId} viewerId={viewerId} participantLabel="Mani" writeLabel="Write to Mani" messages={messages} markRead={visible} />
      ) : (
        <p className="app-chat__empty">The chat opens when you request this refill. You can then ask Mani about stock, price or pickup, and their replies appear here.</p>
      )}
    </section>
  );
}
