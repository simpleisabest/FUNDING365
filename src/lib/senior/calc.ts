/**
 * 기초연금·장기요양·간병비 모의계산 로직 (2026년 기준).
 *
 * 모든 수치는 2026년 공식 고시·공단 공시 값이다.
 * - 기초연금: 보건복지부고시 제2026-156호(2026.7.30. 시행) 기준연금액 349,700원,
 *   선정기준액 단독 2,470,000원 · 부부 3,952,000원.
 * - 장기요양: 국민건강보험공단 「월 한도액 및 급여비용」(2026.1.1. 기준).
 * 계산 결과는 모의 값이며, 실제 수급·등급·청구 금액은 공단 조사와 심사로 정해진다.
 */

/* ─────────────────────────── 기초연금 ─────────────────────────── */

export type Household = "single" | "couple";
export type Region = "metro" | "city" | "rural";

export const BASIC_PENSION_2026 = {
  year: 2026,
  standardSingle: 2_470_000,
  standardCouple: 3_952_000,
  baseAmount: 349_700,
  minSingle: 34_970,
  minCoupleTotal: 69_940,
  supplement: 174_850,
  npThreshold: 524_550,
  npUpper: 699_400,
  np250: 874_250,
  earnedDeduction: 1_160_000,
  earnedRate: 0.7,
  financialDeduction: 20_000_000,
  assetRate: 0.04,
  luxuryCarThreshold: 40_000_000,
  basicAssets: { metro: 135_000_000, city: 85_000_000, rural: 72_500_000 } as Record<Region, number>,
  regionLabel: { metro: "대도시(특별시·광역시 구·특례시)", city: "중소도시(도의 시·세종)", rural: "농어촌(도의 군)" } as Record<Region, string>,
} as const;

export interface PensionInput {
  household: Household;
  /** 월 근로소득(원) */
  workIncome: number;
  /** 월 기타소득(사업·재산·공적연금·무료임차 등, 원) */
  otherIncome: number;
  /** 일반재산(주택 시가표준액·전세보증금·토지 등, 원) */
  generalAssets: number;
  /** 금융재산(예금·보험 등, 원) */
  financialAssets: number;
  /** 부채(대출·카드 미결제 등, 원) */
  debt: number;
  region: Region;
  /** 4,000만 원 이상 승용차의 차량가액(원). 없으면 0 */
  luxuryCarValue: number;
  /** 본인 국민연금 월 수령액(부양가족연금 제외, 원). 없으면 0 */
  nationalPension: number;
  /** 본인의 국민연금 A급여액(소득재분배급여). 모르면 null */
  aAmount: number | null;
  /** 부부가 모두 기초연금 수급권자인가 */
  bothReceive: boolean;
  /** 국민연금 미수급·장애/유족연금만·기초생활수급자·장애인연금 등 연계감액 면제 사유가 있는가 */
  linkedExempt: boolean;
}

export interface PensionAssessment {
  earnedAssessed: number;
  otherIncome: number;
  assetIncome: number;
  luxuryCar: number;
  total: number;
  generalBase: number;
  financialBase: number;
}

/** 소득인정액 = 소득평가액 + 재산의 소득환산액 */
export function assessIncome(input: PensionInput): PensionAssessment {
  const work = Math.max(0, input.workIncome);
  const earnedAssessed = Math.max(0, Math.round(BASIC_PENSION_2026.earnedRate * (work - BASIC_PENSION_2026.earnedDeduction)));
  const otherIncome = Math.max(0, Math.round(input.otherIncome));

  const generalBase = Math.max(0, Math.round(input.generalAssets) - BASIC_PENSION_2026.basicAssets[input.region]);
  const financialBase = Math.max(0, Math.round(input.financialAssets) - BASIC_PENSION_2026.financialDeduction);
  const net = Math.max(0, generalBase + financialBase - Math.max(0, Math.round(input.debt)));
  const assetIncome = Math.floor((net * BASIC_PENSION_2026.assetRate) / 12);

  const luxuryCar =
    input.luxuryCarValue >= BASIC_PENSION_2026.luxuryCarThreshold ? Math.round(input.luxuryCarValue) : 0;

  return {
    earnedAssessed,
    otherIncome,
    assetIncome,
    luxuryCar,
    total: earnedAssessed + otherIncome + assetIncome + luxuryCar,
    generalBase,
    financialBase,
  };
}

export interface PensionResult {
  incomeAssessed: number;
  standard: number;
  eligible: boolean;
  /** 1인당 월 예상액 */
  perPerson: number;
  /** 가구 합계 월 예상액 */
  household: number;
  /** 금액이 확정 범위가 아니라 추정치인가(국민연금 A급여 미입력) */
  estimated: boolean;
  /** A급여를 모를 때 보여 줄 하한 */
  perPersonLow: number;
  steps: { label: string; value: string }[];
}

