import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import type { BlogPost } from "@/lib/blog/posts";
import { formatDate } from "@/lib/dates";

/** 블로그 목록 카드. 목록·디렉토리 페이지에서 같은 모양을 쓴다. */
export function PostCard({ post, priority = false }: { post: BlogPost; priority?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-card transition-shadow hover:shadow-lift">
      <Link
        href={`/blog/${post.slug}`}
        className="relative block aspect-[16/9] overflow-hidden bg-surface-2"
        tabIndex={-1}
        aria-hidden
      >
        <Image
          src={post.cover.src}
          alt={post.cover.alt}
          width={1200}
          height={675}
          unoptimized
          priority={priority}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-subtle">
          <span className="rounded-full bg-brand-soft px-2 py-0.5 font-bold text-brand-strong">
            {post.tags[0]}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 aria-hidden className="size-3.5" />
            {post.readingMinutes}분
          </span>
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </div>
        <h3 className="text-[17px] leading-[1.45] font-extrabold tracking-[-0.02em] text-fg">
          <Link href={`/blog/${post.slug}`} className="hover:underline">
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted">{post.excerpt}</p>
        <Link
          href={`/blog/${post.slug}`}
          className="mt-auto inline-flex items-center gap-1 pt-2 text-[13px] font-bold text-brand-strong hover:underline"
        >
          읽어보기
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
