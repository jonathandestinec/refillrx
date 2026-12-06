"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function decodeBase64Url(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

const subscribeToBrowser = () => () => undefined;
const getBrowserSupport = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
const getServerSupport = () => false;

async function saveSubscription(subscription: PushSubscription) {
  const response = await fetch("/api/notifications/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(result?.message ?? "We could not save the notification subscription.");
  }
}

export default function PushNotificationOptIn({ variant = "patient" }: { variant?: "patient" | "pharmacist" }) {
  const [state, setState] = useState<"checking" | "idle" | "enabling" | "enabled" | "error">("checking");
  const [errorMessage, setErrorMessage] = useState("");
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const supported = useSyncExternalStore(subscribeToBrowser, getBrowserSupport, getServerSupport);
  const vapidPublicKey = publicKey;

  // After a reload, show reminders as on when this browser already has a
  // subscription and permission. Saving it again links it to whoever is
  // signed in now, in case another account used this browser before.
  useEffect(() => {
    if (!supported || !vapidPublicKey) return;
    let cancelled = false;
    (async () => {
      let on = false;
      try {
        if (Notification.permission === "granted") {
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.getSubscription();
          if (subscription) {
            await saveSubscription(subscription);
            on = true;
          }
        }
      } catch {
        on = false;
      }
      if (!cancelled) setState(on ? "enabled" : "idle");
    })();
    return () => {
      cancelled = true;
    };
  }, [supported, vapidPublicKey]);

  if (!supported || !vapidPublicKey) return null;

  async function enableNotifications() {
    setState("enabling");
    setErrorMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setErrorMessage(
          permission === "denied"
            ? "Notifications are blocked for this site. Allow them in your browser settings, then try again."
            : "Notification permission was not granted. You can enable reminders any time.",
        );
        setState("error");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeBase64Url(vapidPublicKey!) });
      await saveSubscription(subscription);
      setState("enabled");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setErrorMessage(
        /permission denied|not allowed/i.test(message)
          ? "Push reminders are unavailable in this browser session. Try a regular browser window or check this site's notification settings."
          : message || "We couldn't enable reminders. Check your connection and try again.",
      );
      setState("error");
    }
  }

  // Nothing to show until we know whether reminders are already on.
  if (state === "checking") return null;

  const pharmacist = variant === "pharmacist";
  return (
    <aside className="opt-in" aria-label={pharmacist ? "Browser alerts" : "Browser reminders"}>
      <span className="opt-in__icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
      </span>
      <p className="opt-in__text">
        {pharmacist
          ? "Get a browser alert when a request lands in the queue or a patient replies."
          : "Get browser reminders 3 days before each refill."}{" "}
        <span>Optional.</span>
      </p>
      {state === "enabled" ? (
        <span className="opt-in__done" role="status">{pharmacist ? "Alerts on" : "Reminders on"}</span>
      ) : (
        <button className="opt-in__button" type="button" onClick={() => void enableNotifications()} disabled={state === "enabling"}>
          {state === "enabling" ? "Turning on…" : "Turn on"}
        </button>
      )}
      {state === "error" && <small className="opt-in__error" role="alert">{errorMessage || "Notifications were not turned on. Check your browser permission and try again."}</small>}
    </aside>
  );
}
