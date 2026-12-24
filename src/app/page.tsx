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
import { featuredPrograms } from "@/lib/programs/curation";
import { parseProgramQuery, filterPrograms, buildHomeSections } from "@/lib/filters";
import { SearchForm } from "@/components/search-form";
import { FilterBar } from "@/components/filter-bar";
import { ProgramRow } from "@/components/program-row";
import { CategoryGrid } from "@/components/category-grid";
import { SampleNotice } from "@/components/sample-notice";
import { AlertSection } from "@/components/alert-section";
import { QuickAlertSection } from "@/components/quick-alert-section";
import { VoucherSpotlight } from "@/components/voucher-spotlight";
import { ConsultCta } from "@/components/consult-cta";
import { RadarNextStep } from "@/components/radar-next-step";
import { GovNewsTeaser } from "@/components/gov-news-teaser";
import { AiDiagnosisDialog } from "@/components/ai-diagnosis-dialog";
import { SponsorBanner } from "@/components/sponsor/sponsor-banner";
import { getDeadlineInfo } from "@/lib/dates";
import { isOpen } from "@/lib/dates";
import { CATEGORIES } from "@/lib/types";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** 홈 화면 자주 묻는 질문 — 아래 화면(FAQ 섹션)과 FAQPage 구조화 데이터가 같은 문장을 쓴다. */
const HOME_FAQ: { q: string; a: string }[] = [
  {
    q: "지원금365는 무료인가요?",
    a: "네. 회원가입도 결제도 없이 무료로 지원사업 공고를 찾아볼 수 있습니다. 이용료나 수수료를 받지 않고, 실제 지원 금액은 공고와 자격에 따라 달라집니다.",
  },
  {
    q: "정부나 공공기관 공식 사이트인가요?",
    a: "아닙니다. 지원금365는 흩어진 지원사업 공고를 한 곳에서 찾아볼 수 있게 정리해 보여 주는 민간 서비스입니다. 신청과 선정은 각 기관의 공고와 심사 기준을 따르며, 신청 전에 해당 기관 공고문을 확인해야 합니다.",
  },
  {
    q: "회원가입해야 쓸 수 있나요?",
    a: "아니요. 주소를 열면 회원가입 없이 바로 검색할 수 있습니다. 간편 알림만 성명과 휴대폰 번호 두 칸으로 신청하고, 입력한 조건은 이 브라우저에만 저장됩니다.",
  },
  {
    q: "새 공고가 뜨면 어떻게 알려 주나요?",
    a: "간편 알림을 등록하면 조건에 맞는 새 공고가 올라오거나 마감이 임박할 때 웹 푸시로 알려 드립니다. 브라우저 알림을 허용하면 별도 앱을 설치하지 않아도 받을 수 있습니다.",
  },
  {
    q: "내가 받을 수 있는 지원금은 얼마인가요?",
    a: "금액은 공고·자격·예산에 따라 달라서 미리 정할 수 없습니다. 지원금365는 지금 열린 실제 공고를 기준으로 내 조건에 맞는 지원사업을 찾아 주고, 금액은 각 공고문에서 확인하도록 안내합니다.",
  },
  {
    q: "해외 지원금도 찾을 수 있나요?",
    a: "네. 해외 지원금 찾기 메뉴에서 나라별 혜택과 지원제도를 따로 검색할 수 있습니다. 국내 지원사업은 홈 검색과 분야·지역 필터로 찾습니다.",
  },
];

