import Image from "next/image";
import { Activity, ArrowRight, CheckCircle2, Cpu, GitBranch, Terminal, Workflow } from "lucide-react";
import type { Project } from "@/lib/schemas/content";

const PRESET_CONFIG = {
  pipeline_flow: {
    label: "AI Pipeline Architecture",
    steps: ["Ingest", "Context", "Evaluate", "Output"],
  },
  eval_matrix: {
    label: "Evaluation Harness",
    steps: ["Schema", "Accuracy", "Latency", "Pass 98%"],
  },
  automation_grid: {
    label: "Workflow Engine",
    steps: ["Trigger", "Route", "Sync API", "Notify"],
  },
  product_ui: {
    label: "Full-Stack Product",
    steps: ["UI Shell", "Auth", "Convex", "Deploy"],
  },
} as const;

export function ProjectVisualStage({
  project,
  className = "",
}: {
  project: Pick<Project, "title" | "coverImage" | "technologies" | "visualMode" | "visualPreset">;
  className?: string;
}) {
  const mode = project.visualMode ?? "auto";
  if (mode === "none") {
    return null;
  }

  const shouldRenderCodePreview =
    mode === "code_preview" || (mode === "image" && !project.coverImage);

  if (!shouldRenderCodePreview) {
    if (!project.coverImage) {
      return null;
    }
    return (
      <div
        className={`relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] ${className}`.trim()}
      >
        <Image
          src={project.coverImage}
          alt={project.title}
          fill
          unoptimized
          className="object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const presetKey = project.visualPreset ?? "pipeline_flow";
  const preset = PRESET_CONFIG[presetKey];
  const HeaderIcon =
    presetKey === "eval_matrix"
      ? Terminal
      : presetKey === "automation_grid"
        ? Workflow
        : presetKey === "product_ui"
          ? GitBranch
          : Cpu;

  return (
    <div
      className={`relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 ${className}`.trim()}
      aria-label={`${project.title} interactive system visual`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--accent-text)]">
          <HeaderIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="truncate">{preset.label}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent-text)]">
          <Activity className="h-2.5 w-2.5 motion-safe:animate-pulse" strokeWidth={2} />
          Live Flow
        </span>
      </div>

      {/* Animated Architecture Nodes */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {preset.steps.map((step, index) => (
          <div
            key={step}
            className="flex items-center justify-between gap-1 rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-[10px] text-[var(--text-primary)]"
          >
            <span className="truncate">{step}</span>
            {index === preset.steps.length - 1 ? (
              <CheckCircle2 className="h-3 w-3 shrink-0 text-[var(--accent-text)]" strokeWidth={2} />
            ) : (
              <ArrowRight
                className="h-2.5 w-2.5 shrink-0 text-[var(--text-muted)] transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5"
                strokeWidth={2}
              />
            )}
          </div>
        ))}
      </div>

      {/* Stack Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[10px] text-[var(--text-muted)]">
        <span className="truncate">
          stack: {project.technologies.slice(0, 3).join(" · ")}
        </span>
        <span className="shrink-0 text-[var(--accent-text)]">ready</span>
      </div>
    </div>
  );
}