const round10 = (value: number) => Math.max(0, Math.floor(value / 10) * 10);

/** 국민연금 연계 감액만 적용한 1인 금액(부부·소득역전 감액 전). */
function linkedAmount(np: number, aAmount: number | null) {
  const P = BASIC_PENSION_2026;
  if (np <= P.npThreshold) {
    return { amount: P.baseAmount, low: P.baseAmount, estimated: false };
  }

  const formula2 = P.np250 - np; // 250% - 국민연금
  if (aAmount !== null) {
    const formula1 = Math.max(0, P.baseAmount - (2 / 3) * aAmount) + P.supplement;
    const amount = Math.min(P.baseAmount, Math.max(formula1, formula2));
    return { amount, low: amount, estimated: false };
  }

  // A급여를 모르면 범위로 안내한다.
  const ceiling = np > P.npUpper ? P.supplement : Math.max(P.supplement, Math.min(P.baseAmount, formula2));
  return { amount: P.baseAmount, low: ceiling, estimated: true };
}

/**
 * 기초연금 예상액.
 * 적용 순서: ① 국민연금 연계 감액 → ② 부부감액 20% → ③ 소득역전방지 감액.
 */
export function calcBasicPension(input: PensionInput): PensionResult {
  const P = BASIC_PENSION_2026;
  const income = assessIncome(input);
  const standard = input.household === "couple" ? P.standardCouple : P.standardSingle;
  const eligible = income.total <= standard;

  const steps: { label: string; value: string }[] = [
    { label: "소득평가액", value: `월 ${income.earnedAssessed.toLocaleString("ko-KR")}원` },
    { label: "기타소득", value: `월 ${income.otherIncome.toLocaleString("ko-KR")}원` },
    { label: "재산의 소득환산액", value: `월 ${(income.assetIncome + income.luxuryCar).toLocaleString("ko-KR")}원` },
    { label: "소득인정액 합계", value: `월 ${income.total.toLocaleString("ko-KR")}원` },
    { label: "2026년 선정기준액", value: `월 ${standard.toLocaleString("ko-KR")}원` },
  ];

  if (!eligible) {
    return {
      incomeAssessed: income.total,
      standard,
      eligible: false,
      perPerson: 0,
      household: 0,
      estimated: false,
      perPersonLow: 0,
      steps: [...steps, { label: "판정", value: "선정기준액 초과 — 이 계산으로는 수급 대상이 아닙니다" }],
    };
  }

  const linked = input.linkedExempt || input.nationalPension <= 0
    ? { amount: P.baseAmount, low: P.baseAmount, estimated: false }
    : linkedAmount(input.nationalPension, input.aAmount);

  let perPerson = linked.amount;
  let low = linked.low;

  if (input.household === "couple" && input.bothReceive) {
    perPerson *= 0.8;
    low *= 0.8;
    steps.push({ label: "부부감액 20%", value: `1인 ${round10(perPerson).toLocaleString("ko-KR")}원` });
  }

  const minAmount = input.household === "couple" && input.bothReceive ? P.minCoupleTotal : P.minSingle;
  const headroom = standard - income.total;

  if (income.total + perPerson * (input.household === "couple" && input.bothReceive ? 2 : 1) > standard) {
    const capHousehold = Math.max(minAmount, headroom);
    perPerson = capHousehold / (input.household === "couple" && input.bothReceive ? 2 : 1);
    low = Math.min(low / (input.household === "couple" && input.bothReceive ? 2 : 1), perPerson);
    steps.push({
      label: "소득역전방지 감액",
      value: `선정기준액 − 소득인정액 = 월 ${Math.max(0, headroom).toLocaleString("ko-KR")}원까지만 지급(최저 보장)`,
    });
  }

  const finalPerPerson = round10(perPerson);
  const finalLow = round10(Math.min(low, perPerson));
  const household = input.household === "couple" && input.bothReceive ? finalPerPerson * 2 : finalPerPerson;

  steps.push({ label: "예상 1인 월 금액", value: `월 ${finalPerPerson.toLocaleString("ko-KR")}원` });

  return {
    incomeAssessed: income.total,
    standard,
    eligible: true,
    perPerson: finalPerPerson,
    household,
    estimated: linked.estimated,
    perPersonLow: finalLow,
    steps,
  };
}

/* ─────────────────────────── 장기요양 ─────────────────────────── */

export type CareGrade = "1" | "2" | "3" | "4" | "5" | "cog";

