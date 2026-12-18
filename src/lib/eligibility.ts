import type { Program, Region, Target } from "@/lib/types";
import { normalizeText } from "@/lib/filters";

/**
 * 자격 매칭 엔진 (브라우저에서만 도는 계산).
 *
 * 입력은 사용자가 화면에서 고른 조건뿐이고, 어디에도 저장·전송하지 않는다.
 * 공고 데이터에 없는 조건(창업연차·매출·고용 한도)은 **모른다고 표시**하고
 * 자격이 없다고 단정하지 않는다. 이 엔진의 목적은 "지원 가능성이 높은 공고를
 * 먼저 보여 주는 것"이지, 자격을 확정하는 것이 아니다.
 */

export type BusinessStage =
  | "예비창업"
  | "1년 이내"
  | "3년 이내"
  | "5년 이내"
  | "7년 이내"
  | "10년 이내"
  | "10년 초과";

export const BUSINESS_STAGES: { value: BusinessStage; years: number | null; label: string }[] = [
  { value: "예비창업", years: 0, label: "예비창업자" },
  { value: "1년 이내", years: 1, label: "창업 1년 이내" },
  { value: "3년 이내", years: 3, label: "창업 3년 이내" },
  { value: "5년 이내", years: 5, label: "창업 5년 이내" },
  { value: "7년 이내", years: 7, label: "창업 7년 이내" },
  { value: "10년 이내", years: 10, label: "창업 10년 이내" },
  { value: "10년 초과", years: 15, label: "창업 10년 초과" },
];

export type RevenueBand = "1억 이하" | "3억 이하" | "5억 이하" | "10억 이하" | "30억 이하" | "30억 초과" | "모름";

export const REVENUE_BANDS: { value: RevenueBand; eok: number | null }[] = [
  { value: "1억 이하", eok: 1 },
  { value: "3억 이하", eok: 3 },
  { value: "5억 이하", eok: 5 },
  { value: "10억 이하", eok: 10 },
  { value: "30억 이하", eok: 30 },
  { value: "30억 초과", eok: 100 },
  { value: "모름", eok: null },
];

export type EmployeeBand = "1인" | "5명 이하" | "10명 이하" | "50명 이하" | "300명 이하" | "300명 초과" | "모름";

export const EMPLOYEE_BANDS: { value: EmployeeBand; count: number | null }[] = [
  { value: "1인", count: 1 },
  { value: "5명 이하", count: 5 },
  { value: "10명 이하", count: 10 },
  { value: "50명 이하", count: 50 },
  { value: "300명 이하", count: 300 },
  { value: "300명 초과", count: 1000 },
  { value: "모름", count: null },
];

export interface EligibilityProfile {
  /** 사업장 지역 */
  region: Region;
  /** 나의 사업자 유형 */
  target: Target;
  /** 창업연차 (예비창업 = 0) */
  years: number | null;
  /** 연매출 (억원) */
  revenueEok: number | null;
  /** 상시근로자 수 */
  employees: number | null;
  /** 업종·키워드 (선택) */
  industry: string;
}

export type Verdict = "likely" | "check" | "out";

export interface EligibilityReason {
  code: "region" | "target" | "years" | "revenue" | "employees" | "keyword";
  label: string;
  points: number;
  state: "ok" | "unknown" | "warn";
}

export interface EligibilityResult {
  program: Program;
  score: number;
  verdict: Verdict;
  reasons: EligibilityReason[];
  /** 공고문에서 확인하지 못한 조건 (화면에 그대로 보여 준다) */
  unknown: string[];
}

export interface EligibilityMatch {
  items: EligibilityResult[];
  /** 조건을 넣었을 때 계산된 전체 후보 수 */
  evaluated: number;
  likely: number;
  check: number;
  out: number;
}

const MAX_SCORE = 100;

function clamp(value: number): number {
  return Math.max(0, Math.min(MAX_SCORE, value));
}

/** 1.04 → "1억 400만 원", 3 → "3억 원" — 연매출 한도 표시용 */
export function formatRevenueLimit(eok: number): string {
  if (Number.isInteger(eok)) return `${eok}억 원`;
  const man = Math.round(eok * 10_000);
  const eokPart = Math.floor(man / 10_000);
  const manPart = man % 10_000;
  if (eokPart <= 0) return `${manPart.toLocaleString("ko-KR")}만 원`;
  return manPart === 0
    ? `${eokPart}억 원`
    : `${eokPart}억 ${manPart.toLocaleString("ko-KR")}만 원`;
}

function industryTokens(industry: string | undefined): string[] {
  if (!industry) return [];
  return Array.from(
    new Set(
      industry
        .split(/[\s,/·]+/)
        .map(normalizeText)
        .filter((token) => token.length >= 2),
    ),
  );
}

/**
 * 공고 하나를 프로필과 비교한다.
 * - 지역이 명백히 다르면(예: [전북] 공고 vs 서울 사업장) 대상 아님으로 끝낸다.
 * - 대상·연차·매출·고용은 공고 데이터가 있을 때만 판정하고, 없으면 unknown으로 남긴다.
 */
