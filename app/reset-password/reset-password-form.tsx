"use client";

import { useActionState } from "react";

import { Capsule } from "@/app/components/icons";
import PasswordField from "@/app/components/password-field";

import { updatePassword } from "@/app/actions/auth";

export default function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);

  return (
    <form className="auth-form" action={action}>
      <PasswordField id="password" name="password" label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters" invalid={state?.field === "password"} />
      <PasswordField id="confirm" name="confirm" label="Type it again" autoComplete="new-password" minLength={8} invalid={state?.field === "confirm"} />
      {state?.message && <p className="form-error" role="alert">{state.message}</p>}
      <button className="start-cta" disabled={pending} type="submit">
        <span className="start-cta__label">{pending ? "Saving…" : "Save new password"}</span>
        <span className="start-cta__arrow"><Capsule /></span>
      </button>
    </form>
  );
}
