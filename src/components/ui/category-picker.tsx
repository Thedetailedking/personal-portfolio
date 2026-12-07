"use client";

import { useMemo, useState } from "react";
import { CustomSelect, type CustomSelectOption } from "./custom-select";

interface CategoryPickerProps {
  label: string;
  value: string;
  presets: readonly CustomSelectOption[];
  existingValues?: string[];
  onChange: (nextValue: string) => void;
  placeholder?: string;
}

const CUSTOM_SENTINEL = "__custom_category__";

export function CategoryPicker({
  label,
  value,
  presets,
  existingValues = [],
  onChange,
  placeholder = "e.g., LLM Evaluation",
}: CategoryPickerProps) {
  const options = useMemo(() => {
    const map = new Map<string, string>();
    for (const preset of presets) {
      map.set(preset.value, preset.label);
    }
    for (const existing of existingValues) {
      const clean = existing.trim();
      if (clean && !map.has(clean)) {
        map.set(clean, clean);
      }
    }
    return [
      ...Array.from(map.entries()).map(([val, lbl]) => ({ value: val, label: lbl })),
      { value: CUSTOM_SENTINEL, label: "Custom category..." },
    ];
  }, [presets, existingValues]);

  const matchesKnownOption = options.some(
    (opt) => opt.value !== CUSTOM_SENTINEL && opt.value === value,
  );
  const [customMode, setCustomMode] = useState(!matchesKnownOption && value.trim().length > 0);
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (matchesKnownOption && customMode && value.trim().length > 0) {
      setCustomMode(false);
    }
  }

  return (
    <div className="space-y-2">
      <CustomSelect
        label={label}
        value={customMode ? CUSTOM_SENTINEL : value}
        options={options}
        onChange={(selected) => {
          if (selected === CUSTOM_SENTINEL) {
            setCustomMode(true);
            if (matchesKnownOption) {
              onChange("");
            }
          } else {
            setCustomMode(false);
            onChange(selected);
          }
        }}
      />

      {customMode ? (
        <div className="popover-enter flex items-center gap-2">
          <input
            required
            aria-label={`${label} custom name`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:text-sm"
          />
          <button
            type="button"
            onClick={() => {
              setCustomMode(false);
              onChange(presets[0]?.value ?? "");
            }}
            className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
          >
            Presets
          </button>
        </div>
      ) : null}
    </div>
  );
}
