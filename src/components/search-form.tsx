import Link from "next/link";
import { Search } from "lucide-react";
import { buildProgramHref } from "@/lib/url";
import type { ProgramQuery } from "@/lib/types";

const POPULAR = ["소상공인", "예비창업", "정책자금", "온라인 판로", "임차료"];

export function SearchForm({ query, autoFocus }: { query?: ProgramQuery; autoFocus?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <form action="/" method="get" role="search" className="flex flex-col gap-2">
        {query?.region && <input type="hidden" name="region" value={query.region} />}
        {query?.target && <input type="hidden" name="target" value={query.target} />}
        {query?.category && <input type="hidden" name="category" value={query.category} />}

        <label htmlFor="program-search" className="sr-only">
          지원금·지원사업 검색
        </label>
        <div className="flex items-center gap-2 rounded-2xl border-2 border-brand bg-surface p-1.5 shadow-card focus-within:ring-4 focus-within:ring-brand/15">
          <Search aria-hidden className="ml-2.5 size-5 shrink-0 text-subtle" />
          <input
            id="program-search"
            type="search"
            name="q"
            defaultValue={query?.q ?? ""}
            autoFocus={autoFocus}
            enterKeyHint="search"
            placeholder="어떤 지원금을 찾으세요?"
            maxLength={60}
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] font-medium text-fg outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:appearance-none"
          />
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center rounded-xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong active:scale-[0.98]"
          >
            검색
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
        <span className="font-semibold text-hero-muted">많이 찾는 말</span>
        {POPULAR.map((keyword) => (
          <Link
            key={keyword}
            href={buildProgramHref({}, { q: keyword })}
            className="rounded-full bg-surface/80 px-2.5 py-1 font-medium text-hero-fg/85 transition-colors hover:bg-surface hover:text-brand-strong"
          >
            {keyword}
          </Link>
        ))}
      </div>
    </div>
  );
}
