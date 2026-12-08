"use client";

import { useEffect, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

/**
 * A dropdown with the same surface, radius, and focus treatment as the text
 * inputs, so selecting a value never drops the user into a native menu.
 */
export function SelectInput({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled = false,
}: SelectInputProps) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeaheadRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });

  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    setHighlighted(selectedIndex);
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    const focusTimer = window.setTimeout(() => {
      listRef.current
        ?.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`)
        ?.focus();
    }, 0);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.clearTimeout(focusTimer);
    };
    // Reopening recentres on the current selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const focusOption = (index: number) => {
    const clamped = Math.min(Math.max(index, 0), options.length - 1);
    setHighlighted(clamped);
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${clamped}"]`)
      ?.focus();
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    close();
  };

  const onListKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      focusOption(highlighted + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(highlighted - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key.length === 1 && event.key !== " ") {
      const now = Date.now();
      const buffer = now - typeaheadRef.current.at < 600 ? typeaheadRef.current.text : "";
      const text = `${buffer}${event.key.toLowerCase()}`;
      typeaheadRef.current = { text, at: now };
      const start = (highlighted + 1) % options.length;
      let match = -1;
      for (let offset = 0; offset < options.length; offset += 1) {
        const index = (start + offset) % options.length;
        if (options[index].label.toLowerCase().startsWith(text)) {
          match = index;
          break;
        }
      }
      if (match >= 0) {
        event.preventDefault();
        focusOption(match);
      }
    }
  };

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close();
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`input flex min-h-[46px] items-center justify-between gap-2 text-left ${
          open ? "border-primary bg-white/[0.05] ring-2 ring-primary/20" : ""
        }`}
      >
        <span className={`min-w-0 truncate ${selected ? "text-text" : "text-text-dim"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-text-dim transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-labelledby={id}
          onKeyDown={onListKeyDown}
          className="popover-panel top-full left-0 mt-2 max-h-72 w-full min-w-[12rem] overflow-y-auto p-1.5"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li key={`${option.value}-${option.label}`} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={() => choose(index)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                    isSelected
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-text hover:bg-white/[0.06]"
                  } ${index === highlighted && !isSelected ? "bg-white/[0.06]" : ""}`}
                >
                  <span>{option.label}</span>
                  {isSelected && (
                    <svg
                      className="h-4 w-4 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
