"use client";

import { HabitManager } from "@/components/habit-manager";
import { PageHeader } from "@/components/ui";

export default function HabitsPage() {
  return (
    <>
      <PageHeader title="Habits" subtitle="Create, rename, reorder and archive your daily habits" />
      <HabitManager />
    </>
  );
}
