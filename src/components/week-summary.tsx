"use client";

import { useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight, Smile, Target } from "lucide-react";
import { listHabits, listJournal, listLogs, listStudy } from "@/lib/data";
import {
  addDays,
  formatMinutes,
  formatShort,
  isScheduled,
  weekDays,
  weekStart,
  weekdayShort,
} from "@/lib/dates";
import { useLiveQuery, useToday } from "@/lib/hooks";
import { moodInfo } from "@/lib/types";
import {
  Card,
  CardTitle,
  ErrorNote,
  IconButton,
  PageHeader,
  ProgressBar,
  Skeleton,
  Stat,
  cx,
} from "@/components/ui";

export function WeekSummary() {
  const today = useToday();
  const [start, setStart] = useState(() => weekStart(today));
  const end = addDays(start, 6);
  const days = weekDays(start);
  const isCurrentWeek = start === weekStart(today);

  const { data, error } = useLiveQuery(
    async () => {
      const [habits, logs, study, journal] = await Promise.all([
        listHabits(),
        listLogs(start, end),
        listStudy(start, end),
        listJournal(start, end),
      ]);
      return { habits, logs, study, journal };
    },
    [start],
    ["habits", "habit_logs", "study_sessions", "journal_entries"],
  );

  const header = (
    <PageHeader
      title="Weekly summary"
      subtitle={`${formatShort(start)} – ${formatShort(end)}`}
      right={
        <div className="sketch-sm flex items-center gap-1 border-2 border-cobalt bg-canvas p-0.5">
          <IconButton label="Previous week" onClick={() => setStart(addDays(start, -7))}>
            <ChevronLeft size={16} />
          </IconButton>
          <button
            className="px-2 text-base text-cobalt disabled:text-faint"
            onClick={() => setStart(weekStart(today))}
            disabled={isCurrentWeek}
          >
            This week
          </button>
          <IconButton
            label="Next week"
            disabled={isCurrentWeek}
            onClick={() => setStart(addDays(start, 7))}
          >
            <ChevronRight size={16} />
          </IconButton>
        </div>
      }
    />
  );

  if (!data) {
    return (
      <>
        {header}
        {error ? <ErrorNote message={error} /> : <Skeleton className="h-96" />}
      </>
    );
  }

  // ----- Habits: only days up to today count as scheduled -----
  const countedDays = days.filter((d) => d <= today);
  const doneSet = new Set(
    data.logs.filter((l) => l.completed).map((l) => `${l.habit_id}|${l.log_date}`),
  );
  const perHabit = data.habits
    .map((h) => {
      const scheduled = countedDays.filter((d) => isScheduled(h, d));
      const done = scheduled.filter((d) => doneSet.has(`${h.id}|${d}`)).length;
      return { habit: h, scheduled: scheduled.length, done, byDay: days.map((d) => ({
        day: d,
        scheduled: d <= today && isScheduled(h, d),
        done: doneSet.has(`${h.id}|${d}`),
      })) };
    })
    .filter((x) => x.scheduled > 0);
  const totalScheduled = perHabit.reduce((a, x) => a + x.scheduled, 0);
  const totalDone = perHabit.reduce((a, x) => a + x.done, 0);
  const weekPct = totalScheduled ? Math.round((totalDone / totalScheduled) * 100) : 0;

  // ----- Study -----
  const minutesByDay = days.map((d) =>
    data.study.filter((s) => s.session_date === d).reduce((a, s) => a + s.minutes, 0),
  );
  const weekMinutes = minutesByDay.reduce((a, b) => a + b, 0);
  const maxMinutes = Math.max(60, ...minutesByDay);
  const bySubject = Object.entries(
    data.study.reduce<Record<string, number>>((acc, s) => {
      const k = s.subject || "Untagged";
      acc[k] = (acc[k] ?? 0) + s.minutes;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  // ----- Mood -----
  const journalByDay = new Map(data.journal.map((j) => [j.entry_date, j]));
  const energies = data.journal.map((j) => j.energy).filter((e): e is number => !!e);
  const avgEnergy = energies.length
    ? (energies.reduce((a, b) => a + b, 0) / energies.length).toFixed(1)
    : "–";

  return (
    <>
      {header}
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Habit completion" value={`${weekPct}%`} sub={`${totalDone}/${totalScheduled} checks`} />
          <Stat label="Study time" value={formatMinutes(weekMinutes)} sub={`${(weekMinutes / 60).toFixed(1)} hours`} />
          <Stat label="Check-ins" value={`${data.journal.length}/7`} sub={`Avg energy ${avgEnergy}`} />
        </div>

        <Card>
          <CardTitle icon={<Target size={16} />} right={<span className="tabular text-sm text-muted">{weekPct}%</span>}>
            Habit consistency
          </CardTitle>
          <ProgressBar value={weekPct} className="mb-4" />
          {perHabit.length === 0 ? (
            <p className="text-sm text-muted">No habits were scheduled this week.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-faint">
                    <th className="pb-2 text-left font-normal">Habit</th>
                    {days.map((d) => (
                      <th key={d} className="w-7 pb-2 text-center font-normal">
                        {weekdayShort(d).slice(0, 1)}
                      </th>
                    ))}
                    <th className="pb-2 pl-2 text-right font-normal">Days</th>
                  </tr>
                </thead>
                <tbody>
                  {perHabit.map(({ habit, scheduled, done, byDay }) => (
                    <tr key={habit.id} className="border-t-2 border-dashed border-cobalt/25">
                      <td className="max-w-[9rem] truncate py-2 pr-2 text-ink">{habit.name}</td>
                      {byDay.map((c) => (
                        <td key={c.day} className="py-2 text-center">
                          <span
                            className={cx(
                              "sketch-blob inline-block h-5 w-5",
                              !c.scheduled
                                ? "bg-transparent"
                                : c.done
                                  ? "border-2 border-cobalt bg-orange"
                                  : "border-2 border-dashed border-cobalt/40 bg-canvas",
                            )}
                          />
                        </td>
                      ))}
                      <td className="tabular whitespace-nowrap py-2 pl-2 text-right text-muted">
                        {done}/{scheduled} · {Math.round((done / scheduled) * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card alt>
          <CardTitle
            icon={<BarChart3 size={16} />}
            right={<span className="tabular text-sm text-muted">{formatMinutes(weekMinutes)}</span>}
          >
            Study hours by day
          </CardTitle>
          <div className="flex h-44 items-end gap-2 pt-4">
            {days.map((d, i) => {
              const m = minutesByDay[i];
              return (
                <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="tabular text-[11px] text-muted">{m ? formatMinutes(m) : ""}</span>
                  <div
                    className={cx(
                      "w-full max-w-10 border-2 border-b-0 border-cobalt transition-[height] duration-500",
                      d === today ? "bg-pink" : "bg-orange",
                    )}
                    style={{
                      height: `${(m / maxMinutes) * 100}%`,
                      minHeight: m ? 4 : 0,
                      borderRadius: "12px 5px 0 0 / 8px 12px 0 0",
                    }}
                  />
                  <span
                    className={cx("text-sm", d === today ? "text-pink" : "text-muted")}
                  >
                    {weekdayShort(d)}
                  </span>
                </div>
              );
            })}
          </div>
          {bySubject.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 border-t-2 border-dashed border-cobalt/30 pt-3">
              {bySubject.map(([subject, m]) => (
                <span key={subject} className="sketch-pill border-2 border-cobalt/50 bg-canvas px-2.5 py-0.5 text-sm text-cobalt">
                  {subject} · {formatMinutes(m)}
                </span>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle icon={<Smile size={16} />}>Mood & reflection timeline</CardTitle>
          <ol className="space-y-0">
            {days.map((d) => {
              const j = journalByDay.get(d);
              const mood = moodInfo(j?.mood);
              const takeaway = j?.mentor_response?.change || j?.mentor_response?.do?.[0];
              return (
                <li key={d} className="flex gap-3 border-t-2 border-dashed border-cobalt/25 py-3 first:border-t-0 first:pt-0">
                  <div className="w-12 shrink-0 text-xs text-muted">
                    <div className="font-hand text-xl font-bold leading-none text-cobalt">{weekdayShort(d)}</div>
                    {formatShort(d)}
                  </div>
                  {j ? (
                    <div className="min-w-0 flex-1 space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-ink">
                          {mood ? `${mood.emoji} ${mood.label}` : "No mood"}
                        </span>
                        {j.energy && (
                          <span className="sketch-pill border-2 border-orange/70 bg-orange-soft px-2 py-0.5 text-xs text-ink">
                            Energy {j.energy}/5
                          </span>
                        )}
                      </div>
                      {j.happy_moment && (
                        <p className="text-muted">
                          <span className="text-faint">Happy: </span>
                          {j.happy_moment}
                        </p>
                      )}
                      {takeaway && (
                        <p className="text-muted">
                          <span className="text-faint">Mentor: </span>
                          {takeaway}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-faint">{d > today ? "" : "No check-in"}</p>
                  )}
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </>
  );
}
