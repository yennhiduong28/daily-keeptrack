"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CheckSquare } from "lucide-react";
import { listHabits, listLogs, setHabitDone } from "@/lib/data";
import { isScheduled } from "@/lib/dates";
import { useLiveQuery } from "@/lib/hooks";
import { Card, CardTitle, ErrorNote, ProgressBar, Skeleton, cx } from "@/components/ui";

export function HabitChecklist({ date }: { date: string }) {
  const { data, error, refresh } = useLiveQuery(
    async () => {
      const [habits, logs] = await Promise.all([listHabits(), listLogs(date, date)]);
      return { habits, logs };
    },
    [date],
    ["habits", "habit_logs"],
  );
  // Optimistic overrides while a save is in flight.
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!data) {
    return (
      <Card>
        <CardTitle icon={<CheckSquare size={16} />}>Habits</CardTitle>
        {error ? <ErrorNote message={error} /> : <Skeleton className="h-24" />}
      </Card>
    );
  }

  const habits = data.habits.filter((h) => isScheduled(h, date));
  const doneMap = new Map(data.logs.map((l) => [l.habit_id, l.completed]));
  const isDone = (id: string) => pending[id] ?? doneMap.get(id) ?? false;
  const doneCount = habits.filter((h) => isDone(h.id)).length;
  const pct = habits.length ? Math.round((doneCount / habits.length) * 100) : 0;

  const toggle = async (id: string) => {
    const next = !isDone(id);
    setPending((p) => ({ ...p, [id]: next }));
    setSaveError(null);
    try {
      await setHabitDone(id, date, next);
      await refresh();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setPending((p) => {
        const { [id]: _drop, ...rest } = p;
        void _drop;
        return rest;
      });
    }
  };

  return (
    <Card>
      <CardTitle icon={<CheckSquare size={16} />}>Habits</CardTitle>

      {habits.length === 0 ? (
        <p className="text-sm text-muted">
          No habits for this day yet.{" "}
          <Link href="/habits" className="text-pink underline decoration-wavy underline-offset-4">
            Add your first habit
          </Link>
        </p>
      ) : (
        <>
          <div className="mb-4">
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="text-ink">
                {doneCount}/{habits.length} habits completed
              </span>
              <span className="tabular text-muted">{pct}%</span>
            </div>
            <ProgressBar value={pct} />
          </div>
          <ul className="-mx-2">
            {habits.map((h) => {
              const done = isDone(h.id);
              return (
                <li key={h.id}>
                  <button
                    onClick={() => toggle(h.id)}
                    className="sketch-sm flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors hover:bg-orange-soft/60"
                    role="checkbox"
                    aria-checked={done}
                  >
                    <span
                      className={cx(
                        "sketch-blob flex h-6 w-6 shrink-0 items-center justify-center border-[2.5px] transition-all",
                        done
                          ? "rotate-3 border-cobalt bg-orange text-canvas"
                          : "border-cobalt bg-canvas",
                      )}
                    >
                      {done && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span
                      className={cx(
                        "text-[17px] transition-colors",
                        done ? "text-faint line-through decoration-pink decoration-2" : "text-ink",
                      )}
                    >
                      {h.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="mt-2">
        <ErrorNote message={saveError} />
      </div>
    </Card>
  );
}
