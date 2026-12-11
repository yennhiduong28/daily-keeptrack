"use client";

import { useState } from "react";
import { ChevronDown, History } from "lucide-react";
import { recentJournal } from "@/lib/data";
import { formatLong } from "@/lib/dates";
import { useLiveQuery } from "@/lib/hooks";
import { moodInfo } from "@/lib/types";
import { MentorCard } from "@/components/mentor-card";
import { Card, CardTitle, cx } from "@/components/ui";

export function PastEntries({ onPick }: { onPick: (date: string) => void }) {
  const { data } = useLiveQuery(() => recentJournal(30), [], ["journal_entries"]);
  const [open, setOpen] = useState<string | null>(null);
  if (!data || data.length === 0) return null;
  return (
    <Card alt>
      <CardTitle icon={<History size={16} />}>Past check-ins & advice</CardTitle>
      <ul className="divide-y-2 divide-dashed divide-cobalt/25">
        {data.map((e) => {
          const mood = moodInfo(e.mood);
          const isOpen = open === e.id;
          return (
            <li key={e.id} className="py-1">
              <button
                onClick={() => setOpen(isOpen ? null : e.id)}
                className="sketch-sm flex w-full items-center gap-3 px-1 py-2 text-left hover:bg-orange-soft/60"
              >
                <span className="text-lg">{mood?.emoji ?? "·"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base text-ink">{formatLong(e.entry_date)}</span>
                  <span className="block truncate text-xs text-muted">
                    {e.happy_moment || e.feeling || "No notes"}
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  className={cx("text-faint transition-transform", isOpen && "rotate-180")}
                />
              </button>
              {isOpen && (
                <div className="space-y-3 px-1 pb-3 pt-1 text-sm">
                  {e.feeling && (
                    <p>
                      <span className="text-muted">Feeling: </span>
                      {e.feeling}
                    </p>
                  )}
                  {e.happy_moment && (
                    <p>
                      <span className="text-muted">Happy / new: </span>
                      {e.happy_moment}
                    </p>
                  )}
                  {e.mentor_response && <MentorCard response={e.mentor_response} />}
                  <button
                    onClick={() => {
                      onPick(e.entry_date);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-sm text-pink underline decoration-wavy underline-offset-4"
                  >
                    Edit this day
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
