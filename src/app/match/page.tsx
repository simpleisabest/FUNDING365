import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BellRing, ShieldCheck, Sparkles } from "lucide-react";
import { EligibilityRadar } from "@/components/eligibility-radar";
import { RadarNextStep } from "@/components/radar-next-step";
import { getProgramCollection } from "@/lib/programs/store";
import { filterPrograms } from "@/lib/filters";
import { isRadarStale } from "@/lib/programs/radar";
import { formatDate } from "@/lib/dates";
import { siteConfig } from "@/lib/site";

export const revalidate = 1_800;

export const metadata: Metadata = {
  title: "숨은 환급금·지원금 [?][?][?]만 원 — 내 자격으로 확인",
  description:
    "지역·창업연차·매출·고용 조건을 고르면 지금 신청 가능한 정부 지원사업을 바로 골라 드립니다. 숨은 환급금·지원금 [?][?][?]만 원, 내 자격으로 30초 만에 확인하세요. 회원가입 없이, 입력한 조건은 내 브라우저에만 저장됩니다.",
  alternates: { canonical: "/match" },
  openGraph: {
    title: "숨은 환급금·지원금 [?][?][?]만 원 — 내 자격으로 확인 · 지원금365",
    description:
      "내 자격에 딱 맞는 정부 지원금, 회원가입 없이 30초 만에 확인하고 새 공고가 뜨면 웹 푸시로 받아보세요. (금액은 공고·자격에 따라 달라요)",
    url: `${siteConfig.url}/match`,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
  },
};

export default async function MatchPage() {
  const now = new Date();
  const collection = await getProgramCollection(now);
  const { items, total } = filterPrograms(collection.programs, { sort: "deadline" }, now);
  // 브라우저로 넘기는 목록은 마감이 가까운 순서 상위 80건으로 제한한다(전송량 절약).
  const programs = items.slice(0, 80);
  const stale = isRadarStale(collection.collectedAt, now);

  return (
    <div className="pb-[84px] md:pb-4">
      <div className="container-page pt-3 md:pt-6">
        <section className="relative overflow-hidden rounded-3xl bg-hero px-5 pt-5 pb-6 text-hero-fg md:px-9 md:pt-7 md:pb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-hero-muted hover:text-hero-fg"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            홈으로
          </Link>

          <p className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-bold tracking-[0.01em]">
            <span className="inline-block size-1.5 rounded-full bg-brand" />
            개인정보 동의 기반 자격 매칭
          </p>
          <h1 className="mt-2 max-w-[16em] text-[27px] leading-[1.28] font-extrabold tracking-[-0.04em] sm:text-[32px] md:text-[38px]">
            숨은 환급금·지원금
            <br />
            <span className="text-brand-strong">[?][?][?]만 원</span>,
            <br className="sm:hidden" /> 내 자격으로 확인
          </h1>
          <p className="mt-2.5 max-w-[26em] text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
            지역·연차·매출만 고르면 지금 신청 가능한 공고를 골라 드립니다. 새 공고가 뜨면
            이름·전화번호만 남기고 웹 푸시로 받아보세요.
          </p>

          <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-medium text-hero-muted">
            <div className="flex items-center gap-1">
              <dt>지금 신청 가능</dt>
              <dd className="font-extrabold text-hero-fg tabular-nums">
                {total.toLocaleString("ko-KR")}건
              </dd>
            </div>
            <div className="flex items-center gap-1">
              <dt className="flex items-center gap-0.5">
                <ShieldCheck aria-hidden className="size-3.5" />
                서버 전송
              </dt>
              <dd className="font-extrabold text-hero-fg">없음</dd>
            </div>
            <div className="flex items-center gap-1">
              <dt>이용료</dt>
              <dd className="font-extrabold text-hero-fg">무료</dd>
            </div>
          </dl>
        </section>

        <div className="mt-3">
          <EligibilityRadar programs={programs} />
        </div>

        <RadarNextStep className="mt-3" />

        <section className="card-toss mt-3 p-5 md:p-6">
          <div className="flex items-center gap-2">
            <Sparkles aria-hidden className="size-4 text-brand" />
            <h2 className="text-[16px] font-extrabold text-fg">데이터는 이렇게 채워집니다</h2>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            기업마당에 공개된 지원사업 공고를 하루 한 번 자동으로 읽어 정리합니다. 마감이 지난
            공고는 싣지 않고, 모든 공고에 원문 링크를 함께 표시합니다.
            {collection.collectedAt && (
              <>
                {" "}
                마지막 수집: <strong className="font-semibold text-fg">{formatDate(collection.collectedAt)}</strong>
                {stale && " (수집이 지연되고 있어요. 원문 링크로 최신 여부를 확인해 주세요.)"}
              </>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/about#sources"
              className="inline-flex h-10 items-center rounded-xl bg-surface-2 px-4 text-[13px] font-bold text-fg hover:bg-surface-3"
            >
              데이터 출처 보기
            </Link>
            <Link
              href="/#alert"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-bold text-brand-fg hover:bg-brand-strong"
            >
              <BellRing aria-hidden className="size-4" />
              무료 알림 신청
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
