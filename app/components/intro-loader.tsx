"use client";

import { useEffect, useState } from "react";

import { Mark } from "./brand-mark";

const SEEN_KEY = "refillrx-intro-seen";
const DURATION_MS = 5000;
const REDUCED_DURATION_MS = 900;

/**
 * The 5-second film intro. It plays once per browser session (closing the tab
 * or the installed app resets it) and can be skipped with a tap or a key.
 * The inline script hides it before first paint when it has already played,
 * so returning visitors never see a flash of it.
 */
export const introSeenScript = `try{if(sessionStorage.getItem("${SEEN_KEY}"))document.documentElement.dataset.introSeen="true"}catch(e){}`;

export default function IntroLoader() {
  const [phase, setPhase] = useState<"playing" | "leaving" | "gone">("playing");

  useEffect(() => {
    const root = document.documentElement;
    // Already played this session: the stylesheet keeps it hidden.
    if (root.dataset.introSeen === "true") return;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Private mode can refuse storage; the intro then simply plays again next time.
    }
    root.dataset.introPlaying = "true";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setPhase("leaving"), reduced ? REDUCED_DURATION_MS : DURATION_MS);
    const skip = () => setPhase("leaving");
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  useEffect(() => {
    if (phase === "playing") return;
    delete document.documentElement.dataset.introPlaying;
    if (phase === "leaving") {
      const timer = window.setTimeout(() => setPhase("gone"), 450);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: introSeenScript }} />
      <div className={`intro${phase === "leaving" ? " intro--leaving" : ""}`} role="status" aria-label="Loading RefillRx" onClick={() => setPhase("leaving")}>
        <div className="intro__photo" aria-hidden="true" />
        <div className="intro__leak" aria-hidden="true" />
        <div className="intro__shade" aria-hidden="true" />
        <div className="intro__grain" aria-hidden="true" />
        <div className="intro__title">
          <span className="intro__word">RefillRx</span>
          <span className="intro__sub">
            <span className="intro__cross"><Mark size={22} color="#f2f2f2" accent="var(--pink)" /></span>
            <span className="intro__subtext">MANI PHARMACY · BENIN CITY</span>
          </span>
        </div>
        <div className="intro__capsule" aria-hidden="true">
          <span className="intro__seam" />
          <span className="intro__fill" />
        </div>
        <button className="intro__skip" type="button" onClick={() => setPhase("leaving")}>Skip intro</button>
      </div>
    </>
  );
}
