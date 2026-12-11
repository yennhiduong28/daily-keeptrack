export type Habit = {
  id: string;
  name: string;
  position: number;
  start_date: string;
  archived_on: string | null;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  log_date: string;
  completed: boolean;
};

export type StudySession = {
  id: string;
  session_date: string;
  minutes: number;
  subject: string | null;
  source: "pomodoro" | "manual";
  created_at: string;
};

export type MentorResponse = {
  encouragement: string;
  /** The single most important thing to change tomorrow (older entries may not have it). */
  change?: string;
  /** Concrete steps for tomorrow. */
  do: string[];
  dont: string[];
};

export type Countdown = {
  id: string;
  title: string;
  event_date: string; // YYYY-MM-DD
  emoji: string | null;
  repeat_yearly: boolean;
  created_at: string;
};

export type Mood = "happy" | "calm" | "motivated" | "tired" | "stressed" | "sad";

export type JournalEntry = {
  id: string;
  entry_date: string;
  mood: Mood | null;
  energy: number | null;
  feeling: string | null;
  happy_moment: string | null;
  mentor_response: MentorResponse | null;
  mentor_at: string | null;
};

export type Settings = {
  focus_minutes: number;
  short_minutes: number;
  long_minutes: number;
  long_every: number;
};

export const DEFAULT_SETTINGS: Settings = {
  focus_minutes: 25,
  short_minutes: 5,
  long_minutes: 15,
  long_every: 4,
};

export const MOODS: { value: Mood; label: string; emoji: string }[] = [
  { value: "happy", label: "Happy", emoji: "😊" },
  { value: "calm", label: "Calm", emoji: "😌" },
  { value: "motivated", label: "Motivated", emoji: "🔥" },
  { value: "tired", label: "Tired", emoji: "😴" },
  { value: "stressed", label: "Stressed", emoji: "😣" },
  { value: "sad", label: "Sad", emoji: "😢" },
];

export const moodInfo = (m: Mood | null | undefined) => MOODS.find((x) => x.value === m);
