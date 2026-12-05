"use client";

import type { KeyboardEvent } from "react";

export interface SegmentedTabOption {
  value: string;
  label: string;
  count?: number;
}

interface SegmentedTabsProps {
  options: SegmentedTabOption[];
  selected: string;
  onSelect: (value: string) => void;
  ariaLabel: string;
  className?: string;
}

export function SegmentedTabs({
  options,
  selected,
  onSelect,
  ariaLabel,
  className = "",
}: SegmentedTabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (options.length === 0) return;
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = options.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const target = options[nextIndex];
    if (target) onSelect(target.value);
  }

  return (
    /* Complete outer frame stays whole on narrow screens while inner p-0.5 preserves active ring and shadow clearance */
    <div
      className={`w-full max-w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 sm:w-fit ${className}`}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex w-full items-center gap-1 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {options.map((option, index) => {
          const isActive = option.value === selected;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(option.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-3.5 text-sm font-medium whitespace-nowrap select-none touch-manipulation transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.98] ${
                isActive
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{option.label}</span>
              {option.count !== undefined ? (
                <span
                  className={`rounded-[var(--radius-chip)] px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    isActive
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      : "bg-[var(--bg-surface)]/70 text-[var(--text-muted)]"
                  }`}
                >
                  {option.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
