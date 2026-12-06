import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import BrandMark from "./brand-mark";

type AuthShellProps = {
  photo: string;
  photoAlt: string;
  /** object-position for desktop and mobile crops. */
  focus: { desktop: string; mobile: string };
  eyebrow: string;
  titleId: string;
  title: string;
  lede: string;
  footer: ReactNode;
  children: ReactNode;
};

/** Full-bleed photo with a glass panel holding the form, shared by sign-in and sign-up. */
export default function AuthShell({ photo, photoAlt, focus, eyebrow, titleId, title, lede, footer, children }: AuthShellProps) {
  return (
    <main
      className="auth"
      style={{ "--focus-desktop": focus.desktop, "--focus-mobile": focus.mobile } as React.CSSProperties}
    >
      <Image className="auth__photo" src={photo} alt={photoAlt} fill priority sizes="100vw" />
      <div className="auth__shade" aria-hidden="true" />
      <nav className="auth__nav" aria-label="Main">
        <BrandMark tone="light" />
        <Link className="auth__home" href="/">Back to home</Link>
      </nav>
      <section className="auth__panel" aria-labelledby={titleId}>
        <p className="auth__eyebrow">{eyebrow}</p>
        <h1 id={titleId}>{title}</h1>
        <p className="auth__lede">{lede}</p>
        <div className="auth__card">{children}</div>
        <p className="auth__switch">{footer}</p>
      </section>
    </main>
  );
}
