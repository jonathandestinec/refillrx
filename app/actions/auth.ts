"use server";

import { redirect } from "next/navigation";

import { getSiteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  message?: string;
  field?: "name" | "email" | "password" | "confirm";
  /** Set when the action succeeded and the form should show a confirmation. */
  sent?: boolean;
  email?: string;
} | null;

function getText(formData: FormData, key: string, trim = true) {
  const value = formData.get(key);
  return typeof value === "string" ? (trim ? value.trim() : value) : "";
}

export async function signIn(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getText(formData, "email").toLowerCase();
  const password = getText(formData, "password", false);

  if (!email) return { field: "email", message: "Enter your email address." };
  if (!password) return { field: "password", message: "Enter your password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { message: "That email and password combination could not be verified." };
  }

  redirect("/dashboard");
}

export async function signUp(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = getText(formData, "name");
  const email = getText(formData, "email").toLowerCase();
  const password = getText(formData, "password", false);

  if (name.length < 2) return { field: "name", message: "Enter your full name." };
  if (!email) return { field: "email", message: "Enter your email address." };
  if (password.length < 8) {
    return { field: "password", message: "Use at least 8 characters for your password." };
  }

  const supabase = await createClient();
  const siteUrl = await getSiteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
    },
  });

  if (error) return { message: "We could not create that account. Please try again." };

  if (!data.session) {
    redirect("/login?message=Check your email to confirm your account.");
  }

  redirect("/dashboard");
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends a password reset link. The answer is the same whether or not an
 * account uses the address, so the form cannot be used to find accounts.
 */
export async function requestPasswordReset(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getText(formData, "email").toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { field: "email", message: "Enter the email address you signed up with." };

  const supabase = await createClient();
  const siteUrl = await getSiteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    const rateLimited = error.status === 429 || /rate limit|security purposes/i.test(error.message);
    return {
      field: "email",
      message: rateLimited
        ? "A reset link was sent a moment ago. Wait a minute, then try again."
        : "We could not send a reset link just now. Please try again.",
    };
  }

  return { sent: true, email };
}

/** Saves a new password for the account signed in through a reset link. */
export async function updatePassword(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = getText(formData, "password", false);
  const confirm = getText(formData, "confirm", false);

  if (password.length < 8) return { field: "password", message: "Use at least 8 characters for your password." };
  if (password !== confirm) return { field: "confirm", message: "The two passwords do not match." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return { message: "Your reset link has expired. Request a new one and open it on this device." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/different from the old password|same_password/i.test(`${error.code ?? ""} ${error.message}`)) {
      return { field: "password", message: "Choose a password you have not used on this account before." };
    }
    if (/weak|pwned|characters/i.test(error.message)) {
      return { field: "password", message: "That password is too easy to guess. Try a longer one." };
    }
    return { message: "We could not save your new password. Request a new reset link and try again." };
  }

  redirect("/dashboard?password=updated");
}
