import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Clock3,
  Compass,
  Lightbulb,
  Rocket,
  SearchX,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Globe2,
} from "lucide-react";
import { getProgramCollection } from "@/lib/programs/store";
import { parseProgramQuery, filterPrograms, buildHomeSections } from "@/lib/filters";
import { SearchForm } from "@/components/search-form";
import { FilterBar } from "@/components/filter-bar";
import { ProgramRow } from "@/components/program-row";
import { CategoryGrid } from "@/components/category-grid";
import { SampleNotice } from "@/components/sample-notice";
import { AlertSection } from "@/components/alert-section";
import { ConsultCta } from "@/components/consult-cta";
import { AiDiagnosisDialog } from "@/components/ai-diagnosis-dialog";
import { SponsorBanner } from "@/components/sponsor/sponsor-banner";
import { getDeadlineInfo } from "@/lib/dates";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const BLOG_CARDS = [
  {
    title: "AI 신사업",
    description: "AI로 시작하는 1인 사업 아이디어",
    href: "/?category=R&D·기술#programs",
    icon: Sparkles,
    tone: "bg-brand-soft text-brand-strong",
  },
  {
    title: "소자본 창업",
    description: "적은 자본으로 시작하는 지원사업",
    href: "/?target=예비창업자#programs",
    icon: Lightbulb,
    tone: "bg-warning/14 text-[#a85c00]",
  },
  {
    title: "해외 성공 사례",
    description: "수출·판로 지원으로 넓히기",
    href: "/?category=수출·판로#programs",
    icon: Globe2,
    tone: "bg-positive/12 text-[#0b7a53]",
  },
  {
    title: "무자본 창업",
    description: "정부 지원으로 초기 비용 줄이기",
    href: "/?category=자금·융자#programs",
    icon: TrendingUp,
    tone: "bg-brand-soft text-brand-strong",
  },
] as const;

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const query = parseProgramQuery(params);
  const now = new Date();

  const collection = await getProgramCollection(now);
  const { items, filtered, total } = filterPrograms(collection.programs, query, now);
  const sections = buildHomeSections(collection.programs, now);

  const closingSoon = collection.programs.filter((program) => {
    const info = getDeadlineInfo(program, now);
    return (info.tone === "urgent" || info.tone === "soon") && (info.daysLeft ?? 99) <= 3;
  }).length;

  const visibleItems = items.slice(0, 8);

  return (
    <div className="pb-[84px] md:pb-4">
      <div className="container-page pt-3 md:pt-6">
        {/* ── 히어로: 검색이 주인공 ───────────────────────────── */}
        <section
          aria-labelledby="hero-title"
          className="relative overflow-hidden rounded-3xl bg-hero px-5 pt-6 pb-5 text-hero-fg md:px-9 md:pt-9 md:pb-8"
        >
          <Image
            src="/brand-logo.png"
            alt=""
            width={256}
            height={256}
            priority
            unoptimized
            className="pointer-events-none absolute -top-2 -right-3 h-[92px] w-[92px] object-contain opacity-95 drop-shadow-sm md:top-6 md:right-6 md:h-[132px] md:w-[132px]"
          />
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold tracking-[0.01em]">
            <span className="inline-block size-1.5 rounded-full bg-brand" />
            대한민국 지원사업 통합 플랫폼
          </p>
          <h1
            id="hero-title"
            className="mt-2 max-w-[15em] text-[27px] leading-[1.32] font-extrabold tracking-[-0.035em] text-hero-fg sm:text-[34px] md:text-[40px]"
          >
            놓치고 있는 지원금,
            <br />
            찾아드릴게요.
          </h1>
          <p className="mt-2 max-w-[22em] text-[14px] leading-relaxed font-medium text-hero-muted md:text-[15.5px]">
            나에게 맞는 지원사업을 쉽고 빠르게. 회원가입 없이 3분이면 충분해요.
          </p>

          <div className="mt-4 max-w-2xl md:mt-6">
            <SearchForm query={query} />
          </div>

          <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-medium text-hero-muted">
            <div className="flex items-center gap-1">
              <dt>등록 지원사업</dt>
              <dd className="font-extrabold text-hero-fg tabular-nums">
                {total.toLocaleString("ko-KR")}건
              </dd>
            </div>
            <div className="flex items-center gap-1">
              <dt className="flex items-center gap-0.5">
                <Clock3 aria-hidden className="size-3.5" />
                3일 내 마감
              </dt>
              <dd className="font-extrabold text-hero-fg tabular-nums">{closingSoon}건</dd>
            </div>
            <div className="hidden items-center gap-1 sm:flex">
              <dt>이용료</dt>
              <dd className="font-extrabold text-hero-fg">무료</dd>
            </div>
          </dl>
        </section>

        {/* ── 카테고리 ─────────────────────────────────────── */}
        <section aria-label="분야 바로가기" className="card-toss mt-3 px-3 py-4 md:px-5">
          <CategoryGrid query={query} />
        </section>

        {/* ── 자격 매칭 ─────────────────────────────────────── */}
        <section
          id="match"
          aria-labelledby="match-title"
          className="card-toss mt-3 scroll-mt-20 p-5 md:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-positive/12 px-2.5 py-1 text-[12px] font-bold text-positive">
                <ShieldCheck aria-hidden className="size-3.5" />
                동의 기반 자격 매칭
              </span>
              <h2
                id="match-title"
                className="mt-2 text-[20px] leading-[1.35] font-extrabold text-fg md:text-[22px]"
              >
                몰라서 못 받는 지원금 0원!
                <br className="hidden sm:block" />
                내 자격에 딱 맞는 보조금만 골라 보기
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                매번 찾지 마세요. 내 조건에 맞는 정부 지원금이 뜰 때마다 푸시로 챙겨 드립니다.
                입력한 조건은 이 브라우저에만 저장됩니다.
              </p>
            </div>
            <Link
              href="/match"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
            >
              내 자격 확인
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </section>

        {/* ── AI 맞춤 진단 ─────────────────────────────────── */}
        <section
          id="ai-diagnosis"
          aria-labelledby="ai-title"
          className="card-toss mt-3 scroll-mt-20 p-5 md:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand-strong">
                <Sparkles aria-hidden className="size-3.5" />
                AI 맞춤 진단
              </span>
              <h2
                id="ai-title"
                className="mt-2 text-[20px] leading-[1.35] font-extrabold text-fg md:text-[22px]"
              >
                나에게 맞는 지원금 찾기
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                세 가지만 고르면 지금 신청할 수 있는 지원사업을 골라 드려요.
              </p>
            </div>
            <AiDiagnosisDialog className="shrink-0" />
          </div>
        </section>

        <SponsorBanner className="mt-3" slotId="home-top" />

        {/* ── 지원사업 목록 ─────────────────────────────────── */}
        <section
          id="programs"
          aria-labelledby="programs-title"
          className="card-toss mt-3 scroll-mt-20 p-5 md:p-6"
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2
                id="programs-title"
                className="text-[20px] leading-[1.3] font-extrabold text-fg md:text-[22px]"
              >
                {filtered ? "선택한 조건의 지원사업" : "지금 확인할 지원사업"}
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                {filtered
                  ? `${describeQuery(query)} · ${items.length}건`
                  : "마감이 가까운 순서로 보여 드려요."}
              </p>
            </div>
            <Link
              href="/?sort=deadline"
              className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-bold text-brand-strong hover:underline"
            >
              전체보기
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>

          <div className="mt-4">
            <FilterBar query={query} resultCount={items.length} compact />
          </div>

          <div className="mt-3">
            <SampleNotice origin={collection.origin} sources={collection.sources} />
          </div>

          {visibleItems.length > 0 ? (
            <div className="mt-2">
              {visibleItems.map((program) => (
                <ProgramRow key={program.id} program={program} query={query} now={now} />
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-surface-2 text-subtle">
                <SearchX aria-hidden className="size-5" />
              </span>
              <p className="text-[15px] font-bold text-fg">조건에 맞는 공고를 찾지 못했어요.</p>
              <p className="max-w-sm text-[13px] leading-relaxed text-muted">
                검색어를 짧게 바꾸거나 지역·대상을 줄여 보세요. 알림을 등록하면 새 공고가 올라올
                때 알려드립니다.
              </p>
              <Link
                href="/#programs"
                className="mt-1 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-[14px] font-bold text-brand-fg hover:bg-brand-strong"
              >
                모든 공고 보기
              </Link>
            </div>
          )}

          {items.length > visibleItems.length && (
            <div className="mt-4 flex justify-center">
              <Link
                href="/?sort=deadline#programs"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface-2 px-5 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
              >
                전체 {items.length}건 보기
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          )}

          {!filtered && sections.closingSoon.length > 0 && (
            <p className="mt-4 flex items-center gap-1.5 rounded-xl bg-surface-2 px-3.5 py-2.5 text-[12.5px] text-muted">
              <BellRing aria-hidden className="size-4 shrink-0 text-brand" />
              마감 임박 공고 {sections.closingSoon.length}건은 알림으로 먼저 챙겨 드려요.
            </p>
          )}
        </section>

        {/* ── 역설계 창업 ──────────────────────────────────── */}
        <section
          id="startup"
          aria-labelledby="startup-title"
          className="card-toss mt-3 scroll-mt-20 overflow-hidden p-5 md:p-7"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[11.5px] font-extrabold tracking-[0.12em] text-brand-strong">
                <Rocket aria-hidden className="size-3.5" />
                REVERSE STARTUP
              </p>
              <h2
                id="startup-title"
                className="mt-2 text-[20px] leading-[1.35] font-extrabold text-fg md:text-[23px]"
              >
                지원금을 찾는 것에서,
                <br />
                사업을 만드는 것까지.
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                정부 정책과 시장 수요를 연결하는 AI 역설계 창업 진단.
              </p>
            </div>
            <a
              href={siteConfig.company.kakaoChat}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
            >
              <Compass aria-hidden className="size-4" />
              내 창업 아이디어 찾기
            </a>
          </div>
        </section>

        {/* ── 자가진단 두 메뉴 (2026-12-12 추가) ─────────────── */}
        <section aria-labelledby="diag-title" className="card-toss mt-3 p-5 md:p-6">
          <div className="flex items-end justify-between gap-3">
            <h2 id="diag-title" className="text-[20px] font-extrabold text-fg md:text-[22px]">
              숫자로 먼저 확인하세요
            </h2>
          </div>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <li>
              <Link
                href="/credit"
                className="flex h-full flex-col gap-2 rounded-2xl bg-surface-2 p-4 transition-colors hover:bg-surface-3"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                  <TrendingUp aria-hidden className="size-5" />
                </span>
                <span className="text-[15px] font-bold leading-snug text-fg">신용점수·금융회복 자가진단</span>
                <span className="text-[13px] leading-snug text-muted">
                  통신비·건보료 가점, 카드 비율, 부채상환, 새출발기금 대상 확인
                </span>
              </Link>
            </li>
            <li>
              <Link
                href="/senior-care"
                className="flex h-full flex-col gap-2 rounded-2xl bg-surface-2 p-4 transition-colors hover:bg-surface-3"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                  <ShieldCheck aria-hidden className="size-5" />
                </span>
                <span className="text-[15px] font-bold leading-snug text-fg">기초연금·간병비 모의계산</span>
                <span className="text-[13px] leading-snug text-muted">
                  기초연금 자격, 장기요양등급, 요양원·방문요양 본인부담
                </span>
              </Link>
            </li>
          </ul>
        </section>

        {/* ── 새로운 사업 기회 ─────────────────────────────── */}
        <section
          id="blog"
          aria-labelledby="blog-title"
          className="card-toss mt-3 scroll-mt-20 p-5 md:p-6"
        >
          <div className="flex items-end justify-between gap-3">
            <h2 id="blog-title" className="text-[20px] font-extrabold text-fg md:text-[22px]">
              새로운 사업 기회
            </h2>
            <Link
              href="/blog"
              className="text-[13px] font-bold text-brand-strong hover:underline"
            >
              더보기
            </Link>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-2.5">
            {BLOG_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <li key={card.title}>
                  <Link
                    href={card.href}
                    className="flex h-full flex-col gap-2 rounded-2xl bg-surface-2 p-4 transition-colors hover:bg-surface-3"
                  >
                    <span className={`grid size-10 place-items-center rounded-xl ${card.tone}`}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <span className="text-[14.5px] font-bold leading-snug text-fg">
                      {card.title}
                    </span>
                    <span className="text-[12.5px] leading-snug text-muted">{card.description}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-3">
          <AlertSection />
        </div>

        <ConsultCta variant="banner" />
      </div>
    </div>
  );
}

function describeQuery(query: {
  region?: string;
  target?: string;
  category?: string;
  sort?: string;
}): string {
  const parts = [
    query.region ? `${query.region}` : null,
    query.target ? `${query.target}` : null,
    query.category ? `${query.category}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "전체";
}
