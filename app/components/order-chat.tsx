"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import Face from "./face";
import { markOrderMessagesRead, sendOrderMessage, type MessageState } from "@/app/actions/refill-orders";
import { formatDateTime } from "@/lib/date-format";
import { useLiveChannel } from "./use-live-channel";

type OrderMessage = { id: string; sender_id: string; body: string; created_at: string };

export default function OrderChat({
  orderId,
  viewerId,
  viewer = "patient",
  participantLabel,
  title = "Message about this refill",
  messages,
}: {
  orderId: string;
  viewerId: string;
  viewer?: "patient" | "pharmacist";
  participantLabel: string;
  title?: string;
  messages: OrderMessage[];
}) {
  const [state, action, pending] = useActionState(sendOrderMessage, null as MessageState);
  const [liveMessages, setLiveMessages] = useState<OrderMessage[]>([]);
  const messageListRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  const displayedMessages = useMemo(() => {
    const merged = new Map(messages.map((message) => [message.id, message]));
    for (const message of liveMessages) merged.set(message.id, message);
    if (state?.sentMessage) merged.set(state.sentMessage.id, state.sentMessage);
    return [...merged.values()].sort((first, second) => first.created_at.localeCompare(second.created_at));
  }, [messages, liveMessages, state]);

  useEffect(() => {
    const formData = new FormData();
    formData.set("order_id", orderId);
    void markOrderMessagesRead(formData);
  }, [orderId, displayedMessages.length]);

  useEffect(() => {
    const messageList = messageListRef.current;
    if (messageList) messageList.scrollTop = messageList.scrollHeight;
  }, [displayedMessages.length]);

  const addMessages = (incoming: OrderMessage[]) =>
    setLiveMessages((current) => {
      const known = new Set(current.map((item) => item.id));
      const fresh = incoming.filter((item) => !known.has(item.id));
      return fresh.length ? [...current, ...fresh] : current;
    });

  const liveState = useLiveChannel(
    `refillrx-chat-${orderId}`,
    (channel) => channel.on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "refill_order_messages", filter: `order_id=eq.${orderId}` },
      (payload) => {
        const message = payload.new as OrderMessage & { order_id?: string };
        if (message.order_id === orderId) addMessages([message]);
      },
    ),
    async (supabase) => {
      const { data } = await supabase
        .from("refill_order_messages")
        .select("id, sender_id, body, created_at")
        .eq("order_id", orderId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (data) addMessages(data as OrderMessage[]);
    },
  );

  useEffect(() => {
    if (!state?.success) return;
    if (messageInputRef.current) messageInputRef.current.value = "";
  }, [orderId, state]);

  // Coral is always the viewer, teal the other side; the faces stay with the
  // person (1 the patient, 2 Mani) whichever side is reading.
  const faceFor = (mine: boolean) => ((viewer === "patient") === mine ? 1 : 2);

  return (
    <section className="order-chat" aria-labelledby={`chat-${orderId}`}>
      <div className="order-chat__heading">
        <h3 id={`chat-${orderId}`}>{title}</h3>
        <span aria-live="polite">{liveState === "connected" ? "Private · live" : liveState === "offline" ? "Private · checking for new messages" : "Private · connecting"}</span>
      </div>
      {displayedMessages.length ? (
        <div className="order-chat__messages" aria-live="polite" ref={messageListRef}>
          {displayedMessages.map((message) => {
            const mine = message.sender_id === viewerId;
            return (
              <div className={`order-chat__row${mine ? " order-chat__row--mine" : ""}`} key={message.id}>
                <p className="order-chat__bubble">
                  <span className="order-chat__face"><Face variant={faceFor(mine)} size={44} /></span>
                  <span>{message.body}</span>
                </p>
                <span className="order-chat__meta">{mine ? "You" : participantLabel} · <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time></span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="order-chat__empty">{viewer === "patient" ? "No messages yet. Ask Mani about availability or pickup here." : "No messages yet. Write to the patient about availability or pickup here."}</p>
      )}
      <form className="order-chat__form" action={action}>
        <input type="hidden" name="order_id" value={orderId} />
        <label className="sr-only" htmlFor={`message-${orderId}`}>Message</label>
        <textarea id={`message-${orderId}`} name="body" maxLength={1000} placeholder="Write a message about this refill" rows={1} ref={messageInputRef} required />
        <button className="order-chat__send" type="submit" disabled={pending} aria-label={pending ? "Sending message" : "Send message"}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-3-7z" /></svg>
        </button>
      </form>
      {state?.message && <p className={state.success ? "order-chat__feedback" : "form-error"} role="status">{state.message}</p>}
    </section>
  );
}
