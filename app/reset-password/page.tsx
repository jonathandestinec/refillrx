import { connection } from "next/server";
import Link from "next/link";

import AuthShell from "../components/auth-shell";
import { createClient } from "@/lib/supabase/server";

import { Capsule } from "../components/icons";
import ResetPasswordForm from "./reset-password-form";

export const instant = false;

export default async function ResetPasswordPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;
  const signedIn = Boolean(data?.claims?.sub);

  return (
    <AuthShell
      photo="/photos/sign-up-lilac.jpg"
      photoAlt="A woman in a yellow top checking her phone against a lilac wall"
      focus="50% 30%"
      tint="#d9c6fb"
      caption="Register your refill plan once. Mani prepares each refill."
      titleId="reset-title"
      title={signedIn ? "Choose a new password." : "This link has expired."}
      lede={
        signedIn
          ? `You’re resetting the password for ${email ?? "your account"}. You’ll stay signed in afterwards.`
          : "Reset links work once and only in the browser that asked for them. Request a new one to carry on."
      }
      footer={<>Back to <Link href="/login">Sign in</Link></>}
    >
      {signedIn ? (
        <ResetPasswordForm />
      ) : (
        <Link className="start-cta" href="/forgot-password">
          <span className="start-cta__label">Request a new link</span>
          <span className="start-cta__arrow"><Capsule /></span>
        </Link>
      )}
    </AuthShell>
  );
}
