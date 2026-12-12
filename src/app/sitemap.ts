import type { MetadataRoute } from "next";
import { getProgramCollection } from "@/lib/programs/store";
import { BLOG_CATEGORIES } from "@/lib/blog/categories";
import { getAllPosts } from "@/lib/blog/posts";
import { siteConfig } from "@/lib/site";

export const revalidate = 3_600;

/**
 * 사이트맵. 샘플 공고 상세는 검색엔진에 노출하지 않는다(noindex)는 원칙에 맞춰 제외한다.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const now = new Date();
  const collection = await getProgramCollection(now);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/match`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/credit`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/senior-care`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/sponsor`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  // 블로그 글은 정적 생성되므로 사이트맵에 항상 포함한다.
  // 디렉토리(`/blog/{category}`)는 글보다 우선순위를 높게 둔다.
  const blogRoutes: MetadataRoute.Sitemap = [
    ...BLOG_CATEGORIES.map((category) => ({
      url: `${base}/blog/${category.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...getAllPosts().map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${base}/blog/credits`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
  ];

  const programRoutes: MetadataRoute.Sitemap = collection.programs
    .filter((program) => program.dataOrigin === "live")
    .slice(0, 2_000)
    .map((program) => ({
      url: `${base}/programs/${program.id}`,
      lastModified: new Date(program.collectedAt),
      changeFrequency: "daily",
      priority: 0.7,
    }));

  return [...staticRoutes, ...blogRoutes, ...programRoutes];
}
