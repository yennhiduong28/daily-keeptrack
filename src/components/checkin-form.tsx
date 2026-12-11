"use client";

import { useState } from "react";
import { Sparkles, Save } from "lucide-react";
import { getJournal, saveJournal } from "@/lib/data";
import { useLiveQuery } from "@/lib/hooks";
import { MOODS, type Mood, type MentorResponse } from "@/lib/types";
import { MentorCard } from "@/components/mentor-card";
import { Button, Card, ErrorNote, Skeleton, chipOff, chipOn, cx, inputClass } from "@/components/ui";

export function CheckinForm({ date }: { date: string }) {
  const { data: entry, loading, refresh } = useLiveQuery(
    () => getJournal(date),
    [date],
    ["journal_entries"],
  );

  const [mood, setMood] = useState<Mood | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [feeling, setFeeling] = useState("");
  const [happy, setHappy] = useState("");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "mentor">("idle");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Fill the form from the saved entry when it loads or changes on another
  // device, unless the user is mid-edit.
  const [syncedFrom, setSyncedFrom] = useState<typeof entry>(undefined);
  if (entry !== undefined && entry !== syncedFrom && !dirty) {
    setSyncedFrom(entry);
    setMood(entry?.mood ?? null);
    setEnergy(entry?.energy ?? null);
    setFeeling(entry?.feeling ?? "");
    setHappy(entry?.happy_moment ?? "");
  }

  const edit = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
    setSaved(false);
  };

  const fields = () => ({
    mood,
    energy,
    feeling: feeling.trim() || null,
    happy_moment: happy.trim() || null,
  });

  const saveOnly = async () => {
    setStatus("saving");
    setError(null);
    try {
      await saveJournal(date, fields());
      setDirty(false);
      setSaved(true);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setStatus("idle");
    }
  };

  const submitAndTalk = async () => {
    if (!mood) {
      setError("Pick a mood first 🙂");
      return;
    }
    setStatus("mentor");
    setError(null);
    try {
      await saveJournal(date, fields());
      setDirty(false);
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }),
      });
      const body = (await res.json()) as { mentor?: MentorResponse; error?: string };
      if (!res.ok) throw new Error(body.error || "The mentor could not answer right now.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setStatus("idle");
    }
  };

  if (loading) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-4">
      <Card>
        <div className="space-y-6">
          <div>
            <h2 className="mb-2.5 font-hand text-2xl font-bold leading-none text-cobalt">How’s your mood?</h2>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => edit(setMood)(m.value)}
                  className={cx(
                    "sketch-pill flex items-center gap-1.5 border-2 px-3 py-1.5 text-[15px] transition-all",
                    mood === m.value ? cx(chipOn, "-rotate-2") : chipOff,
                  )}
                  aria-pressed={mood === m.value}
                >
                  <span>{m.emoji}</span>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2.5 font-hand text-2xl font-bold leading-none text-cobalt">
              Energy level <span className="font-sans text-sm font-normal text-faint">(optional)</span>
            </h2>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => edit(setEnergy)(energy === n ? null : n)}
                  className={cx(
                    "sketch-blob h-11 w-11 border-2 font-hand text-2xl font-bold transition-all",
                    energy === n ? "border-cobalt bg-orange text-canvas" : chipOff,
                  )}
                  aria-pressed={energy === n}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-faint">1 = drained · 5 = full of energy</p>
          </div>

          <label className="block">
            <span className="mb-2 block font-hand text-2xl font-bold leading-tight text-cobalt">
              How are you feeling right now?
            </span>
            <textarea
              rows={3}
              value={feeling}
              onChange={(e) => edit(setFeeling)(e.target.value)}
              className={cx(inputClass, "resize-y leading-relaxed")}
              placeholder="A little tired but proud of today…"
              maxLength={2000}
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-hand text-2xl font-bold leading-tight text-cobalt">
              What made you happy today, or did anything new happen?
            </span>
            <textarea
              rows={3}
              value={happy}
              onChange={(e) => edit(setHappy)(e.target.value)}
              className={cx(inputClass, "resize-y leading-relaxed")}
              placeholder="Had coffee with a friend, finally understood eigenvectors…"
              maxLength={2000}
            />
          </label>

          <ErrorNote message={error} />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button onClick={saveOnly} disabled={status !== "idle"}>
              <Save size={15} /> {saved ? "Saved ✓" : "Save"}
            </Button>
            <Button
              variant="primary"
              onClick={submitAndTalk}
              disabled={status !== "idle"}
              className="py-2.5 text-base"
            >
              <Sparkles size={16} />
              {status === "mentor"
                ? "Your mentor is writing…"
                : entry?.mentor_response
                  ? "Update Day & Ask Mentor Again"
                  : "Submit Day & See What to Change Tomorrow"}
            </Button>
          </div>
        </div>
      </Card>

      {status === "mentor" && <Skeleton className="h-48" />}
      {status !== "mentor" && entry?.mentor_response && (
        <MentorCard response={entry.mentor_response} />
      )}
    </div>
  );
}
