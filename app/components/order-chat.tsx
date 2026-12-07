"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import { markOrderMessagesRead, sendOrderMessage, type MessageState } from "@/app/actions/refill-orders";
import { formatDateTime } from "@/lib/date-format";
import { useLiveChannel } from "./use-live-channel";

type OrderMessage = { id: string; sender_id: string; body: string; created_at: string };

/**
 * One refill's private conversation: the other side's messages in blue on the
 * left, the viewer's in pink on the right, and a labelled box to write in.
 */
export default function OrderChat({
  orderId,
  viewerId,
  viewer = "patient",
  participantLabel,
  title,
  subtitle,
  writeLabel,
  messages,
  markRead = true,
}: {
  orderId: string;
  viewerId: string;
  viewer?: "patient" | "pharmacist";
  /** The other side's name, shown under their messages. */
  participantLabel: string;
  /** Optional heading; panels that carry their own heading leave it out. */
  title?: string;
  subtitle?: string;
  /** Visible label of the message box, e.g. "Write to Mani". */
  writeLabel?: string;
  messages: OrderMessage[];
  /** False while the panel is out of view (a phone showing another screen), so unread messages stay unread. */
  markRead?: boolean;
}) {
  const [state, action, pending] = useActionState(sendOrderMessage, null as MessageState);
  const [liveMessages, setLiveMessages] = useState<OrderMessage[]>([]);
  const messageListRef = useRef<HTMLOListElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  const displayedMessages = useMemo(() => {
    const merged = new Map(messages.map((message) => [message.id, message]));
    for (const message of liveMessages) merged.set(message.id, message);
    if (state?.sentMessage) merged.set(state.sentMessage.id, state.sentMessage);
    return [...merged.values()].sort((first, second) => first.created_at.localeCompare(second.created_at));
  }, [messages, liveMessages, state]);

  useEffect(() => {
    if (!markRead) return;
    const formData = new FormData();
    formData.set("order_id", orderId);
    void markOrderMessagesRead(formData);
  }, [orderId, displayedMessages.length, markRead]);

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

  const inputId = `message-${orderId}`;
  const otherFirst = participantLabel.split(/[\s,]+/)[0] || participantLabel;

  return (
    <div className="order-chat">
      {title && (
        <div className="order-chat__heading">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      {displayedMessages.length ? (
        <ol className="order-chat__messages" aria-label="Messages" aria-live="polite" ref={messageListRef}>
          {displayedMessages.map((message) => {
            const mine = message.sender_id === viewerId;
            return (
              <li className={`order-chat__row${mine ? " order-chat__row--mine" : ""}`} key={message.id}>
                <p className="order-chat__bubble">{message.body}</p>
                <span className="order-chat__meta">{mine ? "You" : participantLabel} · <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time></span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="order-chat__empty">
          {viewer === "patient"
            ? "No messages yet. Ask Mani about stock, price or pickup, and the reply will appear here."
            : `No messages yet. Write to ${otherFirst} about stock, price or pickup.`}
        </p>
      )}
      <form className="order-chat__form" action={action}>
        <input type="hidden" name="order_id" value={orderId} />
        <label htmlFor={inputId}>{writeLabel ?? `Write to ${otherFirst}`}</label>
        <div className="order-chat__row-input">
          <textarea id={inputId} name="body" maxLength={1000} rows={1} ref={messageInputRef} required
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button className="order-chat__send" type="submit" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
        </div>
      </form>
      {state?.message && !state.success && <p className="form-error" role="alert">{state.message}</p>}
      {liveState === "offline" && <p className="order-chat__note">Live updates paused. New messages are checked every 25 seconds.</p>}
    </div>
  );
}
