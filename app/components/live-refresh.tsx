"use client";

import { useRouter } from "next/navigation";

import { useLiveChannel } from "./use-live-channel";

// Keeps the notifications feed current: every insert or read-receipt for this
// signed-in account refreshes the server-rendered feed without a manual reload.
export default function LiveRefresh({ userId, channelName }: { userId: string; channelName?: string }) {
  const router = useRouter();

  useLiveChannel(
    userId ? channelName ?? `refillrx-live-feed-${userId}` : null,
    (channel) => channel
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh()),
    () => router.refresh(),
  );

  return null;
}
