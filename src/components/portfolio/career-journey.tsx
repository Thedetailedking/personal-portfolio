"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Code2, Cpu, Layers, Sparkles, TrendingUp, Workflow } from "lucide-react";

export interface CareerJourneyStage {
  year: string;
  stage: string;
  title: string;
  summary: string;
  tools: string[];
}

const STAGE_ICONS = [Code2, Layers, TrendingUp, Workflow, Cpu, Sparkles];

export function CareerJourneyShowcase({
  stages,
}: {
  stages: CareerJourneyStage[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (stages.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, stages.length - 1);
  const current = stages[safeIndex]!;
  const progressScale = (safeIndex + 1) / stages.length;
  const ActiveIcon = STAGE_ICONS[safeIndex % STAGE_ICONS.length]!;

  return (
    <div className="card-surface min-w-0 space-y-6 rounded-[var(--radius-card)] p-5 sm:p-6">
      {/* Top Progress Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent)] motion-safe:animate-pulse" />
            <span className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
              Interactive Progression · {current.year}
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            Stage {safeIndex + 1} of {stages.length}
          </span>
        </div>

        {/* Continuous Progress Track (GPU-composited scaleX avoids layout reflow) */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full w-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-out-expo)]"
            style={{ transform: `scaleX(${progressScale})` }}
          />
        </div>
      </div>

      {/* Stage Selector Strip */}
      <div
        role="tablist"
        aria-label="Career journey milestones"
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
      >
        {stages.map((stage, idx) => {
          const isSelected = idx === safeIndex;
          const isReached = idx <= safeIndex;
          return (
            <button
              key={`${stage.year}-${stage.title}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveIndex(idx)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] border px-3.5 py-2 text-left text-xs font-medium whitespace-nowrap touch-manipulation transition-colors duration-150 ${
                isSelected
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : isReached
                    ? "border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
              }`}
            >
              <span className="font-mono font-semibold">{stage.year}</span>
              <span className="opacity-50">·</span>
              <span>{stage.title.split(" (")[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Synchronized Code + Narrative Visual Display */}
      <div
        key={safeIndex}
        className="popover-enter grid min-w-0 gap-5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
      >
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <ActiveIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                {current.stage} · {current.year}
              </p>
              <h3 className="break-words text-lg font-bold text-[var(--text-primary)]">
                {current.title}
              </h3>
            </div>
          </div>

          <p className="break-words text-sm leading-6 text-[var(--text-secondary)]">
            {current.summary}
          </p>

          {current.tools.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {current.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
                >
                  {tool}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Live Animated Visual Node Graph */}
        <div className="min-w-0 space-y-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Cumulative Capability Stack
          </p>
          <div className="space-y-2">
            {stages.slice(0, safeIndex + 1).map((step, i) => {
              const activeLayer = i === safeIndex;
              return (
                <div
                  key={`${step.year}-layer`}
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius-chip)] border px-3 py-1.5 font-mono text-xs transition-colors duration-200 ${
                    activeLayer
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span className="truncate font-medium">{step.title.split(" (")[0]}</span>
                  <span className="shrink-0 opacity-80">{step.year}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Prev / Next Step Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-[var(--text-muted)]">
          Tap any milestone or step through the timeline
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Previous
          </button>
          <button
            type="button"
            disabled={safeIndex >= stages.length - 1}
            onClick={() => setActiveIndex((prev) => Math.min(stages.length - 1, prev + 1))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)] disabled:opacity-40"
          >
            Next Stage
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
