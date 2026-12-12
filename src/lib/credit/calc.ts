/**
 * 신용점수·금융회복 자가진단 계산 로직.
 *
 * 원칙(2026-12-12 대표님 확정):
 * - 개인정보를 저장하지 않는다. 입력값은 브라우저 메모리에만 있고 서버로 보내지 않는다.
 * - 신용조회를 하지 않는다. 신용평가사 API를 부르지 않는다.
 * - 대부중개가 아니다. 상품을 추천하거나 연결하지 않는다.
 * - 숫자는 공개된 제도·공식 기준으로만 계산하고, 점수 상승 폭처럼 공개되지 않은 값은
 *   단정하지 않는다(범위와 "개인차"로만 안내).
 */

/* ─────────────────────────── 카드 사용 비율 ─────────────────────────── */

export interface CardMixInput {
  /** 월 신용카드 사용액(원) */
  creditSpend: number;
  /** 월 체크카드·현금 사용액(원) */
  checkSpend: number;
  /** 신용카드 총 한도(원). 모르면 0 */
  creditLimit: number;
}

export type CardVerdict = "양호" | "주의" | "개선 필요";

export interface CardMixResult {
  total: number;
  checkShare: number;
  creditShare: number;
  /** 신용카드 한도 대비 사용률(0~). 한도를 모르면 null */
  limitUse: number | null;
  verdict: CardVerdict;
  notes: string[];
}

/**
 * 체크카드 비중과 신용카드 한도 사용률로 카드 이용 습관을 진단한다.
 * 판정 기준은 "한도 대비 30% 이내 · 체크·현금 비중 30% 이상"이라는 널리 쓰이는
 * 관리 목표를 따른 것이며, 신용평가사가 공개한 점수 기준이 아니다.
 */
export function calcCardMix(input: CardMixInput): CardMixResult {
  const credit = Math.max(0, Math.round(input.creditSpend));
  const check = Math.max(0, Math.round(input.checkSpend));
  const limit = Math.max(0, Math.round(input.creditLimit));
  const total = credit + check;

  const checkShare = total > 0 ? check / total : 0;
  const creditShare = total > 0 ? credit / total : 0;
  const limitUse = limit > 0 ? credit / limit : null;

  const notes: string[] = [];
  let verdict: CardVerdict = "양호";

  if (total === 0) {
    return {
      total: 0,
      checkShare: 0,
      creditShare: 0,
      limitUse,
      verdict: "주의",
      notes: ["카드 사용액을 입력하면 체크카드 비중과 한도 사용률을 계산해 드립니다."],
    };
  }

  if (limitUse !== null) {
    if (limitUse > 0.7) {
      verdict = "개선 필요";
      notes.push(
        `신용카드 한도의 ${Math.round(limitUse * 100)}%를 쓰고 있습니다. 한도에 붙어 쓰는 달이 이어지면 상환 부담이 커진 것으로 평가될 수 있어요.`,
      );
    } else if (limitUse > 0.3) {
      verdict = verdict === "양호" ? "주의" : verdict;
      notes.push(
        `한도 대비 사용률이 ${Math.round(limitUse * 100)}%입니다. 30% 안쪽으로 내려가는 달을 늘려 보세요.`,
      );
    } else {
      notes.push(`한도 대비 사용률이 ${Math.round(limitUse * 100)}%로 안정적입니다.`);
    }
  }

  if (checkShare < 0.1) {
    verdict = "개선 필요";
    notes.push("체크카드·현금 비중이 10% 미만입니다. 고정 지출 일부를 체크카드로 옮기면 결제 습관이 함께 바뀝니다.");
  } else if (checkShare < 0.3) {
    verdict = verdict === "양호" ? "주의" : verdict;
    notes.push(`체크카드·현금 비중이 ${Math.round(checkShare * 100)}%입니다. 30%를 넘기면 관리 목표에 들어옵니다.`);
  } else {
    notes.push(`체크카드·현금 비중이 ${Math.round(checkShare * 100)}%로 관리 목표(30% 이상)를 넘었습니다.`);
  }

  if (verdict !== "양호" && creditShare > 0.7) {
    notes.push("신용카드 결제는 할부·리볼빙 없이 결제일에 전액 납부하는 것이 원칙입니다.");
  }

  return { total, checkShare, creditShare, limitUse, verdict, notes };
}

