import { headers } from "next/headers";

function hostOf(value: string | undefined) {
  if (!value) return null;
  try {
    return new URL(value.includes("://") ? value : `https://${value}`).host;
  } catch {
    return null;
  }
}

/**
 * The origin that email links should point back to. The request's own host is
 * used when it is one this deployment is known to serve (the configured site
 * URL or Vercel's own deployment URLs), so a preview deployment sends links to
 * itself. Any other host falls back to NEXT_PUBLIC_SITE_URL.
 */
export async function getSiteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const trusted = new Set(
    [
      hostOf(process.env.NEXT_PUBLIC_SITE_URL),
      hostOf(process.env.VERCEL_URL),
      hostOf(process.env.VERCEL_BRANCH_URL),
      hostOf(process.env.VERCEL_PROJECT_PRODUCTION_URL),
      process.env.NODE_ENV === "production" ? null : "localhost:3000",
    ].filter(Boolean),
  );

  if (host && trusted.has(host)) {
    const proto = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return configured.replace(/\/$/, "");
}
