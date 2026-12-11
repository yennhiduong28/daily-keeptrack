"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Settings2, SkipForward, Tag } from "lucide-react";
import { recentSubjects } from "@/lib/data";
import { MODE_LABEL, useTimer } from "@/lib/timer";
import type { Settings } from "@/lib/types";
import { Button, Card, chipOff, chipOn, cx, ErrorNote, inputClass } from "@/components/ui";

function Ring({ progress }: { progress: number }) {
  const r = 120;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 260 260" className="absolute inset-0 h-full w-full -rotate-90">
      <circle cx="130" cy="130" r={r} fill="none" stroke="var(--color-orange-soft)" strokeWidth="10" strokeDasharray="2 9" strokeLinecap="round" />
      <circle
        cx="130"
        cy="130"
        r={r}
        fill="none"
        stroke="var(--color-orange)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        className="transition-[stroke-dashoffset] duration-300 ease-linear"
      />
    </svg>
  );
}

export function PomodoroTimer() {
  const t = useTimer();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    recentSubjects().then(setSubjects).catch(() => {});
  }, [t.lastLogged]);

  const m = Math.floor(t.secondsLeft / 60);
  const s = String(t.secondsLeft % 60).padStart(2, "0");
  const progress = t.totalSeconds ? 1 - t.secondsLeft / t.totalSeconds : 0;
  const longEvery = t.settings.long_every;
  const dots = t.mode === "long" ? longEvery : t.cycle % longEvery;

  return (
    <Card className="flex flex-col items-center">
      <div className="mb-4 flex w-full items-center justify-between">
        <div className="sketch-sm flex gap-1 border-2 border-cobalt/60 bg-canvas p-0.5 text-sm">
          {(["focus", "short", "long"] as const).map((mode) => (
            <span
              key={mode}
              className={cx(
                "sketch-sm px-2.5 py-0.5",
                t.mode === mode ? "bg-cobalt text-canvas" : "text-muted",
              )}
            >
              {MODE_LABEL[mode]}
            </span>
          ))}
        </div>
        <button
          onClick={() => setShowSettings((v) => !v)}
          className="sketch-blob p-1.5 text-cobalt hover:bg-orange-soft"
          aria-label="Timer settings"
        >
          <Settings2 size={16} />
        </button>
      </div>

      {showSettings && <TimerSettings onClose={() => setShowSettings(false)} />}

      <div className="relative my-2 h-60 w-60 sm:h-64 sm:w-64">
        <div className="sketch-blob absolute inset-3 border-[2.5px] border-cobalt" />
        <Ring progress={progress} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="tabular font-hand text-7xl font-bold text-cobalt">
            {m}:{s}
          </div>
          <div className="text-base text-muted">{MODE_LABEL[t.mode]}</div>
          <div className="mt-3 flex gap-1.5" aria-label={`${dots} of ${longEvery} sessions in this set`}>
            {Array.from({ length: longEvery }, (_, i) => (
              <span
                key={i}
                className={cx(
                  "sketch-blob h-2.5 w-2.5 border-2 border-cobalt",
                  i < dots ? "bg-pink" : "bg-canvas",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button variant="ghost" onClick={t.reset} aria-label="Reset">
          <RotateCcw size={16} /> Reset
        </Button>
        {t.status === "running" ? (
          <Button variant="primary" onClick={t.pause} className="min-w-28 py-2.5 text-base">
            <Pause size={18} /> Pause
          </Button>
        ) : (
          <Button variant="primary" onClick={t.start} className="min-w-28 py-2.5 text-base">
            <Play size={18} /> {t.status === "paused" ? "Resume" : "Start"}
          </Button>
        )}
        <Button variant="ghost" onClick={t.skip} aria-label="Skip">
          <SkipForward size={16} /> Skip
        </Button>
      </div>

      <div className="mt-6 w-full max-w-sm">
        <label className="mb-1.5 flex items-center gap-1.5 text-sm text-muted">
          <Tag size={12} /> Subject (optional)
        </label>
        <input
          className={inputClass}
          placeholder="e.g. Linear Algebra"
          value={t.subject}
          onChange={(e) => t.setSubject(e.target.value)}
          maxLength={60}
        />
        {subjects.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {subjects.map((sub) => (
              <button
                key={sub}
                onClick={() => t.setSubject(sub)}
                className={cx(
                  "sketch-pill border-2 px-2.5 py-0.5 text-sm",
                  t.subject === sub ? chipOn : chipOff,
                )}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {t.lastLogged && (
        <p className="mt-4 text-sm text-pink">
          ✓ Saved {t.lastLogged.minutes} minutes of focus time.
        </p>
      )}
      <p className="mt-4 text-center text-xs text-faint">
        Completed focus sessions are saved automatically. Skipped ones are not.
      </p>
    </Card>
  );
}

function TimerSettings({ onClose }: { onClose: () => void }) {
  const t = useTimer();
  const [draft, setDraft] = useState<Settings>(t.settings);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const field = (key: keyof Settings, label: string, max: number) => (
    <label className="text-xs text-muted">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={draft[key]}
        onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
        className={cx(inputClass, "mt-1")}
      />
    </label>
  );

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await t.updateSettings(draft);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sketch-sm mb-4 w-full border-2 border-dashed border-cobalt/60 bg-soft p-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {field("focus_minutes", "Focus (min)", 180)}
        {field("short_minutes", "Short break", 60)}
        {field("long_minutes", "Long break", 90)}
        {field("long_every", "Long break every", 12)}
      </div>
      <ErrorNote message={error} />
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={save} disabled={saving}>
          Save
        </Button>
      </div>
    </div>
  );
}
