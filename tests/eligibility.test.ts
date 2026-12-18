import { describe, expect, it } from "vitest";
import {
  evaluateEligibility,
  formatRevenueLimit,
  matchByEligibility,
  type EligibilityProfile,
} from "@/lib/eligibility";
import type { Program } from "@/lib/types";

function program(overrides: Partial<Program> = {}): Program {
  return {
    id: "bizinfo-test",
    title: "소상공인 경영안정 지원사업 공고",
    summary: "소상공인의 경영 안정을 위한 지원사업입니다.",
    organization: "소상공인시장진흥공단",
    source: "bizinfo",
    sourceUrl: "https://www.bizinfo.go.kr/example",
    category: "자금·융자",
    targets: ["소상공인"],
    regions: ["전국"],
    applyStart: "2026-12-01",
    applyEnd: "2026-12-31",
    postedAt: "2026-12-01T00:00:00+09:00",
    views: 100,
    dataOrigin: "live",
    collectedAt: "2026-12-08T00:00:00+09:00",
    ...overrides,
  };
}

const PROFILE: EligibilityProfile = {
  region: "서울",
  target: "소상공인",
  years: 3,
  revenueEok: 3,
  employees: 1,
  industry: "카페",
};

describe("자격 매칭", () => {
  it("전국 공고 + 대상 일치면 지원 가능성이 높다", () => {
    const result = evaluateEligibility(PROFILE, program());
    expect(result.verdict).toBe("likely");
    expect(result.score).toBeGreaterThanOrEqual(55);
    expect(result.reasons.some((reason) => reason.code === "region" && reason.state === "ok")).toBe(true);
  });

  it("지역이 다르면 대상 아님으로 끝낸다", () => {
    const result = evaluateEligibility(PROFILE, program({ regions: ["전북"] }));
    expect(result.verdict).toBe("out");
    expect(result.score).toBe(0);
  });

  it("내 지역 공고는 전국 공고보다 점수가 높다", () => {
    const national = evaluateEligibility(PROFILE, program());
    const local = evaluateEligibility(PROFILE, program({ regions: ["서울"] }));
    expect(local.score).toBeGreaterThan(national.score);
  });

  it("창업연차 조건을 넘으면 대상 아님", () => {
    const result = evaluateEligibility(PROFILE, program({ yearsMax: 1 }));
    expect(result.verdict).toBe("out");
    expect(result.reasons[0]?.code).toBe("years");
  });

  it("매출·고용 조건을 넘으면 대상 아님", () => {
    expect(evaluateEligibility(PROFILE, program({ revenueMaxEok: 1 })).verdict).toBe("out");
    expect(evaluateEligibility(PROFILE, program({ employeesMax: 0 })).verdict).toBe("out");
  });

  it("공고에 없는 조건은 '확인 필요'로 남기고 자격이 없다고 단정하지 않는다", () => {
    const result = evaluateEligibility(PROFILE, program());
    expect(result.unknown).toContain("창업연차");
    expect(result.unknown).toContain("매출");
    expect(result.verdict).not.toBe("out");
  });

  it("대상이 추정값이면 감점하되 제외하지 않는다", () => {
    const result = evaluateEligibility(
      PROFILE,
      program({ targets: ["중소기업"], targetsInferred: true }),
    );
    expect(result.verdict).not.toBe("out");
    expect(result.reasons.some((reason) => reason.code === "target" && reason.state === "unknown")).toBe(
      true,
    );
  });

  it("업종 키워드가 제목·요약에 있으면 가점한다", () => {
    const withKeyword = evaluateEligibility(
      PROFILE,
      program({ title: "카페·음식점 위생시설 개선 지원" }),
    );
    const without = evaluateEligibility(PROFILE, program());
    expect(withKeyword.score).toBeGreaterThan(without.score);
  });

  it("목록은 가능성 높은 순으로 정렬하고 지역 불일치는 뺀다", () => {
    const match = matchByEligibility(PROFILE, [
      program({ id: "a", regions: ["전북"] }),
      program({ id: "b" }),
      program({ id: "c", regions: ["서울"] }),
    ]);
    expect(match.out).toBe(1);
    expect(match.items).toHaveLength(2);
    expect(match.items[0]?.program.regions).toEqual(["서울"]);
    expect(match.items.some((item) => item.program.id === "a")).toBe(false);
  });
});

describe("연매출 한도 표시", () => {
  it("소수 억원은 억·만 원으로 읽기 쉽게 쓴다", () => {
    expect(formatRevenueLimit(1.04)).toBe("1억 400만 원");
    expect(formatRevenueLimit(3)).toBe("3억 원");
    expect(formatRevenueLimit(0.5)).toBe("5,000만 원");
    expect(formatRevenueLimit(1.5)).toBe("1억 5,000만 원");
  });
});