export function evaluateEligibility(profile: EligibilityProfile, program: Program): EligibilityResult {
  const reasons: EligibilityReason[] = [];
  const unknown: string[] = [];
  let score = 0;

  // 1) 지역 — 전국 공고는 어디서나 신청 가능, 지역 공고는 그 지역만.
  if (program.regions.includes("전국")) {
    score += 25;
    reasons.push({ code: "region", label: "전국 공고", points: 25, state: "ok" });
  } else if (program.regions.includes(profile.region)) {
    score += 35;
    reasons.push({ code: "region", label: `${profile.region} 지역 공고`, points: 35, state: "ok" });
  } else {
    return {
      program,
      score: 0,
      verdict: "out",
      reasons: [
        {
          code: "region",
          label: `${program.regions.join("·")} 지역 공고 — 내 지역(${profile.region})과 다름`,
          points: 0,
          state: "warn",
        },
      ],
      unknown: [],
    };
  }

  // 2) 대상 — 겹치면 가점. 겹치지 않아도 단정하지 않는다(업종·업력에 따라 달라질 수 있음).
  if (program.targets.includes(profile.target)) {
    score += 30;
    reasons.push({ code: "target", label: `${profile.target} 대상에 포함`, points: 30, state: "ok" });
  } else if (program.targetsInferred) {
    score += 10;
    unknown.push("지원 대상");
    reasons.push({
      code: "target",
      label: "지원 대상은 공고문에서 확인",
      points: 10,
      state: "unknown",
    });
  } else {
    unknown.push("지원 대상");
    reasons.push({
      code: "target",
      label: `공고 대상: ${program.targets.join("·")} — 내 유형과 다름`,
      points: 0,
      state: "unknown",
    });
  }

  // 3) 창업연차
  if (program.yearsMax !== undefined) {
    if (profile.years === null) {
      unknown.push("창업연차");
      reasons.push({
        code: "years",
        label: `창업 ${program.yearsMax}년 이내 공고 — 내 업력 확인 필요`,
        points: 0,
        state: "unknown",
      });
    } else if (profile.years <= program.yearsMax) {
      score += 15;
      reasons.push({
        code: "years",
        label: `창업 ${program.yearsMax}년 이내 조건 충족`,
        points: 15,
        state: "ok",
      });
    } else {
      return {
        program,
        score: 0,
        verdict: "out",
        reasons: [
          {
            code: "years",
            label: `창업 ${program.yearsMax}년 이내 대상 — 내 업력(${profile.years}년) 초과`,
            points: 0,
            state: "warn",
          },
        ],
        unknown: [],
      };
    }
  } else {
    unknown.push("창업연차");
  }

  // 4) 매출
  if (program.revenueMaxEok !== undefined) {
    if (profile.revenueEok === null) {
      unknown.push("매출");
      reasons.push({
        code: "revenue",
        label: `연매출 ${formatRevenueLimit(program.revenueMaxEok)} 이하 공고 — 내 매출 확인 필요`,
        points: 0,
        state: "unknown",
      });
    } else if (profile.revenueEok <= program.revenueMaxEok) {
      score += 10;
      reasons.push({
        code: "revenue",
        label: `연매출 ${formatRevenueLimit(program.revenueMaxEok)} 이하 조건 충족`,
        points: 10,
        state: "ok",
      });
    } else {
      return {
        program,
        score: 0,
        verdict: "out",
        reasons: [
          {
            code: "revenue",
            label: `연매출 ${formatRevenueLimit(program.revenueMaxEok)} 이하 대상 — 내 매출 초과`,
            points: 0,
            state: "warn",
          },
        ],
        unknown: [],
      };
    }
  } else {
    unknown.push("매출");
  }

  // 5) 고용
  if (program.employeesMax !== undefined) {
    if (profile.employees === null) {
      unknown.push("고용");
      reasons.push({
        code: "employees",
        label: `상시근로자 ${program.employeesMax}명 이하 공고 — 내 인원 확인 필요`,
        points: 0,
        state: "unknown",
      });
    } else if (profile.employees <= program.employeesMax) {
      score += 5;
      reasons.push({
        code: "employees",
        label: `상시근로자 ${program.employeesMax}명 이하 조건 충족`,
        points: 5,
        state: "ok",
      });
    } else {
      return {
        program,
        score: 0,
        verdict: "out",
        reasons: [
          {
            code: "employees",
            label: `상시근로자 ${program.employeesMax}명 이하 대상 — 내 인원 초과`,
            points: 0,
            state: "warn",
          },
        ],
        unknown: [],
      };
    }
  } else {
    unknown.push("고용");
  }

  // 6) 업종·키워드 — 제목·요약·태그에 토큰이 있으면 가점 (최대 24점)
  const tokens = industryTokens(profile.industry);
  if (tokens.length > 0) {
    const haystack = normalizeText(
      [program.title, program.summary, ...(program.industries ?? []), ...(program.tags ?? [])].join(" "),
    );
    const hits = tokens.filter((token) => haystack.includes(token));
    if (hits.length > 0) {
      const points = Math.min(hits.length * 8, 24);
      score += points;
      reasons.push({
        code: "keyword",
        label: `업종 키워드 일치: ${hits.join("·")}`,
        points,
        state: "ok",
      });
    }
  }

  const finalScore = clamp(score);
  // 공고에 조건이 적혀 있지 않은 항목(unknown)은 판정을 막지 않는다.
  // 점수가 기준 이상이면 '가능성 높음', 아니면 '조건 확인 필요'로만 나눈다.
  const verdict: Verdict = finalScore >= 50 ? "likely" : "check";

  return { program, score: finalScore, verdict, reasons, unknown };
}

/** 프로필과 후보 공고 목록을 비교해 보기 좋은 순서로 돌려준다. */
export function matchByEligibility(
  profile: EligibilityProfile,
  programs: Program[],
): EligibilityMatch {
  const results = programs.map((program) => evaluateEligibility(profile, program));

  const counts = { likely: 0, check: 0, out: 0 };
  for (const result of results) counts[result.verdict] += 1;

  const items = results
    .filter((result) => result.verdict !== "out")
    .sort((a, b) => {
      if (a.verdict !== b.verdict) return a.verdict === "likely" ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      return (a.program.applyEnd ?? "9999").localeCompare(b.program.applyEnd ?? "9999");
    });

  return { items, evaluated: results.length, ...counts };
}
