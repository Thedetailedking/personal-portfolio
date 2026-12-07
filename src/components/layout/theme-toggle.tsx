"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="relative inline-grid grid-cols-2 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 shadow-[var(--shadow-card)]"
    >
      {/* 44px thumb meets minimum touch-target size for both options */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 top-1 h-11 w-11 rounded-full bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-out-expo)] ${
          isDark ? "translate-x-11" : "translate-x-0"
        }`}
      />

      <button
        type="button"
        role="radio"
        aria-checked={!isDark}
        aria-label="Light mode"
        title="Light mode"
        onClick={() => setTheme("light")}
        className={`relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full select-none touch-manipulation transition-[color,transform] duration-150 active:scale-[0.94] ${
          !isDark
            ? "text-[var(--accent-text)]"
            : "text-[var(--text-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
        }`}
      >
        <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={isDark}
        aria-label="Dark mode"
        title="Dark mode"
        onClick={() => setTheme("dark")}
        className={`relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full select-none touch-manipulation transition-[color,transform] duration-150 active:scale-[0.94] ${
          isDark
            ? "text-[var(--accent-text)]"
            : "text-[var(--text-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
        }`}
      >
        <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
