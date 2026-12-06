import Image from "next/image";
import Link from "next/link";

import { MONTHLY_PLAN_PAYMENT_LABEL } from "@/lib/payments";

import AppPills from "./components/home/app-pills";
import HomeNav from "./components/home/home-nav";
import HowItWorks from "./components/home/how-it-works";
import InstallCard from "./components/home/install-button";
import { ArrowUpRight, Calendar, Capsule, Download } from "./components/icons";

const monthlyFee = MONTHLY_PLAN_PAYMENT_LABEL.replace("/month", " a month");

const heroPeople = [
  { src: "/photos/people-purple.jpg", alt: "A woman smiling against a purple backdrop", focus: "50% 30%", cls: "hero__card--edge" },
  { src: "/photos/people-blue.jpg", alt: "An older man with a grey beard against a blue backdrop", focus: "50% 30%", cls: "" },
  { src: "/photos/people-yellow.jpg", alt: "A person with curly hair looking at a phone against a yellow backdrop", focus: "50% 35%", cls: "" },
  { src: "/photos/people-pink.jpg", alt: "A man in profile against a pale pink backdrop", focus: "40% 30%", cls: "hero__card--edge" },
];

// Floating circles around the "Refills with Mani" headline. Positions are
// percentages of the stage; photos are faces, the rest plain colour.
const orbs = [
  { left: 3, top: 68, size: 10, color: "#eccd52", blur: 8, opacity: 0.7, d: 8, l: 0, x: 5, y: -12 },
  { left: 53, top: 1, size: 6, color: "#f2a6e6", d: 11, l: -3, x: -6, y: 10 },
  { left: 91, top: 63, size: 6, color: "#eccd52", blur: 6, opacity: 0.7, d: 9, l: -5, x: 8, y: -8 },
  { left: 56, top: 36, size: 10, color: "#f2a6e6", d: 12, l: -2, x: -4, y: -14 },
  { left: 6, top: 16, size: 17, photo: "/photos/people-blue.jpg", focus: "50% 18%", zoom: 1.7, soft: "blur(7px) saturate(.55) brightness(.75)", opacity: 0.85, d: 10, l: -6, x: 6, y: 12 },
  { left: 35, top: 2, size: 15, photo: "/photos/face-rose.jpg", d: 13, l: -1, x: -8, y: -10 },
  { left: 59, top: 9, size: 16, photo: "/photos/face-red.jpg", d: 9.5, l: -4, x: 4, y: 14 },
  { left: 81, top: 18, size: 15, photo: "/photos/people-purple.jpg", focus: "50% 22%", zoom: 1.8, soft: "blur(7px) saturate(.55) brightness(.75)", opacity: 0.85, d: 11.5, l: -7, x: -6, y: -12 },
  { left: 19, top: 57, size: 16, photo: "/photos/people-yellow.jpg", focus: "50% 24%", zoom: 1.7, soft: "blur(3px) saturate(.75) brightness(.88)", d: 10.5, l: -2.5, x: 7, y: 9 },
  { left: 41, top: 66, size: 15, photo: "/photos/face-gold.jpg", d: 12.5, l: -5.5, x: -5, y: -9 },
  { left: 72, top: 58, size: 16, photo: "/photos/people-pink.jpg", focus: "42% 20%", zoom: 1.9, soft: "blur(3px) saturate(.75) brightness(.88)", d: 8.5, l: -3.5, x: 5, y: 11 },
];

const footerLinks = [
  { href: "#how", label: "How it works", cls: "foot-shape--arch", style: { left: 10, top: 30, background: "#d9c6fb", rotate: "-14deg" } },
  { href: "#chat", label: "Chat with Mani", cls: "foot-shape--circle", style: { left: 250, top: 10, background: "#eccd52", rotate: "8deg" } },
  { href: "#install", label: "Get the app", cls: "foot-shape--tall", style: { left: 430, top: 40, background: "#bcd8ee", rotate: "-7deg" } },
  { href: "/sign-up", label: "Start a refill plan", cls: "foot-shape--wide", style: { left: 40, top: 210, background: "#fff", rotate: "9deg" } },
  { href: "#mani", label: "Mani, Benin City", cls: "foot-shape--dome", style: { left: 390, top: 318, background: "#f2a6e6", rotate: "6deg" } },
  { href: "/login", label: "Sign in", cls: "foot-shape--bowl", style: { left: 70, top: 350, background: "#e6e4dc", rotate: "-10deg" } },
];

