"use client";

import { useEffect, useRef, useState } from "react";

const labels = ["Request a refill", "Chat with Mani", "Pickup updates", "Refill reminders", "New refill plan", "Refill history", "Your refill plans"];

// y offset, height, font size, padding, opacity, background, colour, weight
const slots: Record<number, [number, number, number, number, number, string, string, number]> = {
  0: [0, 76, 30, 40, 1, "#f2a6e6", "#111", 500],
  1: [82, 60, 22, 32, 1, "#e6e4dc", "#6f6d67", 400],
  2: [148, 44, 16, 24, 0.7, "#e6e4dc", "#77756e", 400],
  3: [196, 34, 13, 18, 0, "#e6e4dc", "#77756e", 400],
};

/** A wheel of what the app does that spins, slows, then steps with a tapping cursor. */
export default function AppPills() {
  const [state, setState] = useState({ active: 0, speed: 420, ease: "soft", phase: "click", tap: 0 });
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(() => alive && fn(), ms));
    const step = (speed: number, ease: string) => setState((s) => ({ ...s, active: s.active + 1, speed, ease }));
    const cycle = () => {
      let at = 300;
      const spin = [120, 130, 150, 180, 230, 300];
      later(at, () => setState((s) => ({ ...s, phase: "spin" })));
      spin.forEach((d, k) => {
        at += d;
        later(at, () => step(Math.max(240, d * 2.2), k === spin.length - 1 ? "soft" : "glide"));
      });
      at += 700;
      for (let k = 0; k < 4; k++) {
        later(at, () => setState((s) => ({ ...s, phase: "click", tap: s.tap + 1 })));
        later(at + 130, () => step(420, "soft"));
        at += 950;
      }
      later(at + 500, cycle);
    };
    cycle();
    const list = timers.current;
    return () => {
      alive = false;
      list.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const n = labels.length;
  const active = state.active % n;
  const ease = state.ease === "glide" ? "cubic-bezier(.25,.8,.3,1)" : "cubic-bezier(.3,1.25,.6,1)";

  return (
    <div className="app-pills">
      <ul aria-label="What the app does">
        {labels.map((label, i) => {
          let o = (((i - active) % n) + n) % n;
          if (o > 3) o -= n;
          const [y, h, fs, pad, op, bg, col, w] = slots[Math.abs(o)];
          const hidden = Math.abs(o) === 3;
          return (
            <li
              className="app-pills__pill"
              aria-hidden={hidden}
              key={label}
              style={{
                transitionDuration: `${hidden ? 0 : state.speed}ms`,
                transitionTimingFunction: ease,
                transform: `translate(-50%, calc(-50% + ${o < 0 ? -y : y}px))`,
                height: h,
                fontSize: fs,
                padding: `0 ${pad}px`,
                opacity: op,
                backgroundColor: bg,
                color: col,
                fontWeight: w,
                zIndex: 4 - Math.abs(o),
              }}
            >
              {label}
            </li>
          );
        })}
      </ul>
      <svg
        aria-hidden="true"
        className={`app-pills__cursor ${state.tap % 2 ? "app-pills__cursor--a" : "app-pills__cursor--b"}`}
        width="40"
        height="44"
        viewBox="0 0 20 22"
        style={state.phase === "spin" ? { transform: "translate(46px,40px)", opacity: 0 } : { transform: "none", opacity: 1 }}
      >
        <path d="M2 1l15 9-7 1.5L6.5 19z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
