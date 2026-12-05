import Link from "next/link";
import { Search } from "lucide-react";
import { buildProgramHref } from "@/lib/url";
import type { ProgramQuery } from "@/lib/types";

const POPULAR = ["소상공인", "예비창업", "정책자금", "온라인 판로", "R&D", "임차료"];

export function SearchForm({ query, autoFocus }: { query?: ProgramQuery; autoFocus?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <form action="/" method="get" role="search" className="relative">
        {query?.region && <input type="hidden" name="region" value={query.region} />}
        {query?.target && <input type="hidden" name="target" value={query.target} />}
        {query?.category && <input type="hidden" name="category" value={query.category} />}

        <label htmlFor="program-search" className="sr-only">
          지원금·지원사업 검색
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
        />
        <input
          id="program-search"
          type="search"
          name="q"
          defaultValue={query?.q ?? ""}
          autoFocus={autoFocus}
          enterKeyHint="search"
          placeholder="지원금, 지원사업을 검색하세요"
          maxLength={60}
          className="h-15 min-h-14 w-full rounded-xl border border-line bg-surface pr-24 pl-12 text-[15px] text-fg shadow-card outline-none transition-colors placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-[3px] focus:ring-brand/15 [&::-webkit-search-cancel-button]:appearance-none"
        />
        <button
          type="submit"
          className="absolute top-1/2 right-2 h-10 min-w-16 -translate-y-1/2 rounded-md bg-brand px-4 text-sm font-semibold text-brand-fg transition-opacity hover:opacity-90"
        >
          검색
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
        <span className="font-medium">많이 찾는 말</span>
        {POPULAR.map((keyword) => (
          <Link
            key={keyword}
            href={buildProgramHref({}, { q: keyword })}
            className="rounded-full px-2 py-0.5 underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:text-brand"
          >
            {keyword}
          </Link>
        ))}
      </div>
    </div>
  );
}
