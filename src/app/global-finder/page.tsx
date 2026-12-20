import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Globe } from "lucide-react";
import { GlobalFinder } from "@/components/global-finder/global-finder";
import { countGlobalPrograms, globalBenefits } from "@/lib/global-finder";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "전 세계 6개국 내 돈 찾기 — 공식 지원금·환급·세액공제",
  description:
    "한국·미국·일본·독일·영국·호주 정부 공식 포털에서 확인한 지원금·환급·세액공제 49개를 한곳에서 찾아보세요. 대리 신청 없이 공식 원문과 신청 사이트로 바로 이동합니다. 2026.12.20 기준.",
  alternates: { canonical: "/global-finder" },
  openGraph: {
    title: "전 세계 6개국 내 돈 찾기 — 공식 지원금·환급·세액공제 · 지원금365",
    description:
      "한국·미국·일본·독일·영국·호주 공식 정부 포털의 지원금·환급·세액공제를 한글로 정리했습니다. 공식 원문으로 바로 이동하세요.",
    url: `${siteConfig.url}/global-finder`,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
  },
};

export default function GlobalFinderPage() {
  const total = countGlobalPrograms();

  return (
    <div className="pb-[96px] md:pb-6">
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
            <Globe aria-hidden className="size-3.5" />
            6개국 공식 정부 포털 · {total}개 제도 · {globalBenefits.asOf} 기준
          </p>
          <h1 className="mt-2 max-w-[17em] text-[27px] leading-[1.28] font-extrabold tracking-[-0.04em] sm:text-[32px] md:text-[38px]">
            해외 정부 지원금,
            <br />
            <span className="text-brand-strong">내가 받을 수 있는 것만.</span>
          </h1>
          <p className="mt-2.5 max-w-[30em] text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
            대한민국·미국·일본·독일·영국·호주의 지원금, 세금 환급, 세액공제, 가족·노후 급여를
            공식 원문 기준으로 정리했습니다. 회원가입 없이 찾아보고 공식 사이트로 바로
            이동하세요.
          </p>

          <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-medium text-hero-muted">
            <div className="flex items-center gap-1">
              <dt>수록 국가</dt>
              <dd className="font-extrabold text-hero-fg">6개국</dd>
            </div>
            <div className="flex items-center gap-1">
              <dt>공식 제도</dt>
              <dd className="font-extrabold text-hero-fg">{total}개</dd>
            </div>
            <div className="flex items-center gap-1">
              <dt>대리 신청</dt>
              <dd className="font-extrabold text-hero-fg">없음</dd>
            </div>
          </dl>
        </section>

        <div className="mt-4">
          <GlobalFinder dataset={globalBenefits} />
        </div>

        <p className="mt-5 text-[12px] leading-relaxed text-subtle">
          지원금365는 각국 정부·공공기관이 공개한 안내를 정리해 보여 주는 민간 서비스이며,
          정부나 공공기관의 공식 사이트가 아닙니다. 신청·선정·지급 여부는 해당 기관이 결정합니다.
          신청 전 반드시 공식 원문의 최신 공고를 확인하세요.
        </p>
      </div>
    </div>
  );
}