/* ─────────────────────────── 대출 상환 ─────────────────────────── */

export interface LoanInput {
  /** 대출 잔액(원) */
  principal: number;
  /** 연 이자율(%) */
  annualRate: number;
  /** 남은 상환 기간(개월) */
  months: number;
  /** 매달 추가 상환액(원). 0이면 추가 상환 없음 */
  extra: number;
}

export interface LoanResult {
  /** 원리금균등 월 상환액 */
  monthly: number;
  totalInterest: number;
  totalPayment: number;
  /** 추가 상환까지 반영한 실제 상환 개월 수 */
  monthsWithExtra: number;
  /** 추가 상환으로 아낀 이자 */
  savedInterest: number;
  /** 추가 상환으로 줄어든 개월 수 */
  savedMonths: number;
  /** 월 소득 대비 상환 부담률. 소득을 입력하지 않으면 null */
  ratio: number | null;
}

/** 원리금균등 방식의 월 상환액. 이자율 0이면 단순 분할. */
export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const rate = annualRate / 100 / 12;
  if (rate <= 0) return principal / months;
  return (principal * rate) / (1 - Math.pow(1 + rate, -months));
}

/** 추가 상환을 넣었을 때 실제로 몇 개월 만에 끝나는지, 총 이자가 얼마인지 계산한다. */
function simulate(principal: number, annualRate: number, monthly: number, extra: number) {
  const rate = annualRate / 100 / 12;
  let balance = principal;
  let interest = 0;
  let paidMonths = 0;
  const payment = monthly + extra;

  while (balance > 0 && paidMonths < 1_200) {
    const monthInterest = balance * rate;
    balance = balance + monthInterest - payment;
    interest += monthInterest;
    paidMonths += 1;
    if (balance <= 0) break;
    if (payment <= monthInterest) break; // 상환액이 이자보다 적어 원금이 줄지 않는 경우
  }

  return { months: paidMonths, interest };
}

export function calcLoan(input: LoanInput, monthlyIncome = 0): LoanResult {
  const principal = Math.max(0, Math.round(input.principal));
  const annualRate = Math.max(0, input.annualRate);
  const months = Math.max(1, Math.round(input.months));
  const extra = Math.max(0, Math.round(input.extra));

  const monthly = Math.round(monthlyPayment(principal, annualRate, months));
  const base = simulate(principal, annualRate, monthly, 0);
  const boosted = extra > 0 ? simulate(principal, annualRate, monthly, extra) : base;

  const totalInterest = Math.round(base.interest);
  const savedInterest = Math.max(0, Math.round(base.interest - boosted.interest));
  const savedMonths = Math.max(0, base.months - boosted.months);

  return {
    monthly,
    totalInterest,
    totalPayment: principal + totalInterest,
    monthsWithExtra: boosted.months,
    savedInterest,
    savedMonths,
    ratio: monthlyIncome > 0 ? monthly / monthlyIncome : null,
  };
}

/* ─────────────────────────── 새출발기금 자가진단 ─────────────────────────── */

export interface NewStartInput {
  /** 개인사업자 또는 법인소상공인인가 */
  isSmallBusiness: boolean;
  /** 2020년 4월 ~ 2025년 6월 사이에 사업을 영위했는가 */
  bizInPeriod: boolean;
  /** 신용회복위원회 채무조정·개인회생·파산을 이용 중인가 */
  usingOtherProgram: boolean;
  /** 소상공인 정책자금 융자 제외 업종(부동산 임대·매매, 전문직 등)인가 */
  excludedIndustry: boolean;
  /** 총 채무액(원) */
  totalDebt: number;
  /** 담보 채무(원) */
  securedDebt: number;
  /** 무담보·보증 채무(원) */
  unsecuredDebt: number;
  /** 최근 6개월 내 새로 생긴 채무 원금 비율(%) */
  newDebtShare: number;
  /** 가장 긴 연체 일수 */
  overdueDays: number;
}

export interface NewStartResult {
  track: "매입형" | "중개형" | "대상 아님";
  /** 신청 창구 */
  desk: string;
  reasons: string[];
  notes: string[];
}

