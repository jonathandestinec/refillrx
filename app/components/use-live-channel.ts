"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

export type LiveState = "connecting" | "connected" | "offline";

const POLL_WHILE_OFFLINE_MS = 25_000;

/**
 * Subscribes to Supabase Realtime with a database resync as the backup.
 *
 * - The channel joins only after the signed-in user's token is handed to the
 *   realtime client. Joining first registers the subscription as anonymous,
 *   and row-level security then filters out every change.
 * - `resync` reads the current rows directly. It runs when the tab becomes
 *   visible again, after the socket recovers from an outage, and every 25 s
 *   while the socket is down, so the page stays correct without realtime.
 */
export function useLiveChannel(
  name: string | null,
  configure: (channel: RealtimeChannel, supabase: SupabaseClient) => RealtimeChannel,
  resync: (supabase: SupabaseClient) => void | Promise<void>,
): LiveState {
  const [state, setState] = useState<LiveState>("connecting");
  // The latest callbacks, so a re-render never forces a resubscribe.
  const configureRef = useRef(configure);
  const resyncRef = useRef(resync);
  useEffect(() => {
    configureRef.current = configure;
    resyncRef.current = resync;
  });

  useEffect(() => {
    if (!name) return;
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let pollTimer: number | null = null;
    let cancelled = false;
    let wasOffline = false;

    const runResync = () => {
      if (cancelled) return;
      Promise.resolve(resyncRef.current(supabase)).catch((error) => {
        console.error("Live resync failed", error);
      });
    };
    const startPolling = () => {
      if (pollTimer === null) pollTimer = window.setInterval(runResync, POLL_WHILE_OFFLINE_MS);
    };
    const stopPolling = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      pollTimer = null;
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") runResync();
    };

    (async () => {
      try {
        await supabase.realtime.setAuth();
      } catch (error) {
        console.error("Realtime auth failed", error);
      }
      if (cancelled) return;
      channel = configureRef.current(supabase.channel(name), supabase).subscribe((status) => {
        if (cancelled) return;
        if (status === "SUBSCRIBED") {
          setState("connected");
          stopPolling();
          // Changes made while the socket was down were never delivered.
          if (wasOffline) runResync();
          wasOffline = false;
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setState("offline");
          wasOffline = true;
          startPolling();
        }
      });
    })();

    window.addEventListener("focus", runResync);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      stopPolling();
      window.removeEventListener("focus", runResync);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [name]);

  return state;
}

/** True when `incoming` is strictly older than `current`; mixed timestamp formats are compared as instants. */
export function isOlder(incoming?: string | null, current?: string | null) {
  if (!incoming || !current) return false;
  const a = Date.parse(incoming);
  const b = Date.parse(current);
  return Number.isFinite(a) && Number.isFinite(b) && a < b;
}
