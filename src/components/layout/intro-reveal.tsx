"use client";

import { useEffect, useState } from "react";

const INTRO_SESSION_KEY = "ae_intro_revealed";

export function IntroReveal() {
  // Default hidden on SSR so crawlers and repeat navigations never wait on an overlay.
  const [phase, setPhase] = useState<"hidden" | "visible" | "exiting">("hidden");

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    if (prefersReduced || alreadySeen) {
      return;
    }

    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");

    const showFrame = window.requestAnimationFrame(() => setPhase("visible"));
    const exitTimer = window.setTimeout(() => setPhase("exiting"), 680);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), 980);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPhase("hidden");
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(showFrame);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (phase === "hidden") {
    return null;
  }

  return (
    <div
      role="presentation"
      onClick={() => setPhase("hidden")}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 text-center transition-[opacity,transform] duration-300 ease-[var(--ease-out-expo)] ${
        phase === "exiting"
          ? "pointer-events-none opacity-0 -translate-y-2"
          : "opacity-100 translate-y-0"
      }`}
    >
      <p className="font-mono text-xs tracking-widest text-[var(--accent-text)]">
        AI ENGINEER · PRODUCT DEVELOPER
      </p>
      <p className="mt-3 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
        Augustine Ezekiel
      </p>
      <div className="mt-5 h-0.5 w-20 overflow-hidden rounded-full bg-[var(--border-subtle)]">
        <div className="h-full w-full bg-[var(--accent)]" />
      </div>
      <span className="sr-only">Tap anywhere or press Escape to skip intro</span>
    </div>
  );
}
