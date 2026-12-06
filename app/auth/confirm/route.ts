import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";

import { hasRecoverySession } from "@/lib/supabase/recovery";
import { createClient } from "@/lib/supabase/server";

const allowedTypes: EmailOtpType[] = ["recovery", "signup", "email", "invite", "email_change", "magiclink"];

/**
 * Verifies a link built from Supabase's token hash
 * (`/auth/confirm?token_hash=…&type=recovery`). Unlike the code exchange in
 * /auth/callback, it works when the link is opened on another device, so it
 * is the route to point Supabase's email templates at.
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type && allowedTypes.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : "/dashboard", request.url));
    }
    // A second load of a reset link that already signed the person in.
    if (type === "recovery" && (await hasRecoverySession(supabase))) {
      return NextResponse.redirect(new URL("/reset-password", request.url));
    }
  }

  const errorUrl = new URL(type === "recovery" ? "/forgot-password" : "/login", request.url);
  errorUrl.searchParams.set(
    "message",
    type === "recovery" ? "That reset link has expired. Request a new one here." : "That link has expired. Please sign in.",
  );
  return NextResponse.redirect(errorUrl);
}
