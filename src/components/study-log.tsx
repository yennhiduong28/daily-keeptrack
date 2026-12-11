"use client";

import { useState } from "react";
import { ListPlus, Trash2 } from "lucide-react";
import { addStudy, deleteStudy, listStudy } from "@/lib/data";
import { formatMinutes, relativeLabel } from "@/lib/dates";
import { useLiveQuery } from "@/lib/hooks";
import { Button, Card, CardTitle, ErrorNote, IconButton, inputClass, cx } from "@/components/ui";

export function ManualStudyForm({ date }: { date: string }) {
  const [minutes, setMinutes] = useState("30");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(minutes));
    if (!n || n < 1 || n > 1440) {
      setError("Enter minutes between 1 and 1440.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addStudy(date, n, subject.trim() || null, "manual");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle icon={<ListPlus size={16} />}>Log study time manually</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={1440}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          className={cx(inputClass, "sm:w-28")}
          aria-label="Minutes"
          placeholder="Minutes"
        />
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className={inputClass}
          placeholder="Subject (optional)"
          maxLength={60}
        />
        <Button type="submit" variant="primary" disabled={busy} className="shrink-0">
          {saved ? "Saved ✓" : "Add session"}
        </Button>
      </form>
      <div className="mt-2">
        <ErrorNote message={error} />
      </div>
    </Card>
  );
}

export function StudySessionList({ date }: { date: string }) {
  const { data, error } = useLiveQuery(() => listStudy(date, date), [date], ["study_sessions"]);
  const total = (data ?? []).reduce((a, s) => a + s.minutes, 0);
  return (
    <Card alt>
      <CardTitle right={<span className="tabular text-sm text-muted">{formatMinutes(total)}</span>}>
        Sessions · {relativeLabel(date)}
      </CardTitle>
      <ErrorNote message={error} />
      {data && data.length === 0 && <p className="text-sm text-muted">No study sessions yet.</p>}
      <ul className="divide-y-2 divide-dashed divide-cobalt/25">
        {data?.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <span className="font-hand text-xl font-bold text-cobalt">{formatMinutes(s.minutes)}</span>
              <span className="ml-2 truncate text-muted">{s.subject || "Untagged"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="sketch-pill border-2 border-orange/70 bg-orange-soft px-2 py-0.5 text-xs text-ink">
                {s.source === "pomodoro" ? "Pomodoro" : "Manual"}
              </span>
              <IconButton
                label="Delete session"
                onClick={() => {
                  if (confirm("Delete this study session?")) deleteStudy(s.id);
                }}
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
