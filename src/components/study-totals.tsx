"use client";

import { Clock } from "lucide-react";
import { studyTotals } from "@/lib/data";
import { addDays, formatMinutes, weekStart } from "@/lib/dates";
import { useLiveQuery, useToday } from "@/lib/hooks";
import { Card, CardTitle, ErrorNote, Stat } from "@/components/ui";

export function StudyTotals() {
  const today = useToday();
  const ws = weekStart(today);
  const { data, error } = useLiveQuery(
    () => studyTotals(today, ws, addDays(ws, 6)),
    [today],
    ["study_sessions"],
  );
  const fmt = (n?: number) => (n === undefined ? "–" : formatMinutes(n));
  return (
    <Card>
      <CardTitle icon={<Clock size={16} />}>Study time</CardTitle>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Today" value={fmt(data?.today)} />
        <Stat label="This week" value={fmt(data?.week)} />
        <Stat label="All time" value={fmt(data?.all)} />
      </div>
      <ErrorNote message={error} />
    </Card>
  );
}
