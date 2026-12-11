"use client";

import Link from "next/link";
import { BookHeart, Timer } from "lucide-react";
import { DateNav } from "@/components/date-nav";
import { HabitChecklist } from "@/components/habit-checklist";
import { StudyTotals } from "@/components/study-totals";
import { UpcomingCountdowns } from "@/components/upcoming-countdowns";
import { Card, PageHeader } from "@/components/ui";
import { formatLong } from "@/lib/dates";
import { useSelectedDate } from "@/lib/selected-date";

export default function TodayPage() {
  const { date } = useSelectedDate();
  return (
    <>
      <PageHeader title="Today" subtitle={formatLong(date)} right={<DateNav />} />
      <div className="space-y-4">
        <HabitChecklist date={date} />
        <UpcomingCountdowns />
        <StudyTotals />
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/focus">
            <Card className="wiggle h-full transition-colors hover:bg-orange-soft">
              <div className="flex items-center gap-2 font-hand text-2xl font-bold leading-none text-cobalt">
                <Timer size={18} className="text-orange" /> Start a focus session
              </div>
              <p className="mt-1 text-sm text-muted">Pomodoro timer with subject tags.</p>
            </Card>
          </Link>
          <Link href="/journal">
            <Card alt className="wiggle h-full transition-colors hover:bg-pink-soft">
              <div className="flex items-center gap-2 font-hand text-2xl font-bold leading-none text-cobalt">
                <BookHeart size={18} className="text-pink" /> Daily check-in
              </div>
              <p className="mt-1 text-sm text-muted">Log your mood and see what to change tomorrow.</p>
            </Card>
          </Link>
        </div>
      </div>
    </>
  );
}