function StartCta({ light = false, href = "/sign-up", label = "Start a refill plan", icon }: { light?: boolean; href?: string; label?: string; icon?: React.ReactNode }) {
  return (
    <Link className={`start-cta${light ? " start-cta--light" : ""}`} href={href}>
      <span className="start-cta__label">{label}</span>
      <span className="start-cta__arrow">{icon ?? <Capsule />}</span>
    </Link>
  );
}

function Face() {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="28" r="2.2" fill="currentColor" stroke="none" />
      <circle cx="40" cy="28" r="2.2" fill="currentColor" stroke="none" />
      <path d="M20 21c2-2 5-2.6 8-1.6M44 21c-2-2-5-2.6-8-1.6" />
      <path d="M32 30v8h-3" />
      <path d="M23 44c5 4 13 4 18 0" />
    </svg>
  );
}

function Tail() {
  return <svg className="bubble__tail" viewBox="0 0 26 34" aria-hidden="true"><path d="M26 0L0 17l26 17z" fill="currentColor" /></svg>;
}

export default function Home() {
  return (
    <main className="home" id="top">
      <a className="skip-link" href="#how">Skip to content</a>

      <div className="hero">
        <HomeNav />
        <section className="hero__row" aria-labelledby="hero-title">
          {heroPeople.slice(0, 2).map((person) => (
            <div className={`hero__card ${person.cls}`} key={person.src}>
              <Image src={person.src} alt={person.alt} fill priority sizes="(max-width: 760px) 40vw, 268px" style={{ objectPosition: person.focus }} />
            </div>
          ))}
          <div className="hero__copy">
            <h1 id="hero-title">
              Your refills, ready before you{" "}
              <span className="hero__underline">
                run out.
                <svg aria-hidden="true" viewBox="0 0 200 22" preserveAspectRatio="none"><path d="M4 14 C 50 4, 120 4, 196 9 M 30 18 C 80 11, 140 11, 180 14" fill="none" stroke="#e271d0" strokeWidth="5" strokeLinecap="round" /></svg>
              </span>
            </h1>
            <StartCta />
          </div>
          {heroPeople.slice(2).map((person) => (
            <div className={`hero__card ${person.cls}`} key={person.src}>
              <Image src={person.src} alt={person.alt} fill priority sizes="(max-width: 760px) 40vw, 268px" style={{ objectPosition: person.focus }} />
            </div>
          ))}
        </section>
      </div>

      <HowItWorks />

      <section className="mani" id="mani" aria-labelledby="mani-title">
        <div className="mani__top">
          <span className="mani__who"><span className="mani__m" aria-hidden="true">M</span>Mani, Benin City</span>
          <span>Community pharmacy</span>
        </div>
        <div className="mani__stage">
          {orbs.map((orb, index) => (
            <span
              className="mani__orb"
              aria-hidden="true"
              key={index}
              style={{
                left: `${orb.left}%`,
                top: `${orb.top}%`,
                width: `${orb.size}%`,
                background: orb.photo
                  ? `url(${orb.photo}) ${orb.focus ?? "center"} / ${orb.zoom ? `${orb.zoom * 100}%` : "cover"} no-repeat`
                  : orb.color,
                filter: orb.soft ?? (orb.blur ? `blur(${orb.blur}px)` : undefined),
                opacity: orb.opacity,
                ["--d" as string]: `${orb.d}s`,
                ["--l" as string]: `${orb.l}s`,
                ["--x" as string]: `${orb.x}px`,
                ["--y" as string]: `${orb.y}px`,
              }}
            />
          ))}
          <h2 id="mani-title">
            <span>Refills</span>
            <span className="mani__line">
              <svg aria-hidden="true" viewBox="0 0 120 60" fill="none" stroke="#fff" strokeWidth="3"><rect x="4" y="6" width="112" height="48" rx="24" /><path d="M60 6v48M18 30h28M74 30h28" /></svg>
              with Mani
            </span>
          </h2>
        </div>
        <div className="mani__foot">
          <p>Built with Mani, a community pharmacy in Benin City, for people who collect the same medicines every month.</p>
          <StartCta light href="#how" label="See how it works" icon={<ArrowUpRight />} />
        </div>
      </section>

      <section className="chat" id="chat" aria-labelledby="chat-title">
        <svg className="chat__swirl" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M-60 720C180 560 380 780 560 640S720 300 940 330 1180 620 1040 700 760 560 900 380 1260 140 1520 260" fill="none" stroke="#1d1d1d" strokeWidth="86" strokeLinecap="round" />
          <circle cx="1250" cy="760" r="34" fill="#1d1d1d" />
        </svg>
        <div className="chat__head">
          <h2 id="chat-title">Questions about a refill? Ask Mani in the app.</h2>
          <Link className="chat__link" href="/dashboard/messages">Chat with Mani<span><ArrowUpRight size={18} /></span></Link>
        </div>
        <div className="chat__thread" role="group" aria-label="Example conversation">
          <div className="chat__row chat__row--me">
            <div className="chat__face" aria-hidden="true"><Face /></div>
            <p className="bubble"><Tail /><span className="bubble__who">You</span>Can I collect my refill after work today?</p>
          </div>
          <div className="chat__row chat__row--mani">
            <p className="bubble"><Tail /><span className="bubble__who">Mani, Benin City</span>Yes. It’s ready, and we’re open until 7 pm.</p>
            <div className="chat__face chat__face--mark" aria-hidden="true">M</div>
          </div>
        </div>
        <p className="chat__note">Example conversation. Messages go to the pharmacy team at Mani, Benin City.</p>
      </section>

      <section className="install" id="install" aria-labelledby="install-title">
        <div className="install__dark">
          <h2 id="install-title">Keep RefillRx on your home screen.<br /><span>It installs from your browser. No app store needed.</span></h2>
          <InstallCard />
        </div>
        <div className="install__light"><AppPills /></div>
      </section>

      <section className="closing" aria-labelledby="closing-title">
        <Image className="closing__photo" src="/photos/closing-sky.jpg" alt="" fill sizes="100vw" />
        <div className="closing__copy">
          <h2 id="closing-title">Set up your refills once. We’ll remind you every time.</h2>
          <StartCta />
        </div>
        <div className="closing__facts">
          <span><Download size={20} /><span>Installs from<br /><b>your browser</b></span></span>
          <span><Calendar size={20} /><span>The service<br /><b>{monthlyFee}</b></span></span>
        </div>
      </section>

      <footer className="foot" aria-label="RefillRx">
        <div className="foot__grid">
          <div>
            <p className="foot__word">RefillRx</p>
            <div className="foot__meta">
              <span>Refill plans</span>
              <span>Mani, Benin City</span>
              <span>{monthlyFee}</span>
            </div>
          </div>
          <div className="foot__rule" aria-hidden="true" />
          <nav className="foot__cluster" aria-label="Footer">
            {footerLinks.map((link) => (
              <Link
                className={`foot-shape ${link.cls}`}
                href={link.href}
                key={link.label}
                style={{ left: link.style.left, top: link.style.top, background: link.style.background, ["--r" as string]: link.style.rotate }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="foot__base">
          <span>© 2026 RefillRx</span>
          <span>Refills prepared by the pharmacy team at Mani, Benin City.</span>
        </div>
      </footer>
    </main>
  );
}
