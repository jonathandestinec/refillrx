import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Urbanist } from "next/font/google";
import "./styles.css";
import "./styles/home.css";
import "./styles/auth.css";
import "./styles/account.css";
import "./styles/app.css";

import PwaRegister from "./components/pwa-register";

const sans = Urbanist({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "RefillRx | Refills with Mani, Benin City",
  description: "Keep recurring medicine refills on track with Mani, Benin City.",
  openGraph: {
    type: "website",
    siteName: "RefillRx",
    title: "RefillRx | Your refills, ready before you run out",
    description: "Keep recurring medicine refills on track with Mani, Benin City.",
    locale: "en_NG",
  },
  twitter: {
    card: "summary_large_image",
    title: "RefillRx | Your refills, ready before you run out",
    description: "Keep recurring medicine refills on track with Mani, Benin City.",
  },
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
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
