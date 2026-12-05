import type { ReactNode } from "react";

interface SectionHeaderProps {
  index: string;
  label: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeader({
  index,
  label,
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <div className="border-t border-[var(--border-subtle)] pt-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)] tabular-nums">
            {index} / {label}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-2 text-base leading-6 text-[var(--text-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}