export const CARE_2026 = {
  year: 2026,
  /** 재가급여(복지용구 제외) 월 한도액 */
  limits: { "1": 2_512_900, "2": 2_331_200, "3": 1_528_200, "4": 1_409_700, "5": 1_208_900, cog: 676_320 } as Record<CareGrade, number>,
  /** 방문요양 급여비용(방문당) — 30/60/90/120/150/180/210/240분 이상 */
  visitRates: { 30: 17_450, 60: 25_320, 90: 34_120, 120: 43_430, 150: 50_640, 180: 57_020, 210: 63_530, 240: 70_080 } as Record<number, number>,
  /** 노인요양시설 1일 급여비용(요양보호사 2.1명당 1명 이상 시설) */
  facilityDaily: { "1": 93_070, "2": 86_340, "3": 81_540, "4": 81_540, "5": 81_540, cog: 81_540 } as Record<CareGrade, number>,
  copay: { home: 0.15, facility: 0.2 },
  gradeLabel: { "1": "1등급", "2": "2등급", "3": "3등급", "4": "4등급", "5": "5등급", cog: "인지지원등급" } as Record<CareGrade, string>,
} as const;

export type Reduction = "none" | "r40" | "r60" | "medical";

/** 본인부담 감경 비율(감경되는 만큼 할인, 1 = 전액 면제) */
export function reductionRate(reduction: Reduction): number {
  switch (reduction) {
    case "r40":
      return 0.4;
    case "r60":
      return 0.6;
    case "medical":
      return 1;
    default:
      return 0;
  }
}

export interface FacilityInput {
  grade: CareGrade;
  /** 월 입소 일수 (30일 기준) */
  days: number;
  /** 식사재료비·상급침실·이미용 등 비급여 월액(원) */
  extraMonthly: number;
  reduction: Reduction;
}

export interface CostResult {
  /** 급여비용 합계(보험 적용 대상) */
  benefit: number;
  /** 본인부담금(감경 반영) */
  copay: number;
  /** 비급여 등 전액 본인 부담 */
  extra: number;
  /** 월 합계 */
  total: number;
  notes: string[];
}

/** 노인요양시설(요양원) 월 본인부담. */
export function calcFacilityCost(input: FacilityInput): CostResult {
  const days = Math.max(1, Math.min(31, Math.round(input.days)));
  const daily = CARE_2026.facilityDaily[input.grade];
  const benefit = daily * days;
  const gross = benefit * CARE_2026.copay.facility;
  const copay = Math.round(gross * (1 - reductionRate(input.reduction)));
  const extra = Math.max(0, Math.round(input.extraMonthly));

  return {
    benefit,
    copay,
    extra,
    total: copay + extra,
    notes: [
      "장기요양급여 비용의 20%가 본인부담입니다.",
      "식사재료비, 1·2인실 추가비용, 이·미용비 등 비급여는 전액 본인 부담입니다.",
    ],
  };
}

export interface VisitInput {
  grade: CareGrade;
  visitsPerWeek: number;
  /** 방문 1회당 제공 시간(분). 30/60/90/120/150/180/210/240 */
  minutes: number;
  reduction: Reduction;
}

/** 재가 방문요양 월 본인부담(한도 초과분은 전액 본인 부담). */
export function calcVisitCost(input: VisitInput): CostResult {
  const minutes = CARE_2026.visitRates[input.minutes] ? input.minutes : 60;
  const rate = CARE_2026.visitRates[minutes] ?? 25_320;
  const monthlyVisits = Math.max(0, Math.round(input.visitsPerWeek * 4.345));
  const benefit = rate * monthlyVisits;
  const limit = CARE_2026.limits[input.grade];
  const covered = Math.min(benefit, limit);
  const over = Math.max(0, benefit - covered);
  const copay = Math.round(covered * CARE_2026.copay.home * (1 - reductionRate(input.reduction)));

  return {
    benefit,
    copay,
    extra: over,
    total: copay + over,
    notes: [
      `월 ${monthlyVisits.toLocaleString("ko-KR")}회 방문으로 계산했습니다.`,
      `재가급여 월 한도액은 ${limit.toLocaleString("ko-KR")}원이고, 넘은 금액은 전액 본인 부담입니다.`,
      "야간·일요일·공휴일 방문은 가산이 붙어 본인부담이 늘 수 있습니다.",
    ],
  };
}

export type HospitalMode = "individual" | "shared" | "integrated";

export const HOSPITAL_RATES: Record<HospitalMode, { low: number; high: number; label: string; note: string }> = {
  individual: {
    low: 120_000,
    high: 150_000,
    label: "개인간병(1:1, 24시간)",
    note: "2026년 공개 요금 기준 하루 12~15만 원. 요양병원은 7~12만 원대도 있습니다.",
  },
  shared: {
    low: 30_000,
    high: 60_000,
    label: "공동간병(2~6인)",
    note: "병원 직접 고용과 업체 도급에 따라 차이가 큽니다(하루 3~6만 원).",
  },
  integrated: {
    low: 22_340,
    high: 31_812,
    label: "간호·간병통합서비스",
    note: "건강보험이 적용된 본인부담 정액입니다(6인실 약 22,340원, 2인실 약 31,812원).",
  },
};

