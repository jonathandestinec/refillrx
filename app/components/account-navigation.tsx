"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import BrandMark from "./brand-mark";
import { Menu } from "./icons";
import { useLiveChannel } from "./use-live-channel";

type AccountRole = "patient" | "pharmacist";

const navigation: Record<AccountRole, Array<{ href: string; label: string; badge?: "notifications" | "messages" }>> = {
  patient: [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/plans/new", label: "New refill plan" },
    { href: "/dashboard/notifications", label: "Notifications", badge: "notifications" },
    { href: "/dashboard/messages", label: "Messages", badge: "messages" },
    { href: "/dashboard#history", label: "Refill history" },
  ],
  pharmacist: [
    { href: "/pharmacy", label: "Queue" },
    { href: "/pharmacy/notifications", label: "Notifications", badge: "notifications" },
    { href: "/pharmacy/messages", label: "Messages", badge: "messages" },
    { href: "/pharmacy#history", label: "Recent outcomes" },
  ],
};

type BadgeKind = "notifications" | "messages";
type NavigationItem = { href: string; label: string; badge?: BadgeKind };

export default function AccountNavigation({
  role,
  userId,
  unreadMessages = 0,
  unreadNotifications = 0,
  tone = "light",
}: {
  role: AccountRole;
  userId: string;
  unreadMessages?: number;
  unreadNotifications?: number;
  /** Matches the page behind the header: paper, black (messages, pharmacy) or the sky gradient. */
  tone?: "light" | "dark" | "glass";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const items: NavigationItem[] = navigation[role];

  // Server render computes each count from policies; refreshing the route
  // payload keeps the header badges exact.
  useLiveChannel(
    userId ? `refillrx-badges-${role}-${userId}` : null,
    (channel) => channel
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `patient_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "refill_order_messages" }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "refill_order_messages" }, () => router.refresh()),
    () => router.refresh(),
  );

  const totalUnread = unreadMessages + unreadNotifications;
  const badgeFor = (item: NavigationItem) => {
    if (!item.badge) return null;
    const count = item.badge === "notifications" ? unreadNotifications : unreadMessages;
    if (count <= 0) return null;
    const noun = item.badge === "messages" ? (count === 1 ? "message" : "messages") : count === 1 ? "notification" : "notifications";
    return <span className="account-bar__badge" aria-label={`${count} unread ${noun}`}>{count}</span>;
  };
  const links = items.map((item) => {
    const itemPath = item.href.split("#")[0];
    const active = !item.href.includes("#") && pathname === itemPath;
    return (
      <Link className="account-bar__link" href={item.href} key={item.href} aria-current={active ? "page" : undefined}>
        {item.label}
        {badgeFor(item)}
      </Link>
    );
  });
  const signOut = (
    <form action="/auth/signout" method="post">
      <button className="account-bar__signout" type="submit">Sign out</button>
    </form>
  );

  return (
    <header className={`account-bar account-bar--${tone}`}>
      <BrandMark href={role === "patient" ? "/dashboard" : "/pharmacy"} tone={tone === "dark" ? "light" : "dark"} />
      <nav className="account-bar__nav" aria-label={role === "patient" ? "Patient account" : "Pharmacy workspace"}>{links}</nav>
      <div className="account-bar__who">
        <span className="account-bar__who-label">{role === "patient" ? "Patient account" : "Pharmacy · Mani, Benin City"}</span>
        {signOut}
      </div>
      <details className="account-bar__menu">
        <summary aria-label={totalUnread > 0 ? `Open menu, ${totalUnread} unread` : "Open menu"}>
          <Menu />
          {totalUnread > 0 && <span className="account-bar__dot" aria-hidden="true" />}
        </summary>
        <div className="account-bar__menu-panel">
          <nav aria-label={role === "patient" ? "Patient account" : "Pharmacy workspace"}>{links}</nav>
          <div className="account-bar__menu-foot">
            <span>{role === "patient" ? "Patient account" : "Pharmacy workspace · Mani, Benin City"}</span>
            {signOut}
          </div>
        </div>
      </details>
    </header>
  );
}
