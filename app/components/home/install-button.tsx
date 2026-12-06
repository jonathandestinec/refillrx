"use client";

import { useEffect, useState } from "react";

import { Capsule, Download } from "../icons";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * Uses the browser's own install prompt where it offers one (Chrome, Edge,
 * Android). Elsewhere (Safari, iOS) it explains the manual step instead.
 */
export default function InstallCard() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [state, setState] = useState<"idle" | "installed" | "manual">("idle");

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setState("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) {
      setState("manual");
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setState("installed");
  }

  return (
    <>
      <div className="install__card">
        <span className="install__icon"><Capsule size={30} /></span>
        <span className="install__text"><b>RefillRx</b><span>Refills with Mani, Benin City</span></span>
        <button
        className="install__button"
        type="button"
        onClick={() => void install()}
        disabled={state === "installed"}
        aria-label={state === "installed" ? "Added to Home Screen" : "Add to Home Screen"}
      >
          <Download />
        </button>
      </div>
      <p className="install__hint" role="status">
        {state === "installed"
          ? "RefillRx is on your home screen."
          : state === "manual"
            ? "In your browser’s menu, choose Add to Home Screen."
            : "On iPhone: Share, then Add to Home Screen."}
      </p>
    </>
  );
}
