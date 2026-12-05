import { getDeadlineInfo, type DeadlineInfo } from "@/lib/dates";
import { cn } from "@/lib/cn";

const TONE_CLASS: Record<DeadlineInfo["tone"], string> = {
  urgent: "border-danger/25 bg-danger/10 text-danger",
  soon: "border-warning/25 bg-warning/10 text-warning",
  normal: "border-line bg-surface-2 text-muted",
  always: "border-positive/25 bg-positive/10 text-positive",
  upcoming: "border-info/25 bg-info/10 text-info",
  closed: "border-line bg-surface-2 text-muted line-through",
};

export function DeadlineBadge({
  program,
  now,
  className,
}: {
  program: { applyStart: string | null; applyEnd: string | null };
  now?: Date;
  className?: string;
}) {
  const info = getDeadlineInfo(program, now);

  return (
    <span
      className={cn(
        "inline-flex h-6 min-w-14 items-center justify-center rounded-full border px-2 text-[12px] font-bold tabular-nums",
        TONE_CLASS[info.tone],
        className,
      )}
      aria-label={
        info.tone === "always"
          ? "상시 접수"
          : info.tone === "closed"
            ? "접수 마감"
            : info.notStarted
              ? `접수 시작까지 ${info.daysLeft}일`
              : `마감까지 ${info.daysLeft}일`
      }
    >
      {info.label}
    </span>
  );
}
