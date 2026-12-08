"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Rocket, Newspaper, Star } from "lucide-react";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/", label: "홈", icon: Home, match: (path: string) => path === "/" },
  { href: "/match", label: "자격매칭", icon: Sparkles, match: (path: string) => path.startsWith("/match") },
  { href: "/?sort=deadline", label: "마감임박", icon: Rocket, match: () => false },
  { href: "/blog", label: "블로그", icon: Newspaper, match: (path: string) => path.startsWith("/blog") },
  { href: "/saved", label: "저장", icon: Star, match: (path: string) => path === "/saved" },
] as const;

/** 모바일 하단 고정 내비게이션. 데스크톱에서는 헤더 메뉴를 쓴다. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="하단 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-[560px] grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[62px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
                  active ? "text-brand" : "text-subtle hover:text-fg",
                )}
              >
                <Icon aria-hidden className="size-5" strokeWidth={active ? 2.4 : 2} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
