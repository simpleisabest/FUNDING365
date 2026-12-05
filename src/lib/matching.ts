import type { AgeBand, Category, Program, Region, Target } from "@/lib/types";
import { getDeadlineInfo, isOpen } from "@/lib/dates";
import { normalizeText } from "@/lib/filters";

/**
 * 비회원 맞춤 알림의 매칭 엔진.
 * 새 공고가 수집되면 이 함수로 점수를 매기고, 기준 점수 이상인 공고만 알림 후보가 된다.
 * 점수는 "왜 이 공고를 보냈는지"를 설명할 수 있어야 한다 — reasons가 그 역할을 한다.
 */

export interface AlertProfile {
  region: Region;
  targets: Target[];
  categories?: Category[];
  industry?: string;
  ageBand?: AgeBand;
}

export interface MatchReason {
  code: "region" | "target" | "category" | "age" | "keyword";
  label: string;
  points: number;
}

export interface ScoredProgram {
  program: Program;
  score: number;
  reasons: MatchReason[];
}

/** 알림으로 보낼 최소 점수 */
export const MATCH_THRESHOLD = 45;

const AGE_RANGES: Record<AgeBand, { min: number; max: number }> = {
  "20대": { min: 19, max: 29 },
  "30대": { min: 30, max: 39 },
  "40대": { min: 40, max: 49 },
  "50대": { min: 50, max: 59 },
  "60대 이상": { min: 60, max: 120 },
};

export function ageBandRange(band: AgeBand): { min: number; max: number } {
  return AGE_RANGES[band];
}

function intersects(aMin: number, aMax: number, bMin: number, bMax: number): boolean {
  return aMin <= bMax && bMin <= aMax;
}

export function scoreProgram(profile: AlertProfile, program: Program): ScoredProgram {
  const reasons: MatchReason[] = [];
  let score = 0;

  // 1) 지역 — 전국 공고는 모든 지역 신청자에게 해당된다.
  if (program.regions.includes("전국")) {
    score += 25;
    reasons.push({ code: "region", label: "전국 공고", points: 25 });
  } else if (program.regions.includes(profile.region)) {
    score += 35;
    reasons.push({ code: "region", label: `${profile.region} 지역 공고`, points: 35 });
  } else {
    // 지역이 맞지 않으면 다른 점수와 무관하게 알림 대상이 아니다.
    return { program, score: 0, reasons: [] };
  }

  // 2) 대상 — 하나도 겹치지 않으면 신청 자격이 없다.
  const targetHits = program.targets.filter((target) => profile.targets.includes(target));
  if (program.targets.length > 0) {
    if (targetHits.length === 0) {
      return { program, score: 0, reasons: [] };
    }
    score += 30;
    reasons.push({ code: "target", label: `${targetHits.join("·")} 대상`, points: 30 });
  }

  // 3) 분야 — 관심 분야가 있으면 가점, 없으면 감점하지 않는다.
  if (profile.categories && profile.categories.length > 0) {
    if (profile.categories.includes(program.category)) {
      score += 20;
      reasons.push({ code: "category", label: `${program.category} 분야`, points: 20 });
    }
  }

  // 4) 연령 — 공고에 연령 제한이 있을 때만 판단한다.
  if (profile.ageBand && (program.ageMin !== undefined || program.ageMax !== undefined)) {
    const ageRange = ageBandRange(profile.ageBand);
    const programMin = program.ageMin ?? 0;
    const programMax = program.ageMax ?? 120;
    if (intersects(ageRange.min, ageRange.max, programMin, programMax)) {
      score += 10;
      reasons.push({ code: "age", label: `${profile.ageBand} 신청 가능`, points: 10 });
    } else {
      score -= 20;
    }
  }

  // 5) 업종·키워드 — 제목/요약/업종 태그에 토큰이 들어 있으면 가점 (최대 24점)
  const keywordSource = profile.industry?.trim();
  if (keywordSource) {
    const haystack = normalizeText(
      [program.title, program.summary, ...program.industries ?? [], ...program.tags ?? []].join(" "),
    );
    const tokens = Array.from(
      new Set(
        keywordSource
          .split(/[\s,/·]+/)
          .map(normalizeText)
          .filter((token) => token.length >= 2),
      ),
    );
    let keywordPoints = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        keywordPoints += 8;
      }
    }
    keywordPoints = Math.min(keywordPoints, 24);
    if (keywordPoints > 0) {
      score += keywordPoints;
      reasons.push({ code: "keyword", label: `업종 키워드 일치: ${keywordSource}`, points: keywordPoints });
    }
  }

  return { program, score: Math.max(score, 0), reasons };
}

export function matchPrograms(
  profile: AlertProfile,
  programs: Program[],
  options: { minScore?: number; includeClosed?: boolean; now?: Date } = {},
): ScoredProgram[] {
  const { minScore = MATCH_THRESHOLD, includeClosed = false, now = new Date() } = options;

  return programs
    .filter((program) => includeClosed || isOpen(program, now))
    .map((program) => scoreProgram(profile, program))
    .filter((scored) => scored.score >= minScore)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aDays = getDeadlineInfo(a.program, now).daysLeft ?? 9_999;
      const bDays = getDeadlineInfo(b.program, now).daysLeft ?? 9_999;
      return aDays - bDays;
    });
}
