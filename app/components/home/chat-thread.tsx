"use client";

import { useEffect, useState } from "react";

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

function Typing({ off }: { off: boolean }) {
  return <span className={`chat__typing${off ? " is-off" : ""}`} aria-hidden="true"><i /><i /><i /></span>;
}

// 0 empty, 1 you typing, 2 your bubble, 3 Mani typing, 4 Mani's reply; then hold and start over.
const holdFor = [700, 1100, 1300, 1500, 4800];

/** The example conversation, played as a loop: typing dots, then each bubble. */
export default function ChatThread() {
  // Server render and reduced motion show the finished conversation.
  const [step, setStep] = useState(4);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let current = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      current = current >= 4 ? 0 : current + 1;
      setStep(current);
      timer = setTimeout(tick, holdFor[current]);
    };
    // Start from an empty thread once the page has loaded.
    timer = setTimeout(() => {
      setStep(0);
      timer = setTimeout(tick, holdFor[0]);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="chat__thread" role="group" aria-label="Example conversation">
      <div className="chat__row chat__row--me">
        <div className={`chat__face${step === 1 || step === 2 ? " is-talking" : ""}`} aria-hidden="true"><Face /></div>
        <div className="chat__bw">
          <Typing off={step !== 1} />
          <p className={`bubble${step < 2 ? " is-off" : ""}`}><Tail /><span className="bubble__who">You</span>Can I collect my refill after work today?</p>
        </div>
      </div>
      <div className="chat__row chat__row--mani">
        <div className="chat__bw">
          <Typing off={step !== 3} />
          <p className={`bubble${step < 4 ? " is-off" : ""}`}><Tail /><span className="bubble__who">Mani, Benin City</span>Yes. It’s ready, and we’re open until 7 pm.</p>
        </div>
        <div className={`chat__face chat__face--mark${step >= 3 ? " is-talking" : ""}`} aria-hidden="true">M</div>
      </div>
    </div>
  );
}
