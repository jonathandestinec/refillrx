import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import LiveRefresh from "@/app/components/live-refresh";
import NotificationsCard, { NotificationsBackdrop } from "@/app/components/notifications-card";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function PharmacyNotificationsPage() {
  await connection();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const pharmacistId = claimsData?.claims?.sub;

  if (!pharmacistId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", pharmacistId).maybeSingle();
  if (profile?.role !== "pharmacist") redirect("/dashboard/notifications");

  const [{ data: notifications }, { data: unreadRows }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, type, title, body, status, scheduled_for, sent_at, read_at")
      .eq("patient_id", pharmacistId)
      .order("scheduled_for", { ascending: false })
      .limit(40),
    supabase.from("notifications").select("id").eq("patient_id", pharmacistId).is("read_at", null),
  ]);

  const { data: openOrders } = await supabase
    .from("refill_orders")
    .select("id")
    .in("status", ["requested", "reviewing", "ready"]);
  const orderIds = (openOrders ?? []).map((order) => order.id);
  const { data: unreadMessageRows } = orderIds.length
    ? await supabase
        .from("refill_order_messages")
        .select("id")
        .in("order_id", orderIds)
        .neq("sender_id", pharmacistId)
        .is("read_at", null)
    : { data: [] as { id: string }[] };

  const unreadCount = unreadRows?.length ?? 0;
  const unreadMessages = unreadMessageRows?.length ?? 0;
  const rows = notifications ?? [];

  return (
    <div className="account account--sky">
      <NotificationsBackdrop />
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="pharmacist" tone="glass" userId={pharmacistId} unreadMessages={unreadMessages} unreadNotifications={unreadCount} />
      <LiveRefresh userId={pharmacistId} channelName="refillrx-pharmacy-notifications" />
      <NotificationsCard
        rows={rows}
        unreadCount={unreadCount}
        lede="Every refill request alert and message notification, as delivered. Browser notifications are faster; this feed keeps the record."
        empty="Nothing yet. An alert lands here the moment a patient requests a refill."
      />
    </div>
  );
}
