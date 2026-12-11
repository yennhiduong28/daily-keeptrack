"use client";

import { CheckinForm } from "@/components/checkin-form";
import { DateNav } from "@/components/date-nav";
import { PastEntries } from "@/components/past-entries";
import { PageHeader } from "@/components/ui";
import { formatLong } from "@/lib/dates";
import { useSelectedDate } from "@/lib/selected-date";

export default function JournalPage() {
  const { date, setDate } = useSelectedDate();
  return (
    <>
      <PageHeader title="Daily check-in" subtitle={formatLong(date)} right={<DateNav />} />
      <div className="space-y-4">
        <CheckinForm key={date} date={date} />
        <PastEntries onPick={setDate} />
      </div>
    </>
  );
}
