"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import type { Program } from "@/lib/types";
import { ProgramRow } from "@/components/program-row";
import { useSavedIds } from "@/lib/saved";

/**
 * 저장한 지원사업. 저장 목록은 브라우저(localStorage)에만 있고
 * 서버로 보내지 않는다. 회원가입이 없는 서비스의 약속을 지키는 방식이다.
 */
export function SavedList({ programs, now }: { programs: Program[]; now: Date }) {
  const savedIds = useSavedIds();
  const saved = programs.filter((program) => savedIds.includes(program.id));

  if (saved.length === 0) {
    return (
      <div className="card-toss mt-4 flex flex-col items-center gap-3 px-5 py-12 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-subtle">
          <Star aria-hidden className="size-6" />
        </span>
        <p className="text-[15px] font-bold text-fg">아직 저장한 공고가 없어요.</p>
        <p className="max-w-sm text-[13px] leading-relaxed text-muted">
          목록에서 별표를 누르면 이 브라우저에 저장됩니다. 로그인 없이도 다음에 다시 볼 수
          있어요.
        </p>
        <Link
          href="/#programs"
          className="mt-1 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-[14px] font-bold text-brand-fg hover:bg-brand-strong"
        >
          지원사업 둘러보기
        </Link>
      </div>
    );
  }

  return (
    <div className="card-toss mt-4 px-5 py-1 md:px-6">
      {saved.map((program) => (
        <ProgramRow key={program.id} program={program} now={now} />
      ))}
    </div>
  );
}
