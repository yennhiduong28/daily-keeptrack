"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createCountdown,
  deleteCountdown,
  listCountdowns,
  updateCountdown,
  type CountdownInput,
} from "@/lib/data";
import { sortCountdowns } from "@/lib/countdown";
import { useLiveQuery, useToday } from "@/lib/hooks";
import type { Countdown } from "@/lib/types";
import { CountdownTile } from "@/components/countdown-tile";
import {
  Button,
  Card,
  CardTitle,
  ErrorNote,
  IconButton,
  Skeleton,
  chipOff,
  chipOn,
  cx,
  inputClass,
} from "@/components/ui";

const EMOJIS = ["🎂", "🎉", "🎓", "✈️", "💍", "📚", "❤️", "⭐"];

const EMPTY: CountdownInput = { title: "", event_date: "", emoji: "🎂", repeat_yearly: false };

export function CountdownManager() {
  const today = useToday();
  const { data, error, refresh } = useLiveQuery(listCountdowns, [], ["countdowns"]);
  const [form, setForm] = useState<CountdownInput>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await refresh();
      return true;
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title || !form.event_date) {
      setActionError("Give it a name and a date 🙂");
      return;
    }
    const input = { ...form, title };
    const ok = await run(() =>
      editingId ? updateCountdown(editingId, input) : createCountdown(input),
    );
    if (ok) {
      setForm(EMPTY);
      setEditingId(null);
    }
  };

  const startEdit = (c: Countdown) => {
    setEditingId(c.id);
    setForm({
      title: c.title,
      event_date: c.event_date,
      emoji: c.emoji,
      repeat_yearly: c.repeat_yearly,
    });
    setActionError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY);
  };

  const sorted = data ? sortCountdowns(data, today) : null;

  const actions = (c: Countdown) => (
    <div className="flex shrink-0 flex-col">
      <IconButton label="Edit" onClick={() => startEdit(c)}>
        <Pencil size={15} />
      </IconButton>
      <IconButton
        label="Delete"
        onClick={() => {
          if (confirm(`Delete "${c.title}"?`)) run(() => deleteCountdown(c.id));
        }}
      >
        <Trash2 size={15} />
      </IconButton>
    </div>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle icon={editingId ? <Pencil size={18} /> : <Plus size={18} />}>
          {editingId ? "Edit countdown" : "New countdown"}
        </CardTitle>
        <form onSubmit={submit} className="space-y-3">
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Mom's birthday, Final exam, Trip to Đà Lạt"
            className={inputClass}
            maxLength={120}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex-1 text-sm text-muted">
              {form.repeat_yearly ? "Date (birthday or first date)" : "Date"}
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className={cx(inputClass, "mt-1 min-h-11")}
              />
            </label>
            <label className="sketch-sm flex cursor-pointer items-center gap-2 self-start border-2 border-dashed border-cobalt/60 px-3 py-2 text-[15px] text-cobalt sm:mt-5">
              <input
                type="checkbox"
                checked={form.repeat_yearly}
                onChange={(e) => setForm({ ...form, repeat_yearly: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-orange)]"
              />
              Repeat every year
            </label>
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">Sticker</div>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm({ ...form, emoji: form.emoji === em ? null : em })}
                  className={cx(
                    "sketch-blob h-10 w-10 border-2 text-xl transition-all",
                    form.emoji === em ? cx(chipOn, "-rotate-6 bg-orange") : chipOff,
                  )}
                  aria-pressed={form.emoji === em}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
          <ErrorNote message={actionError} />
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button type="button" variant="ghost" onClick={cancelEdit}>
                <X size={15} /> Cancel
              </Button>
            )}
            <Button type="submit" variant="primary" disabled={busy}>
              {editingId ? "Save changes" : (
                <>
                  <Plus size={16} /> Add countdown
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {error && <ErrorNote message={error} />}
      {!sorted && !error && <Skeleton className="h-40" />}

      {sorted && (
        <Card alt>
          <CardTitle>Upcoming · {sorted.upcoming.length}</CardTitle>
          {sorted.upcoming.length === 0 ? (
            <p className="text-sm text-muted">Nothing to count down to yet. Add your first one above!</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {sorted.upcoming.map((s, i) => (
                <CountdownTile
                  key={s.countdown.id}
                  status={s}
                  index={i}
                  actions={actions(s.countdown)}
                />
              ))}
            </div>
          )}
        </Card>
      )}

      {sorted && sorted.past.length > 0 && (
        <Card>
          <CardTitle>Already happened · {sorted.past.length}</CardTitle>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {sorted.past.map((s, i) => (
              <CountdownTile key={s.countdown.id} status={s} index={i} actions={actions(s.countdown)} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