/**
 * 소상공인·자영업자 새출발기금 자격을 공개된 요건으로만 판정한다.
 * 실제 채무조정 여부는 심사로 결정되므로 결과는 "가능성" 안내다.
 */
export function judgeNewStart(input: NewStartInput): NewStartResult {
  const reasons: string[] = [];
  const notes: string[] = [];
  let blocked = false;

  if (!input.isSmallBusiness) {
    blocked = true;
    reasons.push("개인사업자 또는 법인소상공인만 신청할 수 있습니다.");
  }
  if (!input.bizInPeriod) {
    blocked = true;
    reasons.push("2020년 4월 ~ 2025년 6월 사이에 사업을 영위한 이력이 필요합니다(폐업자 포함).");
  }
  if (input.usingOtherProgram) {
    blocked = true;
    reasons.push("신용회복위원회 채무조정·개인회생·파산을 이용 중이면 신청할 수 없습니다(취소 후 신청 가능).");
  }
  if (input.excludedIndustry) {
    blocked = true;
    reasons.push("부동산 임대·매매업, 법무·회계·세무 등 정책자금 융자 제외 업종은 대상이 아닙니다.");
  }
  if (input.totalDebt > 1_500_000_000) {
    blocked = true;
    reasons.push("총 채무액이 15억 원을 넘으면 대상이 아닙니다.");
  }
  if (input.securedDebt > 1_000_000_000) {
    blocked = true;
    reasons.push("담보 채무가 10억 원을 넘으면 대상이 아닙니다.");
  }
  if (input.unsecuredDebt > 500_000_000) {
    blocked = true;
    reasons.push("무담보 채무가 5억 원을 넘으면 대상이 아닙니다.");
  }
  if (input.newDebtShare >= 30) {
    blocked = true;
    reasons.push("최근 6개월 내 새로 생긴 채무가 총 채무의 30% 이상이면 대상이 아닙니다(기존 대출 대환은 제외).");
  }

  if (blocked) {
    notes.push("위 사유에 해당하지 않는다고 생각되면 새출발기금 상담센터(1660-1378)에서 나의 채무 내역으로 다시 확인해 보세요.");
    return { track: "대상 아님", desk: "새출발기금 상담센터 1660-1378", reasons, notes };
  }

  if (input.overdueDays >= 90) {
    notes.push("90일 이상 연체된 신용·보증 채무는 새출발기금이 채무를 매입한 뒤 원금 조정(순부채의 0~80%, 취약계층 최대 90%)을 심사합니다.");
    if (input.securedDebt > 0) {
      notes.push("부동산·동산 담보대출은 신용회복위원회 중개형으로 조정합니다(원금 감면 없음).");
    }
    return {
      track: "매입형",
      desk: "새출발기금.kr 온라인 신청 · 캠코 상담 창구",
      reasons: ["장기연체(90일 이상) 부실차주 요건에 해당합니다."],
      notes,
    };
  }

  notes.push("원금 감면은 없지만 금리 조정(연 3.9~4.7%)과 상환기간 연장(최장 10년), 추심 중단을 받을 수 있습니다.");
  return {
    track: "중개형",
    desk: "신용회복위원회 서민금융통합지원센터(1375) 방문 예약",
    reasons: ["연체가 90일 미만이거나, 폐업·휴업·세금 체납 등 부실우려차주 요건에 해당합니다."],
    notes,
  };
}

/* ─────────────────────────── 자가진단 체크리스트 ─────────────────────────── */

export interface CreditCheckItem {
  id: string;
  label: string;
  /** 체크했을 때 좋은 습관인가(true) / 체크했을 때 위험 신호인가(false) */
  positive: boolean;
  hint: string;
}

