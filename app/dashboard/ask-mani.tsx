"use client";

import { useActionState, useEffect, useRef } from "react";

import { Send } from "@/app/components/icons";
import { sendOrderMessage, type MessageState } from "@/app/actions/refill-orders";

const suggestions = ["Is my refill ready?", "Can I collect after work?"];

/** A quick message to Mani about the refill that is currently open. */
export default function AskMani({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(sendOrderMessage, null as MessageState);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.success && input.current) input.current.value = "";
  }, [state]);

  return (
    <section className="ask" aria-labelledby="ask-title">
      <h2 id="ask-title">Message Mani about this refill</h2>
      <div className="ask__chips">
        {suggestions.map((text) => (
          <button
            className="chip ask__chip"
            type="button"
            key={text}
            onClick={() => {
              if (!input.current) return;
              input.current.value = text;
              input.current.focus();
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <form className="ask__form" action={action}>
        <input type="hidden" name="order_id" value={orderId} />
        <label className="sr-only" htmlFor="ask-input">Message to Mani</label>
        <input className="ask__input" id="ask-input" name="body" type="text" maxLength={1000} placeholder="Write a message…" ref={input} required />
        <button className="ask__send" type="submit" disabled={pending} aria-label={pending ? "Sending message" : "Send message"}><Send /></button>
      </form>
      {state?.message && <p className={state.success ? "ask__done" : "form-error"} role="status">{state.success ? "Sent. Mani’s reply will show in Messages." : state.message}</p>}
    </section>
  );
}
