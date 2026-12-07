"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  "aria-label"?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function CustomSelect({
  id,
  label,
  ariaLabel,
  "aria-label": ariaLabelAttr,
  value,
  options,
  onChange,
  disabled = false,
  className = "",
}: CustomSelectProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const listboxId = `${controlId}-listbox`;
  const resolvedAriaLabel = ariaLabel ?? ariaLabelAttr;
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(
      0,
      options.findIndex((item) => item.value === value),
    ),
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((item) => item.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setFocusedIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setFocusedIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open && options[focusedIndex]) {
        onChange(options[focusedIndex].value);
        setOpen(false);
      } else {
        setOpen(true);
      }
    }
  }

  return (
    <div ref={containerRef} className={`relative min-w-0 w-full ${className}`.trim()}>
      {label ? (
        <label
          htmlFor={controlId}
          className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      ) : null}
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-label={!label ? resolvedAriaLabel : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => {
          if (!disabled) {
            setFocusedIndex(
              Math.max(
                0,
                options.findIndex((item) => item.value === value),
              ),
            );
            setOpen((prev) => !prev);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-left text-base text-[var(--text-primary)] select-none touch-manipulation transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50 sm:text-sm"
      >
        <span className="truncate">{selectedOption?.label ?? "Select option"}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label ?? resolvedAriaLabel ?? "Options"}
          className="popover-enter absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[min(15rem,45dvh)] w-full min-w-0 max-w-full overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-popover)] p-1 shadow-[var(--shadow-card-hover)] overscroll-contain"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isFocused = index === focusedIndex;
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm transition-colors duration-150 ${
                    isSelected
                      ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]"
                      : isFocused
                        ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        : "text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected ? (
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
