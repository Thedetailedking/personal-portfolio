"use client";

import { useEffect, useState } from "react";

const INTRO_SESSION_KEY = "ae_intro_revealed";

function clearPendingAttr(): void {
  delete document.documentElement.dataset.introPending;
}

export function IntroReveal() {
  const [phase, setPhase] = useState<"hidden" | "visible" | "exiting">("hidden");

  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      alreadySeen = true;
    }

    if (prefersReduced || alreadySeen) {
      clearPendingAttr();
      return;
    }

    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage quota/security errors.
    }

    const showFrame = window.requestAnimationFrame(() => setPhase("visible"));
    const exitTimer = window.setTimeout(() => {
      clearPendingAttr();
      setPhase("exiting");
    }, 960);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), 1380);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearPendingAttr();
        setPhase("hidden");
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(showFrame);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener("keydown", onKeyDown);
      clearPendingAttr();
    };
  }, []);

  if (phase === "hidden") {
    return null;
  }

  return (
    <div
      role="presentation"
      onClick={() => {
        clearPendingAttr();
        setPhase("hidden");
      }}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 text-center transition-[opacity,transform] duration-[420ms] ease-[var(--ease-out-expo)] ${
        phase === "exiting"
          ? "pointer-events-none opacity-0 -translate-y-6"
          : "opacity-100 translate-y-0"
      }`}
    >
      <p className="intro-stagger-1 font-mono text-xs tracking-widest text-[var(--accent-text)]">
        AI ENGINEER · PRODUCT DEVELOPER
      </p>
      <p className="intro-stagger-2 mt-3 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
        Augustine Ezekiel
      </p>
      <div className="mt-6 h-[2px] w-28 overflow-hidden rounded-full bg-[var(--border-subtle)]">
        <div className="intro-bar-fill h-full w-full bg-[var(--accent)]" />
      </div>
      <span className="sr-only">Tap anywhere or press Escape to skip intro</span>
    </div>
  );
}
