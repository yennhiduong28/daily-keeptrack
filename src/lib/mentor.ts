import { GoogleGenerativeAI, SchemaType, type ResponseSchema } from "@google/generative-ai";
import type { MentorResponse } from "@/lib/types";

export type MentorPayload = {
  date: string;
  habits: {
    completed: string[];
    missed: string[];
    completionPercent: number;
  };
  studyMinutesToday: number;
  studySubjects: string[];
  mood: string | null;
  energy: number | null;
  feeling: string | null;
  happyOrNew: string | null;
  /** What the mentor suggested changing yesterday, if anything, to follow up on. */
  yesterdaysSuggestion: string | null;
  /** Habit completion % for each of the previous days (oldest first), for patterns. */
  recentCompletionPercents: number[];
};

const SYSTEM_PROMPT = `You are a warm, cute, supportive personal mentor for a student who tracks habits, study time and feelings each day.

Tone: friendly, affectionate and gentle, like a caring older sibling or favourite teacher. Use a few light emojis (about 3-6 total), never robotic, never harsh, never preachy. Speak directly to the user as "you". Keep it concise and specific to their actual data. Never invent facts that are not in the data.

The most important job: tell the user clearly WHAT TO CHANGE TOMORROW, based on today's data.

Always return JSON with exactly four parts:
1. "encouragement": 2-3 sentences. Celebrate specific wins (name actual habits they completed, their study time, and their happy moments). If it was a tough or low-completion day, or their mood is low, comfort them warmly first and normalise it. If "yesterdaysSuggestion" is present, briefly say whether today's data shows they followed it.
2. "change": ONE sentence naming the single most important change for tomorrow compared with today, and why, tied to today's data (for example a missed habit, low energy, little study time, or stress). Start with "Tomorrow, ".
3. "do": exactly 3 concrete action steps for tomorrow that make the change happen. Each is one short sentence that starts with a verb and includes WHEN or HOW MUCH (a time of day, a duration, or a number), e.g. "Read 10 pages right after lunch, before opening your phone." Mention the actual missed habit names where relevant. Keep them small and realistic for their energy level.
4. "dont": 1-2 gentle, practical things to avoid tomorrow (for example: late-night cramming if they studied a lot and feel tired; all-or-nothing thinking if they missed habits; doom-scrolling before bed if stressed). Each is one short sentence.

If the user writes in a language other than English, reply in that language.`;

const schema: ResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    encouragement: { type: SchemaType.STRING },
    change: { type: SchemaType.STRING },
    do: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    dont: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
  },
  required: ["encouragement", "change", "do", "dont"],
};

export async function askMentor(payload: MentorPayload): Promise<MentorResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set on the server.");

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });

  const result = await model.generateContent(
    `Here is my day as JSON. Please write my mentor note and tell me what to change tomorrow.\n\n${JSON.stringify(payload, null, 2)}`,
  );
  const parsed = JSON.parse(result.response.text()) as Partial<MentorResponse>;

  const clean = (arr: unknown, max: number) =>
    (Array.isArray(arr) ? arr : [])
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .slice(0, max);

  const response: MentorResponse = {
    encouragement: String(parsed.encouragement ?? "").trim(),
    change: String(parsed.change ?? "").trim() || undefined,
    do: clean(parsed.do, 3),
    dont: clean(parsed.dont, 2),
  };
  if (!response.encouragement) throw new Error("The mentor returned an empty answer.");
  return response;
}
