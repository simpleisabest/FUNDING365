import Link from "next/link";
import { cn } from "@/lib/cn";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="지원금365 홈으로 이동"
      className={cn("group inline-flex items-center gap-2.5 rounded-sm", className)}
    >
      <span className="relative grid size-9 place-items-center rounded-[10px] bg-brand text-brand-fg transition-transform duration-150 group-hover:-translate-y-0.5">
        <span className="text-[13px] font-extrabold tracking-tight tabular-nums">365</span>
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-bg bg-accent"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-extrabold tracking-[-0.02em] text-fg">지원금365</span>
        <span className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-muted">
          FUNDING365
        </span>
      </span>
    </Link>
  );
}
