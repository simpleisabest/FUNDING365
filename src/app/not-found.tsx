import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-page flex max-w-xl flex-col items-center gap-4 py-24 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-muted">
        <SearchX aria-hidden className="size-5" />
      </span>
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">공고를 찾을 수 없습니다</h1>
      <p className="text-[14px] leading-relaxed text-muted">
        주소가 바뀌었거나 마감되어 목록에서 내려간 공고입니다. 검색으로 다시 찾아보세요.
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-[13.5px] font-semibold text-brand-fg"
      >
        지원사업 검색하기
      </Link>
    </div>
  );
}
