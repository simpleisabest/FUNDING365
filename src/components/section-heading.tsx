import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({
  id,
  title,
  description,
  href,
  linkLabel = "전체 보기",
}: {
  id?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2
          id={id}
          className="text-[20px] font-extrabold tracking-[-0.03em] text-fg md:text-[23px]"
        >
          {title}
        </h2>
        {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-bold text-brand-strong hover:underline"
        >
          {linkLabel}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
