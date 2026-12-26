import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { PostArticle } from "@/components/blog/post-article";
import { SiteNetwork } from "@/components/blog/site-network";
import { HashtagChips } from "@/components/blog/hashtag-chips";
import { getCategory } from "@/lib/blog/categories";
import { getAllPosts, getPost, relatedPosts } from "@/lib/blog/posts";
import { formatDate } from "@/lib/dates";
import { siteConfig } from "@/lib/site";
import { BlogInteractiveDock, type DockNextTool } from "@/components/blog/BlogInteractiveDock";
import type { BlogPost } from "@/lib/blog/posts";

const DOCK_SKIP = /자주 묻는 질문|이어서 읽기|함께 읽|함께 보면|관련 글|목차|한눈에 보기/i;
const DOCK_FALLBACK = [
  "이 글에서 설명한 첫 번째 준비 항목을 내 상황에 대입해 봤다",
  "마감일·금액을 내 달력과 숫자로 바꿔 적었다",
  "공고문 원문과 주관기관 안내에서 최신 조건을 확인했다",
  "예외·주의 항목을 따로 메모했다",
  "아래 자격 매칭으로 내가 받을 수 있는 지원금을 확인했다",
];

/** 글 내용(소제목·짧은 목록)에서 자가진단 5~8문항을 뽑는다(2026-12-19). */
function checklistItems(post: BlogPost): string[] {
  const out: string[] = [];
  const add = (raw: string, max = 44) => {
    const t = raw.replace(/^\d+[.)]\s*/, "").replace(/\s+/g, " ").trim().replace(/[.。]+$/, "");
    if (t.length < 4 || t.length > max || DOCK_SKIP.test(t)) return;
    if (out.some((x) => x === t || x.includes(t) || t.includes(x))) return;
    out.push(t);
  };
  // 질문형 소제목(2026-12-26)은 자가진단 항목이 아니라 본문 제목이므로 체크리스트에서 뺀다.
  for (const section of post.sections) {
    if (section.heading && !/[?？]\s*$/.test(section.heading.trim())) add(section.heading);
  }
  if (out.length < 5) {
    for (const section of post.sections) {
      for (const bullet of section.bullets ?? []) if (out.length < 8) add(bullet, 36);
    }
  }
  if (out.length < 5) {
    for (const section of post.sections) {
      for (const step of section.steps ?? []) if (out.length < 8) add(step.title, 36);
    }
  }
  for (const f of DOCK_FALLBACK) {
    if (out.length >= 5) break;
    out.push(f);
  }
  return out.slice(0, 8);
}

