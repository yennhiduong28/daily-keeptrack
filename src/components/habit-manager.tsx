"use client";

import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createHabit,
  deleteHabit,
  listHabits,
  renameHabit,
  saveHabitOrder,
  setHabitArchived,
} from "@/lib/data";
import { formatShort } from "@/lib/dates";
import { useLiveQuery, useToday } from "@/lib/hooks";
import type { Habit } from "@/lib/types";
import { Button, Card, CardTitle, ErrorNote, IconButton, Skeleton, cx, inputClass } from "@/components/ui";

const SUGGESTIONS = ["Read 20 mins", "Exercise", "Review Data Science notes", "Drink 2L water", "Sleep before 11pm"];

export function HabitManager() {
  const today = useToday();
  const { data: habits, error, refresh } = useLiveQuery(listHabits, [], ["habits"]);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const active = (habits ?? []).filter((h) => !h.archived_on);
  const archived = (habits ?? []).filter((h) => h.archived_on);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const add = (habitName: string) => {
    const n = habitName.trim();
    if (!n) return;
    const nextPos = Math.max(-1, ...(habits ?? []).map((h) => h.position)) + 1;
    run(async () => {
      await createHabit(n, nextPos, today);
      setName("");
    });
  };

  const move = (index: number, dir: -1 | 1) => {
    const order = [...active];
    const j = index + dir;
    if (j < 0 || j >= order.length) return;
    [order[index], order[j]] = [order[j], order[index]];
    run(() => saveHabitOrder([...order, ...archived].map((h) => h.id)));
  };

  const startEdit = (h: Habit) => {
    setEditing(h.id);
    setEditName(h.name);
  };

  const saveEdit = (id: string) => {
    const n = editName.trim();
    if (!n) return;
    run(async () => {
      await renameHabit(id, n);
      setEditing(null);
    });
  };

  if (!habits) return error ? <ErrorNote message={error} /> : <Skeleton className="h-64" />;

  return (
    <div className="space-y-4">
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add(name);
          }}
          className="flex gap-2"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New habit, e.g. Read 20 mins"
            className={inputClass}
            maxLength={120}
          />
          <Button type="submit" variant="primary" disabled={busy || !name.trim()} className="shrink-0">
            <Plus size={16} /> Add
          </Button>
        </form>
        {active.length === 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => add(s)}
                className="sketch-pill border-2 border-dashed border-cobalt/60 px-2.5 py-1 text-sm text-cobalt hover:bg-orange-soft"
              >
                + {s}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2">
          <ErrorNote message={actionError} />
        </div>
      </Card>

      <Card>
        <CardTitle>Active habits · {active.length}</CardTitle>
        {active.length === 0 && <p className="text-sm text-muted">No active habits yet.</p>}
        <ul className="divide-y-2 divide-dashed divide-cobalt/25">
          {active.map((h, i) => (
            <li key={h.id} className="flex items-center gap-2 py-2">
              <div className="flex flex-col">
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0 || busy}
                  className="text-cobalt/60 hover:text-orange disabled:opacity-20"
                  aria-label="Move up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === active.length - 1 || busy}
                  className="text-cobalt/60 hover:text-orange disabled:opacity-20"
                  aria-label="Move down"
                >
                  <ArrowDown size={14} />
                </button>
              </div>

              {editing === h.id ? (
                <form
                  className="flex flex-1 items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEdit(h.id);
                  }}
                >
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={cx(inputClass, "py-1")}
                    maxLength={120}
                  />
                  <IconButton label="Save" type="submit">
                    <Check size={16} />
                  </IconButton>
                  <IconButton label="Cancel" type="button" onClick={() => setEditing(null)}>
                    <X size={16} />
                  </IconButton>
                </form>
              ) : (
                <>
                  <span className="flex-1 text-[17px] text-ink">{h.name}</span>
                  <IconButton label="Rename" onClick={() => startEdit(h)}>
                    <Pencil size={14} />
                  </IconButton>
                  <IconButton
                    label="Archive"
                    onClick={() => run(() => setHabitArchived(h.id, today))}
                  >
                    <Archive size={14} />
                  </IconButton>
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {archived.length > 0 && (
        <Card alt>
          <CardTitle>Archived · {archived.length}</CardTitle>
          <p className="mb-2 text-xs text-faint">
            Archived habits stop appearing from the day you archive them. Past logs are kept.
          </p>
          <ul className="divide-y-2 divide-dashed divide-cobalt/25">
            {archived.map((h) => (
              <li key={h.id} className="flex items-center gap-2 py-2">
                <span className="flex-1 text-sm text-muted">
                  {h.name}
                  <span className="ml-2 text-xs text-faint">since {formatShort(h.archived_on!)}</span>
                </span>
                <IconButton label="Restore" onClick={() => run(() => setHabitArchived(h.id, null))}>
                  <ArchiveRestore size={14} />
                </IconButton>
                <IconButton
                  label="Delete forever"
                  onClick={() => {
                    if (confirm(`Delete "${h.name}" and all its history? This cannot be undone.`)) {
                      run(() => deleteHabit(h.id));
                    }
                  }}
                >
                  <Trash2 size={14} />
                </IconButton>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
