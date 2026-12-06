"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import BrandMark from "../brand-mark";
import { Dots } from "../icons";

const menuLinks = [
  { href: "#how", label: "How it works" },
  { href: "#mani", label: "Mani, Benin City" },
  { href: "#chat", label: "Chat with Mani" },
  { href: "#install", label: "Get the app" },
  { href: "/login", label: "Sign in" },
];

/** Wordmark, a sign-in link and the round Menu button that opens the site menu. */
export default function HomeNav() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onClick = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <nav className="home-nav" aria-label="Main" ref={root}>
      <BrandMark href="#top" />
      <span className="home-nav__space" />
      <Link className="home-nav__signin" href="/login">Sign in</Link>
      <button className="home-nav__menu" type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        <span className="home-nav__dots"><Dots /></span>
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <div className="home-nav__panel" id="site-menu">
          {menuLinks.map((link) => (
            <Link href={link.href} key={link.href} onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
          <Link className="home-nav__cta" href="/sign-up">Start a refill plan</Link>
        </div>
      )}
    </nav>
  );
}
