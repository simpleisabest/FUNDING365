"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Globe,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  findCategory,
  findCountry,
  searchCountryPrograms,
  STATUS_LABEL,
  type GlobalBenefitsDataset,
  type GlobalBenefitProgram,
  type GlobalProgramStatus,
} from "@/lib/global-finder-core";

const STATUS_STYLE: Record<GlobalProgramStatus, string> = {
  open: "bg-brand-soft text-brand-strong",
  always: "bg-brand-soft text-brand-strong",
  seasonal: "bg-surface-2 text-muted",
  upcoming: "bg-surface-2 text-muted",
  closed: "bg-surface-2 text-subtle",
};

function ProgramCard({
  dataset,
  program,
  expanded,
  onToggle,
}: {
  dataset: GlobalBenefitsDataset;
  program: GlobalBenefitProgram;
  expanded: boolean;
  onToggle: () => void;
}) {
  const category = findCategory(dataset, program.category);
  const panelId = `global-program-${program.id}`;

  return (
    <article className="card-toss overflow-hidden p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-bold text-muted">
          <span aria-hidden>{category?.emoji ?? "🌍"}</span>
          {category?.label ?? program.category}
        </span>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-bold",
            STATUS_STYLE[program.status],
          )}
        >
          {STATUS_LABEL[program.status]}
        </span>
      </div>

      <h3 className="mt-2.5 text-[19px] leading-snug font-extrabold tracking-[-0.03em] text-fg md:text-[21px]">
        {program.title}
      </h3>
      {program.titleLocal !== program.title && (
        <p className="mt-0.5 text-[13px] font-semibold text-subtle">{program.titleLocal}</p>
      )}
      <p className="mt-1 text-[13px] font-medium text-muted">{program.org}</p>

      <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-[16px] leading-relaxed font-extrabold text-fg">
        {program.benefitShort}
      </p>
      <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{program.summary}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={program.applyUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex h-12 items-center gap-1.5 rounded-xl bg-brand px-4 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
        >
          신청 사이트 열기
          <ExternalLink aria-hidden className="size-4" />
        </a>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="inline-flex h-12 items-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[15px] font-bold text-fg transition-colors hover:bg-surface-3"
        >
          {expanded ? "자격·신청 방법 접기" : "자격·신청 방법 보기"}
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", expanded && "rotate-180")}
          />
        </button>
      </div>

      {expanded && (
        <div id={panelId} className="mt-4 border-t border-line pt-4">
          <p className="text-[14.5px] leading-relaxed text-fg">{program.benefitDetail}</p>

          <h4 className="mt-4 text-[15px] font-extrabold text-fg">누가 받을 수 있나요?</h4>
          <ul className="mt-2 space-y-2">
            {program.eligibility.map((line) => (
              <li key={line} className="flex items-start gap-2 text-[14.5px] leading-relaxed text-muted">
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <h4 className="mt-4 text-[15px] font-extrabold text-fg">신청 방법</h4>
          <ol className="mt-2 space-y-2">
            {program.howToApply.map((line, index) => (
              <li key={line} className="flex items-start gap-2 text-[14.5px] leading-relaxed text-muted">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-extrabold text-brand-strong">
                  {index + 1}
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ol>

          <dl className="mt-4 space-y-1.5 rounded-2xl bg-surface-2 px-4 py-3 text-[13.5px] leading-relaxed">
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 font-bold text-fg">신청 기간</dt>
              <dd className="text-muted">{program.applyPeriod}</dd>
            </div>
            {program.statusNote && (
              <div className="flex gap-2">
                <dt className="w-[74px] shrink-0 font-bold text-fg">안내</dt>
                <dd className="text-muted">{program.statusNote}</dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 font-bold text-fg">기준일</dt>
              <dd className="text-muted">
                {program.asOf} 기준 · 공식 원문 확인 {program.verifiedAt}
              </dd>
            </div>
          </dl>

          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={program.officialUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 text-[14px] font-bold text-fg transition-colors hover:bg-surface-2"
            >
              공식 원문 보기
              <ExternalLink aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

export function GlobalFinder({ dataset }: { dataset: GlobalBenefitsDataset }) {
  const countries = dataset.countries;
  const [countryCode, setCountryCode] = useState(countries[0]!.code);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const country = useMemo(() => findCountry(dataset, countryCode), [dataset, countryCode]);

  const hits = useMemo(
    () =>
      searchCountryPrograms(country, {
        q: query,
        category: category === "all" ? undefined : category,
      }),
    [country, query, category],
  );

  const selectCountry = (code: string) => {
    setCountryCode(code);
    setQuery("");
    setCategory("all");
    setExpandedId(null);
  };

  const applyChip = (chip: string) => {
    setCategory("all");
    setQuery(chip);
    setExpandedId(null);
  };

  return (
    <div>
      {/* 국가 선택 */}
      <nav aria-label="국가 선택" className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <div className="flex w-max gap-2 md:flex-wrap">
          {countries.map((item) => {
            const active = item.code === country.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => selectCountry(item.code)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-12 items-center gap-1.5 rounded-2xl px-4 text-[15px] font-bold transition-colors",
                  active
                    ? "bg-brand text-brand-fg"
                    : "bg-surface text-fg shadow-[var(--shadow-card)] hover:bg-surface-2",
                )}
              >
                <span aria-hidden className="text-[19px] leading-none">
                  {item.flag}
                </span>
                {item.nameKo}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 검색 1개 + 추천 칩 3개 */}
      <section className="card-toss mt-3 p-4 md:p-5" aria-label="내 돈 찾기 검색">
        <label htmlFor="global-finder-search" className="text-[15px] font-extrabold text-fg">
          {country.nameKo}, 내가 받을 수 있는 돈이 있을까요?
        </label>
        <div className="relative mt-2">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle" />
          <input
            id="global-finder-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setExpandedId(null);
            }}
            placeholder="궁금한 혜택을 적어 보세요 (예: 환급, 육아, 연금)"
            className="h-14 w-full rounded-2xl border border-line bg-surface-2 pr-12 pl-12 text-[16px] font-semibold text-fg placeholder:font-medium placeholder:text-subtle focus:border-brand focus:bg-surface focus:outline-none"
            enterKeyHint="search"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="검색어 지우기"
              className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-subtle hover:bg-surface-3 hover:text-fg"
            >
              <X aria-hidden className="size-5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {country.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => applyChip(chip)}
              className="inline-flex min-h-[42px] items-center rounded-full bg-brand-soft px-4 py-2 text-left text-[13.5px] leading-snug font-bold text-brand-strong transition-colors hover:bg-surface-3"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* 분야 필터 */}
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="분야 필터">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-3 text-[13px] font-bold transition-colors",
              category === "all" ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:bg-surface-3",
            )}
          >
            전체
          </button>
          {dataset.categories.map((item) => {
            const active = category === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(active ? "all" : item.id)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-bold transition-colors",
                  active ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:bg-surface-3",
                )}
              >
                <span aria-hidden>{item.emoji}</span>
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 결과 */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[14px] font-bold text-fg">
          {country.nameKo} <span className="text-brand-strong">{hits.length}건</span>
        </p>
        <p className="text-[12px] font-medium text-subtle">금액은 최대치 · 자격에 따라 달라짐</p>
      </div>

      {hits.length === 0 ? (
        <section className="card-toss mt-2 p-5">
          <p className="text-[15.5px] font-bold text-fg">검색 결과가 없습니다.</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
            검색어를 바꾸거나 분야 필터를 &lsquo;전체&rsquo;로 돌려 보세요. 아래 공식 포털에서도 직접 찾아볼 수
            있습니다.
          </p>
        </section>
      ) : (
        <div className="mt-2 space-y-3">
          {hits.map(({ program }) => (
            <ProgramCard
              key={program.id}
              dataset={dataset}
              program={program}
              expanded={expandedId === program.id}
              onToggle={() => setExpandedId(expandedId === program.id ? null : program.id)}
            />
          ))}
        </div>
      )}

      {/* 공식 포털 */}
      <section className="card-toss mt-4 p-5 md:p-6">
        <div className="flex items-center gap-2">
          <Globe aria-hidden className="size-4 text-brand" />
          <h2 className="text-[16px] font-extrabold text-fg">{country.nameKo} 공식 포털</h2>
        </div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{country.note}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {country.portals.map((portal) => (
            <li key={portal.url}>
              <a
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex h-full items-start justify-between gap-2 rounded-2xl bg-surface-2 px-4 py-3 transition-colors hover:bg-surface-3"
              >
                <span>
                  <span className="block text-[14.5px] font-bold text-fg">{portal.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{portal.desc}</span>
                </span>
                <ExternalLink aria-hidden className="mt-0.5 size-4 shrink-0 text-subtle" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* 지키는 선 */}
      <section className="card-toss mt-3 p-5 md:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck aria-hidden className="size-4 text-brand" />
          <h2 className="text-[16px] font-extrabold text-fg">이 서비스가 지키는 선</h2>
        </div>
        <ul className="mt-2.5 space-y-1.5">
          {dataset.principles.map((line) => (
            <li key={line} className="flex items-start gap-2 text-[13.5px] leading-relaxed text-muted">
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-positive" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12.5px] leading-relaxed text-subtle">
          {dataset.disclaimer} (데이터 v{dataset.version} · 기준일 {dataset.asOf})
        </p>
      </section>
    </div>
  );
}