/** 본문 40% 지점에서 가장 가까운 소제목이 있는 섹션 뒤에 위젯을 끼워 넣는다. */
function dockAfterIndex(post: BlogPost): number {
  const n = post.sections.length;
  if (n <= 2) return 0;
  const target = Math.floor(n * 0.4);
  let best = target;
  let bestDist = Infinity;
  post.sections.forEach((section, i) => {
    if (!section.heading || i < 1 || i > n - 2) return;
    const d = Math.abs(i - target);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

const DOCK_NEXT: DockNextTool[] = [
  { href: "/match", label: "내 자격으로 지원금·환급금 확인", note: "몇 가지만 고르면 받을 수 있는 지원금이 나옵니다", badge: "무료" },
  { href: "/saved", label: "저장한 지원사업 보기", note: "관심 공고를 모아 마감일을 확인" },
  { href: "/news", label: "정부·국세청 실시간 소식", note: "오늘 올라온 공고·발표" },
];

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "글을 찾을 수 없습니다" };

  const url = `${siteConfig.url}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      tags: post.tags,
      images: [
        {
          url: (post.poster ?? post.cover).src,
          width: (post.poster ?? post.cover).width ?? 1200,
          height: (post.poster ?? post.cover).height ?? 675,
          alt: (post.poster ?? post.cover).alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [post.cover.src],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const base = siteConfig.url.replace(/\/$/, "");
  const url = `${base}/blog/${post.slug}`;
  const related = relatedPosts(post.slug);
  const category = getCategory(post.category);
  const dockItems = checklistItems(post);
  const dockAfter = dockAfterIndex(post);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.description,
        image: [`${base}${post.cover.src}`],
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        inLanguage: "ko-KR",
        keywords: post.tags.join(", "),
        articleSection: category?.name ?? "지원사업 준비",
        author: { "@type": "Organization", name: siteConfig.company.name, url: base },
        publisher: {
          "@type": "Organization",
          name: siteConfig.company.name,
          url: base,
          logo: { "@type": "ImageObject", url: `${base}/icon-512.png` },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        isAccessibleForFree: true,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "블로그", item: `${base}/blog` },
          ...(category
            ? [
                {
                  "@type": "ListItem",
                  position: 3,
                  name: category.name,
                  item: `${base}/blog/${category.slug}`,
                },
              ]
            : []),
          { "@type": "ListItem", position: category ? 4 : 3, name: post.title, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: post.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      ...(post.howto
        ? [
            {
              "@type": "HowTo",
              "@id": `${url}#howto`,
              name: post.howto.name,
              description: post.howto.description,
              step: post.howto.steps.map((step) => ({
                "@type": "HowToStep",
                name: step.name,
                text: step.text,
              })),
            },
          ]
        : []),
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
          {category && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/blog/${category.slug}`} className="hover:text-fg">
                {category.name}
              </Link>
            </>
          )}
        </nav>

        <article className="mt-3 overflow-hidden rounded-3xl bg-surface shadow-card">
          {post.poster ? (
            <div className="relative w-full bg-[#0b1220] py-5">
              <div className="mx-auto w-[86%] max-w-[420px] overflow-hidden rounded-2xl shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)]">
                <Image
                  src={post.poster.src}
                  alt={post.poster.alt}
                  width={post.poster.width ?? 1080}
                  height={post.poster.height ?? 1920}
                  unoptimized
                  priority
                  className="h-auto w-full"
                />
              </div>
            </div>
          ) : (
            <div className="relative aspect-[16/9] w-full bg-surface-2">
              <Image
                src={post.cover.src}
                alt={post.cover.alt}
                width={1200}
                height={675}
                unoptimized
                priority
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <header className="px-5 pt-5 md:px-8 md:pt-7">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-subtle">
              {category && (
                <Link
                  href={`/blog/${category.slug}`}
                  className="rounded-full bg-brand-soft px-2.5 py-1 font-bold text-brand-strong hover:underline"
                >
                  {category.name}
                </Link>
              )}
              <span className="rounded-full bg-surface-2 px-2.5 py-1 font-bold text-muted">
                {post.tags[0]}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 aria-hidden className="size-3.5" />
                {post.readingMinutes}분 읽기
              </span>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              {post.updatedAt !== post.publishedAt && (
                <span>· 수정 {formatDate(post.updatedAt)}</span>
              )}
            </div>

            <h1 className="mt-3 text-[24px] leading-[1.38] font-extrabold tracking-[-0.03em] text-fg md:text-[30px]">
              {post.title}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted md:text-[15px]">
              {post.description}
            </p>
          </header>

          <div className="px-5 py-6 md:px-8 md:py-8">
            <PostArticle
              post={post}
              dockAfter={dockAfter}
              dock={
                <BlogInteractiveDock
                  slug={post.slug}
                  accent="#3182f6"
                  checklist={{
                    title: `${category?.name ?? "지원사업"} 자가진단 — 이 글 핵심만 체크`,
                    items: dockItems,
                  }}
                  nextTools={DOCK_NEXT}
                  cta={{ href: "/match", label: "내 조건 맞는 지원금 바로 찾기 →" }}
                />
              }
            />

            <div className="mt-7 border-t border-line pt-5">
              <HashtagChips tags={post.tags} />
            </div>

            <p className="mt-5 rounded-2xl bg-surface-2 px-4 py-3 text-[12px] leading-relaxed text-subtle">
              이 글은 일반적인 준비 방법을 정리한 안내이며, 특정 공고의 지원 자격이나 선정을 보장하지
              않습니다. 지원 여부는 각 공고문 원문과 주관기관의 판단을 따릅니다.
            </p>
          </div>
        </article>

        <div className="mt-3">
          <SiteNetwork />
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="card-toss mt-3 p-5 md:p-6">
            <h2 id="related-title" className="text-[17px] font-extrabold text-fg">
              함께 읽으면 좋은 글
            </h2>
            <ul className="mt-3 flex flex-col divide-y divide-line">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/blog/${item.slug}`}
                    className="flex items-start justify-between gap-3 py-3 text-[14.5px] font-bold text-fg hover:text-brand-strong"
                  >
                    <span>{item.title}</span>
                    <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-subtle" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/blog"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[13.5px] font-bold text-fg hover:bg-surface-3"
          >
            <ArrowLeft aria-hidden className="size-4" />
            글 목록
          </Link>
          <Link href="/blog/credits" className="text-[12.5px] text-subtle underline underline-offset-2">
            이미지 출처·라이선스
          </Link>
        </div>
      </div>
    </div>
  );
}
