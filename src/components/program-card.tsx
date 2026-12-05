import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, Wallet } from "lucide-react";
import type { Program, ProgramQuery } from "@/lib/types";
import { buildProgramHref } from "@/lib/url";
import { DeadlineBadge } from "@/components/deadline-badge";
import { SourceBadge } from "@/components/source-badge";

/**
 * 지원사업 카드.
 * 카드 전체가 상세 페이지 링크이고, "공식 원문"만 별도 링크로 빠져나간다.
 * 정보는 5개를 넘기지 않는다(분야·마감·제목·기관/지역·출처).
 */
export function ProgramCard({
  program,
  query,
  now,
  headingLevel = "h3",
}: {
  program: Program;
  query?: ProgramQuery;
  now?: Date;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const detailHref = `/programs/${program.id}`;
  const listHref = query ? buildProgramHref(query) : "/";

  return (
    <article className="group relative flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift motion-reduce:hover:translate-y-0">
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex h-6 items-center rounded-sm bg-surface-2 px-2 text-[12px] font-semibold text-muted">
          {program.category}
        </span>
        <DeadlineBadge program={program} now={now} />
      </div>

      <Heading className="text-[17px] leading-[1.45] font-bold tracking-[-0.01em] text-fg">
        <Link
          href={`${detailHref}?from=${encodeURIComponent(listHref)}`}
          className="line-clamp-2 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-focus"
        >
          {program.title}
        </Link>
      </Heading>

      <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted">{program.summary}</p>

      <div className="mt-auto flex flex-col gap-1.5 pt-1 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <Building2 aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">{program.organization}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">
            {program.regions.join("·")} · {program.targets.join("·")}
          </span>
        </span>
        {program.supportAmount && (
          <span className="flex items-center gap-1.5">
            <Wallet aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{program.supportAmount}</span>
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-3">
        <SourceBadge program={program} />
        <a
          href={program.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="relative z-10 inline-flex items-center gap-0.5 text-[12px] font-semibold text-info hover:underline"
        >
          공식 원문
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>
    </article>
  );
}
