"use client";

import { useState } from "react";

import { Mark } from "../brand-mark";

const steps = [
  {
    key: "plan",
    label: "Plan",
    title: "Add each medicine once.",
    icon: <><path d="M4 7h16M4 12h10M4 17h7" /><path d="M17 14v6M14 17h6" /></>,
  },
  {
    key: "remind",
    label: "Remind",
    title: "Hear from us 3 days before.",
    icon: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  },
  {
    key: "request",
    label: "Request",
    title: "Ask for a refill in one tap.",
    icon: <path d="M4 12l16-8-6 16-3-7z" />,
  },
  {
    key: "collect",
    label: "Collect",
    title: "Pick up when Mani says it’s ready.",
    icon: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
  },
] as const;

const stages = ["Scheduled", "Requested", "In review", "Ready for pickup", "Collected"];

function Panel({ step }: { step: (typeof steps)[number]["key"] }) {
  if (step === "plan") {
    return (
      <div className="how-chip how-chip--row">
        <span className="how-chip__rx">Rx</span>
        <span><b>Amlodipine 5 mg</b><small>Every 30 days · next refill Thu 10 Dec</small></span>
      </div>
    );
  }
  if (step === "remind") {
    return (
      <div className="how-chip how-chip--row">
        <Mark size={52} color="#fff" tile="var(--ink)" />
        <span><small>RefillRx · Mon 7 Dec</small><b>Amlodipine is due in 3 days</b></span>
      </div>
    );
  }
  if (step === "request") {
    return (
      <div className="how-chip">
        <div className="how-chip__head">
          <span><span className="how-chip__star" aria-hidden="true">✱</span>Refill request</span>
          <span className="how-chip__status">In review</span>
        </div>
        <b className="how-chip__medicine">Amlodipine 5 mg</b>
        <div className="stage-bar">
          {stages.map((stage, index) => (
            <span className={`stage-bar__step${index <= 2 ? " stage-bar__step--done" : ""}${index === 2 ? " stage-bar__step--current" : ""}`} key={stage}>
              <span className="stage-bar__line" />
              <span className="stage-bar__label">{stage}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="how-chip how-chip--row">
      <span className="how-chip__avatar">M</span>
      <span><small>Mani, Benin City</small><b>Your refill is ready for pickup.</b></span>
    </div>
  );
}

export default function HowItWorks() {
  const [active, setActive] = useState(0);
  const step = steps[active];

  return (
    <section className="how" id="how" aria-labelledby="how-title">
      <svg className="how__rings" aria-hidden="true" viewBox="0 0 1440 1180" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="6 9">
          {Array.from({ length: 9 }, (_, index) => <circle cx="720" cy="640" r={300 + index * 90} key={index} />)}
        </g>
      </svg>
      <div className="how__inner">
        <div className="how__tabs" role="tablist" aria-label="Steps">
          {steps.map((item, index) => (
            <button
              className="how__tab"
              type="button"
              role="tab"
              id={`how-tab-${item.key}`}
              aria-controls="how-panel"
              aria-selected={index === active}
              aria-label={item.label}
              key={item.key}
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                const next = (index + (event.key === "ArrowRight" ? 1 : steps.length - 1)) % steps.length;
                setActive(next);
                document.getElementById(`how-tab-${steps[next].key}`)?.focus();
              }}
              tabIndex={index === active ? 0 : -1}
            >
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.icon}</svg>
            </button>
          ))}
        </div>
        <span className="how__stem" aria-hidden="true" style={{ ["--step" as string]: active }} />
        <div className="how__card" id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${step.key}`}>
          <div className="how__heading">
            <Mark size={40} color="var(--ink)" accent="#fff" tile="#e8f5b5" />
            <h2 id="how-title">How it works</h2>
            <span className="how__count">Step {active + 1} of 4</span>
          </div>
          <p className="how__title" aria-live="polite">{step.title}</p>
          <div className="how__stage"><Panel step={step.key} /></div>
          <p className="how__note">Example medicine and dates.</p>
        </div>
      </div>
    </section>
  );
}
