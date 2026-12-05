import { createHash } from "node:crypto";
import {
  CATEGORIES,
  REGIONS,
  TARGETS,
  type Category,
  type Region,
  type Target,
} from "@/lib/types";

/**
 * 수집 어댑터가 공유하는 정규화 도구.
 * 외부 API는 기관마다 필드 이름과 날짜 표기가 달라서, 여기서 한 번만 정리한다.
 * 모든 함수는 순수 함수이며 tests/sources.test.ts가 실제 응답 예시로 검증한다.
 */

const DATE_PATTERN = /(\d{4})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})/g;
const SHORT_DATE_PATTERN = /(?:^|[^\d])(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)/g;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function validKey(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const key = `${year}-${pad(month)}-${pad(day)}`;
  const parsed = Date.parse(`${key}T00:00:00Z`);
  return Number.isNaN(parsed) ? null : key;
}

/**
 * "2026-12-01 ~ 2026-12-31", "2026.12.01~12.31", "2026년 12월 1일 ~ 12월 31일",
 * "상시", "예산 소진 시까지" 같은 자유 표기에서 시작·종료일을 뽑는다.
 */
export function parseDateRange(
  text: string | null | undefined,
  fallbackYear: number = new Date().getFullYear(),
): { start: string | null; end: string | null } {
  if (!text) return { start: null, end: null };
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!/\d/.test(normalized)) return { start: null, end: null };

  const full: string[] = [];
  for (const match of normalized.matchAll(DATE_PATTERN)) {
    const key = validKey(Number(match[1]), Number(match[2]), Number(match[3]));
    if (key) full.push(key);
  }

  if (full.length >= 2) {
    return { start: full[0] ?? null, end: full[1] ?? null };
  }

  if (full.length === 1) {
    // "2026.12.01 ~ 12.31" 처럼 두 번째 날짜에 연도가 없는 경우
    const withoutFirst = normalized.replace(DATE_PATTERN, " ");
    const short = Array.from(withoutFirst.matchAll(SHORT_DATE_PATTERN));
    if (short.length > 0) {
      const last = short[short.length - 1];
      const year = Number(full[0]?.slice(0, 4) ?? fallbackYear);
      const key = validKey(year, Number(last?.[1]), Number(last?.[2]));
      if (key) return { start: full[0] ?? null, end: key };
    }
    return { start: full[0] ?? null, end: null };
  }

  // 연도가 없는 "12.01 ~ 12.31" 표기
  const shorts = Array.from(normalized.matchAll(SHORT_DATE_PATTERN));
  if (shorts.length >= 2) {
    const first = shorts[0];
    const last = shorts[shorts.length - 1];
    return {
      start: validKey(fallbackYear, Number(first?.[1]), Number(first?.[2])),
      end: validKey(fallbackYear, Number(last?.[1]), Number(last?.[2])),
    };
  }

  return { start: null, end: null };
}

const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  "자금·융자": ["융자", "정책자금", "자금지원", "대출", "보증", "이자", "투자유치", "임차료", "지원금"],
  "사업화·창업": ["사업화", "창업", "시제품", "브랜딩", "마케팅", "비즈니스모델", "멘토링패키지"],
  "R&D·기술": ["R&D", "연구개발", "기술개발", "바우처", "특허", "인증", "스마트공장", "AI", "디지털전환"],
  "수출·판로": ["수출", "판로", "해외", "온라인몰", "쇼핑몰", "입점", "박람회", "전시회", "무역"],
  "인력·교육": ["교육", "아카데미", "양성", "채용", "인력", "고용", "연수", "멘토링"],
  "컨설팅·멘토링": ["컨설팅", "자문", "멘토", "코칭", "진단"],
  "시설·공간": ["입주", "공간", "센터", "시설", "임대", "오피스", "점포환경", "환경개선"],
  "세무·회계": ["세무", "회계", "세금", "보험료", "노무", "4대보험", "신고"],
};

export function inferCategory(text: string): Category {
  const normalized = text.toLowerCase();
  let best: { category: Category; score: number } = { category: "사업화·창업", score: 0 };
  for (const category of CATEGORIES) {
    const score = CATEGORY_KEYWORDS[category].reduce(
      (total, keyword) => total + (normalized.includes(keyword.toLowerCase()) ? 1 : 0),
      0,
    );
    if (score > best.score) best = { category, score };
  }
  return best.category;
}

const TARGET_KEYWORDS: Record<Target, string[]> = {
  예비창업자: ["예비창업", "창업희망", "창업 준비", "초기창업"],
  소상공인: ["소상공인", "자영업", "소규모", "점포", "상인"],
  중소기업: ["중소기업", "중견", "벤처", "스타트업", "기업부설"],
  개인: ["개인", "1인", "프리랜서", "창작자", "국민", "청년"],
};

export function inferTargets(text: string): Target[] {
  const normalized = text.toLowerCase();
  const found = TARGETS.filter((target) =>
    TARGET_KEYWORDS[target].some((keyword) => normalized.includes(keyword.toLowerCase())),
  );
  return found.length > 0 ? found : ["중소기업"];
}

export function inferRegions(text: string, fallback: Region = "전국"): Region[] {
  const found = REGIONS.filter((region) => region !== "전국" && text.includes(region));
  if (found.length > 0) return found;
  return [fallback];
}

const AGE_RANGE_PATTERN = /(?:만\s*)?(\d{2})\s*세?\s*[~\-–]\s*(?:만\s*)?(\d{2})\s*세/;
const AGE_UNDER_PATTERN = /(?:만\s*)?(\d{2})\s*세\s*(?:이하|미만)/;
const AGE_OVER_PATTERN = /(?:만\s*)?(\d{2})\s*세\s*(?:이상|부터|초과)/;

export function inferAgeLimit(text: string): { min?: number; max?: number } {
  const range = AGE_RANGE_PATTERN.exec(text);
  if (range) {
    const min = Number(range[1]);
    const max = Number(range[2]);
    if (!Number.isNaN(min) && !Number.isNaN(max)) return { min, max };
  }

  const under = AGE_UNDER_PATTERN.exec(text);
  if (under) {
    const max = Number(under[1]);
    if (!Number.isNaN(max)) return { min: 19, max };
  }

  const over = AGE_OVER_PATTERN.exec(text);
  if (over) {
    const min = Number(over[1]);
    if (!Number.isNaN(min)) return { min, max: 120 };
  }

  return {};
}

/** 출처·원본 키 기반의 안정적인 ID. 같은 공고는 다시 수집해도 같은 ID가 된다. */
export function stableProgramId(source: string, externalId: string): string {
  const digest = createHash("sha1").update(`${source}:${externalId}`).digest("hex").slice(0, 16);
  return `${source}-${digest}`;
}

/** HTML 태그·엔티티가 섞인 요약문을 평문으로 정리 */
export function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function truncate(value: string, max = 220): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function pick(
  record: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

export function toIsoDate(value: string | undefined): string | null {
  if (!value) return null;
  const range = parseDateRange(value);
  return range.start ?? range.end;
}
