import Link from "next/link";
import { ArrowRight, BellRing, ChevronRight, Flame, Phone, Wallet } from "lucide-react";
import type { Program } from "@/lib/types";
import { getDeadlineInfo } from "@/lib/dates";

/**
 * 첫 화면 상단 '레이더 포착' 스포트라이트 카드.
 * - 소상공인 경영안정 바우처(2026.12.31 18시 마감)처럼 지금 꼭 챙겨야 할 공고를
 *   히어로 바로 아래에서 큰 글씨로 보여 준다.
 * - 금액과 조건은 공고 원문(수정 공고)에서 확인한 값만 쓴다. 과장·확정 표현 금지.
 */
export function VoucherSpotlight({ program, now }: { program: Program; now: Date }) {
  const deadline = getDeadlineInfo(program, now);
  const highlights = program.highlights ?? [];

  return (
    <section
      aria-labelledby="spotlight-title"
      className="relative mt-3 overflow-hidden rounded-3xl bg-gradient-to-br from-[#e8f3ff] via-white to-[#fff3e0] p-5 shadow-card ring-1 ring-brand/15 md:p-7 dark:from-[#172d4b] dark:via-[#202630] dark:to-[#2b2418] dark:ring-brand/30"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5b2e] px-3 py-1 text-[12.5px] font-extrabold tracking-[-0.01em] text-white shadow-sm">
          <Flame aria-hidden className="size-3.5" />
          지금 꼭 챙길 지원금
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[13px] font-extrabold text-[#d9480f] tabular-nums shadow-sm dark:text-[#ffb07a]">
          <span className="inline-block size-1.5 animate-pulse rounded-full bg-[#ff5b2e]" />
          {deadline.label}
        </span>
      </div>

      <p className="mt-4 text-[13.5px] font-bold text-brand-strong">{program.title}</p>
      <h2
        id="spotlight-title"
        className="mt-1 text-[30px] leading-[1.22] font-extrabold tracking-[-0.04em] text-fg sm:text-[34px] md:text-[40px]"
      >
        {program.supportAmount ?? "최대 25만 원"},
        <br />
        <span className="text-[#d9480f] dark:text-[#ffb07a]">아직 받을 수 있어요</span>
      </h2>

      {program.applyNote ? (
        <p className="mt-2.5 inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-surface/80 px-3 py-1.5 text-[13.5px] font-bold text-fg">
          <Wallet aria-hidden className="size-4 text-[#d9480f]" />
          {program.applyNote}
        </p>
      ) : null}

      {highlights.length > 0 ? (
        <ul className="mt-3.5 flex flex-col gap-1.5 text-[13.5px] leading-relaxed text-muted">
          {highlights.slice(1, 3).map((item) => (
            <li key={item} className="flex items-start gap-1.5">
              <span aria-hidden className="mt-[7px] inline-block size-1.5 shrink-0 rounded-full bg-brand" />
              <span>{item.replace(/^[^:]+:\s*/, "")}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/programs/${program.id}?from=%2F`}
          className="inline-flex h-13 min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15.5px] font-extrabold text-brand-fg shadow-sm transition-colors hover:bg-brand-strong"
        >
          내가 받을 수 있는지 30초 확인
          <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link
          href="#alert"
          className="inline-flex h-13 min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-surface px-5 text-[15px] font-bold text-fg ring-1 ring-line transition-colors hover:bg-surface-2"
        >
          <BellRing aria-hidden className="size-4 text-brand" />
          마감 알림 받기
        </Link>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-relaxed text-subtle">
        <span className="inline-flex items-center gap-1">
          <ChevronRight aria-hidden className="size-3.5" />
          신청·지급 조건은 공고 원문 기준이며, 실제 지급은 심사 결과에 따라 달라질 수 있어요.
        </span>
        {program.contact ? (
          <span className="inline-flex items-center gap-1 font-semibold text-muted">
            <Phone aria-hidden className="size-3.5" />
            {program.contact}
          </span>
        ) : null}
      </p>
    </section>
  );
}
