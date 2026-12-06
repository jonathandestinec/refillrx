"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const steps = [
  {
    key: "plan",
    label: "Plan",
    title: "Add each medicine once.",
    photo: "/photos/step-plan.jpg",
    alt: "Tablets spilling from an open medicine bottle on a yellow table",
    focus: "40% 40%",
    small: "Every 30 days · next refill Thu 10 Dec",
    big: "Amlodipine 5 mg",
    icon: <path d="M4 7h16M4 12h10M4 17h7M17 14v6M14 17h6" />,
  },
  {
    key: "remind",
    label: "Remind",
    title: "Hear from us 3 days before.",
    photo: "/photos/step-remind.jpg",
    alt: "A hand holding a blister pack of tablets beside a weekly pill organiser",
    focus: "50% 30%",
    small: "RefillRx · Mon 7 Dec",
    big: "Amlodipine is due in 3 days",
    icon: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" />,
  },
  {
    key: "request",
    label: "Request",
    title: "Ask for a refill in one tap.",
    photo: "/photos/step-request.jpg",
    alt: "A woman smiling at her phone",
    focus: "50% 30%",
    small: "Refill request · In review",
    big: "Amlodipine 5 mg",
    icon: <path d="M4 12l16-8-6 16-3-7z" />,
  },
  {
    key: "collect",
    label: "Collect",
    title: "Pick up when Mani says it’s ready.",
    photo: "/photos/step-collect.jpg",
    alt: "A man and a woman looking at a medicine box in a pharmacy",
    focus: "70% 30%",
    small: "Mani, Benin City",
    big: "Your refill is ready for pickup.",
    icon: <path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0" />,
  },
] as const;

function StepIcon({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  );
}

/**
 * Four tabs over one card: the step's title, its photo and an example update.
 * While the section is on screen the tabs advance on their own, until someone
 * picks a tab.
 */
export default function HowItWorks() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false);
  const root = useRef<HTMLElement>(null);
  const step = steps[active];

  useEffect(() => {
    if (manual || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = !("IntersectionObserver" in window);
    const observer = visible ? null : new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    }, { threshold: 0.35 });
    if (observer && root.current) observer.observe(root.current);
    const timer = setInterval(() => {
      if (visible) setActive((index) => (index + 1) % steps.length);
    }, 3400);
    return () => {
      clearInterval(timer);
      observer?.disconnect();
    };
  }, [manual]);

  const pick = (index: number) => {
    setManual(true);
    setActive(index);
  };

  return (
    <section className="how" id="how" aria-labelledby="how-title" ref={root}>
      <div className="how__tabs" role="tablist" aria-label="Refill steps">
        {steps.map((item, index) => (
          <div className="how__tab-wrap" key={item.key}>
            <button
              className="how__tab"
              type="button"
              role="tab"
              id={`how-tab-${item.key}`}
              aria-controls="how-panel"
              aria-selected={index === active}
              aria-label={item.label}
              tabIndex={index === active ? 0 : -1}
              onClick={() => pick(index)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                const next = (index + (event.key === "ArrowRight" ? 1 : steps.length - 1)) % steps.length;
                pick(next);
                document.getElementById(`how-tab-${steps[next].key}`)?.focus();
              }}
            >
              <StepIcon size={30}>{item.icon}</StepIcon>
            </button>
            <span className="how__stem" aria-hidden="true" />
          </div>
        ))}
      </div>
      <div className="how__card" id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${step.key}`}>
        <div className="how__badge">
          <span className="how__word">RefillRx</span>
          <span className="how__chip">How it works</span>
        </div>
        <h2 id="how-title" aria-live={manual ? "polite" : "off"}>{step.title}</h2>
        <div className="how__photo">
          <Image src={step.photo} alt={step.alt} fill sizes="(max-width: 760px) 100vw, 620px" style={{ objectPosition: step.focus }} />
          <div className="how__note">
            <span className="how__note-icon"><StepIcon size={20}>{step.icon}</StepIcon></span>
            <span className="how__note-text"><small>{step.small}</small><b>{step.big}</b></span>
          </div>
        </div>
        <p className="how__count">Step {active + 1} of 4 · Example refill</p>
      </div>
    </section>
  );
}
