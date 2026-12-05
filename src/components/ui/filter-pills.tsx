"use client";

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterPillsProps {
  options: FilterOption[];
  selected: string;
  onSelect: (value: string) => void;
  ariaLabel: string;
}

export function FilterPills({ options, selected, onSelect, ariaLabel }: FilterPillsProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-2"
    >
      {options.map((option) => {
        const isActive = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(option.value)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium select-none touch-manipulation transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.97] ${
              isActive
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
            }`}
          >
            <span>{option.label}</span>
            {option.count !== undefined ? (
              <span className="font-mono text-xs opacity-75 tabular-nums">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
