import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import BrandMark from "./brand-mark";
import { ArrowLeft } from "./icons";

type AuthShellProps = {
  photo: string;
  photoAlt: string;
  /** object-position for the photo. */
  focus: string;
  /** Colour behind the photo while it loads. */
  tint: string;
  caption: string;
  titleId: string;
  title: string;
  lede: string;
  footer?: ReactNode;
  children: ReactNode;
};

/** A white card split between a captioned photo and the form, shared by every auth screen. */
export default function AuthShell({ photo, photoAlt, focus, tint, caption, titleId, title, lede, footer, children }: AuthShellProps) {
  return (
    <main className="auth">
      <nav className="auth__nav" aria-label="Main">
        <BrandMark />
        <Link className="auth__home" href="/">Back to home<span><ArrowLeft /></span></Link>
      </nav>
      <div className="auth__wrap">
        <div className="auth__photo" style={{ background: tint }}>
          <Image src={photo} alt={photoAlt} fill priority sizes="(max-width: 760px) 100vw, 590px" style={{ objectPosition: focus }} />
          <div className="auth__fade" aria-hidden="true" />
          <div className="auth__caption">
            <p>{caption}</p>
            <p className="auth__by">RefillRx · Refills with Mani, Benin City</p>
          </div>
        </div>
        <section className="auth__form-side" aria-labelledby={titleId}>
          <div className="auth__inner">
            <h1 id={titleId}>{title}</h1>
            <p className="auth__lede">{lede}</p>
            {children}
            {footer && <p className="auth__switch">{footer}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
