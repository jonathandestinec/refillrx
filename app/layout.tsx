import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Urbanist } from "next/font/google";
import "./styles.css";
import "./styles/home.css";
import "./styles/auth.css";
import "./styles/account.css";

import IntroLoader from "./components/intro-loader";
import PwaRegister from "./components/pwa-register";

const sans = Urbanist({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "RefillRx | Refills with Mani, Benin City",
  description: "Keep recurring medicine refills on track with Mani, Benin City.",
};

export const viewport: Viewport = {
  themeColor: "#111111",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={sans.variable}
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
