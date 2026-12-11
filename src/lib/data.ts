"use client";

import { getSupabase } from "@/lib/supabase/client";
import type {
  Countdown,
  Habit,
  HabitLog,
  JournalEntry,
  Settings,
  StudySession,
} from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

const sb = () => getSupabase();

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

// ---------- Habits ----------

export async function listHabits(): Promise<Habit[]> {
  return check(
    await sb()
      .from("habits")
      .select("id,name,position,start_date,archived_on")
      .order("position")
      .order("created_at"),
  ) as Habit[];
}

export async function createHabit(name: string, position: number, startDate: string) {
  check(await sb().from("habits").insert({ name, position, start_date: startDate }));
}

export async function renameHabit(id: string, name: string) {
  check(await sb().from("habits").update({ name }).eq("id", id));
}

export async function setHabitArchived(id: string, archivedOn: string | null) {
  check(await sb().from("habits").update({ archived_on: archivedOn }).eq("id", id));
}

export async function deleteHabit(id: string) {
  check(await sb().from("habits").delete().eq("id", id));
}

export async function saveHabitOrder(ids: string[]) {
  await Promise.all(
    ids.map((id, position) => sb().from("habits").update({ position }).eq("id", id)),
  );
}

export async function listLogs(from: string, to: string): Promise<HabitLog[]> {
  return check(
    await sb()
      .from("habit_logs")
      .select("id,habit_id,log_date,completed")
      .gte("log_date", from)
      .lte("log_date", to),
  ) as HabitLog[];
}

export async function setHabitDone(habitId: string, day: string, completed: boolean) {
  check(
    await sb()
      .from("habit_logs")
      .upsert(
        { habit_id: habitId, log_date: day, completed, updated_at: new Date().toISOString() },
        { onConflict: "habit_id,log_date" },
      ),
  );
}

// ---------- Study ----------

export async function listStudy(from: string, to: string): Promise<StudySession[]> {
  return check(
    await sb()
      .from("study_sessions")
      .select("id,session_date,minutes,subject,source,created_at")
      .gte("session_date", from)
      .lte("session_date", to)
      .order("created_at", { ascending: false }),
  ) as StudySession[];
}

export async function addStudy(
  day: string,
  minutes: number,
  subject: string | null,
  source: "pomodoro" | "manual",
) {
  check(
    await sb()
      .from("study_sessions")
      .insert({ session_date: day, minutes, subject: subject || null, source }),
  );
}

export async function deleteStudy(id: string) {
  check(await sb().from("study_sessions").delete().eq("id", id));
}

export async function studyTotals(today: string, weekFrom: string, weekTo: string) {
  const data = check(
    await sb().rpc("study_totals", {
      p_today: today,
      p_week_start: weekFrom,
      p_week_end: weekTo,
    }),
  ) as { today_minutes: number; week_minutes: number; all_minutes: number }[];
  const row = data?.[0];
  return {
    today: row?.today_minutes ?? 0,
    week: row?.week_minutes ?? 0,
    all: row?.all_minutes ?? 0,
  };
}

export async function recentSubjects(): Promise<string[]> {
  const rows = check(
    await sb()
      .from("study_sessions")
      .select("subject")
      .not("subject", "is", null)
      .order("created_at", { ascending: false })
      .limit(100),
  ) as { subject: string }[];
  return [...new Set(rows.map((r) => r.subject))].slice(0, 8);
}

// ---------- Journal ----------

const JOURNAL_COLS =
  "id,entry_date,mood,energy,feeling,happy_moment,mentor_response,mentor_at";

export async function getJournal(day: string): Promise<JournalEntry | null> {
  return check(
    await sb().from("journal_entries").select(JOURNAL_COLS).eq("entry_date", day).maybeSingle(),
  ) as JournalEntry | null;
}

export async function listJournal(from: string, to: string): Promise<JournalEntry[]> {
  return check(
    await sb()
      .from("journal_entries")
      .select(JOURNAL_COLS)
      .gte("entry_date", from)
      .lte("entry_date", to)
      .order("entry_date", { ascending: false }),
  ) as JournalEntry[];
}

export async function recentJournal(limit = 30): Promise<JournalEntry[]> {
  return check(
    await sb()
      .from("journal_entries")
      .select(JOURNAL_COLS)
      .order("entry_date", { ascending: false })
      .limit(limit),
  ) as JournalEntry[];
}

export async function saveJournal(
  day: string,
  fields: Pick<JournalEntry, "mood" | "energy" | "feeling" | "happy_moment">,
) {
  const { data: auth } = await sb().auth.getUser();
  check(
    await sb()
      .from("journal_entries")
      .upsert(
        {
          user_id: auth.user?.id,
          entry_date: day,
          ...fields,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,entry_date" },
      ),
  );
}

// ---------- Settings ----------

export async function getSettings(): Promise<Settings> {
  const row = check(
    await sb()
      .from("user_settings")
      .select("focus_minutes,short_minutes,long_minutes,long_every")
      .maybeSingle(),
  ) as Settings | null;
  return row ?? DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings) {
  const { data: auth } = await sb().auth.getUser();
  check(
    await sb()
      .from("user_settings")
      .upsert(
        { user_id: auth.user?.id, ...s, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      ),
  );
}

// ---------- Countdowns ----------

const COUNTDOWN_COLS = "id,title,event_date,emoji,repeat_yearly,created_at";

export async function listCountdowns(): Promise<Countdown[]> {
  return check(
    await sb().from("countdowns").select(COUNTDOWN_COLS).order("event_date"),
  ) as Countdown[];
}

export type CountdownInput = Pick<Countdown, "title" | "event_date" | "emoji" | "repeat_yearly">;

export async function createCountdown(input: CountdownInput) {
  check(await sb().from("countdowns").insert(input));
}

export async function updateCountdown(id: string, input: CountdownInput) {
  check(await sb().from("countdowns").update(input).eq("id", id));
}

export async function deleteCountdown(id: string) {
  check(await sb().from("countdowns").delete().eq("id", id));
}
