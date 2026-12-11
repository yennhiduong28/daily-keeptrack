import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { askMentor, type MentorPayload } from "@/lib/mentor";
import { addDays, isScheduled } from "@/lib/dates";
import type { Habit, MentorResponse } from "@/lib/types";

export const maxDuration = 60;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * POST { date: "YYYY-MM-DD" }
 * Reads that day's habits, study time and journal entry for the signed-in user,
 * asks Gemini for mentor advice, and saves it on the journal entry.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let date: string;
  try {
    ({ date } = (await request.json()) as { date: string });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof date !== "string" || !DATE_RE.test(date)) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }

  const weekAgo = addDays(date, -6);
  const [habitsRes, logsRes, studyRes, journalRes, pastLogsRes, yesterdayRes] = await Promise.all([
    supabase.from("habits").select("id,name,position,start_date,archived_on").order("position"),
    supabase.from("habit_logs").select("habit_id,completed").eq("log_date", date),
    supabase.from("study_sessions").select("minutes,subject").eq("session_date", date),
    supabase
      .from("journal_entries")
      .select("id,mood,energy,feeling,happy_moment")
      .eq("entry_date", date)
      .maybeSingle(),
    supabase
      .from("habit_logs")
      .select("habit_id,log_date,completed")
      .gte("log_date", weekAgo)
      .lt("log_date", date),
    supabase
      .from("journal_entries")
      .select("mentor_response")
      .eq("entry_date", addDays(date, -1))
      .maybeSingle(),
  ]);
  const dbError =
    habitsRes.error ||
    logsRes.error ||
    studyRes.error ||
    journalRes.error ||
    pastLogsRes.error ||
    yesterdayRes.error;
  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });
  if (!journalRes.data) {
    return NextResponse.json({ error: "Save your check-in first." }, { status: 400 });
  }

  const allHabits = (habitsRes.data ?? []) as Habit[];
  const habits = allHabits.filter((h) => isScheduled(h, date));

  // Completion % for each of the previous 6 days (oldest first), skipping days with no habits.
  const pastDone = new Set(
    (pastLogsRes.data ?? []).filter((l) => l.completed).map((l) => `${l.habit_id}|${l.log_date}`),
  );
  const recentCompletionPercents: number[] = [];
  for (let d = weekAgo; d < date; d = addDays(d, 1)) {
    const scheduled = allHabits.filter((h) => isScheduled(h, d));
    if (!scheduled.length) continue;
    const n = scheduled.filter((h) => pastDone.has(`${h.id}|${d}`)).length;
    recentCompletionPercents.push(Math.round((n / scheduled.length) * 100));
  }
  const prev = yesterdayRes.data?.mentor_response as MentorResponse | null | undefined;
  const yesterdaysSuggestion = prev?.change || prev?.do?.[0] || null;
  const done = new Set((logsRes.data ?? []).filter((l) => l.completed).map((l) => l.habit_id));
  const completed = habits.filter((h) => done.has(h.id)).map((h) => h.name);
  const missed = habits.filter((h) => !done.has(h.id)).map((h) => h.name);
  const study = studyRes.data ?? [];
  const journal = journalRes.data;

  const payload: MentorPayload = {
    date,
    habits: {
      completed,
      missed,
      completionPercent: habits.length ? Math.round((completed.length / habits.length) * 100) : 0,
    },
    studyMinutesToday: study.reduce((a, s) => a + (s.minutes ?? 0), 0),
    studySubjects: [...new Set(study.map((s) => s.subject).filter(Boolean) as string[])],
    mood: journal.mood,
    energy: journal.energy,
    feeling: journal.feeling,
    happyOrNew: journal.happy_moment,
    yesterdaysSuggestion,
    recentCompletionPercents,
  };

  let mentor;
  try {
    mentor = await askMentor(payload);
  } catch (e) {
    console.error("Gemini error", e);
    const msg = e instanceof Error ? e.message : "";
    return NextResponse.json(
      {
        error: msg.includes("GEMINI_API_KEY")
          ? msg
          : "Your mentor is taking a little nap 😴 Please try again in a moment.",
      },
      { status: 502 },
    );
  }

  const { error: saveError } = await supabase
    .from("journal_entries")
    .update({ mentor_response: mentor, mentor_at: new Date().toISOString() })
    .eq("id", journal.id);
  if (saveError) return NextResponse.json({ error: saveError.message }, { status: 500 });

  return NextResponse.json({ mentor });
}
