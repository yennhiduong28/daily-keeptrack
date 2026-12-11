"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { addStudy, getSettings, saveSettings } from "@/lib/data";
import { toKey } from "@/lib/dates";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";

export type TimerMode = "focus" | "short" | "long";
export type TimerStatus = "idle" | "running" | "paused";

type Persisted = {
  mode: TimerMode;
  status: TimerStatus;
  endsAt: number | null; // epoch ms, when running
  remaining: number; // seconds, when idle/paused
  cycle: number; // completed focus sessions in the current set
  subject: string;
};

type TimerContextValue = Persisted & {
  secondsLeft: number;
  totalSeconds: number;
  settings: Settings;
  lastLogged: { minutes: number; at: number } | null;
  start: () => void;
  pause: () => void;
  reset: () => void;
  skip: () => void;
  setSubject: (s: string) => void;
  updateSettings: (s: Settings) => Promise<void>;
};

const STORAGE_KEY = "dailyflow.timer.v1";
const LOGGED_KEY = "dailyflow.timer.lastLoggedEndsAt";
const TimerContext = createContext<TimerContextValue | null>(null);

const durationFor = (mode: TimerMode, s: Settings) =>
  (mode === "focus" ? s.focus_minutes : mode === "short" ? s.short_minutes : s.long_minutes) * 60;

export const MODE_LABEL: Record<TimerMode, string> = {
  focus: "Focus",
  short: "Short break",
  long: "Long break",
};

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18, 0.36].forEach((t, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = [660, 880, 990][i];
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.4);
    });
    navigator.vibrate?.(200);
  } catch {
    /* sound is optional */
  }
}

function notify(title: string, body: string) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/icons/icon-192.png" });
    }
  } catch {
    /* notifications are optional */
  }
}

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [state, setState] = useState<Persisted>(() => {
    const fallback: Persisted = {
      mode: "focus",
      status: "idle",
      endsAt: null,
      remaining: DEFAULT_SETTINGS.focus_minutes * 60,
      cycle: 0,
      subject: "",
    };
    if (typeof window === "undefined") return fallback;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    } catch {
      return fallback;
    }
  });
  const [now, setNow] = useState(() => Date.now());
  const [lastLogged, setLastLogged] = useState<TimerContextValue["lastLogged"]>(null);
  const settingsRef = useRef(settings);
  const stateRef = useRef(state);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Hide the "saved" note after a minute.
  useEffect(() => {
    if (!lastLogged) return;
    const id = setTimeout(() => setLastLogged(null), 60_000);
    return () => clearTimeout(id);
  }, [lastLogged]);

  // Load the user's saved intervals.
  useEffect(() => {
    getSettings()
      .then((s) => {
        setSettings(s);
        setState((prev) =>
          prev.status === "idle" ? { ...prev, remaining: durationFor(prev.mode, s) } : prev,
        );
      })
      .catch(() => {});
  }, []);

  // Persist + keep other tabs in sync.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) setState(JSON.parse(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const secondsLeft =
    state.status === "running" && state.endsAt
      ? Math.max(0, Math.ceil((state.endsAt - now) / 1000))
      : state.remaining;
  const totalSeconds = durationFor(state.mode, settings);

  const advance = useCallback((prev: Persisted, completedFocus: boolean): Persisted => {
    const s = settingsRef.current;
    let cycle = prev.cycle;
    let next: TimerMode;
    if (prev.mode === "focus") {
      if (completedFocus) cycle += 1;
      next = cycle > 0 && cycle % s.long_every === 0 ? "long" : "short";
    } else {
      if (prev.mode === "long") cycle = 0;
      next = "focus";
    }
    return {
      ...prev,
      mode: next,
      status: "idle",
      endsAt: null,
      remaining: durationFor(next, s),
      cycle,
    };
  }, []);

  // Called when a running session reaches zero (also on reopen if it ended while closed).
  const finish = useCallback(
    (finished: Persisted) => {
      setState((prev) => advance(prev, prev.mode === "focus"));
      chime();
      if (finished.mode === "focus") {
        // Guard against double-logging from two open tabs.
        const stamp = String(finished.endsAt);
        if (localStorage.getItem(LOGGED_KEY) !== stamp) {
          localStorage.setItem(LOGGED_KEY, stamp);
          const minutes = settingsRef.current.focus_minutes;
          addStudy(
            toKey(new Date(finished.endsAt!)),
            minutes,
            finished.subject.trim() || null,
            "pomodoro",
          )
            .then(() => setLastLogged({ minutes, at: Date.now() }))
            .catch(() => localStorage.removeItem(LOGGED_KEY));
        }
        notify("Focus session done 🎉", "Time for a break. Your study time was saved.");
      } else {
        notify("Break is over", "Ready for the next focus session?");
      }
    },
    [advance],
  );

  // Tick while running.
  useEffect(() => {
    if (state.status !== "running") return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const cur = stateRef.current;
      if (cur.status === "running" && cur.endsAt && t >= cur.endsAt) {
        stateRef.current = { ...cur, status: "idle" }; // prevent a second finish before re-render
        finish(cur);
      }
    };
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [state.status, finish]);

  // Show the countdown in the tab title.
  useEffect(() => {
    const base = "Daily Flow";
    if (state.status === "idle") {
      document.title = base;
      return;
    }
    const m = Math.floor(secondsLeft / 60);
    const s = String(secondsLeft % 60).padStart(2, "0");
    document.title = `${m}:${s} · ${MODE_LABEL[state.mode]}`;
    return () => {
      document.title = base;
    };
  }, [secondsLeft, state.status, state.mode]);

  const start = useCallback(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    setNow(Date.now());
    setState((prev) =>
      prev.status === "running"
        ? prev
        : { ...prev, status: "running", endsAt: Date.now() + prev.remaining * 1000 },
    );
  }, []);

  const pause = useCallback(() => {
    setState((prev) =>
      prev.status !== "running" || !prev.endsAt
        ? prev
        : {
            ...prev,
            status: "paused",
            remaining: Math.max(1, Math.ceil((prev.endsAt - Date.now()) / 1000)),
            endsAt: null,
          },
    );
  }, []);

  const reset = useCallback(() => {
    setState((prev) => ({
      ...prev,
      status: "idle",
      endsAt: null,
      remaining: durationFor(prev.mode, settingsRef.current),
    }));
  }, []);

  const skip = useCallback(() => setState((prev) => advance(prev, false)), [advance]);

  const setSubject = useCallback((subject: string) => setState((p) => ({ ...p, subject })), []);

  const updateSettings = useCallback(async (s: Settings) => {
    await saveSettings(s);
    setSettings(s);
    setState((prev) =>
      prev.status === "idle" ? { ...prev, remaining: durationFor(prev.mode, s) } : prev,
    );
  }, []);

  const value = useMemo<TimerContextValue>(
    () => ({
      ...state,
      secondsLeft,
      totalSeconds,
      settings,
      lastLogged,
      start,
      pause,
      reset,
      skip,
      setSubject,
      updateSettings,
    }),
    [state, secondsLeft, totalSeconds, settings, lastLogged, start, pause, reset, skip, setSubject, updateSettings],
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used inside TimerProvider");
  return ctx;
}
