import { type NextRequest, NextResponse } from "next/server";

import { hasRecoverySession } from "@/lib/supabase/recovery";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/dashboard";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let nextPath = getSafeNextPath(request.nextUrl.searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error && (await hasRecoverySession(supabase))) {
      return NextResponse.redirect(new URL("/reset-password", request.url));
    }

    if (error) {
      const recovering = nextPath === "/reset-password";
      const errorUrl = new URL(recovering ? "/forgot-password" : "/login", request.url);
      errorUrl.searchParams.set(
        "message",
        recovering
          ? "That reset link has expired or was opened on another device. Request a new one here and open it in this browser."
          : "Your confirmation link could not be verified. Please try again.",
      );
      return NextResponse.redirect(errorUrl);
    }

    // A reset link always lands on the new-password form, even when Supabase
    // fell back to its default redirect and dropped our next path.
    if (await hasRecoverySession(supabase)) nextPath = "/reset-password";
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
