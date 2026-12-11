import { describe, expect, it } from "vitest";
import { getAllPosts, getPost, postsByCategory, relatedPosts, countVisuals } from "@/lib/blog/posts";
import { BLOG_CATEGORIES, getCategory } from "@/lib/blog/categories";
import { getRadarSnapshot, isRadarStale } from "@/lib/programs/radar";
import type { Program } from "@/lib/types";

describe("블로그 글", () => {
  const posts = getAllPosts();

  it("글이 1편 이상 있고 slug가 겹치지 않는다", () => {
    expect(posts.length).toBeGreaterThanOrEqual(1);
    const slugs = posts.map((post) => post.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("모든 글에 해시태그 5~8개가 있다", () => {
    for (const post of posts) {
      expect(post.tags.length, post.slug).toBeGreaterThanOrEqual(5);
      expect(post.tags.length, post.slug).toBeLessThanOrEqual(8);
    }
  });

  it("모든 글에 시각 자료가 3~5장 있다", () => {
    for (const post of posts) {
      const visuals = countVisuals(post);
      expect(visuals, post.slug).toBeGreaterThanOrEqual(3);
      expect(visuals, post.slug).toBeLessThanOrEqual(5);
    }
  });

  it("모든 글에 FAQ가 있어 FAQPage 구조화 데이터를 만들 수 있다", () => {
    for (const post of posts) {
      expect(post.faq.length, post.slug).toBeGreaterThanOrEqual(1);
      for (const item of post.faq) {
        expect(item.question.length).toBeGreaterThan(5);
        expect(item.answer.length).toBeGreaterThan(10);
      }
    }
  });

  it("제목·설명이 비어 있지 않고 날짜 형식이 맞다", () => {
    for (const post of posts) {
      expect(post.title.length).toBeGreaterThan(10);
      expect(post.description.length).toBeGreaterThan(30);
      expect(Number.isNaN(Date.parse(post.publishedAt))).toBe(false);
      expect(Number.isNaN(Date.parse(post.updatedAt))).toBe(false);
    }
  });

  it("slug로 글을 찾고, 관련 글을 돌려준다", () => {
    const first = posts[0]!;
    expect(getPost(first.slug)?.title).toBe(first.title);
    expect(getPost("없는-글")).toBeNull();
    const related = relatedPosts(first.slug);
    expect(related.every((post) => post.slug !== first.slug)).toBe(true);
  });
});

describe("블로그 디렉토리", () => {
  it("디렉토리는 20개이고 slug가 겹치지 않는다", () => {
    expect(BLOG_CATEGORIES).toHaveLength(20);
    const slugs = BLOG_CATEGORIES.map((category) => category.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    // 기존 5개 주소(/blog/subsidy 등)는 그대로 남는다.
    for (const legacy of ["subsidy", "tax", "finance", "insurance", "pension"]) {
      expect(slugs).toContain(legacy);
    }
    for (const category of BLOG_CATEGORIES) {
      expect(category.name.length, category.slug).toBeGreaterThan(1);
      expect(category.description.length, category.slug).toBeGreaterThan(60);
      expect(category.intro.length, category.slug).toBeGreaterThan(0);
      expect(category.keywords.length, category.slug).toBeGreaterThanOrEqual(5);
      expect(category.group.length, category.slug).toBeGreaterThan(1);
    }
  });

  it("모든 글이 존재하는 디렉토리에 속한다", () => {
    for (const post of getAllPosts()) {
      expect(getCategory(post.category), post.slug).not.toBeNull();
    }
  });

  it("20개 디렉토리 어디에도 빈 곳이 없다(최소 1편)", () => {
    for (const category of BLOG_CATEGORIES) {
      expect(postsByCategory(category.slug).length, category.slug).toBeGreaterThanOrEqual(1);
    }
    // 글은 반드시 한 디렉토리에만 속한다 — 합계가 전체 글 수와 같아야 한다.
    const assigned = BLOG_CATEGORIES.reduce(
      (sum, category) => sum + postsByCategory(category.slug).length,
      0,
    );
    expect(assigned).toBe(getAllPosts().length);
  });

  it("20개 디렉토리 모두 /blog/{slug} 라우트 파일이 있다", async () => {
    const { existsSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const appDir = fileURLToPath(new URL("../src/app/blog", import.meta.url));
    for (const category of BLOG_CATEGORIES) {
      expect(existsSync(`${appDir}/${category.slug}/page.tsx`), category.slug).toBe(true);
    }
  });

  it("디렉토리 주소가 글 주소와 충돌하지 않는다", () => {
    // `/blog/{category}`와 `/blog/{slug}`가 같은 경로를 쓰면 한쪽이 가려진다.
    const postSlugs = new Set(getAllPosts().map((post) => post.slug));
    for (const category of BLOG_CATEGORIES) {
      expect(postSlugs.has(category.slug), category.slug).toBe(false);
    }
  });

  it("새 디렉토리 글에는 정책 변동 안내가 들어 있다", () => {
    for (const category of BLOG_CATEGORIES) {
      if (category.slug === "subsidy") continue;
      for (const post of postsByCategory(category.slug)) {
        const body = post.sections
          .map((section) => [section.callout?.body, ...(section.paragraphs ?? [])].join(" "))
          .join(" ");
        expect(body.includes("공식 공고"), post.slug).toBe(true);
      }
    }
  });
});

describe("레이더 스냅샷", () => {
  const snapshot = getRadarSnapshot();

  it("실제 수집 공고가 들어 있다", () => {
    expect(snapshot).not.toBeNull();
    expect(snapshot!.programs.length).toBeGreaterThan(0);
  });

  it("모든 공고가 live이고 원문 링크·출처가 있다", () => {
    for (const program of snapshot!.programs as Program[]) {
      expect(program.dataOrigin).toBe("live");
      expect(program.source).toBe("bizinfo");
      expect(program.sourceUrl.startsWith("https://www.bizinfo.go.kr/")).toBe(true);
      expect(program.title.length).toBeGreaterThan(5);
    }
  });

  it("수집 시각이 ISO 형식이다", () => {
    expect(Number.isNaN(Date.parse(snapshot!.fetchedAt))).toBe(false);
    expect(snapshot!.statuses[0]?.itemCount).toBe(snapshot!.programs.length);
  });

  it("오래된 스냅샷을 구분한다", () => {
    const now = new Date("2026-12-08T00:00:00Z");
    expect(isRadarStale("2026-12-07T00:00:00Z", now)).toBe(false);
    expect(isRadarStale("2026-11-01T00:00:00Z", now)).toBe(true);
    expect(isRadarStale(null, now)).toBe(false);
  });
});
