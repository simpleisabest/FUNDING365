import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CategoryTabs } from "@/components/blog/category-tabs";
import { CategoryGuide } from "@/components/blog/category-guide";
import { PostCard } from "@/components/blog/post-card";
import { SiteNetwork } from "@/components/blog/site-network";
import { BLOG_CATEGORIES, categoriesInGroup, type BlogCategory } from "@/lib/blog/categories";
import { postsByCategory } from "@/lib/blog/posts";
import { siteConfig } from "@/lib/site";

/** 디렉토리 페이지 메타데이터 (canonical 포함) */
export function categoryMetadata(category: BlogCategory): Metadata {
  const url = `${siteConfig.url.replace(/\/$/, "")}/blog/${category.slug}`;
  const title = `${category.name} — ${category.lead}`;
  return {
    title,
    description: category.description,
    alternates: { canonical: `/blog/${category.slug}` },
    openGraph: {
      type: "website",
      title,
      description: category.description,
      url,
      locale: "ko_KR",
      images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: category.description,
      images: ["/icon-512.png"],
    },
  };
}

/**
 * 디렉토리 허브.
 *
 * - `/blog/{category}` 하나가 목록·소개·구조화 데이터를 모두 담당한다.
 * - 글 자체는 `/blog/{slug}` 기존 URL을 그대로 쓰므로, 이미 색인된 링크가 깨지지 않는다.
 */
export function CategoryHub({ category }: { category: BlogCategory }) {
  const base = siteConfig.url.replace(/\/$/, "");
  const url = `${base}/blog/${category.slug}`;
  const posts = postsByCategory(category.slug);
  const sameGroup = categoriesInGroup(category.group);
  const others = BLOG_CATEGORIES.filter((item) => item.group !== category.group);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        name: `${category.name} — ${category.lead}`,
        description: category.description,
        url,
        inLanguage: "ko-KR",
        isPartOf: { "@type": "Blog", "@id": `${base}/blog#blog`, name: "지원금365 블로그" },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: { "@id": `${url}#list` },
        publisher: {
          "@type": "Organization",
          name: siteConfig.company.name,
          url: base,
        },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        name: `${category.name} 글 목록`,
        numberOfItems: posts.length,
        itemListElement: posts.map((post, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${base}/blog/${post.slug}`,
          name: post.title,
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "블로그", item: `${base}/blog` },
          { "@type": "ListItem", position: 3, name: category.name, item: url },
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
        <nav aria-label="위치" className="flex flex-wrap items-center gap-1 text-[12.5px] text-subtle">
          <Link href="/" className="hover:text-fg">
            홈
          </Link>
          <span aria-hidden>/</span>
          <Link href="/blog" className="hover:text-fg">
            블로그
          </Link>
          <span aria-hidden>/</span>
          <span className="font-semibold text-fg">{category.name}</span>
        </nav>

        <section className="mt-3 rounded-3xl bg-hero px-5 pt-6 pb-6 text-hero-fg md:px-9 md:pt-9 md:pb-8">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold tracking-[0.01em]">
            <span className="inline-block size-1.5 rounded-full bg-brand" />
            {category.lead}
          </p>
          <h1 className="mt-2 max-w-[18em] text-[27px] leading-[1.32] font-extrabold tracking-[-0.035em] sm:text-[32px] md:text-[38px]">
            {category.name}
          </h1>
          <div className="mt-3 flex max-w-[34em] flex-col gap-2">
            {category.intro.map((paragraph) => (
              <p key={paragraph} className="text-[13.5px] leading-relaxed font-medium text-hero-muted md:text-[15px]">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <CategoryTabs current={category.slug} />

        <section aria-labelledby="category-posts-title" className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="category-posts-title" className="text-[17px] font-extrabold text-fg">
              {category.name} 글
            </h2>
            <span className="text-[12.5px] text-subtle">{posts.length}편</span>
          </div>
          {posts.length === 0 ? (
            <p className="card-toss mt-2 p-5 text-[13.5px] text-muted">
              이 디렉토리의 글을 준비하고 있습니다. 그동안 다른 디렉토리를 둘러보세요.
            </p>
          ) : (
            <ul className="mt-2 grid gap-3 md:grid-cols-2">
              {posts.map((post, index) => (
                <li key={post.slug}>
                  <PostCard post={post} priority={index === 0} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="other-categories-title" className="mt-3">
          <div className="card-toss p-5 md:p-6">
            <h2 id="other-categories-title" className="text-[15px] font-extrabold text-fg">
              같은 그룹의 디렉토리
            </h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {sameGroup
                .filter((item) => item.slug !== category.slug)
                .map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/blog/${item.slug}`}
                      className="inline-flex h-9 items-center rounded-full bg-surface-2 px-3.5 text-[13px] font-bold text-fg hover:bg-surface-3"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
            </ul>
            <h3 className="mt-4 text-[13px] font-extrabold text-fg">다른 그룹</h3>
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5 text-[13px]">
              {others.map((item) => (
                <li key={item.slug}>
                  <Link href={`/blog/${item.slug}`} className="font-semibold text-brand-strong hover:underline">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p id="keywords" className="mt-4 text-[12px] leading-relaxed text-subtle">
              다루는 말: {category.keywords.join(" · ")}
            </p>
          </div>
        </section>

        <div className="mt-3">
          <SiteNetwork tone="category" />
        </div>

        <CategoryGuide category={category} posts={posts} />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/blog"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[13.5px] font-bold text-fg hover:bg-surface-3"
          >
            <ArrowLeft aria-hidden className="size-4" />
            블로그 전체
          </Link>
          <Link href="/blog/credits" className="text-[12.5px] text-subtle underline underline-offset-2">
            이미지 출처·라이선스
          </Link>
        </div>
      </div>
    </div>
  );
}
