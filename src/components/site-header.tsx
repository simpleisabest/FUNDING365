import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AlertDialog } from "@/components/alert-dialog";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo />

        <div className="flex items-center gap-2">
          <nav aria-label="주요 메뉴" className="hidden items-center gap-5 text-[13.5px] font-medium text-muted md:flex">
            <Link href="/?sort=deadline" className="transition-colors hover:text-fg">
              마감 임박
            </Link>
            <Link href="/?sort=new" className="transition-colors hover:text-fg">
              신규 공고
            </Link>
            <Link href="/about" className="transition-colors hover:text-fg">
              서비스 안내
            </Link>
          </nav>
          <span aria-hidden className="hidden h-5 w-px bg-line md:block" />
          <AlertDialog source="header" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
