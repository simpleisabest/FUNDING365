import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShareButton } from "@/components/share-button";
import { AlertDialog } from "@/components/alert-dialog";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="container-page flex h-16 flex-nowrap items-center gap-2 sm:gap-3">
        <Logo />

        <nav
          aria-label="주요 메뉴"
          className="ml-4 hidden items-center gap-1 text-[14px] font-semibold text-muted md:flex"
        >
          {[
            { href: "/match", label: "자격 매칭" },
            { href: "/?sort=deadline", label: "마감 임박" },
            { href: "/?sort=new", label: "신규 공고" },
            { href: "/news", label: "정부소식" },
            { href: "/blog", label: "블로그" },
            { href: "/saved", label: "저장한 공고" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 transition-colors hover:bg-surface-2 hover:text-fg"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <AlertDialog source="header" label="알림 받기" />
          <ThemeToggle />
          <ShareButton />
        </div>
      </div>
    </header>
  );
}
