import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { CategoryTabs } from "@/components/blog/category-tabs";
import { PostCard } from "@/components/blog/post-card";
import { SiteNetwork } from "@/components/blog/site-network";
import { BLOG_CATEGORIES, BLOG_CATEGORY_GROUPS } from "@/lib/blog/categories";
import { getAllPosts, postsByCategory } from "@/lib/blog/posts";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "지원금365 블로그 — 지원사업·세금·4대보험·연금 가이드",
  description:
    "소상공인·개인사업자를 위한 실무 가이드. 지원사업 공고 읽는 법부터 자격·마감 관리, 창업·소상공인 자금, 부가세·환급, 정책자금·대출, 4대보험·고용, 연금·복지, 주거·청년·시니어·육아까지 20개 디렉토리로 정리했습니다.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "지원금365 블로그",
    description: "지원사업·세금·4대보험·연금을 디렉토리별로 정리한 실무 가이드",
    url: `${siteConfig.url}/blog`,
    locale: "ko_KR",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "지원금365 블로그" }],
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
        description: "지원사업·세금·4대보험·연금을 디렉토리별로 정리한 실무 가이드",
        url: `${base}/blog`,
        inLanguage: "ko-KR",
        publisher: {
          "@type": "Organization",
          name: siteConfig.company.name,
          url: `${base}/`,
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
            지원사업·세금·보험·연금 가이드
          </p>
          <h1 className="mt-2 max-w-[16em] text-[27px] leading-[1.32] font-extrabold tracking-[-0.035em] sm:text-[32px] md:text-[38px]">
            공고를 읽는 법부터
            <br />
            자격 확인까지.
          </h1>
          <p className="mt-2 max-w-[26em] text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
            몰라서 못 받는 지원금 0원! 신청 전에 확인해야 할 것들을 디렉토리별로 정리했습니다.
          </p>
        </section>

        <CategoryTabs />

        <section aria-labelledby="directories-title" className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="directories-title" className="text-[17px] font-extrabold text-fg">
              디렉토리
            </h2>
            <span className="text-[12.5px] text-subtle">{BLOG_CATEGORIES.length}개</span>
          </div>
          <div className="mt-2 space-y-3">
            {BLOG_CATEGORY_GROUPS.map((group) => {
              const categories = BLOG_CATEGORIES.filter((category) => category.group === group);
              return (
                <div key={group}>
                  <p className="px-1 text-[12px] font-bold tracking-[0.02em] text-subtle">{group}</p>
                  <ul className="mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => {
                      const count = postsByCategory(category.slug).length;
                      return (
                        <li key={category.slug}>
                          <Link
                            href={`/blog/${category.slug}`}
                            className="flex h-full items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 shadow-card transition-shadow hover:shadow-lift"
                          >
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5 text-[14.5px] font-extrabold text-fg">
                                {category.name}
                                <ArrowRight aria-hidden className="size-3.5 text-subtle" />
                              </span>
                              <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                                {category.lead}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11.5px] font-bold text-muted">
                              {count}편
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="posts-title" className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="posts-title" className="text-[17px] font-extrabold text-fg">
              최근 글
            </h2>
            <span className="text-[12.5px] text-subtle">{posts.length}편</span>
          </div>
          <ul className="mt-2 grid gap-3 md:grid-cols-2">
            {posts.map((post, index) => (
              <li key={post.slug}>
                <PostCard post={post} priority={index === 0} />
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-3">
          <SiteNetwork />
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
