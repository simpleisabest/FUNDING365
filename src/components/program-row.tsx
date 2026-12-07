import Link from "next/link";
import {
  Building2,
  Calculator,
  Cpu,
  Globe2,
  GraduationCap,
  Handshake,
  Rocket,
  Users,
  Wallet,
} from "lucide-react";
import type { Category, Program, ProgramQuery } from "@/lib/types";
import { buildProgramHref } from "@/lib/url";
import { DeadlineBadge } from "@/components/deadline-badge";
import { SaveButton } from "@/components/save-button";

const CATEGORY_ICON: Record<Category, typeof Wallet> = {
  "자금·융자": Wallet,
  "사업화·창업": Rocket,
  "R&D·기술": Cpu,
  "수출·판로": Globe2,
  "인력·교육": GraduationCap,
  "컨설팅·멘토링": Handshake,
  "시설·공간": Building2,
  "세무·회계": Calculator,
};

/**
 * 지원사업 목록 한 줄. 모바일에서 엄지로 누르기 좋은 높이를 유지하고,
 * 제목/요약은 두 줄까지만 보여 준다.
 */
export function ProgramRow({
  program,
  query,
  now,
}: {
  program: Program;
  query?: ProgramQuery;
  now?: Date;
}) {
  const Icon = CATEGORY_ICON[program.category] ?? Users;
  const listHref = query ? buildProgramHref(query) : "/";
  const detailHref = `/programs/${program.id}?from=${encodeURIComponent(listHref)}`;

  return (
    <article className="relative flex items-start gap-3 border-b border-line py-4 last:border-b-0">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Icon aria-hidden className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-subtle">
          <span>{program.category}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{program.organization}</span>
          {program.dataOrigin === "sample" && (
            <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted">
              예시
            </span>
          )}
        </p>

        <h3 className="mt-1 text-[15.5px] leading-[1.45] font-bold tracking-[-0.02em] text-fg">
          <Link href={detailHref} className="line-clamp-2 outline-none after:absolute after:inset-0">
            {program.title}
          </Link>
        </h3>

        <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">{program.summary}</p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <DeadlineBadge program={program} now={now} />
          {program.supportAmount && (
            <span className="text-[13px] font-bold text-brand-strong">{program.supportAmount}</span>
          )}
        </div>
      </div>

      <SaveButton programId={program.id} className="relative z-10 -mr-1.5 mt-0.5" />
    </article>
  );
}
