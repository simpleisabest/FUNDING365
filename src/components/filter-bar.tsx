"use client";

import { useRef, type ChangeEvent } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { CATEGORIES, REGIONS, TARGETS, type ProgramQuery } from "@/lib/types";
import { buildProgramHref } from "@/lib/url";
import { SORT_OPTIONS } from "@/lib/filters";
import { cn } from "@/lib/cn";

interface FilterBarProps {
  query: ProgramQuery;
  resultCount: number;
  compact?: boolean;
}

/**
 * 필터 바.
 * 지역은 네이티브 select(모바일 OS 피커), 대상·분야는 링크 칩이라
 * 자바스크립트 없이도 동작하고 URL을 공유하면 같은 결과가 열린다.
 */
export function FilterBar({ query, resultCount, compact = false }: FilterBarProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const hasFilter = Boolean(query.q || query.region || query.target || query.category);

  function handleRegionChange(event: ChangeEvent<HTMLSelectElement>) {
    // select 값을 바꾸면 즉시 이동한다. 폼 자체도 GET이라 JS 없이 제출된다.
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <section aria-label="검색 조건" className="flex flex-col gap-3">
      <form
        ref={formRef}
        action="/"
        method="get"
        className="flex flex-wrap items-center gap-2"
        aria-label="지역과 정렬 선택"
      >
        {query.q && <input type="hidden" name="q" value={query.q} />}
        {query.target && <input type="hidden" name="target" value={query.target} />}
        {query.category && <input type="hidden" name="category" value={query.category} />}
        {query.sort && <input type="hidden" name="sort" value={query.sort} />}

        <div className="relative">
          <label htmlFor="filter-region" className="sr-only">
            지역
          </label>
          <select
            id="filter-region"
            name="region"
            defaultValue={query.region ?? ""}
            onChange={handleRegionChange}
            className="h-10 appearance-none rounded-full bg-surface-2 pr-9 pl-4 text-[13px] font-semibold text-fg outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="">지역 전체</option>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region === "전국" ? "전국 공고만" : region}
              </option>
            ))}
          </select>
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="pointer-events-none absolute top-1/2 right-3.5 size-3.5 -translate-y-1/2 text-subtle"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <button
          type="submit"
          className="h-10 rounded-full bg-brand-soft px-4 text-[13px] font-bold text-brand-strong sm:hidden"
        >
          적용
        </button>

        <div
          role="group"
          aria-label="대상"
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Link
            href={buildProgramHref(query, { target: null })}
            aria-current={!query.target ? "true" : undefined}
            className={chipClass(!query.target)}
          >
            전체
          </Link>
          {TARGETS.map((target) => (
            <Link
              key={target}
              href={buildProgramHref(query, { target: query.target === target ? null : target })}
              aria-pressed={query.target === target}
              className={chipClass(query.target === target)}
            >
              {target}
            </Link>
          ))}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="분야"
          className="-mx-1 flex w-full items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] sm:w-auto [&::-webkit-scrollbar]:hidden"
        >
          <Link
            href={buildProgramHref(query, { category: null })}
            aria-current={!query.category ? "true" : undefined}
            className={chipClass(!query.category)}
          >
            분야 전체
          </Link>
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              href={buildProgramHref(query, {
                category: query.category === category ? null : category,
              })}
              aria-pressed={query.category === category}
              className={chipClass(query.category === category)}
            >
              {category}
            </Link>
          ))}
        </div>

        {!compact && (
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-[13px] text-muted sm:inline-flex">
              <SlidersHorizontal aria-hidden className="size-3.5" />
              <span className="tabular-nums">{resultCount}</span>건
            </span>
            <div role="group" aria-label="정렬" className="flex rounded-full bg-surface-2 p-0.5">
              {SORT_OPTIONS.map((option) => {
                const active = (query.sort ?? "deadline") === option.key;
                return (
                  <Link
                    key={option.key}
                    href={buildProgramHref(query, {
                      sort: option.key === "deadline" ? null : option.key,
                    })}
                    aria-current={active ? "true" : undefined}
                    title={option.description}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
                      active ? "bg-surface text-brand-strong shadow-card" : "text-muted hover:text-fg",
                    )}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {hasFilter && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft px-3.5 py-2.5">
          <p className="text-[13px] text-brand-strong">
            조건에 맞는 공고 <strong className="tabular-nums">{resultCount}건</strong>
          </p>
          <Link
            href="/#programs"
            className="text-[13px] font-bold text-brand-strong underline underline-offset-2"
          >
            조건 초기화
          </Link>
        </div>
      )}
    </section>
  );
}

function chipClass(active: boolean): string {
  return cn(
    "inline-flex h-10 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors",
    active
      ? "bg-brand text-brand-fg"
      : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-fg",
  );
}
