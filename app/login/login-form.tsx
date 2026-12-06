"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Capsule } from "@/app/components/icons";
import PasswordField from "@/app/components/password-field";

import { signIn } from "@/app/actions/auth";

export default function LoginForm({ initialMessage }: { initialMessage?: string }) {
  const [state, action, pending] = useActionState(signIn, initialMessage ? { message: initialMessage } : null);

  return (
    <form className="auth-form" action={action}>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={state?.field === "email" || undefined} />
      </div>
      <PasswordField id="password" name="password" label="Password" autoComplete="current-password" invalid={state?.field === "password"} />
      <Link className="auth-form__forgot" href="/forgot-password">Forgot your password?</Link>
      {state?.message && <p className="form-error" role="alert">{state.message}</p>}
      <button className="start-cta" disabled={pending} type="submit">
        <span className="start-cta__label">{pending ? "Signing in…" : "Sign in"}</span>
        <span className="start-cta__arrow"><Capsule /></span>
      </button>
    </form>
  );
}
