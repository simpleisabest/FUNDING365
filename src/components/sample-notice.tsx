import Link from "next/link";
import { FlaskConical } from "lucide-react";
import type { SourceStatus } from "@/lib/types";

/**
 * 샘플/실데이터 상태 안내.
 * API 키가 없을 때 "실제 공고인 척" 하지 않기 위한 장치다. 숨기지 않는다.
 */
export function SampleNotice({
  origin,
  sources,
}: {
  origin: "live" | "sample";
  sources: SourceStatus[];
}) {
  if (origin === "live") {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-positive/25 bg-positive/8 px-3.5 py-2.5 text-[13px] text-positive">
        <span className="font-semibold">실시간 수집 데이터</span>
        <span className="text-fg/80">
          {sources
            .filter((source) => source.itemCount > 0)
            .map((source) => `${source.label} ${source.itemCount}건`)
            .join(" · ")}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-warning/30 bg-warning/8 px-3.5 py-2.5 text-[13px] leading-relaxed">
      <p className="flex items-center gap-1.5 font-semibold text-warning">
        <FlaskConical aria-hidden className="size-4" />
        지금은 화면 확인용 샘플 공고입니다
      </p>
      <p className="text-muted">
        실제 공고·마감일이 아닙니다. 공공데이터 API 키를 연결하면 실제 공고로 바뀝니다.{" "}
        <Link href="/about#sample" className="font-medium text-brand underline underline-offset-2">
          자세히
        </Link>
      </p>
    </div>
  );
}
