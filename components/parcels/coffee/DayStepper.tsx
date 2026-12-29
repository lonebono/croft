"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { describeDay, shiftDay } from "@/lib/parcels/coffee/format";

type DayStepperProps = {
  // "2026-12-27"
  value: string;
  // the last day it can reach
  today: string;
  onChange: (day: string) => void;
};

const BUTTON_CLASS =
  "p-1 text-[var(--text-muted)] disabled:opacity-40 enabled:hover:text-[var(--accent)]";

export const DayStepper = ({ value, today, onChange }: DayStepperProps) => (
  <div className="flex items-center gap-1 border-b border-[var(--divider)] py-0.5">
    <button
      type="button"
      onClick={() => onChange(shiftDay(value, -1))}
      aria-label="earlier day"
      className={`-ml-1 ${BUTTON_CLASS}`}
    >
      <ChevronLeft size={14} strokeWidth={2} />
    </button>
    <span aria-live="polite" className="text-sm text-[var(--text-primary)]">
      {describeDay(value, today)}
    </span>
    <button
      type="button"
      onClick={() => onChange(shiftDay(value, 1))}
      disabled={value >= today}
      aria-label="later day"
      className={BUTTON_CLASS}
    >
      <ChevronRight size={14} strokeWidth={2} />
    </button>
    <span className="ml-auto text-xs text-[var(--text-muted)]">day</span>
  </div>
);
