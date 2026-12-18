import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * 서비스 로고. 대표님이 제작한 공식 브랜드 이미지(public/brand-logo.png)를
 * 그대로 쓴다. 임의로 다시 그리지 않는다.
 */
export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="지원금365 홈으로 이동"
      className={cn("group inline-flex shrink-0 items-center gap-1.5 rounded-xl sm:gap-2", className)}
    >
      <Image
        src="/brand-logo.png"
        alt=""
        width={compact ? 36 : 44}
        height={compact ? 36 : 44}
        priority
        className="size-9 shrink-0 rounded-xl object-contain transition-transform duration-150 group-hover:-translate-y-0.5 sm:size-11"
      />
      <span className="whitespace-nowrap text-[19px] font-extrabold tracking-[-0.04em] text-fg sm:text-[23px]">
        지원금<span className="text-brand-strong">365</span>
      </span>
    </Link>
  );
}
