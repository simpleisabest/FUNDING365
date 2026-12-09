import Link from "next/link";
import { BLOG_CATEGORIES } from "@/lib/blog/categories";
import { cn } from "@/lib/cn";

/**
 * 블로그 디렉토리 탭.
 *
 * - `/blog` 목록 상단과 디렉토리 페이지 상단에 같은 탭을 둔다.
 * - 현재 디렉토리는 `aria-current`로 표시한다(색만으로 구분하지 않음).
 */
export function CategoryTabs({ current }: { current?: string }) {
  return (
    <nav aria-label="블로그 디렉토리" className="mt-3">
      <ul className="flex flex-wrap gap-1.5">
        <li>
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
          return (
            <li key={category.slug}>
              <Link
                href={`/blog/${category.slug}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-bold transition-colors",
                  active
                    ? "bg-fg text-surface"
                    : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-fg",
                )}
              >
                {category.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
