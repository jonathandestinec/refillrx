import webpush from "web-push";

import { createAdminClient } from "@/lib/supabase/admin";

type PushPayload = {
  title: string;
  body: string;
  url: string;
};

type SupabaseClient = ReturnType<typeof createAdminClient>;

/**
 * Push services hold "normal" urgency messages while an Android phone is idle
 * and deliver them when it wakes, so the app looked like it had to be open.
 * Order updates, chat replies and reminders are time-sensitive: send them as
 * high urgency, and drop them if they cannot be delivered within a day.
 */
export const pushOptions = { urgency: "high", TTL: 60 * 60 * 24 } as const;

export async function notifyUser(userId: string, payload: PushPayload) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const admin = createAdminClient();
  const { data: subscriptions, error } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("patient_id", userId);

  if (error) {
    console.error("User push subscription lookup failed", { code: error.code, message: error.message });
    return;
  }

  await Promise.all((subscriptions ?? []).map(async (subscription) => {
    try {
      await webpush.sendNotification(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
        JSON.stringify(payload),
        pushOptions,
      );
    } catch (sendError) {
      const statusCode = sendError && typeof sendError === "object" && "statusCode" in sendError ? sendError.statusCode : null;
      if (statusCode === 404 || statusCode === 410) {
        await admin.from("push_subscriptions").delete().eq("id", subscription.id);
      } else {
        console.error("User push delivery failed", { statusCode, endpoint: subscription.endpoint.slice(0, 48) });
      }
    }
  }));
}

// Mani is one pharmacy that may have several pharmacist accounts; every one of
// them sees the shared queue, so pharmacy-side alerts go to all of them.
export async function getPharmacistIds(excludeUserId?: string) {
  const admin = createAdminClient();
  let query = admin.from("profiles").select("id").eq("role", "pharmacist");
  if (excludeUserId) query = query.neq("id", excludeUserId);
  const { data, error } = await query.returns<{ id: string }[]>();
  if (error) console.error("Pharmacist lookup failed", { code: error.code, message: error.message });
  return (data ?? []).map((row) => row.id);
}

// Records a notification row for activity logging and in-app history. Refill
// reminders are scheduled separately; every status update and chat message is
// logged here as sent.
export async function logNotification(
  admin: SupabaseClient,
  rec: { userId: string; title: string; body: string; type: "refill_reminder" | "order_update" | "message" | "plan_expired"; url: string },
) {
  const { error } = await admin.from("notifications").insert({
    patient_id: rec.userId,
    type: rec.type,
    title: rec.title,
    body: rec.body,
    data: { url: rec.url },
    scheduled_for: new Date().toISOString(),
    sent_at: new Date().toISOString(),
    status: "sent",
  });
  if (error) {
    console.error("Notification logging failed", { code: error.code, message: error.message });
  }
}

type Recipient = { userId: string } | { pharmacist: true; excludeUserId?: string };

/**
 * Sends a push and records the in-app notification for one recipient. It
 * never throws: the order or message that triggered it is already saved, so
 * a missing VAPID key, push outage or admin-client problem must not turn that
 * success into an error for the person who acted.
 */
export async function notifyAndLog(
  recipient: Recipient,
  rec: { title: string; body: string; type: "order_update" | "message"; url: string },
) {
  try {
    const userIds = "userId" in recipient ? [recipient.userId] : await getPharmacistIds(recipient.excludeUserId);
    if (userIds.length === 0) return;
    const admin = createAdminClient();
    await Promise.all(userIds.map(async (userId) => {
      await notifyUser(userId, { title: rec.title, body: rec.body, url: rec.url });
      await logNotification(admin, { userId, ...rec });
    }));
  } catch (error) {
    console.error("Notification side effect failed", { type: rec.type, message: error instanceof Error ? error.message : String(error) });
  }
}
