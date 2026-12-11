import { fromKey, toKey } from "@/lib/dates";
import type { Countdown } from "@/lib/types";

export type CountdownStatus = {
  countdown: Countdown;
  /** The date being counted down to (next yearly occurrence for repeating ones). */
  target: string;
  /** Days from today to target. 0 = today, negative = already passed (one-off only). */
  daysLeft: number;
  /** For yearly events: which occurrence this is (e.g. turning 21). */
  occurrence: number | null;
};

const MS_PER_DAY = 86_400_000;

function daysBetween(fromKeyStr: string, toKeyStr: string): number {
  const a = fromKey(fromKeyStr);
  const b = fromKey(toKeyStr);
  // Use UTC noon to stay clear of daylight-saving jumps.
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate(), 12);
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate(), 12);
  return Math.round((ub - ua) / MS_PER_DAY);
}

/** Same month/day in `year`. Feb 29 falls back to Feb 28 in non-leap years. */
function inYear(key: string, year: number): string {
  const d = fromKey(key);
  const month = d.getMonth();
  let day = d.getDate();
  const lastDay = new Date(year, month + 1, 0).getDate();
  if (day > lastDay) day = lastDay;
  return toKey(new Date(year, month, day));
}

export function countdownStatus(c: Countdown, today: string): CountdownStatus {
  if (!c.repeat_yearly) {
    return { countdown: c, target: c.event_date, daysLeft: daysBetween(today, c.event_date), occurrence: null };
  }
  const thisYear = fromKey(today).getFullYear();
  let target = inYear(c.event_date, thisYear);
  if (target < today) target = inYear(c.event_date, thisYear + 1);
  // Never count down to a date before the original one.
  if (target < c.event_date) target = c.event_date;
  const occurrence = fromKey(target).getFullYear() - fromKey(c.event_date).getFullYear();
  return {
    countdown: c,
    target,
    daysLeft: daysBetween(today, target),
    occurrence: occurrence > 0 ? occurrence : null,
  };
}

/** Upcoming first (soonest on top), then past one-off events (most recent first). */
export function sortCountdowns(list: Countdown[], today: string) {
  const all = list.map((c) => countdownStatus(c, today));
  const upcoming = all.filter((s) => s.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft);
  const past = all.filter((s) => s.daysLeft < 0).sort((a, b) => b.daysLeft - a.daysLeft);
  return { upcoming, past };
}

export function daysLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Today!";
  if (daysLeft === 1) return "Tomorrow";
  if (daysLeft > 1) return `${daysLeft} days left`;
  if (daysLeft === -1) return "Yesterday";
  return `${-daysLeft} days ago`;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
