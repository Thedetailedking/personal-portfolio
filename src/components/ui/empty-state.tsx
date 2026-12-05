import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)]">
        <Inbox className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-[var(--text-secondary)]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
      <div className="mt-4 h-5 w-3/4 rounded bg-[var(--bg-subtle)]" />
      <div className="mt-3 h-4 w-full rounded bg-[var(--bg-subtle)]" />
      <div className="mt-2 h-4 w-5/6 rounded bg-[var(--bg-subtle)]" />
      <div className="mt-5 flex gap-2">
        <div className="h-6 w-16 rounded-[var(--radius-chip)] bg-[var(--bg-subtle)]" />
        <div className="h-6 w-20 rounded-[var(--radius-chip)] bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
