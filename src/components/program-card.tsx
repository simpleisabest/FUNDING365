import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, Wallet } from "lucide-react";
import type { Program, ProgramQuery } from "@/lib/types";
import { buildProgramHref } from "@/lib/url";
import { DeadlineBadge } from "@/components/deadline-badge";
import { SourceBadge } from "@/components/source-badge";

/**
 * 지원사업 카드(격자용). 상세 페이지의 '함께 보면 좋은 공고' 등에 쓴다.
 * 카드 전체가 상세 페이지 링크이고, "공식 원문"만 별도 링크로 빠져나간다.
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
    <article className="group relative flex h-full flex-col gap-3 rounded-3xl bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0">
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-[11.5px] font-semibold text-muted">
          {program.category}
        </span>
        <DeadlineBadge program={program} now={now} />
      </div>

      <Heading className="text-[16.5px] leading-[1.45] font-bold tracking-[-0.02em] text-fg">
        <Link
          href={`${detailHref}?from=${encodeURIComponent(listHref)}`}
          className="line-clamp-2 outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-focus"
        >
          {program.title}
        </Link>
      </Heading>

      <p className="line-clamp-2 text-[13px] leading-relaxed text-muted">{program.summary}</p>

      <div className="mt-auto flex flex-col gap-1.5 pt-1 text-[12.5px] text-muted">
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
            <span className="truncate font-semibold text-brand-strong">{program.supportAmount}</span>
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-3">
        <SourceBadge program={program} />
        <a
          href={program.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="relative z-10 inline-flex items-center gap-0.5 text-[12px] font-semibold text-brand-strong hover:underline"
        >
          공식 원문
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>
    </article>
  );
}
