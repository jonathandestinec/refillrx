import Image from "next/image";
import Link from "next/link";

import { MONTHLY_PLAN_PAYMENT_LABEL } from "@/lib/payments";

import BrandMark, { Mark } from "./components/brand-mark";
import HowItWorks from "./components/home/how-it-works";
import { ArrowRight, ArrowUpRight, Check, Menu } from "./components/home/icons";
import InstallButton from "./components/home/install-button";

const heroPoints = [
  "A reminder 3 days before each refill",
  "Request your refill from your phone",
  "A message from Mani when it is ready",
];

const navLinks = [
  { href: "#how", label: "How it works" },
  { href: "#mani", label: "Mani, Benin City" },
  { href: "#install", label: "Get the app" },
  { href: "/login", label: "Sign in" },
];

const formFields = [
  "The medicine (from Mani’s list)",
  "How often: 28, 30, 60 or 90 days",
  "Your next refill date",
  "Anything Mani should know",
];

const visibleItems = ["Each medicine and its dose", "When each refill is due", "Where each request has got to", "Your messages with Mani"];

function StartCta({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`start-cta${compact ? " start-cta--compact" : ""}`} href="/sign-up">
      <span className="start-cta__label">Start a refill plan</span>
      <span className="start-cta__arrow"><ArrowUpRight /></span>
    </Link>
  );
}

function Face({ variant }: { variant: 1 | 2 }) {
  return variant === 1 ? (
    <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="44" r="38" fill="#f3efe6" /><path d="M10 30c8-16 40-22 60-8" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /><circle cx="36" cy="44" r="2.6" fill="#111" /><circle cx="52" cy="42" r="2.6" fill="#111" /><path d="M40 56c4 3 9 2 12-2" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /></svg>
  ) : (
    <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="46" r="36" fill="#f3efe6" /><path d="M14 40c-6-26 30-40 50-22 10 10 14 22 4 30" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /><circle cx="34" cy="44" r="2.6" fill="#111" /><circle cx="50" cy="44" r="2.6" fill="#111" /><path d="M36 56c5 4 11 4 15-1" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /></svg>
  );
}

