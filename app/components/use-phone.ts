"use client";

import { useSyncExternalStore } from "react";

const query = "(max-width: 760px)";

const subscribe = (onChange: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};

/**
 * True on phone-width screens, where account pages show one panel at a time.
 * Null during the server render and hydration, when the width is not known.
 */
export function usePhone(): boolean | null {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => null);
}
