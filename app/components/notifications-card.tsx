import { markNotificationsRead } from "@/app/actions/notifications";
import { formatDate, formatDateTime } from "@/lib/date-format";

import { Mark } from "./brand-mark";

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  status: string | null;
  scheduled_for: string | null;
  sent_at: string | null;
  read_at: string | null;
};

const typeLabels: Record<string, string> = {
  refill_reminder: "Refill reminder",
  order_update: "Order update",
  message: "Message",
  plan_expired: "Plan ended",
};

const icons: Record<string, React.ReactNode> = {
  refill_reminder: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  order_update: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
  message: <path d="M4 5h16v11H9l-5 4z" />,
  plan_expired: <path d="M6 6l12 12M18 6L6 18" />,
};

function deliveryLine(row: NotificationRow) {
  const when = row.sent_at ?? row.scheduled_for;
  if (row.status === "failed") return { text: "Delivery failed", failed: true, when };
  if (row.status === "sent") return { text: when ? `Delivered ${formatDateTime(when)}` : "Delivered", failed: false, when };
  return { text: when ? `Planned for ${formatDate(when)}` : "Scheduled", failed: false, when };
}

/** The notification feed card on the sky background, shared by patient and pharmacy accounts. */
export default function NotificationsCard({ rows, unreadCount, lede, empty }: { rows: NotificationRow[]; unreadCount: number; lede: string; empty: string }) {
  return (
    <main className="account-main notes" id="account-main" tabIndex={-1}>
      <div className="notes__card">
        <div className="notes__head">
          <span className="notes__brand">
            <Mark size={34} tile="var(--lime-pale)" color="var(--ink)" accent="var(--lime)" />
            <span>Notifications</span>
            {unreadCount > 0 && <span className="notes__count">{unreadCount} new</span>}
          </span>
          {unreadCount > 0 && (
            <form action={markNotificationsRead}>
              <button className="notes__read" type="submit">Mark all read</button>
            </form>
          )}
        </div>
        <h1>Your RefillRx updates.</h1>
        <p className="notes__lede">{lede}</p>
        {rows.length ? (
          <ul className="notes__list">
            {rows.map((row) => {
              const delivery = deliveryLine(row);
              const unread = !row.read_at;
              return (
                <li className={`notes__item${unread ? " notes__item--unread" : ""}`} key={row.id}>
                  <span className="notes__icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{icons[row.type] ?? icons.order_update}</svg>
                  </span>
                  <span className="notes__body">
                    <span className="notes__title">
                      <strong>{row.title}</strong>
                      {unread && <span className="notes__new">new</span>}
                    </span>
                    <span className="notes__text">{row.body}</span>
                    <span className={`notes__meta${delivery.failed ? " notes__meta--failed" : ""}`}>
                      {typeLabels[row.type] ?? "Update"} ·{" "}
                      {delivery.when ? <time dateTime={delivery.when}>{delivery.text}</time> : delivery.text}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="notes__empty">{empty}</p>
        )}
      </div>
    </main>
  );
}

export function NotificationsBackdrop() {
  return (
    <svg className="notes-rings" aria-hidden="true" viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="6 9">
        {Array.from({ length: 13 }, (_, index) => <circle cx="720" cy="520" r={200 + index * 90} key={index} />)}
      </g>
    </svg>
  );
}
