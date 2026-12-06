import type { ReactNode } from "react";

import StageBar from "./stage-bar";

export type ThreadSummary = {
  id: string;
  anchor: string;
  medicine: string;
  status: string;
  /** Patient name on the pharmacy side; omitted for the patient. */
  person?: string;
  unread?: number;
};

const statusLabel = (status: string) => (status === "ready" ? "Ready for pickup" : status === "reviewing" ? "In review" : "Requested");

/** Black messages page: intro and one card per active refill on the left, the conversations on the right. */
export default function MessagesLayout({
  eyebrow,
  title,
  lede,
  threads,
  empty,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  threads: ThreadSummary[];
  empty: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="account-main messages" id="account-main" tabIndex={-1}>
      <div className="messages__aside">
        <div className="account-intro">
          <p className="account-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="account-lede">{lede}</p>
        </div>
        {threads.length > 0 && (
          <ul className="thread-cards" aria-label="Active refills">
            {threads.map((thread) => (
              <li key={thread.id}>
                <a className="thread-card" href={`#${thread.anchor}`}>
                  <span className="thread-card__top">
                    <small>{thread.person ?? "Active refill"}</small>
                    <span className="thread-card__pills">
                      {(thread.unread ?? 0) > 0 && <span className="thread-card__new">{thread.unread} new</span>}
                      <span className={`pill ${thread.status === "ready" ? "pill--lime" : "pill--outline"}`}>{statusLabel(thread.status)}</span>
                    </span>
                  </span>
                  <strong>{thread.medicine}</strong>
                  <StageBar status={thread.status} compact />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="messages__threads">{threads.length ? children : empty}</div>
    </main>
  );
}

export function MessagesBackdrop() {
  return (
    <svg className="messages-swirl" aria-hidden="true" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid slice">
      <path d="M360 900C160 780 210 470 450 390s470 40 500 210-190 230-380 140S360 380 580 130" fill="none" stroke="#171717" strokeWidth="70" strokeLinecap="round" />
      <circle cx="640" cy="90" r="52" fill="#171717" />
    </svg>
  );
}
