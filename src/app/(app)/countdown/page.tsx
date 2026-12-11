"use client";

import { CountdownManager } from "@/components/countdown-manager";
import { PageHeader } from "@/components/ui";

export default function CountdownPage() {
  return (
    <>
      <PageHeader title="Countdown" subtitle="Birthdays, exams, trips and big milestones" />
      <CountdownManager />
    </>
  );
}