const HOME_HOWTO = {
  name: "지원금365에서 내 조건에 맞는 지원금을 찾는 방법",
  description: "지원사업을 검색하고, 간편 알림을 등록하고, 공고 원문에서 자격과 신청 방법을 확인하는 3단계입니다.",
  steps: [
    {
      name: "지원사업 검색",
      text: "홈 검색창에 키워드를 넣거나 지역·대상·분야 필터로 지금 열린 지원사업 공고를 찾습니다.",
    },
    {
      name: "간편 알림 신청",
      text: "성명과 휴대폰 번호 두 칸만 남기면 새 공고가 뜨거나 마감이 임박할 때 웹 푸시로 알려 드립니다.",
    },
    {
      name: "공고 원문 확인 · 신청",
      text: "마감일과 지원 내용을 확인한 뒤, 신청 전에 해당 기관의 공식 공고문에서 자격과 신청 방법을 확인합니다.",
    },
  ],
} as const;

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FAQPage",
      "@id": `${siteConfig.url}/#faq`,
      mainEntity: HOME_FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    {
      "@type": "HowTo",
      "@id": `${siteConfig.url}/#howto`,
      name: HOME_HOWTO.name,
      description: HOME_HOWTO.description,
      step: HOME_HOWTO.steps.map((step, index) => ({
        "@type": "HowToStep",
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    },
  ],
};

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
  const spotlight = featuredPrograms(collection.programs, now, 1)[0] ?? null;

  const closingSoon = collection.programs.filter((program) => {
    const info = getDeadlineInfo(program, now);
    return (info.tone === "urgent" || info.tone === "soon") && (info.daysLeft ?? 99) <= 3;
  }).length;

  const visibleItems = items.slice(0, 8);
  const categoryRows = CATEGORIES.map((category) => ({
    category,
    count: collection.programs.filter((program) => program.category === category && isOpen(program, now)).length,
  }));

  return (
    <div className="pb-[84px] md:pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD).replaceAll("<", "\\u003c") }}
      />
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
            숨은 환급금·지원금
            <br />
            <span className="text-brand-strong">[?][?][?]만 원</span>, 찾아가세요.
          </h1>
          <p className="mt-2 max-w-[22em] text-[14px] leading-relaxed font-medium text-hero-muted md:text-[15.5px]">
            내 자격에 딱 맞는 정부 지원금을 회원가입 없이 30초 만에. 실제 금액은 공고와 자격에
            따라 안내해요.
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
          <p className="mt-2 max-w-[30em] text-[12px] leading-relaxed text-hero-muted/90">
            [?][?][?]만 원은 공고·자격·예산에 따라 달라서 미리 정할 수 없어요. 지금 열린 실제
            공고 기준으로 내 조건에 맞는 금액을 찾아 드려요.
          </p>
        </section>

        {spotlight && <VoucherSpotlight program={spotlight} now={now} />}

        {/* ── 간편 알림: 성명 + 휴대폰 번호 두 칸 → 웹 푸시 ────────── */}
        <div className="mt-3">
          <QuickAlertSection />
        </div>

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
                숨은 지원금 [?][?][?]만 원, 내 자격으로 골라 보기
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

          <RadarNextStep className="mt-3" />
        </section>

        <GovNewsTeaser />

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
            <Link
              href="/match"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
            >
              <Compass aria-hidden className="size-4" />
              내 창업 아이디어 찾기
            </Link>
          </div>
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

        {/* ── 분야별 지원사업 비교표 + 자주 묻는 질문 (AEO·GEO 인용용, 2026-12-24 보강) ── */}
        <section
          id="home-faq"
          aria-labelledby="home-faq-title"
          className="card-toss mt-3 scroll-mt-20 p-5 md:p-6"
        >
          <p className="text-[11.5px] font-extrabold tracking-[0.12em] text-brand-strong">GUIDE</p>
          <h2 id="home-faq-title" className="mt-2 text-[20px] leading-[1.35] font-extrabold text-fg md:text-[22px]">
            분야별 지원사업 현황과 자주 묻는 질문
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            지금 열려 있는 공고를 분야별로 센 실제 숫자입니다. 현재 전체 {total.toLocaleString("ko-KR")}건이 열려 있습니다.
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <caption className="sr-only">지원금365 분야별 열린 지원사업 수와 간단 설명</caption>
              <thead>
                <tr className="bg-surface-2 text-body">
                  <th scope="col" className="px-3.5 py-2.5 font-bold">분야</th>
                  <th scope="col" className="whitespace-nowrap px-3.5 py-2.5 font-bold">열린 공고</th>
                  <th scope="col" className="hidden px-3.5 py-2.5 font-bold sm:table-cell">이런 지원사업입니다</th>
                </tr>
              </thead>
              <tbody>
                {categoryRows.map((row) => (
                  <tr key={row.category} className="border-t border-line align-top">
                    <th scope="row" className="whitespace-nowrap px-3.5 py-2.5 font-bold text-fg">
                      {row.category}
                    </th>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-extrabold text-brand-strong tabular-nums">
                      {row.count.toLocaleString("ko-KR")}건
                    </td>
                    <td className="hidden px-3.5 py-2.5 text-muted [word-break:keep-all] sm:table-cell">
                      {CATEGORY_DESC[row.category]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-7 text-[18px] font-extrabold text-fg">자주 묻는 질문</h3>
          <div className="mt-3 grid gap-2.5 md:grid-cols-2">
            {HOME_FAQ.map((item) => (
              <div key={item.q} className="rounded-2xl bg-surface-2 p-4">
                <h3 className="text-[15px] font-extrabold leading-snug text-fg [word-break:keep-all]">{item.q}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted [word-break:keep-all]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

const CATEGORY_DESC: Record<(typeof CATEGORIES)[number], string> = {
  "자금·융자": "정책자금, 융자, 보증, 이자 지원",
  "사업화·창업": "창업 초기 사업화, 시제품, 판로 개척",
  "R&D·기술": "기술 개발, 연구개발, 인증·특허",
  "수출·판로": "수출 지원, 전시회, 판로·마케팅",
  "인력·교육": "고용 지원금, 훈련, 인재 채용",
  "컨설팅·멘토링": "경영·세무·회계 자문, 멘토링",
  "시설·공간": "사업장 시설 개선, 공간·설비 지원",
  "세무·회계": "세제 혜택, 회계·정산 지원",
};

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