export default function Home() {
  return (
    <main className="home">
      <a className="skip-link" href="#how">Skip to content</a>

      <section className="hero" id="top" aria-label="Introduction">
        <Image className="hero__photo hero__photo--wide" src="/photos/hero.jpg" alt="A woman sitting on a sofa in a warmly lit living room, holding her phone" fill priority sizes="100vw" />
        <Image className="hero__photo hero__photo--tall" src="/photos/hero-mobile.jpg" alt="" fill priority sizes="100vw" />
        <div className="hero__shade" aria-hidden="true" />
        <nav className="hero__nav" aria-label="Main">
          <BrandMark href="#top" tone="light" />
          <div className="hero__links">
            {navLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}
          </div>
          <div className="hero__nav-cta"><StartCta compact /></div>
          <details className="hero__menu">
            <summary aria-label="Open menu"><Menu /></summary>
            <div className="hero__menu-panel">
              {navLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}
              <Link className="hero__menu-cta" href="/sign-up">Start a refill plan</Link>
            </div>
          </details>
        </nav>
        <div className="hero__panel">
          <h1>Your refills, ready when you are.</h1>
          <div className="hero__panel-bottom">
            <ul className="hero__points">
              {heroPoints.map((point) => (
                <li key={point}><span className="tick"><Check /></span>{point}</li>
              ))}
            </ul>
            <StartCta />
            <p className="hero__with">With Mani pharmacy, Benin City</p>
          </div>
        </div>
      </section>

      <section className="statement" aria-label="See it coming">
        <Image className="statement__photo" src="/photos/pill-organiser.jpg" alt="Hands resting beside a weekly pill organiser on a wooden table" fill sizes="100vw" />
        <div className="statement__shade" aria-hidden="true" />
        <div className="statement__frame">
          <div className="statement__window" aria-hidden="true" />
          <div className="statement__card">
            <div className="statement__brand"><Mark size={40} color="#fff" tile="var(--ink)" /><span>RefillRx</span></div>
            <p>See your next refill<br /><b>before it runs out.</b></p>
          </div>
          <Link className="statement__tab" href="/sign-up" aria-label="Start a refill plan"><span><ArrowUpRight size={30} /></span></Link>
        </div>
        <ul className="statement__list">
          <li>Refill reminders</li><li>Pickup updates</li><li>Requests from your phone</li><li>Chat with Mani</li>
        </ul>
      </section>

      <HowItWorks />

      <section className="talk" aria-labelledby="talk-title">
        <svg className="talk__swirl" aria-hidden="true" viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMid slice"><path d="M520 1000C300 860 360 520 620 430s520 40 560 230-210 260-420 160S500 420 740 150" fill="none" stroke="#1b1b1b" strokeWidth="80" strokeLinecap="round" /><circle cx="800" cy="110" r="60" fill="#1b1b1b" /></svg>
        <div className="talk__heading">
          <p>Questions about a refill?</p>
          <h2 id="talk-title">Ask Mani in the app.</h2>
        </div>
        <div className="talk__bubbles">
          <div className="bubble bubble--coral"><span className="bubble__face"><Face variant={1} /></span><span>Can I collect my refill after work today?</span></div>
          <div className="bubble bubble--teal"><span className="bubble__face"><Face variant={2} /></span><span>Yes. It’s ready, and we’re open until 7 pm.</span></div>
        </div>
        <p className="talk__note">Every message stays with the refill it is about. Example conversation.</p>
      </section>

      <section className="start" id="start" aria-labelledby="start-title">
        <Image className="start__photo" src="/photos/canopy.jpg" alt="Looking up into green tree branches" fill sizes="100vw" />
        <div className="start__card-wrap">
          <span className="start__tab">Step #1</span>
          <div className="start__card">
            <h2 id="start-title">Before you start.</h2>
            <p className="start__first"><mark>KEEP YOUR PRESCRIPTION NEARBY.</mark></p>
            <p className="start__lead">For each medicine, you add:</p>
            <ul>{formFields.map((field) => <li key={field}>{field}</li>)}</ul>
            <p className="start__private"><span aria-hidden="true">▶</span><mark>MANI CONFIRMS AVAILABILITY AND MEDICINE PRICES PRIVATELY.</mark></p>
            <p className="start__price">The service is {MONTHLY_PLAN_PAYMENT_LABEL.replace("/month", " a month")}.</p>
            <div className="start__foot"><span className="start__hand">Save the routine once</span><span className="start__brand"><Mark size={26} color="#fff" tile="var(--ink)" />RefillRx</span></div>
          </div>
        </div>
      </section>

      <section className="ticket-section" aria-labelledby="ticket-title">
        <div className="ticket">
          <div className="ticket__left">
            <div className="ticket__chips">
              <span className="ticket__round" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M9 5l7 7-7 7" /></svg></span>
              <span className="ticket__brand"><Mark size={34} color="#fff" tile="var(--violet)" />RefillRx</span>
            </div>
            <h2 id="ticket-title">All your refills, one routine.</h2>
          </div>
          <div className="ticket__right">
            <div className="ticket__pills" aria-hidden="true">
              <div><Image src="/photos/teal-organiser.jpg" alt="" fill sizes="420px" /></div>
              <div><Image src="/photos/teal-organiser.jpg" alt="" fill sizes="420px" /></div>
            </div>
            <svg className="ticket__squiggle" aria-hidden="true" width="150" height="110" viewBox="0 0 150 110"><path d="M8 80c20-60 40-60 40-20s-30 40-20 0 50-50 50 0-20 30 10 10 30-50 50-30" fill="none" stroke="var(--lime)" strokeWidth="7" strokeLinecap="round" /></svg>
            <div className="ticket__copy">
              <p>Every medicine keeps its own cycle.</p>
              <div>
                <span className="ticket__label">What you can see</span>
                <ul>{visibleItems.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
          </div>
        </div>
        <div className="ticket-section__foot">
          <span>One plan for each medicine you collect from Mani.</span>
          <Link className="shadow-button" href="/sign-up">Start a refill plan <ArrowRight /></Link>
        </div>
      </section>

      <section className="community" id="mani" aria-labelledby="mani-title">
        <h2 id="mani-title">Refills with <span className="community__pill">Mani <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 8l9 4-4 1-1 4z" /><path d="M5 3v3M3 5h3M11 2v2M2 11h2" /></svg></span></h2>
        <div className="community__photo">
          <Image src="/photos/friends.jpg" alt="Two women laughing together in a park" fill sizes="(max-width: 900px) 100vw, 1100px" />
          <svg className="community__flower" aria-hidden="true" viewBox="0 0 100 100"><path fill="#ff4fd8" d="M50 4c8 0 10 14 18 12s12-12 18-6-2 16 4 22 10 6 8 14-14 6-14 14 10 14 4 20-16-2-22 4-4 14-14 14-8-14-16-14-10 12-18 8 2-16-4-22-16-4-16-12 14-8 12-16-12-12-6-18 16 2 22-4S42 4 50 4z" /></svg>
        </div>
        <p className="community__copy">Built with Mani, a community pharmacy in Benin City, for people who collect the same medicines every month.</p>
        <Link className="community__link" href="#how">How it works <span><ArrowRight /></span></Link>
        <svg className="community__hill" aria-hidden="true" viewBox="0 0 520 200"><path fill="#5a54f0" d="M0 200V120C40 30 170 20 230 120 260 40 400 10 470 110 500 150 520 200 520 200z" /></svg>
      </section>

      <section className="install" id="install" aria-labelledby="install-title">
        <p className="install__intro"><span id="install-title">Keep RefillRx on your home screen.</span><br /><span>It installs from your browser. No app store needed.</span></p>
        <div className="install__stack">
          <div className="install__card install__card--back" aria-hidden="true" />
          <div className="install__card install__card--mid" aria-hidden="true" />
          <div className="install__card install__card--front">
            <Mark className="install__icon" size={128} color="#fff" tile="var(--ink)" />
            <div className="install__text">
              <b>RefillRx</b>
              <span>Refills with Mani, Benin City</span>
              <InstallButton />
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer__photo" aria-hidden="true" />
        <div className="footer__shade" aria-hidden="true" />
        <div className="footer__word">
          <span>RefillRx</span>
          <span className="footer__city">BENIN CITY</span>
        </div>
        <div className="footer__bar">
          <nav aria-label="Footer">
            <Link href="#how">How it works</Link>
            <Link href="#install">Get the app</Link>
            <Link href="/login">Sign in</Link>
            <Link className="footer__start" href="/sign-up">Start a refill plan</Link>
          </nav>
          <span>© 2026 RefillRx</span>
        </div>
      </footer>
    </main>
  );
}
