import { describe, expect, it } from "vitest";
import {
  assessIncome,
  calcBasicPension,
  calcFacilityCost,
  calcHospitalCareCost,
  calcVisitCost,
  summarizeCareCheck,
  type PensionInput,
} from "@/lib/senior/calc";

const EMPTY: PensionInput = {
  household: "single",
  workIncome: 0,
  otherIncome: 0,
  generalAssets: 0,
  financialAssets: 0,
  debt: 0,
  region: "metro",
  luxuryCarValue: 0,
  nationalPension: 0,
  aAmount: null,
  bothReceive: false,
  linkedExempt: false,
};

describe("소득인정액", () => {
  it("일반재산에서 기본재산액을, 금융재산에서 2,000만 원을 빼고 연 4%로 환산한다", () => {
    const result = assessIncome({
      ...EMPTY,
      generalAssets: 300_000_000,
      financialAssets: 50_000_000,
      debt: 50_000_000,
      otherIncome: 400_000,
    });
    expect(result.generalBase).toBe(165_000_000);
    expect(result.financialBase).toBe(30_000_000);
    expect(result.assetIncome).toBe(483_333);
    expect(result.total).toBe(883_333);
  });

  it("지역에 따라 기본재산액이 다르다", () => {
    const metro = assessIncome({ ...EMPTY, generalAssets: 100_000_000, region: "metro" });
    const rural = assessIncome({ ...EMPTY, generalAssets: 100_000_000, region: "rural" });
    expect(metro.assetIncome).toBe(0);
    expect(rural.assetIncome).toBeGreaterThan(0);
  });

  it("근로소득은 116만 원을 빼고 70%만 반영한다", () => {
    const result = assessIncome({ ...EMPTY, workIncome: 2_160_000 });
    expect(result.earnedAssessed).toBe(700_000);
  });

  it("4,000만 원 이상 차량은 전액 소득으로 환산된다", () => {
    const result = assessIncome({ ...EMPTY, luxuryCarValue: 50_000_000 });
    expect(result.luxuryCar).toBe(50_000_000);
  });
});

describe("기초연금 예상액", () => {
  it("소득인정액이 기준 이하면 최대 금액을 받는다", () => {
    const result = calcBasicPension({ ...EMPTY, otherIncome: 500_000 });
    expect(result.eligible).toBe(true);
    expect(result.perPerson).toBe(349_700);
  });

  it("선정기준액을 넘으면 수급 대상이 아니다", () => {
    const result = calcBasicPension({ ...EMPTY, otherIncome: 2_500_000 });
    expect(result.eligible).toBe(false);
    expect(result.perPerson).toBe(0);
  });

  it("소득역전방지 감액으로 기준선 근처에서는 차액만 지급한다", () => {
    const result = calcBasicPension({ ...EMPTY, otherIncome: 2_400_000 });
    expect(result.eligible).toBe(true);
    expect(result.perPerson).toBe(70_000);
  });

  it("최저연금액(기준연금액의 10%)은 보장된다", () => {
    const result = calcBasicPension({ ...EMPTY, otherIncome: 2_469_000 });
    expect(result.perPerson).toBe(34_970);
  });

  it("부부가 모두 받으면 각 20% 감액하고 합계를 낸다", () => {
    const result = calcBasicPension({ ...EMPTY, household: "couple", bothReceive: true });
    expect(result.perPerson).toBe(279_760);
    expect(result.household).toBe(559_520);
  });

  it("국민연금 52만 4,550원 이하는 연계감액이 없다", () => {
    const result = calcBasicPension({ ...EMPTY, nationalPension: 524_550, aAmount: 300_000 });
    expect(result.perPerson).toBe(349_700);
  });

  it("국민연금이 200%를 넘고 A급여를 알면 산식으로 계산한다", () => {
    const result = calcBasicPension({ ...EMPTY, otherIncome: 1_500_000, nationalPension: 800_000, aAmount: 400_000 });
    expect(result.perPerson).toBe(257_880);
  });

  it("A급여를 모르면 범위로 안내한다", () => {
    const result = calcBasicPension({ ...EMPTY, nationalPension: 600_000, aAmount: null });
    expect(result.estimated).toBe(true);
    expect(result.perPersonLow).toBe(274_250);
    expect(result.perPerson).toBeLessThanOrEqual(349_700);
  });

  it("연계감액 면제(기초생활수급자 등)면 기준연금액 그대로다", () => {
    const result = calcBasicPension({ ...EMPTY, nationalPension: 900_000, aAmount: 500_000, linkedExempt: true });
    expect(result.perPerson).toBe(349_700);
  });
});

describe("장기요양 비용", () => {
  it("요양원 3등급 30일은 본인부담 48만 9,240원이다", () => {
    const result = calcFacilityCost({ grade: "3", days: 30, extraMonthly: 0, reduction: "none" });
    expect(result.benefit).toBe(2_446_200);
    expect(result.copay).toBe(489_240);
    expect(result.total).toBe(489_240);
  });

  it("비급여는 전액 본인 부담으로 더한다", () => {
    const result = calcFacilityCost({ grade: "1", days: 30, extraMonthly: 200_000, reduction: "none" });
    expect(result.copay).toBe(558_420);
    expect(result.total).toBe(758_420);
  });

  it("의료급여 1종은 본인부담이 없다", () => {
    const result = calcFacilityCost({ grade: "2", days: 30, extraMonthly: 0, reduction: "medical" });
    expect(result.copay).toBe(0);
  });

  it("4등급 주 5회 180분 방문요양은 월 22회·본인부담 18만 8,166원이다", () => {
    const result = calcVisitCost({ grade: "4", visitsPerWeek: 5, minutes: 180, reduction: "none" });
    expect(result.benefit).toBe(1_254_440);
    expect(result.copay).toBe(188_166);
    expect(result.extra).toBe(0);
  });

  it("월 한도를 넘으면 초과분은 전액 본인 부담이다", () => {
    const result = calcVisitCost({ grade: "3", visitsPerWeek: 7, minutes: 180, reduction: "none" });
    expect(result.extra).toBeGreaterThan(0);
    expect(result.total).toBeGreaterThan(result.copay);
  });

  it("병원 개인간병은 하루 단가 범위로 계산한다", () => {
    const result = calcHospitalCareCost("individual", 10);
    expect(result.low).toBe(1_200_000);
    expect(result.high).toBe(1_500_000);
  });
});

describe("장기요양 등급 자가 체크", () => {
  it("6개 이상이면 신청을 권한다", () => {
    const result = summarizeCareCheck({ eating: true, toilet: true, bathing: true, dressing: true, walking: true, standing: true });
    expect(result.tone).toBe("apply");
    expect(result.headline).toContain("신청");
  });

  it("항목이 없으면 기초연금 확인을 권한다", () => {
    const result = summarizeCareCheck({});
    expect(result.tone).toBe("watch");
    expect(result.action).toContain("기초연금");
  });
});
