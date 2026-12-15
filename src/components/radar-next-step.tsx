import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";

import { siteConfig } from "@/lib/site";

/**
 * 수집 공고 목록 바로 아래에 붙는 다음 단계 CTA.
 *
 * 레이더가 모은 공고를 읽고 나서 방문자가 바로 할 수 있는 일은 두 가지다.
 * 1) 자기 조건으로 한 번 더 좁히기 — `/match` 자격 매칭(무료, 회원가입 없음)
 * 2) 공고를 실행으로 옮기기 — 비자이토 스토어 1분 신청(사업계획서·자격 진단)
 *
 * 목록을 다 읽은 자리에서 끊기지 않도록 목록 카드 안, 페이지 이동 버튼 아래에 둔다.
 * 밝은 카드 톤(라이트 기본)과 사이트 기존 토큰만 쓴다.
 */
export function RadarNextStep({ className = "" }: { className?: string }) {
  return (
    <section
      aria-labelledby="radar-next-step-title"
      className={`overflow-hidden rounded-2xl border border-line bg-surface-2 p-4 md:p-5 ${className}`}
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1 text-[11.5px] font-extrabold tracking-[0.1em] text-brand-strong">
            <Sparkles aria-hidden className="size-3.5" />
            NEXT STEP
          </p>
          <p
            id="radar-next-step-title"
            className="mt-1.5 text-[16px] leading-snug font-extrabold text-fg md:text-[17px]"
          >
            공고를 찾았다면, 내 조건으로 한 번 더 걸러 보세요
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            지역·업력·매출·고용만 고르면 지금 신청 가능한 공고만 남습니다. 회원가입 없이 30초.
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link
            href="/match"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[14px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
          >
            무료 조건 조회
            <ArrowRight aria-hidden className="size-4" />
          </Link>
          <a
            href="https://www.bizaito.com/store"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-surface px-4 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
          >
            비자이토 스토어 1분 신청
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-subtle">사업계획서·자격 검토</span>
        <a
          href={siteConfig.company.kakaoChat}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center rounded-full bg-surface px-3 text-[12px] font-bold text-brand-strong hover:bg-surface-3"
        >
          비자이토 카카오톡 채널
        </a>
        <a
          href="https://www.bizaito.com/salesman365"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center rounded-full bg-surface px-3 text-[12px] font-bold text-brand-strong hover:bg-surface-3"
        >
          온라인 세일즈맨 365
        </a>
      </div>
    </section>
  );
}
