import type { ReactNode } from "react";
import { formatLong } from "@/lib/dates";
import { daysLabel, ordinal, type CountdownStatus } from "@/lib/countdown";
import { cx } from "@/components/ui";

const BADGES = [
  "bg-orange text-canvas",
  "bg-pink text-canvas",
  "bg-cobalt text-canvas",
];

export function CountdownTile({
  status,
  index = 0,
  compact,
  actions,
}: {
  status: CountdownStatus;
  index?: number;
  compact?: boolean;
  actions?: ReactNode;
}) {
  const { countdown: c, daysLeft, target, occurrence } = status;
  const past = daysLeft < 0;
  const isToday = daysLeft === 0;
  return (
    <div
      className={cx(
        "flex items-center gap-3 border-2 border-cobalt bg-canvas p-2.5",
        index % 2 ? "sketch-alt" : "sketch",
        past && "opacity-60",
        isToday && "shadow-[3px_3px_0_var(--color-pink)]",
      )}
    >
      <div
        className={cx(
          "sketch-blob flex shrink-0 flex-col items-center justify-center border-[2.5px] border-cobalt",
          compact ? "h-14 w-14" : "h-16 w-16",
          past ? "bg-soft text-muted" : BADGES[index % BADGES.length],
          index % 2 ? "rotate-3" : "-rotate-3",
        )}
      >
        {isToday ? (
          <span className="text-2xl">{c.emoji || "🎉"}</span>
        ) : (
          <>
            <span className="tabular font-hand text-3xl font-bold leading-none">
              {Math.abs(daysLeft)}
            </span>
            <span className="text-[11px] leading-none">{Math.abs(daysLeft) === 1 ? "day" : "days"}</span>
          </>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[17px] text-ink">
          {c.emoji && <span className="mr-1">{c.emoji}</span>}
          {c.title}
        </div>
        <div className="text-sm text-muted">
          {formatLong(target)}
          {occurrence && <span className="text-pink"> · {ordinal(occurrence)}</span>}
        </div>
        <div className={cx("text-sm", isToday ? "text-pink" : past ? "text-faint" : "text-cobalt")}>
          {daysLabel(daysLeft)}
          {c.repeat_yearly && <span className="text-faint"> · every year</span>}
        </div>
      </div>
      {actions}
    </div>
  );
}
