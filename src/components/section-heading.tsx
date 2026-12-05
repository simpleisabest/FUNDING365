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
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2
          id={id}
          className="text-[20px] font-extrabold tracking-[-0.02em] text-fg md:text-[24px] md:leading-[34px]"
        >
          {title}
        </h2>
        {description && <p className="mt-1 text-[13.5px] text-muted">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
        >
          {linkLabel}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
