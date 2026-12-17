import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { formatGovDate, getGovRadar } from "@/lib/gov-radar";

/**
 * 홈 화면의 "오늘의 정부·국세청 소식" 맛보기 3건.
 * 전체 목록은 /news 페이지에서 본다.
 */
export function GovNewsTeaser({ className = "" }: { className?: string }) {
  const snapshot = getGovRadar();
  if (!snapshot) return null;
  const top = snapshot.items.slice(0, 3);

  return (
    <section
      id="gov-news"
      aria-labelledby="gov-news-title"
      className={`card-toss mt-3 scroll-mt-20 p-5 md:p-6 ${className}`}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1 text-[11.5px] font-extrabold tracking-[0.1em] text-brand-strong">
            <Newspaper aria-hidden className="size-3.5" />
            LIVE GOV NEWS
          </p>
          <h2 id="gov-news-title" className="mt-1 text-[20px] leading-[1.3] font-extrabold text-fg md:text-[22px]">
            오늘의 정부·국세청 소식
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            국세청·대통령실·중기부·정책브리핑·서울시 공개 소식을 모았습니다.
          </p>
        </div>
        <Link
          href="/news"
          className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-bold text-brand-strong hover:underline"
        >
          전체보기
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>

      <ul className="mt-3">
        {top.map((item) => (
          <li key={item.id} className="border-b border-line py-3 last:border-b-0">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
              <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-subtle">
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-brand-strong">{item.sourceLabel}</span>
                {item.publishedAt && <span>{formatGovDate(item.publishedAt)}</span>}
                <span aria-hidden>·</span>
                <span>{item.category}</span>
              </p>
              <p className="mt-1 line-clamp-2 text-[15px] leading-[1.45] font-bold tracking-[-0.02em] text-fg">
                {item.title}
              </p>
            </a>
          </li>
        ))}
      </ul>

      <Link
        href="/news"
        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-surface-2 text-[14px] font-bold text-fg transition-colors hover:bg-surface-3"
      >
        정부·공공기관 소식 전체 보기
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
