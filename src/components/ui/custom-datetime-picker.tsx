"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";

interface CustomDateTimePickerProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (nextValue: string) => void;
  mode?: "datetime" | "date";
  placeholder?: string;
  disabled?: boolean;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MINUTE_CHOICES = [0, 15, 30, 45];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseInitialDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d, 9, 0, 0, 0);
    }
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatDisplay(date: Date | null, mode: "datetime" | "date"): string {
  if (!date) return "";
  const datePart = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (mode === "date") {
    return datePart;
  }
  return `${datePart} · ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function buildMonthGrid(year: number, month: number): Array<Date | null> {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, month, day));
  }
  return cells;
}

export function CustomDateTimePicker({
  id,
  label,
  value,
  onChange,
  mode = "datetime",
  placeholder,
  disabled = false,
}: CustomDateTimePickerProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseInitialDate(value), [value]);
  const [open, setOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  const nowRef = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(() => (selectedDate ?? nowRef).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (selectedDate ?? nowRef).getMonth());
  const [draftHour, setDraftHour] = useState(() => (selectedDate ?? nowRef).getHours());
  const [draftMinute, setDraftMinute] = useState(() => {
    const mins = (selectedDate ?? nowRef).getMinutes();
    return Math.floor(mins / 15) * 15;
  });

  function openPicker() {
    if (disabled) return;
    const base = selectedDate ?? new Date();
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setDraftHour(selectedDate ? base.getHours() : 9);
    setDraftMinute(selectedDate ? Math.floor(base.getMinutes() / 15) * 15 : 0);

    if (containerRef.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const popoverWidth = mode === "datetime" ? 500 : 320;
      const spaceRight = window.innerWidth - rect.left;
      setOpenAbove(spaceBelow < 390 && rect.top > spaceBelow);
      setAlignRight(spaceRight < popoverWidth + 16 && rect.right > spaceRight);
    }

    setOpen((prev) => !prev);
  }

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function commitDate(targetDay: Date, hour = draftHour, minute = draftMinute) {
    if (mode === "date") {
      onChange(formatDateOnly(targetDay));
      setOpen(false);
      return;
    }
    const localDt = new Date(
      targetDay.getFullYear(),
      targetDay.getMonth(),
      targetDay.getDate(),
      hour,
      minute,
      0,
      0,
    );
    onChange(localDt.toISOString());
  }

  function stepMonth(delta: number) {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
  }

  function applyQuickPreset(daysFromToday: number, hour = 9, minute = 0) {
    const base = new Date();
    const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + daysFromToday);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    setDraftHour(hour);
    setDraftMinute(minute);
    commitDate(target, hour, minute);
    if (mode === "datetime") {
      setOpen(false);
    }
  }

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const displayValue = formatDisplay(selectedDate, mode);
  const effectiveDay = selectedDate ?? new Date(viewYear, viewMonth, new Date().getDate());

  const quickPresets =
    mode === "datetime" ? (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            const soon = new Date(Date.now() + 60 * 60 * 1000);
            setDraftHour(soon.getHours());
            setDraftMinute(Math.floor(soon.getMinutes() / 15) * 15);
            commitDate(soon, soon.getHours(), Math.floor(soon.getMinutes() / 15) * 15);
            setOpen(false);
          }}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          In 1 Hour
        </button>
        <button
          type="button"
          onClick={() => applyQuickPreset(1, 9, 0)}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          Tomorrow 09:00
        </button>
        <button
          type="button"
          onClick={() => applyQuickPreset(3, 14, 0)}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          +3 Days 14:00
        </button>
      </div>
    ) : (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => applyQuickPreset(0)}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => applyQuickPreset(-1)}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          Yesterday
        </button>
      </div>
    );

  const calendarSection = (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => stepMonth(-1)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <span className="text-sm font-semibold text-[var(--text-primary)]">{monthLabel}</span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => stepMonth(1)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)]"
          >
            {day}
          </span>
        ))}
        {cells.map((cell, idx) => {
          if (!cell) {
            return <span key={`empty-${idx}`} aria-hidden="true" className="h-11" />;
          }
          const isSelected =
            selectedDate !== null &&
            cell.getFullYear() === selectedDate.getFullYear() &&
            cell.getMonth() === selectedDate.getMonth() &&
            cell.getDate() === selectedDate.getDate();

          return (
            <button
              key={formatDateOnly(cell)}
              type="button"
              onClick={() => commitDate(cell)}
              className={`inline-flex h-11 items-center justify-center rounded-[var(--radius-control)] font-mono text-xs font-medium tabular-nums transition-colors duration-150 ${
                isSelected
                  ? "bg-[var(--accent)] font-semibold text-[var(--accent-foreground)]"
                  : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              {cell.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );

  const timeSection =
    mode === "datetime" ? (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-text)]" strokeWidth={1.75} />
            Time ({pad2(draftHour)}:{pad2(draftMinute)})
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-label="Decrease hour"
            onClick={() => {
              const nextH = (draftHour + 23) % 24;
              setDraftHour(nextH);
              commitDate(effectiveDay, nextH, draftMinute);
            }}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] px-2.5 font-mono text-xs hover:bg-[var(--bg-subtle)]"
          >
            -1 Hour
          </button>
          <button
            type="button"
            aria-label="Increase hour"
            onClick={() => {
              const nextH = (draftHour + 1) % 24;
              setDraftHour(nextH);
              commitDate(effectiveDay, nextH, draftMinute);
            }}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius-chip)] border border-[var(--border-subtle)] px-2.5 font-mono text-xs hover:bg-[var(--bg-subtle)]"
          >
            +1 Hour
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 md:grid-cols-2">
          {MINUTE_CHOICES.map((min) => {
            const active = draftMinute === min;
            return (
              <button
                key={min}
                type="button"
                onClick={() => {
                  setDraftMinute(min);
                  commitDate(effectiveDay, draftHour, min);
                }}
                className={`min-h-11 rounded-[var(--radius-chip)] border font-mono text-xs tabular-nums transition-colors duration-150 ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                :{pad2(min)}
              </button>
            );
          })}
        </div>
      </div>
    ) : null;

  const footerActions = (
    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
      <button
        type="button"
        onClick={() => {
          onChange("");
          setOpen(false);
        }}
        className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
      >
        Clear
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-foreground)]"
      >
        Done
      </button>
    </div>
  );

  return (
    <div ref={containerRef} className="relative min-w-0 space-y-1.5">
      {label ? (
        <label htmlFor={controlId} className="block text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
      ) : null}

      <div className="flex items-center gap-1.5">
        <button
          id={controlId}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          onClick={openPicker}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-left text-base text-[var(--text-primary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50 sm:text-sm"
        >
          <span className={displayValue ? "truncate font-mono text-xs sm:text-sm" : "truncate text-[var(--text-muted)]"}>
            {displayValue || placeholder || (mode === "date" ? "Select date..." : "Pick date & time (optional)")}
          </span>
          <Calendar className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} aria-hidden="true" />
        </button>
        {value ? (
          <button
            type="button"
            aria-label="Clear selected date"
            onClick={() => onChange("")}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <>
          {/* Compact Desktop Popover (side-by-side layout in datetime mode + smart vertical/horizontal flip) */}
          <div
            className={`popover-enter absolute z-40 hidden max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-popover)] p-4 shadow-[var(--shadow-card-hover)] md:block ${
              alignRight ? "right-0" : "left-0"
            } ${
              openAbove
                ? alignRight
                  ? "bottom-full mb-1.5 origin-bottom-right"
                  : "bottom-full mb-1.5 origin-bottom-left"
                : alignRight
                  ? "top-full mt-1.5 origin-top-right"
                  : "top-full mt-1.5 origin-top-left"
            } ${mode === "datetime" ? "w-[500px]" : "w-[320px]"}`}
          >
            {mode === "datetime" ? (
              <div className="grid grid-cols-[1fr_195px] gap-4">
                <div>{calendarSection}</div>
                <div className="flex flex-col justify-between gap-3 border-l border-[var(--border-subtle)] pl-4">
                  <div className="space-y-3">
                    {quickPresets}
                    <div className="border-t border-[var(--border-subtle)] pt-3">{timeSection}</div>
                  </div>
                  {footerActions}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {quickPresets}
                <div className="border-t border-[var(--border-subtle)] pt-3">{calendarSection}</div>
                {footerActions}
              </div>
            )}
          </div>

          {/* Mobile Bottom Sheet */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label ?? "Choose date and time"}
            className="fixed inset-0 z-50 flex items-end bg-black/45 md:hidden"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="sheet-enter max-h-[86dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-popover)] p-4 pb-6 overscroll-contain"
              style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
              <div className="space-y-3">
                {quickPresets}
                <div className="border-t border-[var(--border-subtle)] pt-3">{calendarSection}</div>
                {timeSection ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3">{timeSection}</div>
                ) : null}
                {footerActions}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
