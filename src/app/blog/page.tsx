import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3, Newspaper } from "lucide-react";
import { FamilyCards } from "@/components/blog/family-cards";
import { getAllPosts } from "@/lib/blog/posts";
import { formatDate } from "@/lib/dates";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "지원금365 블로그 — 지원사업 준비와 자격 확인",
  description:
    "소상공인·예비창업자를 위한 지원사업 준비 글. 공고 읽는 법, 서류 체크리스트, 자격 매칭 방법을 정리합니다.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "지원금365 블로그",
    description: "지원사업 공고를 읽고 준비하는 방법을 정리한 글 모음",
    url: `${siteConfig.url}/blog`,
  },
};

export default function BlogIndexPage() {
  const posts = getAllPosts();
  const base = siteConfig.url.replace(/\/$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${base}/blog#blog`,
        name: "지원금365 블로그",
        description: "지원사업 공고를 읽고 준비하는 방법을 정리한 글 모음",
        url: `${base}/blog`,
        inLanguage: "ko-KR",
        publisher: {
          "@type": "Organization",
          name: siteConfig.company.name,
          url: siteConfig.company.kakaoChannel,
        },
        blogPost: posts.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          url: `${base}/blog/${post.slug}`,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          image: `${base}${post.cover.src}`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "블로그", item: `${base}/blog` },
        ],
      },
    ],
  };

  return (
    <div className="pb-[84px] md:pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="container-page pt-3 md:pt-6">
        <section className="rounded-3xl bg-hero px-5 pt-6 pb-6 text-hero-fg md:px-9 md:pt-9 md:pb-8">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold tracking-[0.01em]">
            <span className="inline-block size-1.5 rounded-full bg-brand" />
            지원사업 준비 가이드
          </p>
          <h1 className="mt-2 max-w-[16em] text-[27px] leading-[1.32] font-extrabold tracking-[-0.035em] sm:text-[32px] md:text-[38px]">
            공고를 읽는 법부터
            <br />
            자격 확인까지.
          </h1>
          <p className="mt-2 max-w-[26em] text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
            몰라서 못 받는 지원금 0원! 신청 전에 확인해야 할 것들을 순서대로 정리했습니다.
          </p>
        </section>

        <section aria-labelledby="posts-title" className="mt-3">
          <h2 id="posts-title" className="sr-only">
            글 목록
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {posts.map((post) => (
              <li key={post.slug}>
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-card transition-shadow hover:shadow-lift">
                  <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-surface-2">
                    <Image
                      src={post.cover.src}
                      alt={post.cover.alt}
                      width={1200}
                      height={675}
                      unoptimized
                      priority={post.slug === posts[0]?.slug}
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
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-3">
          <FamilyCards />
        </div>

        <section className="card-toss mt-3 flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-[13px] text-muted">
            사진·도표 출처와 라이선스는{" "}
            <Link href="/blog/credits" className="font-semibold text-brand-strong underline underline-offset-2">
              이미지 출처
            </Link>
            에 적어 두었습니다.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-strong hover:underline"
          >
            <Newspaper aria-hidden className="size-4" />
            지원사업 공고 보기
          </Link>
        </section>
      </div>
    </div>
  );
}
