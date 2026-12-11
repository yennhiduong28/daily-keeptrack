"use client";

import Link from "next/link";
import { CalendarHeart } from "lucide-react";
import { listCountdowns } from "@/lib/data";
import { sortCountdowns } from "@/lib/countdown";
import { useLiveQuery, useToday } from "@/lib/hooks";
import { CountdownTile } from "@/components/countdown-tile";
import { Card, CardTitle, ErrorNote, Skeleton } from "@/components/ui";

export function UpcomingCountdowns() {
  const today = useToday();
  const { data, error } = useLiveQuery(listCountdowns, [], ["countdowns"]);
  const upcoming = data ? sortCountdowns(data, today).upcoming.slice(0, 3) : [];

  return (
    <Card alt>
      <CardTitle
        icon={<CalendarHeart size={18} />}
        right={
          <Link href="/countdown" className="text-sm text-pink underline decoration-wavy underline-offset-4">
            {data && data.length ? "See all" : "Add one"}
          </Link>
        }
      >
        Coming up
      </CardTitle>
      {error ? (
        <ErrorNote message={error} />
      ) : !data ? (
        <Skeleton className="h-20" />
      ) : upcoming.length === 0 ? (
        <p className="text-sm text-muted">
          No countdowns yet. Add a birthday or an important milestone to count down to.
        </p>
      ) : (
        <div className="space-y-2.5">
          {upcoming.map((s, i) => (
            <CountdownTile key={s.countdown.id} status={s} index={i} compact />
          ))}
        </div>
      )}
    </Card>
  );
}
