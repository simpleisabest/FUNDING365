import Link from "next/link";
import { BadgeInfo } from "lucide-react";
import { SOURCES, type Program } from "@/lib/types";
import { cn } from "@/lib/cn";

/** 출처 배지. 샘플 데이터는 숨기지 않고 눈에 띄게 표시한다. */
export function SourceBadge({ program, className }: { program: Program; className?: string }) {
  if (program.dataOrigin === "sample") {
    return (
      <Link
        href="/about#sample"
        className={cn(
          "inline-flex items-center gap-1 rounded-sm border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[11px] font-semibold text-warning",
          className,
        )}
        title="실제 공고가 아닌 화면 확인용 예시입니다"
      >
        <BadgeInfo aria-hidden className="size-3" />
        샘플
      </Link>
    );
  }

  const source = SOURCES[program.source];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted",
        className,
      )}
    >
      {source.label}
    </span>
  );
}
