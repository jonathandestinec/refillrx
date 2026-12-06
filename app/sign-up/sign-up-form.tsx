"use client";

import { useActionState } from "react";

import { Capsule } from "@/app/components/icons";
import PasswordField from "@/app/components/password-field";

import { signUp, type AuthFormState } from "@/app/actions/auth";

const initialState: AuthFormState = null;

export default function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, initialState);

  return (
    <form className="auth-form" action={action}>
      <div className="auth-field">
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" type="text" autoComplete="name" required aria-invalid={state?.field === "name" || undefined} />
      </div>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={state?.field === "email" || undefined} />
      </div>
      <PasswordField id="password" name="password" label="Password" autoComplete="new-password" minLength={8} hint="At least 8 characters" invalid={state?.field === "password"} />
      {state?.message && <p className="form-error" role="alert">{state.message}</p>}
      <button className="start-cta" disabled={pending} type="submit">
        <span className="start-cta__label">{pending ? "Creating account…" : "Create account"}</span>
        <span className="start-cta__arrow"><Capsule /></span>
      </button>
    </form>
  );
}
