"use client";

import { useState } from "react";

import { Eye, EyeOff } from "./icons";

type PasswordFieldProps = {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  minLength?: number;
  invalid?: boolean;
};

/** A password input with a button that shows or hides what was typed. */
export default function PasswordField({ id, name, label, autoComplete, hint, minLength, invalid }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-field__wrap">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button className="auth-field__eye" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible}>
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {hint && <span className="auth-field__hint" id={`${id}-hint`}>{hint}</span>}
    </div>
  );
}
