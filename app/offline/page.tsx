import Image from "next/image";
import Link from "next/link";

import BrandMark from "../components/brand-mark";
import { ArrowUpRight } from "../components/icons";

export default function OfflinePage() {
  return (
    <main className="offline">
      <Image className="offline__photo" src="/photos/pill-organiser.jpg" alt="Hands resting beside a weekly pill organiser on a wooden table" fill priority unoptimized />
      <div className="offline__brand"><BrandMark tone="light" /></div>
      <div className="offline__frame">
        <div className="offline__window" aria-hidden="true" />
        <section className="offline__panel" aria-labelledby="offline-title">
          <p>RefillRx · Offline mode</p>
          <h1 id="offline-title">You’re offline, but your refill plan is still close.</h1>
          <p className="offline__lede">Reconnect to view live order updates, chat with Mani, or request your next refill.</p>
          <Link className="offline__home" href="/">Return home <ArrowUpRight size={18} /></Link>
        </section>
        <span className="offline__tag" aria-hidden="true">
          <span>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0" /><circle cx="12" cy="19" r="1" fill="currentColor" /><path d="M3 3l18 18" /></svg>
          </span>
        </span>
      </div>
    </main>
  );
}
