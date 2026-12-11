"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, relativeLabel } from "@/lib/dates";
import { useToday } from "@/lib/hooks";
import { useSelectedDate } from "@/lib/selected-date";
import { IconButton } from "@/components/ui";

export function DateNav() {
  const { date, setDate } = useSelectedDate();
  const today = useToday();
  const isToday = date === today;
  return (
    <div className="sketch-sm flex items-center gap-1 border-2 border-cobalt bg-canvas p-0.5">
      <IconButton label="Previous day" onClick={() => setDate(addDays(date, -1))}>
        <ChevronLeft size={16} />
      </IconButton>
      <input
        type="date"
        value={date}
        max={today}
        onChange={(e) => e.target.value && setDate(e.target.value)}
        className="sr-only"
        id="date-picker"
      />
      <label
        htmlFor="date-picker"
        className="min-w-24 cursor-pointer px-1 text-center text-base text-cobalt"
        onClick={() => {
          const el = document.getElementById("date-picker") as HTMLInputElement | null;
          el?.showPicker?.();
        }}
      >
        {relativeLabel(date)}
      </label>
      <IconButton
        label="Next day"
        disabled={isToday}
        onClick={() => setDate(addDays(date, 1))}
      >
        <ChevronRight size={16} />
      </IconButton>
      {!isToday && (
        <button
          onClick={() => setDate(today)}
          className="sketch-sm bg-pink px-2 py-0.5 text-sm text-canvas"
        >
          Today
        </button>
      )}
    </div>
  );
}
