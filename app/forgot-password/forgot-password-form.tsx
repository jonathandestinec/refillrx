"use client";

import { useActionState } from "react";

import { Capsule } from "@/app/components/icons";

import { requestPasswordReset } from "@/app/actions/auth";

export default function ForgotPasswordForm({ initialMessage }: { initialMessage?: string }) {
  const [state, action, pending] = useActionState(requestPasswordReset, initialMessage ? { message: initialMessage } : null);

  if (state?.sent) {
    return (
      <div className="auth-sent" role="status">
        <p className="form-success">
          If an account uses <b>{state.email}</b>, a reset link is on its way. It works once and expires after an hour.
        </p>
        <p className="auth-sent__tip">Open the link in this browser. Nothing in your inbox? Check spam, or send it again.</p>
        <form action={action}>
          <input type="hidden" name="email" value={state.email} />
          <button className="btn-sec" type="submit" disabled={pending}>{pending ? "Sending…" : "Send the link again"}</button>
        </form>
      </div>
    );
  }

  return (
    <form className="auth-form" action={action}>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={state?.field === "email" || undefined} />
      </div>
      {state?.message && <p className="form-error" role="alert">{state.message}</p>}
      <button className="start-cta" disabled={pending} type="submit">
        <span className="start-cta__label">{pending ? "Sending link…" : "Send reset link"}</span>
        <span className="start-cta__arrow"><Capsule /></span>
      </button>
    </form>
  );
}
