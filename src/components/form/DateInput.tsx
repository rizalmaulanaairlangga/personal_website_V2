"use client";

import { useEffect, useRef, useState } from "react";
import { formatDisplayDate, isValidIsoDate } from "@/lib/date-period.mjs";

interface DateInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Earliest selectable date as YYYY-MM-DD. */
  min?: string;
  /** Latest selectable date as YYYY-MM-DD. */
  max?: string;
  /** Which edge of the trigger the calendar aligns to. */
  align?: "start" | "end";
  /** Spoken name for the field, for fields without a visible label. */
  label?: string;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (value: number) => String(value).padStart(2, "0");
const toIso = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`;

const parseIso = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day };
};

const monthTitle = (year: number, month: number) =>
  new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${toIso(year, month, 1)}T00:00:00.000Z`));

const fullLabel = (iso: string) => formatDisplayDate(iso);

/**
 * A date field whose whole surface opens a calendar popover. The stored
 * value stays YYYY-MM-DD, so it can replace a native date input directly.
 */
export function DateInput({
  id,
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  min,
  max,
  align = "start",
  label,
}: DateInputProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const todayIso = toIso(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate()
  );
  const focusIso = isValidIsoDate(value) ? value : todayIso;
  const initial = parseIso(focusIso);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  useEffect(() => {
    if (!open) return;
    const base = parseIso(isValidIsoDate(value) ? value : todayIso);
    setViewYear(base.year);
    setViewMonth(base.month);

    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    const focusTimer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>(`[data-date="${isValidIsoDate(value) ? value : todayIso}"]`)
        ?.focus();
    }, 0);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.clearTimeout(focusTimer);
    };
    // Reopening recentres on the current value or today.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth() + 1);
  };

  const focusDay = (iso: string) => {
    const { year, month } = parseIso(iso);
    setViewYear(year);
    setViewMonth(month);
    window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>(`[data-date="${iso}"]`)
        ?.focus();
    }, 30);
  };

  const isDisabledDay = (iso: string) =>
    Boolean((min && iso < min) || (max && iso > max));

  const pick = (iso: string) => {
    if (isDisabledDay(iso)) return;
    onChange(iso);
    close();
  };

  const onPanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    const active = document.activeElement as HTMLElement | null;
    const currentIso = active?.dataset.date;
    if (!currentIso) return;
    const { year, month, day } = parseIso(currentIso);
    const shifted = new Date(Date.UTC(year, month - 1, day));
    let handled = true;
    if (event.key === "ArrowRight") shifted.setUTCDate(shifted.getUTCDate() + 1);
    else if (event.key === "ArrowLeft") shifted.setUTCDate(shifted.getUTCDate() - 1);
    else if (event.key === "ArrowDown") shifted.setUTCDate(shifted.getUTCDate() + 7);
    else if (event.key === "ArrowUp") shifted.setUTCDate(shifted.getUTCDate() - 7);
    else if (event.key === "PageDown") shifted.setUTCMonth(shifted.getUTCMonth() + 1);
    else if (event.key === "PageUp") shifted.setUTCMonth(shifted.getUTCMonth() - 1);
    else handled = false;
    if (!handled) return;
    event.preventDefault();
    const iso = toIso(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
    if (!isDisabledDay(iso)) focusDay(iso);
  };

  const firstWeekday = (new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toIso(viewYear, viewMonth, i + 1)),
  ];

  return (
    <div ref={wrapperRef} className="relative" onKeyDown={(e) => e.key === "Escape" && open && close()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label ? `${label}, ` : ""}${
          isValidIsoDate(value) ? fullLabel(value) : placeholder
        }`}
        onClick={() => setOpen((v) => !v)}
        className={`input flex min-h-[46px] items-center justify-between gap-2 text-left ${
          open ? "border-primary bg-white/[0.05] ring-2 ring-primary/20" : ""
        }`}
      >
        <span
          className={`min-w-0 truncate ${
            isValidIsoDate(value) ? "text-text" : "text-text-dim"
          }`}
        >
          {isValidIsoDate(value) ? fullLabel(value) : placeholder}
        </span>
        <svg
          className="h-5 w-5 shrink-0 text-text-dim"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" strokeWidth={1.8} />
          <path strokeLinecap="round" strokeWidth={2} d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Choose date"
          onKeyDown={onPanelKeyDown}
          className={`popover-panel top-full mt-2 w-[min(20rem,calc(100vw-2rem))] p-3 ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => shiftMonth(-12)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-white/[0.07] hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5l-7 7 7 7M20 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-white/[0.07] hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <p className="flex-1 text-center text-sm font-semibold text-text" aria-live="polite">
              {monthTitle(viewYear, viewMonth)}
            </p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-white/[0.07] hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => shiftMonth(12)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-white/[0.07] hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5l7 7-7 7M13 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day} className="flex h-8 items-center justify-center text-[11px] font-semibold uppercase tracking-wide text-text-dim">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((iso, index) =>
              iso === null ? (
                <span key={`blank-${index}`} aria-hidden="true" />
              ) : (
                <button
                  key={iso}
                  type="button"
                  data-date={iso}
                  disabled={isDisabledDay(iso)}
                  aria-label={fullLabel(iso)}
                  aria-current={iso === todayIso ? "date" : undefined}
                  aria-pressed={iso === value}
                  onClick={() => pick(iso)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-35 ${
                    iso === value
                      ? "bg-primary font-semibold text-background"
                      : iso === todayIso
                        ? "text-text ring-1 ring-primary/70 hover:bg-white/[0.07]"
                        : "text-text hover:bg-white/[0.07]"
                  }`}
                >
                  {parseIso(iso).day}
                </button>
              )
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <button
              type="button"
              onClick={() => {
                onChange("");
                close();
              }}
              disabled={!value}
              className="rounded-lg px-3 py-2 text-sm text-text-muted transition-colors hover:bg-white/[0.06] hover:text-text disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pick(todayIso)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
