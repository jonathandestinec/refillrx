"use client";

import { useEffect, useState } from "react";

import { ArrowRight } from "../icons";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * Uses the browser's own install prompt where it offers one (Chrome, Edge,
 * Android). Elsewhere (Safari, iOS) it explains the manual step instead.
 */
export default function InstallButton() {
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
      <button className="install__button" type="button" onClick={() => void install()} disabled={state === "installed"}>
        {state === "installed" ? "Added to home screen" : "Add to home screen"} <ArrowRight />
      </button>
      {state === "manual" && (
        <p className="install__manual" role="status">
          In your browser’s menu, choose <b>Add to Home Screen</b> (on iPhone, tap Share first).
        </p>
      )}
    </>
  );
}
