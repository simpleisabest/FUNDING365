import { describe, expect, it } from "vitest";
import { createSeedPrograms } from "@/lib/programs/seed";
import {
  buildHomeSections,
  filterPrograms,
  matchesRegion,
  matchesSearch,
  parseProgramQuery,
  relatedPrograms,
  sortPrograms,
} from "@/lib/filters";
import { getDeadlineInfo } from "@/lib/dates";
import type { Program } from "@/lib/types";

const NOW = new Date("2026-12-05T09:00:00+09:00");
const SEED = createSeedPrograms(NOW);

describe("시드 데이터", () => {
  it("24건이고 ID가 모두 다르다", () => {
    expect(SEED).toHaveLength(24);
    expect(new Set(SEED.map((program) => program.id)).size).toBe(24);
  });

  it("모든 항목이 샘플 표시와 공식 포털 링크를 가진다", () => {
    for (const program of SEED) {
      expect(program.dataOrigin).toBe("sample");
      expect(program.sourceUrl).toMatch(/^https:\/\//);
      expect(program.title.length).toBeGreaterThan(5);
      expect(program.summary.length).toBeGreaterThan(10);
      expect(program.targets.length).toBeGreaterThan(0);
      expect(program.regions.length).toBeGreaterThan(0);
    }
  });

  it("마감 임박·신규·인기 섹션이 각각 채워진다", () => {
    const sections = buildHomeSections(SEED, NOW);
    expect(sections.closingSoon.length).toBeGreaterThan(0);
    expect(sections.fresh).toHaveLength(3);
    expect(sections.popular[0]?.views).toBeGreaterThanOrEqual(sections.popular[1]?.views ?? 0);
    for (const program of sections.closingSoon) {
      const days = getDeadlineInfo(program, NOW).daysLeft ?? 99;
      expect(days).toBeLessThanOrEqual(7);
    }
  });
});

describe("검색", () => {
  it("제목·요약·기관·태그를 모두 검색 대상으로 쓴다", () => {
    const program = SEED.find((item) => item.tags?.includes("정책자금")) as Program;
    expect(matchesSearch(program, program.title.slice(0, 4))).toBe(true);
    expect(matchesSearch(program, program.organization)).toBe(true);
    expect(matchesSearch(program, "정책자금")).toBe(true);
  });

  it("여러 단어는 모두 만족해야 한다(AND)", () => {
    const result = filterPrograms(SEED, { q: "소상공인 정책자금" }, NOW);
    expect(result.items.length).toBeGreaterThan(0);
    for (const program of result.items) {
      expect(matchesSearch(program, "소상공인")).toBe(true);
      expect(matchesSearch(program, "정책자금")).toBe(true);
    }
  });

  it("공백과 대소문자를 무시한다", () => {
    expect(filterPrograms(SEED, { q: "ai   바우처" }, NOW).items.length).toBe(
      filterPrograms(SEED, { q: "AI바우처" }, NOW).items.length,
    );
  });

  it("찾지 못하면 빈 배열", () => {
    expect(filterPrograms(SEED, { q: "존재하지않는키워드" }, NOW).items).toHaveLength(0);
  });
});

describe("지역 필터", () => {
  it("서울을 고르면 서울 공고와 전국 공고를 함께 보여 준다", () => {
    const program = SEED.find((item) => item.regions.includes("서울")) as Program;
    expect(matchesRegion(program, "서울")).toBe(true);
    const nationwide = SEED.find((item) => item.regions.includes("전국")) as Program;
    expect(matchesRegion(nationwide, "서울")).toBe(true);
    const busan = SEED.find((item) => item.regions.includes("부산")) as Program;
    expect(matchesRegion(busan, "서울")).toBe(false);
  });

  it("전국을 고르면 전국 공고만 본다", () => {
    const nationwide = SEED.find((item) => item.regions.includes("전국")) as Program;
    const seoulOnly = SEED.find(
      (item) => item.regions.includes("서울") && !item.regions.includes("전국"),
    ) as Program;
    expect(matchesRegion(nationwide, "전국")).toBe(true);
    expect(matchesRegion(seoulOnly, "전국")).toBe(false);
  });
});

describe("정렬", () => {
  it("마감 임박 순은 마감일이 가까운 순서이고 상시는 뒤로 간다", () => {
    const sorted = sortPrograms(SEED, "deadline", NOW);
    const dated = sorted.filter((program) => program.applyEnd !== null);
    const always = sorted.filter((program) => program.applyEnd === null);
    expect(dated.length).toBeGreaterThan(0);
    for (let index = 1; index < dated.length; index += 1) {
      expect((dated[index - 1] as Program).applyEnd! <= (dated[index] as Program).applyEnd!).toBe(true);
    }
    const lastDatedIndex = sorted.findIndex((program) => program.applyEnd === null);
    if (lastDatedIndex >= 0) {
      expect(sorted.slice(lastDatedIndex).every((program) => program.applyEnd === null)).toBe(true);
      expect(always.length).toBeGreaterThan(0);
    }
  });

  it("신규 순은 게시일 내림차순", () => {
    const sorted = sortPrograms(SEED, "new", NOW);
    for (let index = 1; index < sorted.length; index += 1) {
      expect((sorted[index - 1] as Program).postedAt >= (sorted[index] as Program).postedAt).toBe(
        true,
      );
    }
  });

  it("인기 순은 조회수 내림차순", () => {
    const sorted = sortPrograms(SEED, "popular", NOW);
    for (let index = 1; index < sorted.length; index += 1) {
      expect((sorted[index - 1] as Program).views >= (sorted[index] as Program).views).toBe(true);
    }
  });
});

describe("쿼리 파싱", () => {
  it("알 수 없는 값은 버리고 유효한 값만 남긴다", () => {
    expect(parseProgramQuery({ region: "서울", target: "외계인", sort: "weird" })).toEqual({
      q: undefined,
      region: "서울",
      target: undefined,
      category: undefined,
      sort: undefined,
    });
  });

  it("검색어는 60자로 자르고 공백만 있으면 버린다", () => {
    expect(parseProgramQuery({ q: "   " }).q).toBeUndefined();
    expect(parseProgramQuery({ q: "가".repeat(100) }).q).toHaveLength(60);
  });

  it("배열로 들어온 파라미터는 첫 값을 쓴다", () => {
    expect(parseProgramQuery({ target: ["소상공인", "개인"] }).target).toBe("소상공인");
  });
});

describe("목록 구성", () => {
  it("필터가 없으면 filtered=false이고 마감된 공고는 빠진다", () => {
    const withClosed: Program[] = [
      ...SEED,
      {
        ...SEED[0]!,
        id: "closed-one",
        applyEnd: "2026-12-01",
      },
    ];
    const result = filterPrograms(withClosed, {}, NOW);
    expect(result.filtered).toBe(false);
    expect(result.items.some((program) => program.id === "closed-one")).toBe(false);
    expect(result.total).toBe(SEED.length);
  });

  it("관련 공고는 자기 자신을 포함하지 않는다", () => {
    const related = relatedPrograms(SEED[0]!, SEED, 3);
    expect(related).toHaveLength(3);
    expect(related.every((program) => program.id !== SEED[0]!.id)).toBe(true);
  });
});
