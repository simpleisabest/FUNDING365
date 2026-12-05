import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3, SearchX, Sparkles } from "lucide-react";
import { getProgramCollection } from "@/lib/programs/store";
import { parseProgramQuery, filterPrograms, buildHomeSections } from "@/lib/filters";
import { SearchForm } from "@/components/search-form";
import { FilterBar } from "@/components/filter-bar";
import { ProgramCard } from "@/components/program-card";
import { SectionHeading } from "@/components/section-heading";
import { SampleNotice } from "@/components/sample-notice";
import { AlertSection } from "@/components/alert-section";
import { ConsultCta } from "@/components/consult-cta";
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

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const query = parseProgramQuery(params);
  const now = new Date();

  const collection = await getProgramCollection(now);
  const { items, filtered, total } = filterPrograms(collection.programs, query, now);
  const sections = buildHomeSections(collection.programs, now);

  const closingToday = collection.programs.filter((program) => {
    const info = getDeadlineInfo(program, now);
    return (info.tone === "urgent" || info.tone === "soon") && (info.daysLeft ?? 99) <= 3;
  }).length;

  return (
    <div className="pb-4">
      {/* ── 첫 화면: 검색이 주인공 ─────────────────────────────── */}
      <section className="border-b border-line bg-surface/40">
        <div className="container-page pt-8 pb-7 md:pt-14 md:pb-10">
          <p className="inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[0.04em] text-accent-strong">
            <Sparkles aria-hidden className="size-3.5" />
            회원가입 없는 지원금 찾기
          </p>
          <h1 className="mt-2.5 max-w-2xl text-[30px] leading-[1.28] font-extrabold tracking-[-0.03em] text-fg sm:text-[38px] md:text-[44px] md:leading-[1.22]">
            내 조건에 맞는 지원금,
            <br className="sm:hidden" /> 3분 안에.
          </h1>
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-muted md:text-[16px]">
            지역과 대상만 고르면 지금 신청할 수 있는 지원사업을 모아 보여드립니다. 모든 카드에는
            공식 공고 원문 링크가 붙어 있습니다.
          </p>

          <div className="mt-6 max-w-2xl">
            <SearchForm query={query} autoFocus={false} />
          </div>

          <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted">
            <div className="flex items-center gap-1.5">
              <dt>등록된 지원사업</dt>
              <dd className="font-bold text-fg tabular-nums">{total.toLocaleString("ko-KR")}건</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1">
                <Clock3 aria-hidden className="size-3.5" />
                3일 내 마감
              </dt>
              <dd className="font-bold text-danger tabular-nums">{closingToday}건</dd>
            </div>
            <div className="hidden items-center gap-1.5 sm:flex">
              <dt>이용료</dt>
              <dd className="font-bold text-fg">무료</dd>
            </div>
          </dl>
        </div>
      </section>

      <SponsorBanner className="mt-0" slotId="home-top" />

      <div className="container-page pt-6 md:pt-8">
        <FilterBar query={query} resultCount={items.length} />
        <div className="mt-4">
          <SampleNotice origin={collection.origin} sources={collection.sources} />
        </div>
      </div>

      {/* ── 결과 ───────────────────────────────────────────── */}
      <div className="container-page mt-8 md:mt-10">
        {filtered ? (
          <section aria-labelledby="search-results">
            <SectionHeading
              id="search-results"
              title={
                query.q ? `‘${query.q}’ 검색 결과` : "선택한 조건의 지원사업"
              }
              description={`${describeQuery(query)} · ${items.length}건`}
              href="/"
              linkLabel="조건 초기화"
            />
            {items.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((program) => (
                  <ProgramCard key={program.id} program={program} query={query} now={now} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-surface-2 text-muted">
                  <SearchX aria-hidden className="size-5" />
                </span>
                <p className="text-[15px] font-bold">조건에 맞는 공고를 찾지 못했어요.</p>
                <p className="max-w-sm text-[13.5px] leading-relaxed text-muted">
                  검색어를 짧게 바꾸거나 지역·대상을 줄여 보세요. 비회원 알림을 등록하면 새
                  공고가 올라올 때 알려드립니다.
                </p>
                <Link
                  href="/"
                  className="mt-1 inline-flex h-10 items-center rounded-md bg-brand px-4 text-[13px] font-semibold text-brand-fg"
                >
                  모든 공고 보기
                </Link>
              </div>
            )}
          </section>
        ) : (
          <div className="flex flex-col gap-10 md:gap-14">
            {sections.closingSoon.length > 0 && (
              <section aria-labelledby="closing-soon">
                <SectionHeading
                  id="closing-soon"
                  title="이번 주 마감 임박"
                  description="놓치면 다음 기수를 기다려야 하는 공고부터 확인하세요."
                  href="/?sort=deadline"
                />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {sections.closingSoon.map((program) => (
                    <ProgramCard
                      key={program.id}
                      program={program}
                      query={{ sort: "deadline" }}
                      now={now}
                    />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="all-programs">
              <SectionHeading
                id="all-programs"
                title="지금 신청할 수 있는 지원사업"
                description="마감이 가까운 순서입니다. 분야와 대상을 좁혀 보세요."
                href="/?sort=new"
                linkLabel="신규 공고"
              />
              {items.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.slice(0, 9).map((program) => (
                    <ProgramCard key={program.id} program={program} now={now} />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-line px-6 py-12 text-center text-[14px] text-muted">
                  아직 표시할 공고가 없습니다. 알림을 등록해 두시면 새 공고를 알려드립니다.
                </div>
              )}
              {items.length > 9 && (
                <div className="mt-5 flex justify-center">
                  <Link
                    href="/?sort=deadline"
                    className="inline-flex h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-5 text-[13.5px] font-semibold text-fg hover:border-line-strong"
                  >
                    전체 {items.length}건 보기
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              )}
            </section>

            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
              <div className="flex flex-col gap-10">
                <section aria-labelledby="fresh">
                  <SectionHeading
                    id="fresh"
                    title="새로 올라온 공고"
                    description="최근에 추가된 공고입니다."
                    href="/?sort=new"
                  />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
                    {sections.fresh.map((program) => (
                      <ProgramCard key={program.id} program={program} query={{ sort: "new" }} now={now} />
                    ))}
                  </div>
                </section>

                <section aria-labelledby="popular">
                  <SectionHeading
                    id="popular"
                    title="많이 본 공고"
                    description="이번 주 조회가 많은 지원사업입니다."
                    href="/?sort=popular"
                  />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
                    {sections.popular.map((program) => (
                      <ProgramCard
                        key={program.id}
                        program={program}
                        query={{ sort: "popular" }}
                        now={now}
                      />
                    ))}
                  </div>
                </section>
              </div>

              <div className="lg:sticky lg:top-24">
                <ConsultCta />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="container-page mt-12 md:mt-16">
        <AlertSection />
      </div>

      <ConsultCta variant="banner" />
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
