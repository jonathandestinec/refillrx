import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Caveat, Inter_Tight, Space_Mono, Workbench } from "next/font/google";
import "./styles.css";
import "./styles/home.css";
import "./styles/auth.css";
import "./styles/account.css";

import IntroLoader from "./components/intro-loader";
import PwaRegister from "./components/pwa-register";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono", display: "swap" });
const display = Workbench({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const hand = Caveat({ subsets: ["latin"], weight: "500", variable: "--font-hand", display: "swap" });

export const metadata: Metadata = {
  title: "RefillRx | Refills with Mani, Benin City",
  description: "Keep recurring medicine refills on track with Mani, Benin City.",
};

export const viewport: Viewport = {
  themeColor: "#0d0d0c",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} ${display.variable} ${hand.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <IntroLoader />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
