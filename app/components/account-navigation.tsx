"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { useLiveChannel } from "./use-live-channel";

type AccountRole = "patient" | "pharmacist";
type BadgeKind = "notifications" | "messages";
type NavigationItem = { href: string; label: string; short: string; icon: ReactNode; badge?: BadgeKind };

const icon = (d: string) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const icons = {
  home: icon("M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"),
  list: icon("M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"),
  chat: icon("M4 5h16v11H8l-4 4z"),
  bell: icon("M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"),
  plus: icon("M12 5v14M5 12h14"),
  past: icon("M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 7v5l3 2"),
};

const navigation: Record<AccountRole, NavigationItem[]> = {
  patient: [
    { href: "/dashboard", label: "My refills", short: "Home", icon: icons.home },
    { href: "/dashboard/messages", label: "Messages", short: "Chat", icon: icons.chat, badge: "messages" },
    { href: "/dashboard/notifications", label: "Notifications", short: "Alerts", icon: icons.bell, badge: "notifications" },
    { href: "/dashboard/plans/new", label: "Add medicine", short: "Add", icon: icons.plus },
  ],
  pharmacist: [
    { href: "/pharmacy", label: "Requests", short: "Requests", icon: icons.list },
    { href: "/pharmacy/messages", label: "Messages", short: "Chat", icon: icons.chat, badge: "messages" },
    { href: "/pharmacy/notifications", label: "Notifications", short: "Alerts", icon: icons.bell, badge: "notifications" },
    { href: "/pharmacy/history", label: "Past requests", short: "Past", icon: icons.past },
  ],
};

/**
 * The account header: labelled tabs with icons on wide screens; on phones a
 * slim top row (wordmark, sign out) and a labelled tab bar fixed to the bottom.
 */
export default function AccountNavigation({
  role,
  userId,
  unreadMessages = 0,
  unreadNotifications = 0,
}: {
  role: AccountRole;
  userId: string;
  unreadMessages?: number;
  unreadNotifications?: number;
  /** Kept for older callers; every account page now uses the light header. */
  tone?: "light" | "dark" | "glass";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const items = navigation[role];

  // Server render computes each count from policies; refreshing the route
  // payload keeps the badges exact.
  useLiveChannel(
    userId ? `refillrx-badges-${role}-${userId}` : null,
    (channel) => channel
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "refill_order_messages" }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "refill_order_messages" }, () => router.refresh()),
    () => router.refresh(),
  );

  const badgeFor = (item: NavigationItem) => {
    if (!item.badge) return null;
    const count = item.badge === "notifications" ? unreadNotifications : unreadMessages;
    if (count <= 0) return null;
    const noun = item.badge === "messages" ? (count === 1 ? "message" : "messages") : count === 1 ? "notification" : "notifications";
    return <span className="app-badge" aria-label={`${count} unread ${noun}`}>{count}</span>;
  };
  const isActive = (item: NavigationItem) => pathname === item.href;
  const label = role === "patient" ? "Patient account" : "Pharmacy workspace";
  const home = role === "patient" ? "/dashboard" : "/pharmacy";

  return (
    <>
      <header className="app-top">
        <Link className="app-word" href={home}>RefillRx</Link>
        <nav className="app-tabs" aria-label={label}>
          {items.map((item) => (
            <Link className="app-tab" href={item.href} key={item.href} aria-current={isActive(item) ? "page" : undefined}>
              {item.icon}{item.label}{badgeFor(item)}
            </Link>
          ))}
        </nav>
        <div className={`app-who${role === "pharmacist" ? " app-who--named" : ""}`}>
          {role === "pharmacist" && <span className="app-who__name">Mani, Benin City</span>}
          <form action="/auth/signout" method="post">
            <button className="app-out" type="submit">Sign out</button>
          </form>
        </div>
      </header>
      <nav className="app-bar" aria-label={label}>
        {items.map((item) => (
          <Link href={item.href} key={item.href} aria-current={isActive(item) ? "page" : undefined}>
            {item.icon}<span>{item.short}</span>{badgeFor(item)}
          </Link>
        ))}
      </nav>
    </>
  );
}
