import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarDays, Landmark, Megaphone, Newspaper, Sparkles } from "lucide-react";
import { AeoGuide } from "@/components/aeo-guide";
import { filterGovItems, formatGovDate, getGovRadar, isGovRadarStale } from "@/lib/gov-radar";
import { siteConfig } from "@/lib/site";

export const revalidate = 1_800;

export const metadata: Metadata = {
  title: "정부·국세청·공공기관 실시간 소식 — 오늘의 발표·지원사업 공고",
  description:
    "국세청 보도자료, 대통령실 브리핑, 중소벤처기업부·소상공인시장진흥공단·기업마당 지원사업 공고, 대한민국 정책브리핑, 서울시 소식을 하루 한 번 0원으로 모아 원문 링크와 함께 정리합니다.",
  alternates: { canonical: "/news" },
  openGraph: {
    title: "정부·국세청·공공기관 실시간 소식 · 지원금365",
    description:
      "국세청·대통령실·중기부·정책브리핑·지자체 소식을 한눈에. 원문 링크와 함께 하루 한 번 자동 갱신합니다.",
    url: `${siteConfig.url}/news`,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
  },
};

interface NewsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.trim() ? raw.trim() : null;
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const params = await searchParams;
  const snapshot = getGovRadar();
  const now = new Date();

  if (!snapshot) {
    return (
      <div className="container-page pt-6 pb-24">
        <Link href="/" className="inline-flex items-center gap-1 text-[12.5px] font-bold text-muted hover:text-fg">
          <ArrowLeft aria-hidden className="size-3.5" /> 홈으로
        </Link>
        <h1 className="mt-4 text-[24px] font-extrabold text-fg">정부·국세청·공공기관 실시간 소식</h1>
        <p className="mt-2 text-[14px] text-muted">아직 수집된 소식이 없습니다. 첫 수집이 끝나면 이곳에 표시됩니다.</p>
      </div>
    );
  }

  const requested = first(params.category);
  const activeCategory = requested && snapshot.categories.includes(requested) ? requested : null;
  const items = filterGovItems(snapshot.items, activeCategory);
  const stale = isGovRadarStale(snapshot.fetchedAt, now);
  const okSources = snapshot.sources.filter((source) => source.ok && source.itemCount > 0);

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
            0원 공개 데이터 레이더
          </p>
          <h1 className="mt-2 max-w-[18em] text-[26px] leading-[1.32] font-extrabold tracking-[-0.035em] sm:text-[31px] md:text-[36px]">
            오늘 올라온
            <br />
            정부·국세청 소식.
          </h1>
          <p className="mt-2.5 max-w-[28em] text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
            국세청·대통령실·중소벤처기업부·대한민국 정책브리핑·서울특별시·기업마당의 공개 소식을
            하루 한 번 모아 제목과 원문 링크로 정리합니다.
          </p>

          <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-medium text-hero-muted">
            <div className="flex items-center gap-1">
              <dt>오늘 소식</dt>
              <dd className="font-extrabold text-hero-fg tabular-nums">{snapshot.stats.total.toLocaleString("ko-KR")}건</dd>
            </div>
            <div className="flex items-center gap-1">
              <dt>수집 출처</dt>
              <dd className="font-extrabold text-hero-fg">{okSources.length}곳</dd>
            </div>
            <div className="flex items-center gap-1">
              <dt className="flex items-center gap-0.5">
                <CalendarDays aria-hidden className="size-3.5" />
                마지막 수집
              </dt>
              <dd className="font-extrabold text-hero-fg">{formatGovDate(snapshot.fetchedAt)}</dd>
            </div>
          </dl>
        </section>

        {/* ── 최신 공고 최신판: 2027년 창업지원사업 통합공고 (2026-12-27) ── */}
        {!activeCategory && (
          <section
            aria-labelledby="news-featured-2027-title"
            className="card-toss mt-3 p-5 md:p-6"
          >
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand-strong">
              <Sparkles aria-hidden className="size-3.5" />
              2026.12.24 최신 공고 · 2027년 창업지원사업 통합공고
            </p>
            <h2
              id="news-featured-2027-title"
              className="mt-2 text-[20px] leading-[1.35] font-extrabold text-fg md:text-[22px]"
            >
              2027년 창업지원사업 통합공고 — 4조 6,943억 원 · 521개 사업
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
              중소벤처기업부 공고 제2026-693호(2026년 12월 24일). 중앙부처 16개와 지방정부 96개, 모두
              112개 기관의 521개 사업입니다. 이 가운데 새로 신청을 받는 공고예산은 3조 7,544억 원입니다.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                ["전체 예산", "4조 6,943억 원"],
                ["참여 기관", "112개"],
                ["사업 수", "521개"],
                ["신규 모집", "3조 7,544억 원"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-surface-2 px-4 py-3">
                  <dt className="text-[12px] font-semibold text-subtle">{label}</dt>
                  <dd className="mt-0.5 text-[17px] font-extrabold text-fg tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
              <strong className="font-bold text-fg">무상 지원 핵심 5선</strong> — 모두의 창업 프로젝트
              4,411억 원 · 재도전 3대 사업 1,398억 원 · 창업도시 1,700억 원 + 지방정부 1,820억 원 ·
              글로벌 기업 협업 600억 원 · 소상공인 건강돌봄비 1,330억 원
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/blog/2027-startup-funding-three-programs"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[14px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
              >
                2027 통합공고 최신판 가이드
                <ArrowUpRight aria-hidden className="size-4" />
              </Link>
              <a
                href="https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?cat=&condition=searchPblancNm&condition1=AND&cpage=1&hashCode=&keyword=&orderGb=&pblancId=PBLN_000000000128529&preKeywords=&rows=15"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
              >
                기업마당 공고 원문
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </div>
          </section>
        )}

        <nav aria-label="소식 분류" className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/news"
            className={`inline-flex h-10 items-center rounded-full px-4 text-[13px] font-bold transition-colors ${
              activeCategory === null
                ? "bg-brand text-brand-fg"
                : "bg-surface-2 text-fg hover:bg-surface-3"
            }`}
          >
            전체 {snapshot.items.length}
          </Link>
          {snapshot.categories.map((category) => {
            const count = snapshot.stats.byCategory[category] ?? 0;
            const active = activeCategory === category;
            return (
              <Link
                key={category}
                href={`/news?category=${encodeURIComponent(category)}`}
                className={`inline-flex h-10 items-center rounded-full px-4 text-[13px] font-bold transition-colors ${
                  active ? "bg-brand text-brand-fg" : "bg-surface-2 text-fg hover:bg-surface-3"
                }`}
              >
                {category} {count}
              </Link>
            );
          })}
        </nav>

        <section aria-labelledby="gov-news-list-title" className="card-toss mt-3 p-5 md:p-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="gov-news-list-title" className="text-[20px] leading-[1.3] font-extrabold text-fg md:text-[22px]">
                {activeCategory ? `${activeCategory} 소식` : "실시간 정부·공공기관 소식"}
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                최신순 · {items.length}건 · 원문을 눌러 기관 누리집에서 확인하세요.
              </p>
            </div>
          </div>

          {items.length > 0 ? (
            <div className="mt-2">
              {items.map((item) => (
                <article key={item.id} className="border-b border-line py-4 last:border-b-0">
                  <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-subtle">
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-brand-strong">{item.sourceLabel}</span>
                    <span>{item.channel}</span>
                    {item.publishedAt && (
                      <>
                        <span aria-hidden>·</span>
                        <span>{formatGovDate(item.publishedAt)}</span>
                      </>
                    )}
                    {item.category && (
                      <>
                        <span aria-hidden>·</span>
                        <span>{item.category}</span>
                      </>
                    )}
                  </p>
                  <h3 className="mt-1.5 text-[15.5px] leading-[1.45] font-bold tracking-[-0.02em] text-fg">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-brand-strong hover:underline"
                    >
                      {item.title}
                    </a>
                  </h3>
                  {item.summary && (
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">{item.summary}</p>
                  )}
                  <p className="mt-2 flex items-center gap-2 text-[12px] font-semibold text-subtle">
                    {item.organization && <span className="truncate">{item.organization}</span>}
                    {item.applyEnd && (
                      <span className="rounded-full bg-positive/12 px-2 py-0.5 text-positive">
                        접수 마감 {formatGovDate(item.applyEnd)}
                      </span>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex shrink-0 items-center gap-0.5 text-brand-strong hover:underline"
                    >
                      원문 보기
                      <ArrowUpRight aria-hidden className="size-3.5" />
                    </a>
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-surface-2 px-4 py-6 text-center text-[13.5px] text-muted">
              이 분류에 올라온 소식이 아직 없습니다.
            </p>
          )}
        </section>

        <section aria-labelledby="gov-news-cta-title" className="card-toss mt-3 p-5 md:p-6">
          <p className="inline-flex items-center gap-1 text-[11.5px] font-extrabold tracking-[0.1em] text-brand-strong">
            <Sparkles aria-hidden className="size-3.5" />
            NEXT STEP
          </p>
          <h2 id="gov-news-cta-title" className="mt-1.5 text-[17px] leading-snug font-extrabold text-fg md:text-[18px]">
            정부 소식을 읽었으면, 우리 가게에 맞게 바꿔 보세요
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            {snapshot.cta.text} 지원금365에서 자격을 확인하고, 홍보·홈페이지·자동화가 필요하면 상담을 받아 보세요.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <a
              href={snapshot.cta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[14px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
            >
              <Landmark aria-hidden className="size-4" />
              {snapshot.cta.label}
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
            <a
              href={`mailto:${siteConfig.company.email}`}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
            >
              <Megaphone aria-hidden className="size-4" />
              이메일 상담
            </a>
            <Link
              href="/match"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
            >
              <Newspaper aria-hidden className="size-4" />
              내 자격 확인
            </Link>
          </div>
        </section>

        <section aria-labelledby="gov-news-about-title" className="card-toss mt-3 p-5 md:p-6">
          <h2 id="gov-news-about-title" className="text-[16px] font-extrabold text-fg">
            데이터는 이렇게 채워집니다
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            {snapshot.note}
            {stale && " 마지막 수집에서 시간이 조금 지났습니다. 원문 링크로 최신 내용을 확인해 주세요."}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2 text-[12px] font-semibold">
            {snapshot.sources
              .filter((source) => source.itemCount > 0 || !source.ok)
              .map((source) => (
                <li
                  key={source.id}
                  className={`rounded-full px-3 py-1 ${
                    source.ok ? "bg-surface-2 text-fg" : "bg-warning/14 text-[#a85c00]"
                  }`}
                >
                  {source.label} {source.ok ? `${source.itemCount}건` : "수집 실패"}
                </li>
              ))}
          </ul>
          <p className="mt-3 text-[12px] leading-relaxed text-subtle">
            지원금365는 공개된 기관 자료를 정리해 보여 주는 민간 서비스이며, 정부나 공공기관의 공식
            사이트가 아닙니다. 내용은 원문과 다를 수 있으니 신청·신고 전에 반드시 해당 기관의
            누리집에서 확인하세요.
          </p>
        </section>

        <AeoGuide
          id="news-faq"
          title="정부·국세청 소식 자주 묻는 질문"
          lead="이 페이지에 실린 소식을 어떻게 읽고 지원사업으로 이어 가는지 정리했습니다."
          faqs={[
            {
              q: "정부·국세청 소식은 얼마나 자주 바뀌나요?",
              a: `하루 한 번 정해진 시각에 국세청·대통령실·중소벤처기업부·대한민국 정책브리핑·서울특별시·기업마당의 공개 소식을 새로 모아 갱신합니다. 마지막 수집일(${formatGovDate(snapshot.fetchedAt)}) 기준 ${snapshot.stats.total.toLocaleString("ko-KR")}건을 ${okSources.length}곳 출처에서 정리했습니다.`,
            },
            {
              q: "이 소식만 보고 지원금을 신청해도 되나요?",
              a: "아니요. 이 페이지는 공개된 기관 소식을 제목과 원문 링크로 정리한 것이라 신청 자격·마감일·제출 서류는 원문 공고에서 확인해야 합니다. 지원금365는 정부나 공공기관의 공식 사이트가 아닙니다.",
            },
            {
              q: "내가 받을 수 있는 지원사업은 어디서 찾나요?",
              a: "지역·대상·분야를 고르면 내 조건에 맞는 지원사업을 확인할 수 있습니다. 자격 확인 페이지에서 갚지 않아도 되는 지원금과 갚아야 하는 융자를 구분해 보여 드립니다.",
            },
            {
              q: "원문이 열리지 않거나 내용이 다르면 어떻게 하나요?",
              a: "기관 사정으로 주소가 바뀌거나 글이 내려가면 원문 링크가 열리지 않을 수 있습니다. 그럴 때는 같은 기관 누리집에서 제목을 검색하거나 support@fund.bizaito.com 으로 알려 주시면 확인해 드립니다.",
            },
          ]}
          table={{
            caption: `오늘 수집한 출처별 소식 수 (${formatGovDate(snapshot.fetchedAt)} 기준)`,
            head: ["출처", "수집 결과", "오늘 소식"],
            rows: snapshot.sources
              .filter((source) => source.itemCount > 0 || !source.ok)
              .map((source) => [
                source.label,
                source.ok ? "정상" : "수집 실패",
                source.ok ? `${source.itemCount}건` : "—",
              ]),
          }}
          links={[
            { href: "/match", label: "내 조건 맞는 지원사업 찾기" },
            { href: "/blog", label: "지원사업 가이드 블로그" },
            { href: "/about", label: "지원금365 서비스 안내" },
            { href: "/", label: "지원금365 홈" },
          ]}
          howto={{
            name: "정부 소식에서 내 지원사업 찾는 3단계",
            description:
              "오늘 올라온 정부·국세청 소식을 읽고, 원문 공고문에서 조건을 확인한 뒤, 내 조건으로 지원사업을 확인하는 순서입니다.",
            steps: [
              {
                name: "오늘 소식 훑기",
                text: "분류를 골라 오늘 올라온 소식 가운데 내 업종·관심 분야와 맞는 제목을 먼저 봅니다.",
              },
              {
                name: "원문 공고문 확인",
                text: "원문 보기로 기관 누리집을 열어 신청 자격, 접수 기간, 제출 서류를 확인합니다.",
              },
              {
                name: "내 조건으로 확인하기",
                text: "지역·대상·분야를 넣어 신청할 수 있는 지원사업과 갚아야 하는 융자를 구분해 확인합니다.",
              },
            ],
          }}
          pageUrl={`${siteConfig.url.replace(/\/$/, "")}/news`}
          className="card-toss mt-3 p-5 md:p-6"
        />
      </div>
    </div>
  );
}
