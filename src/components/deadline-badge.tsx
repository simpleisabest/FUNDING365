import { getDeadlineInfo, type DeadlineInfo } from "@/lib/dates";
import { cn } from "@/lib/cn";

const TONE_CLASS: Record<DeadlineInfo["tone"], string> = {
  urgent: "bg-danger/12 text-danger",
  soon: "bg-warning/14 text-warning",
  normal: "bg-surface-2 text-muted",
  always: "bg-positive/12 text-positive",
  upcoming: "bg-brand-soft text-brand-strong",
  closed: "bg-surface-2 text-subtle line-through",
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
        "inline-flex h-6 min-w-12 items-center justify-center rounded-full px-2 text-[11.5px] font-bold tabular-nums",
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
