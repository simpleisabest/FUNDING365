import {
  CATEGORIES,
  REGIONS,
  TARGETS,
  type Category,
  type Program,
  type ProgramQuery,
  type Region,
  type SortKey,
  type Target,
} from "@/lib/types";
import { getDeadlineInfo, isOpen, toDateKey } from "@/lib/dates";

export const SORT_OPTIONS: { key: SortKey; label: string; description: string }[] = [
  { key: "deadline", label: "마감 임박", description: "접수 마감이 가까운 순" },
  { key: "new", label: "신규", description: "새로 올라온 순" },
  { key: "popular", label: "인기", description: "많이 본 순" },
];

export const ALL = "전체";

function isRegion(value: string): value is Region {
  return (REGIONS as readonly string[]).includes(value);
}
function isTarget(value: string): value is Target {
  return (TARGETS as readonly string[]).includes(value);
}
function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}
function isSort(value: string): value is SortKey {
  return value === "deadline" || value === "new" || value === "popular";
}

function firstValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * URL 쿼리를 검증된 검색 조건으로 바꾼다.
 * 알 수 없는 값은 조용히 버려 500 대신 "전체"로 동작하게 한다.
 */
export function parseProgramQuery(
  input: Record<string, string | string[] | undefined>,
): ProgramQuery {
  const q = firstValue(input.q)?.trim().slice(0, 60);
  const region = firstValue(input.region);
  const target = firstValue(input.target);
  const category = firstValue(input.category);
  const sort = firstValue(input.sort);

  return {
    q: q && q.length > 0 ? q : undefined,
    region: region && isRegion(region) ? region : undefined,
    target: target && isTarget(target) ? target : undefined,
    category: category && isCategory(category) ? category : undefined,
    sort: sort && isSort(sort) ? sort : undefined,
  };
}

/** 한글 검색을 위해 공백·대소문자·자모 정규화를 통일한다. */
export function normalizeText(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/\s+/g, "");
}

function programHaystack(program: Program): string {
  return normalizeText(
    [
      program.title,
      program.summary,
      program.organization,
      program.category,
      program.supportAmount ?? "",
      ...program.tags ?? [],
      ...program.industries ?? [],
    ].join(" "),
  );
}

/** 검색어를 공백으로 나눈 모든 토큰이 포함되어야 한다(AND). */
export function matchesSearch(program: Program, query: string): boolean {
  const tokens = query
    .trim()
    .split(/\s+/)
    .map(normalizeText)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = programHaystack(program);
  return tokens.every((token) => haystack.includes(token));
}

/**
 * 지역 필터: 사용자가 서울을 고르면 "전국" 공고도 서울에서 신청 가능하므로 포함한다.
 * 반대로 전국을 고르면 전국 공고만 보여 준다(지역별 공고를 섞지 않는다).
 */
export function matchesRegion(program: Program, region: Region | undefined): boolean {
  if (!region) return true;
  if (region === "전국") return program.regions.includes("전국");
  return program.regions.includes(region) || program.regions.includes("전국");
}

export function matchesTarget(program: Program, target: Target | undefined): boolean {
  if (!target) return true;
  return program.targets.includes(target);
}

export function matchesCategory(program: Program, category: Category | undefined): boolean {
  if (!category) return true;
  return program.category === category;
}

function deadlineRank(program: Program, now: Date): number {
  const info = getDeadlineInfo(program, now);
  if (info.tone === "closed") return Number.MAX_SAFE_INTEGER;
  if (info.tone === "always") return Number.MAX_SAFE_INTEGER - 1;
  // 접수 예정 공고는 마감이 먼 순서로 뒤에 둔다.
  if (info.tone === "upcoming") return Number.MAX_SAFE_INTEGER - 2;
  return info.daysLeft ?? Number.MAX_SAFE_INTEGER;
}

export function sortPrograms(programs: Program[], sort: SortKey, now: Date = new Date()): Program[] {
  const copy = [...programs];
  switch (sort) {
    case "new":
      copy.sort(
        (a, b) =>
          (toDateKey(b.postedAt) ?? "").localeCompare(toDateKey(a.postedAt) ?? "") ||
          b.postedAt.localeCompare(a.postedAt),
      );
      break;
    case "popular":
      copy.sort((a, b) => b.views - a.views || b.postedAt.localeCompare(a.postedAt));
      break;
    case "deadline":
    default:
      copy.sort(
        (a, b) =>
          deadlineRank(a, now) - deadlineRank(b, now) ||
          (toDateKey(a.applyEnd) ?? "").localeCompare(toDateKey(b.applyEnd) ?? "") ||
          b.postedAt.localeCompare(a.postedAt),
      );
      break;
  }
  return copy;
}

export interface FilterResult {
  items: Program[];
  /** 필터를 하나라도 적용했는지 (첫 화면 섹션 노출 여부 판단) */
  filtered: boolean;
  total: number;
}

export function filterPrograms(
  programs: Program[],
  query: ProgramQuery,
  now: Date = new Date(),
): FilterResult {
  const open = programs.filter((program) => isOpen(program, now));
  const filtered =
    Boolean(query.q) || Boolean(query.region) || Boolean(query.target) || Boolean(query.category);

  const matched = open.filter(
    (program) =>
      (!query.q || matchesSearch(program, query.q)) &&
      matchesRegion(program, query.region) &&
      matchesTarget(program, query.target) &&
      matchesCategory(program, query.category),
  );

  return {
    items: sortPrograms(matched, query.sort ?? "deadline", now),
    filtered,
    total: open.length,
  };
}

/** 지역 필터용 건수 (전국 공고 포함 규칙을 그대로 적용) */
export function countByRegion(programs: Program[], region: Region): number {
  return programs.filter((program) => matchesRegion(program, region)).length;
}

/** 상세 페이지의 '함께 보면 좋은 공고' */
export function relatedPrograms(program: Program, all: Program[], limit = 3): Program[] {
  const scored = all
    .filter((candidate) => candidate.id !== program.id && isOpen(candidate))
    .map((candidate) => {
      let score = 0;
      if (candidate.category === program.category) score += 3;
      score += candidate.targets.filter((target) => program.targets.includes(target)).length * 2;
      score += candidate.regions.filter((region) => program.regions.includes(region)).length;
      return { candidate, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.candidate.postedAt.localeCompare(a.candidate.postedAt));

  return scored.slice(0, limit).map((entry) => entry.candidate);
}

/** 첫 화면 섹션: 마감 임박(7일 내) / 신규 / 인기 */
export function buildHomeSections(programs: Program[], now: Date = new Date()) {
  const open = programs.filter((program) => isOpen(program, now));

  const closingSoon = open
    .filter((program) => {
      const info = getDeadlineInfo(program, now);
      return (info.tone === "urgent" || info.tone === "soon") && (info.daysLeft ?? 99) <= 7;
    })
    .sort((a, b) => deadlineRank(a, now) - deadlineRank(b, now))
    .slice(0, 3);

  const fresh = [...open]
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, 3);

  const popular = [...open].sort((a, b) => b.views - a.views).slice(0, 3);

  return { closingSoon, fresh, popular };
}
