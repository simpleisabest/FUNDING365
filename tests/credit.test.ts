import { describe, expect, it } from "vitest";
import {
  calcCardMix,
  calcLoan,
  judgeNewStart,
  monthlyPayment,
  summarizeCreditCheck,
} from "@/lib/credit/calc";

describe("카드 사용 비율 진단", () => {
  it("체크 비중과 한도 사용률을 계산한다", () => {
    const result = calcCardMix({ creditSpend: 700_000, checkSpend: 300_000, creditLimit: 2_000_000 });
    expect(result.total).toBe(1_000_000);
    expect(result.checkShare).toBeCloseTo(0.3, 3);
    expect(result.limitUse).toBeCloseTo(0.35, 3);
    expect(result.verdict).toBe("주의");
  });

  it("한도를 몰라도 체크 비중으로만 판정한다", () => {
    const result = calcCardMix({ creditSpend: 950_000, checkSpend: 50_000, creditLimit: 0 });
    expect(result.limitUse).toBeNull();
    expect(result.verdict).toBe("개선 필요");
  });

  it("한도에 붙어 쓰면 개선 필요로 본다", () => {
    const result = calcCardMix({ creditSpend: 1_800_000, checkSpend: 500_000, creditLimit: 2_000_000 });
    expect(result.verdict).toBe("개선 필요");
    expect(result.notes.join(" ")).toContain("90%");
  });

  it("입력이 없으면 계산하지 않고 안내만 한다", () => {
    const result = calcCardMix({ creditSpend: 0, checkSpend: 0, creditLimit: 0 });
    expect(result.total).toBe(0);
    expect(result.notes.length).toBeGreaterThan(0);
  });
});

describe("대출 상환", () => {
  it("원리금균등 월 상환액을 계산한다", () => {
    const monthly = monthlyPayment(10_000_000, 5, 12);
    expect(monthly).toBeGreaterThan(850_000);
    expect(monthly).toBeLessThan(860_000);
  });

  it("이자율 0이면 단순 분할한다", () => {
    expect(Math.round(monthlyPayment(1_200_000, 0, 12))).toBe(100_000);
  });

  it("추가 상환은 이자와 기간을 줄인다", () => {
    const base = calcLoan({ principal: 30_000_000, annualRate: 5, months: 60, extra: 0 });
    const boosted = calcLoan({ principal: 30_000_000, annualRate: 5, months: 60, extra: 200_000 });
    expect(boosted.savedInterest).toBeGreaterThan(0);
    expect(boosted.savedMonths).toBeGreaterThan(0);
    expect(boosted.monthsWithExtra).toBeLessThan(60);
    expect(base.savedInterest).toBe(0);
  });

  it("월 소득을 넣으면 상환 부담률을 계산한다", () => {
    const result = calcLoan({ principal: 12_000_000, annualRate: 6, months: 24, extra: 0 }, 3_000_000);
    expect(result.ratio).not.toBeNull();
    expect(result.ratio ?? 0).toBeGreaterThan(0.1);
  });
});

describe("새출발기금 자가진단", () => {
  const base = {
    isSmallBusiness: true,
    bizInPeriod: true,
    usingOtherProgram: false,
    excludedIndustry: false,
    totalDebt: 300_000_000,
    securedDebt: 100_000_000,
    unsecuredDebt: 200_000_000,
    newDebtShare: 10,
    overdueDays: 120,
  };

  it("90일 이상 연체는 매입형으로 안내한다", () => {
    const result = judgeNewStart(base);
    expect(result.track).toBe("매입형");
    expect(result.desk).toContain("새출발기금");
  });

  it("연체가 짧으면 중개형으로 안내한다", () => {
    const result = judgeNewStart({ ...base, overdueDays: 45 });
    expect(result.track).toBe("중개형");
    expect(result.desk).toContain("신용회복위원회");
  });

  it("채무 한도를 넘으면 대상 아님으로 판정하고 사유를 남긴다", () => {
    const result = judgeNewStart({ ...base, unsecuredDebt: 600_000_000 });
    expect(result.track).toBe("대상 아님");
    expect(result.reasons.join(" ")).toContain("무담보");
  });

  it("다른 채무조정 이용 중이면 대상 아님이다", () => {
    const result = judgeNewStart({ ...base, usingOtherProgram: true });
    expect(result.track).toBe("대상 아님");
  });
});

describe("신용 습관 체크리스트", () => {
  it("좋은 습관만 체크하면 유지 안내가 나온다", () => {
    const result = summarizeCreditCheck({ telecom: true, health: true, pension: true, lookup: true, fullpay: true });
    expect(result.good).toBe(5);
    expect(result.warnings).toBe(0);
    expect(result.headline).toContain("유지");
  });

  it("위험 신호가 있으면 먼저 정리할 일을 알려 준다", () => {
    const result = summarizeCreditCheck({ overdue: true, cashadvance: true });
    expect(result.warnings).toBe(2);
    expect(result.headline).toContain("손봐야");
    expect(result.actions.length).toBe(3);
    expect(result.actions.join(" ")).toContain("연체");
  });

  it("아무것도 하지 않았으면 무료 조회부터 권한다", () => {
    const result = summarizeCreditCheck({});
    expect(result.actions.length).toBe(3);
    expect(result.actions.join(" ")).toContain("무료");
  });
});
