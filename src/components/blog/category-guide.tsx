import Link from "next/link";
import { CATEGORY_GUIDE_COPY as C } from "@/lib/blog/category-guide-copy";
import { BLOG_CATEGORIES, type BlogCategory } from "@/lib/blog/categories";
import type { BlogPost } from "@/lib/blog/posts/types";

/**
 * 2026-12-24 — 지원금365 카테고리(디렉토리) 페이지 GEO·AEO 보강 블록.
 *
 *  · 질문형 H3 제목 + 바로 아래 40자 이상 직답 3개 — 카테고리 안 대표 글의 실제 FAQ 에서 고른다(새 문장 지어내지 않음).
 *  · 글 목록 비교표 1개 · 안쪽 링크 5개 이상 · FAQPage · HowTo · Organization · Service 구조화 데이터.
 *  · 기존 히어로·글 목록·디자인은 그대로 두고 맨 아래에만 덧붙인다.
 */
function isQuestionHeading(text: string): boolean {
  const value = text.trim();
  if (!value) return false;
  if (/[?？]\s*$/.test(value)) return true;
  return /(?:인가요|일까요|할까요|되나요|있나요|없나요|건가요|나요|가요|까요)\s*$/.test(value);
}

function compactLength(text: string): number {
  return text.replace(/\s+/g, "").length;
}

function pickFaqs(posts: BlogPost[]): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  const seen = new Set<string>();
  for (const post of posts) {
    for (const entry of post.faq ?? []) {
      if (out.length >= 3) break;
      if (!entry.question || !entry.answer) continue;
      if (!isQuestionHeading(entry.question) || compactLength(entry.answer) < 40) continue;
      if (seen.has(entry.question)) continue;
      seen.add(entry.question);
      out.push({ q: entry.question, a: entry.answer });
    }
    if (out.length >= 3) break;
  }
  return out;
}

function withFallbackFaqs(category: BlogCategory, posts: BlogPost[], faqs: { q: string; a: string }[]) {
  const out = [...faqs];
  const first = posts[0];
  if (out.length >= 3 || !first) return out;
  const candidates = [
    {
      q: C.fallback.q1(category.name),
      a: C.fallback.a1(category.description, category.intro[0] ?? "", category.lead),
    },
    { q: C.fallback.q2(category.name), a: C.fallback.a2(category.intro[1] ?? "", category.lead, first.title) },
    { q: C.fallback.q3(category.name), a: C.fallback.a3(first.title, first.description) },
  ];
  for (const candidate of candidates) {
    if (out.length >= 3) break;
    if (out.some((faq) => faq.q === candidate.q)) continue;
    if (compactLength(candidate.a) < 40) continue;
    out.push(candidate);
  }
  return out;
}

export function CategoryGuide({ category, posts }: { category: BlogCategory; posts: BlogPost[] }) {
  const faqs = withFallbackFaqs(category, posts, pickFaqs(posts));
  const featured = posts.find((post) => (post.faq ?? []).some((entry) => faqs.some((faq) => faq.q === entry.question))) ?? posts[0];
  if (!featured || faqs.length < 3) return null;

  const pageUrl = `${C.orgUrl}/blog/${category.slug}`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: C.orgName,
      url: C.orgUrl,
      email: C.orgEmail,
      logo: { "@type": "ImageObject", url: `${C.orgUrl}/icon-512.png` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: C.serviceName,
      serviceType: C.serviceType,
      description: C.serviceDescription,
      url: pageUrl,
      provider: { "@type": "Organization", name: C.orgName, url: C.orgUrl },
      areaServed: "KR",
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: C.howToName(category.name),
      description: C.howToDescription(category.name),
      step: C.howToSteps.map((step) => ({ "@type": "HowToStep", name: step.name, text: step.text })),
    },
  ];

  const otherCategories = BLOG_CATEGORIES.filter((item) => item.slug !== category.slug).slice(0, 4);

  return (
    <section aria-label={C.sectionLabel(category.name)} className="card-toss mt-3 p-5 md:p-6">
      <h2 className="text-[17px] font-extrabold text-fg md:text-[19px]">
        {category.name} {C.titleSuffix}
      </h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{C.lead(category.name, featured.title)}</p>

      <div className="mt-4 flex flex-col gap-4">
        {faqs.map((faq) => (
          <div key={faq.q}>
            <h3 className="text-[15px] font-bold leading-snug text-fg">{faq.q}</h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.8] text-muted">{faq.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <caption className="border-b border-line px-3 py-2 text-left text-[12px] font-bold text-subtle">
            {C.tableCaption(category.name)}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="whitespace-nowrap px-3 py-2 font-bold text-fg">
                {C.colTitle}
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2 font-bold text-fg">
                {C.colMinutes}
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2 font-bold text-fg">
                {C.colUpdated}
              </th>
            </tr>
          </thead>
          <tbody>
            {posts.slice(0, 4).map((post) => (
              <tr key={post.slug} className="border-t border-line">
                <td className="px-3 py-2 leading-relaxed">
                  <Link href={`/blog/${post.slug}`} className="font-semibold text-brand-strong underline underline-offset-2">
                    {post.title}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-muted">
                  {post.readingMinutes}
                  {C.minuteUnit}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-muted">{(post.updatedAt ?? post.publishedAt).replaceAll("-", ".")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        <li>
          <Link
            href="/blog"
            className="inline-flex h-9 items-center rounded-full bg-surface-2 px-3.5 text-[12.5px] font-bold text-fg hover:bg-surface-3"
          >
            {C.allGuides}
          </Link>
        </li>
        {otherCategories.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/blog/${item.slug}`}
              className="inline-flex h-9 items-center rounded-full bg-surface-2 px-3.5 text-[12.5px] font-bold text-fg hover:bg-surface-3"
            >
              {C.categoryLink(item.name)}
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[11.5px] text-subtle">{C.copyright}</p>

      <script
        type="application/ld+json"
        // 정적 데이터(카테고리 글 FAQ)만 직렬화한다.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </section>
  );
}
