import Link from "next/link";
import { BLOG_CATEGORIES } from "@/lib/blog/categories";
import { postsByCategory } from "@/lib/blog/posts";
import { cn } from "@/lib/cn";

/**
 * 블로그 디렉토리 탭 — 20개.
 *
 * - `/blog` 목록 상단과 디렉토리 페이지 상단에 같은 탭을 둔다.
 * - 모바일(390px)에서는 한 줄 가로 스크롤로 두고, md 이상에서만 줄바꿈해 세로로 길어지지 않게 한다.
 * - 현재 디렉토리는 `aria-current`로 표시한다(색만으로 구분하지 않음).
 */
export function CategoryTabs({ current }: { current?: string }) {
  return (
    <nav aria-label="블로그 디렉토리" className="mt-3">
      <ul
        className={cn(
          "flex gap-1.5 overflow-x-auto pb-1",
          "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "md:flex-wrap md:overflow-visible md:pb-0",
        )}
      >
        <li className="shrink-0">
          <Link
            href="/blog"
            aria-current={current ? undefined : "page"}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-bold transition-colors",
              current
                ? "bg-surface-2 text-muted hover:bg-surface-3"
                : "bg-fg text-surface",
            )}
          >
            전체
          </Link>
        </li>
        {BLOG_CATEGORIES.map((category) => {
          const active = current === category.slug;
          const count = postsByCategory(category.slug).length;
          return (
            <li key={category.slug} className="shrink-0">
              <Link
                href={`/blog/${category.slug}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-[13px] font-bold transition-colors",
                  active
                    ? "bg-fg text-surface"
                    : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-fg",
                )}
              >
                {category.label}
                <span className={cn("text-[11px] font-semibold", active ? "text-surface/70" : "text-subtle")}>
                  {count}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