/** 병원 간병비. 사적 간병은 건강보험이 적용되지 않아 전액 본인 부담이다. */
export function calcHospitalCareCost(mode: HospitalMode, days: number) {
  const rate = HOSPITAL_RATES[mode];
  const safeDays = Math.max(1, Math.min(365, Math.round(days)));
  return {
    low: rate.low * safeDays,
    high: rate.high * safeDays,
    days: safeDays,
    label: rate.label,
    note: rate.note,
  };
}

/* ─────────────────────────── 장기요양 등급 자가 체크 ─────────────────────────── */

export interface CareCheckItem {
  id: string;
  label: string;
  hint: string;
}

export const CARE_CHECK_ITEMS: CareCheckItem[] = [
  { id: "eating", label: "식사할 때 옆에서 도와줘야 한다", hint: "스스로 식사 준비와 식사를 하기 어려운 정도" },
  { id: "toilet", label: "화장실 이용에 도움이 필요하거나 실수를 한다", hint: "배설 조절이 어려운지" },
  { id: "bathing", label: "목욕·씻기를 혼자 하지 못한다", hint: "씻기 전 과정에 도움이 필요한지" },
  { id: "dressing", label: "옷 입고 벗기에 도움이 필요하다", hint: "단추·지퍼·신발까지 포함" },
  { id: "walking", label: "집 안에서도 부축이나 지팡이·휠체어가 필요하다", hint: "실내 이동 능력" },
  { id: "standing", label: "일어나 앉기·자세를 바꾸기를 혼자 못 한다", hint: "침상에서의 움직임" },
  { id: "dementia", label: "치매 진단을 받았거나 기억·판단이 크게 떨어졌다", hint: "노인성 질병에 해당하는 치매" },
  { id: "months", label: "이런 상태가 6개월 이상 이어졌다", hint: "장기요양 인정의 기본 조건" },
];

export interface CareCheckResult {
  checked: number;
  headline: string;
  body: string;
  action: string;
  tone: "apply" | "consult" | "watch";
}

/**
 * 등급을 흉내 내지 않는다. 장기요양등급은 공단 인정조사(52개 항목)와
 * 등급판정위원회 심의로만 결정되므로, 여기서는 "신청해 볼 상태인지"만 안내한다.
 */
export function summarizeCareCheck(checked: Record<string, boolean>): CareCheckResult {
  const count = CARE_CHECK_ITEMS.filter((item) => checked[item.id] === true).length;

  if (count >= 6) {
    return {
      checked: count,
      headline: "지금 바로 신청해 볼 만합니다",
      body: "일상생활 전반에 도움이 필요한 상태로 보입니다. 65세 이상이거나 치매·뇌혈관질환 같은 노인성 질병이 있다면 등급 신청 대상입니다.",
      action: "국민건강보험공단(1577-1000) 또는 주민센터에 장기요양인정 신청서를 내세요. 방문조사는 신청 뒤 공단이 직접 합니다.",
      tone: "apply",
    };
  }

  if (count >= 3) {
    return {
      checked: count,
      headline: "신청해서 판정을 받아 볼 수 있습니다",
      body: "도움이 필요한 항목이 몇 가지 있습니다. 3~5등급이나 인지지원등급 판정을 받으면 방문요양·주야간보호를 이용할 수 있습니다.",
      action: "주치의 의사소견서를 준비해 공단에 신청하세요. 판정까지 보통 30일 안팎 걸립니다.",
      tone: "apply",
    };
  }

  if (count >= 1) {
    return {
      checked: count,
      headline: "아직은 등급보다 돌봄 상담이 먼저입니다",
      body: "현재 확인된 항목으로는 등급 기준에 못 미칠 가능성이 있지만, 상태는 달라질 수 있습니다.",
      action: "노인맞춤돌봄서비스·방문요양 상담을 먼저 받아 보세요. 상태가 나빠지면 다시 신청할 수 있습니다.",
      tone: "consult",
    };
  }

  return {
    checked: 0,
    headline: "지금은 해당 항목이 없습니다",
    body: "일상생활을 혼자 하실 수 있다면 장기요양등급 대상은 아닙니다. 다만 기초연금은 소득·재산 기준으로 따로 판정합니다.",
    action: "위 기초연금 계산기로 소득인정액을 먼저 확인해 보세요.",
    tone: "watch",
  };
}
