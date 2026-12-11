"use client";

import { PomodoroTimer } from "@/components/pomodoro";
import { ManualStudyForm, StudySessionList } from "@/components/study-log";
import { StudyTotals } from "@/components/study-totals";
import { PageHeader } from "@/components/ui";
import { useToday } from "@/lib/hooks";

export default function FocusPage() {
  const today = useToday();
  return (
    <>
      <PageHeader title="Focus" subtitle="Pomodoro timer and study hours" />
      <div className="space-y-4">
        <PomodoroTimer />
        <StudyTotals />
        <ManualStudyForm date={today} />
        <StudySessionList date={today} />
      </div>
    </>
  );
}
