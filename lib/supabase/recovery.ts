import type { createClient } from "@/lib/supabase/server";

type AuthMethod = { method?: string };

/** True when the session was opened by a password reset link. */
export function isRecovery(amr: unknown) {
  return Array.isArray(amr) && amr.some((entry: AuthMethod | string) => (typeof entry === "string" ? entry : entry?.method) === "recovery");
}

/**
 * On Android, a reset link opened from a mail app loads twice: once in the
 * mail app's browser and once in the installed RefillRx app, which shares
 * Chrome's cookies. The first load signs the person in; the second finds the
 * link already used. Treat that second load as a success when the session
 * the first one created came from a reset link.
 */
export async function hasRecoverySession(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  return isRecovery(data?.claims?.amr);
}