export const CREDIT_CHECK_ITEMS: CreditCheckItem[] = [
  {
    id: "telecom",
    label: "통신비를 6개월 이상 밀리지 않고 냈다",
    positive: true,
    hint: "통신비 납부 내역은 신용평가사에 제출할 수 있는 대표적인 비금융 정보입니다.",
  },
  {
    id: "health",
    label: "건강보험료를 6개월 이상 성실하게 냈다",
    positive: true,
    hint: "건강보험료 납부확인서는 NICE지키미·올크레딧에서 제출할 수 있습니다.",
  },
  {
    id: "pension",
    label: "국민연금 보험료를 6개월 이상 성실하게 냈다",
    positive: true,
    hint: "국민연금 가입내역확인서도 같은 곳에 제출할 수 있습니다.",
  },
  {
    id: "lookup",
    label: "내 신용점수를 최근 1년 안에 무료로 조회해 봤다",
    positive: true,
    hint: "본인 조회는 점수를 떨어뜨리지 않습니다. NICE지키미·올크레딧에서 무료입니다.",
  },
  {
    id: "fullpay",
    label: "카드 결제일에 결제대금을 전액 납부한다",
    positive: true,
    hint: "할부·리볼빙·현금서비스가 쌓이면 상환 능력 평가에 불리합니다.",
  },
  {
    id: "cashadvance",
    label: "현금서비스·카드론·리볼빙을 쓰고 있다",
    positive: false,
    hint: "고금리 단기 차입은 신용거래 형태에서 부정적으로 평가될 수 있습니다.",
  },
  {
    id: "overdue",
    label: "지금 연체 중인 대출이나 카드대금이 있다",
    positive: false,
    hint: "10만 원 이상 5영업일 이상 연체는 신용평가사에 기록됩니다.",
  },
  {
    id: "dsr",
    label: "매달 갚는 원리금이 월 소득의 40%를 넘는다",
    positive: false,
    hint: "상환 부담이 크면 추가 대출 심사에서 한도가 줄어듭니다.",
  },
];

export interface CreditCheckResult {
  score: number;
  good: number;
  warnings: number;
  headline: string;
  actions: string[];
}

/** 체크 결과로 지금 할 수 있는 일 3가지를 고른다. 점수는 "신용점수"가 아니라 습관 점수다. */
export function summarizeCreditCheck(checked: Record<string, boolean>): CreditCheckResult {
  let good = 0;
  let warnings = 0;
  const actions: string[] = [];

  for (const item of CREDIT_CHECK_ITEMS) {
    const on = checked[item.id] === true;
    if (!on) continue;
    if (item.positive) {
      good += 1;
    } else {
      warnings += 1;
      if (item.id === "overdue") {
        actions.push("연체 중인 채무부터 정리하세요. 10만 원 이상 5영업일 이상 연체는 기록이 남습니다.");
      }
      if (item.id === "cashadvance") {
        actions.push("현금서비스·리볼빙 잔액은 금리가 높은 순서대로 먼저 갚으세요.");
      }
      if (item.id === "dsr") {
        actions.push("월 상환액이 소득의 40%를 넘습니다. 아래 상환 시뮬레이터로 기간·금리 조정안을 확인해 보세요.");
      }
    }
  }

  if (!checked.telecom && !checked.health && !checked.pension) {
    actions.push("통신비·건강보험료·국민연금 중 하나라도 6개월 이상 납부했다면 신용평가사에 제출해 보세요.");
  }
  if (!checked.lookup) {
    actions.push("NICE지키미·올크레딧에서 내 신용점수를 무료로 먼저 확인하세요. 조회해도 점수는 떨어지지 않습니다.");
  }
  if (!checked.fullpay) {
    actions.push("카드 결제일 전에 잔액을 확인하고 전액 납부하는 습관부터 만드세요.");
  }
  if (actions.length < 3) {
    actions.push("3개월마다 신용점수를 확인하고, 새로 생긴 대출·카드가 있는지 점검하세요.");
  }

  const score = Math.max(0, Math.min(100, Math.round(((good - warnings * 1.5) / CREDIT_CHECK_ITEMS.length) * 100)));

  let headline = "지금 상태를 유지하면 충분합니다";
  if (warnings > 0) headline = "먼저 손봐야 할 항목이 있습니다";
  else if (good <= 2) headline = "작은 습관부터 하나씩 쌓아 보세요";

  return { score, good, warnings, headline, actions: actions.slice(0, 3) };
}

export const CREDIT_FACTS = {
  /** 비금융정보 가점 폭 — 공개된 공식 수치는 없고, 서민금융진흥원 컨설턴트가 제시한 범위 */
  pointRange: "3~40점(개인별 차이)",
  judgedAt: "2026-12-12",
} as const;
