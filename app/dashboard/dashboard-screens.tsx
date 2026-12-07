"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { usePhone } from "@/app/components/use-phone";

type Screen = "home" | "chat";
const ScreenContext = createContext<{ screen: Screen; phone: boolean | null; openChat: () => void; closeChat: () => void }>({
  screen: "home",
  phone: null,
  openChat: () => undefined,
  closeChat: () => undefined,
});

export const useDashboardScreen = () => useContext(ScreenContext);

/**
 * Lays the dashboard out as the refill column and the chat panel side by side;
 * on phones they are two screens, switched by "Chat with Mani" and "Back".
 */
export default function DashboardScreens({ home, chat }: { home: ReactNode; chat: ReactNode }) {
  const [screen, setScreen] = useState<Screen>("home");
  const phone = usePhone();
  const go = (next: Screen) => {
    setScreen(next);
    if (phone) window.scrollTo({ top: 0 });
  };

  return (
    <ScreenContext.Provider value={{ screen, phone, openChat: () => go("chat"), closeChat: () => go("home") }}>
      <div className={`pa-grid scr-${screen}${chat ? "" : " pa-grid--solo"}`}>
        <div className="pa-col pa-home">{home}</div>
        {chat}
      </div>
    </ScreenContext.Provider>
  );
}

/** The back button and live-read switch for the chat panel. */
export function ChatBack() {
  const { closeChat } = useDashboardScreen();
  return (
    <button className="app-back" type="button" onClick={closeChat}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      Back to my refill
    </button>
  );
}

/** Marks messages read only while the chat is actually on screen. */
export function useChatVisible() {
  const { screen, phone } = useDashboardScreen();
  return phone === false || (phone === true && screen === "chat");
}
