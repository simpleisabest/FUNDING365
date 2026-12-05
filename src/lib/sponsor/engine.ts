import {
  AUCTION_CLOSE_DAY,
  BID_STEP_KRW,
  MAX_BID_KRW,
  PAYMENT_DUE_DAY,
  SITE_CONTACT_EMAIL,
  SITE_NAME,
  SUCCESSION_PAYMENT_DAYS,
  TERMS_VERSION,
  type SponsorAward,
  type SponsorBid,
  type SponsorBidStatus,
  type SponsorHouseAd,
  type SponsorScreening,
  type SponsorSlot,
} from "./contracts";

/**
 * 월간 스폰서 입찰의 규칙 엔진(순수 함수).
 *
 * - DB·환경변수·네트워크를 읽지 않는다. 같은 입력이면 같은 답이 나온다.
 * - 시간은 모두 Asia/Seoul 기준이다. 한국은 서머타임이 없어 +09:00 고정 오프셋으로 계산한다.
 * - 마감·결제기한·승계·게재 판정이 이 파일에만 있어서 화면과 정산 작업이 서로 다른 규칙을 쓰지 않는다.
 */

const KST_OFFSET = "+09:00";
const DAY_MS = 86_400_000;

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function numbers(value: string, parts: number, label: string): number[] {
  const parsed = value.split("-").slice(0, parts).map(Number);
  if (parsed.length !== parts || parsed.some((entry) => !Number.isInteger(entry))) {
    throw new Error(`Invalid ${label}: ${value}`);
  }
  return parsed;
}

/** Date → 한국 시각의 연·월·일. */
export function kstParts(date: Date): { year: number; month: number; day: number } {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Seoul",
    year: "numeric",
  }).format(date);
  const [year, month, day] = numbers(formatted, 3, "date") as [number, number, number];
  return { year, month, day };
}

/** "YYYY-MM" 형식인지 확인한다. */
export function isMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Date → 한국 시각 기준 "YYYY-MM". */
export function monthOf(date: Date): string {
  const { year, month } = kstParts(date);
  return `${year}-${pad2(month)}`;
}

/** "YYYY-MM" + 개월 수. */
export function addMonths(month: string, delta: number): string {
  const [year, monthNumber] = numbers(month, 2, "month key") as [number, number];
  const zeroBased = year * 12 + (monthNumber - 1) + delta;
  const nextYear = Math.floor(zeroBased / 12);
  const nextMonth = (zeroBased % 12) + 1;
  return `${nextYear}-${pad2(nextMonth)}`;
}

/** "2027-01" → "2027년 1월". */
export function monthLabel(month: string): string {
  const [year, monthNumber] = numbers(month, 2, "month key") as [number, number];
  return `${year}년 ${monthNumber}월`;
}

function kstIso(year: number, monthNumber: number, day: number, hour: number, minute: number, second: number) {
  return `${year}-${pad2(monthNumber)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}:${pad2(second)}${KST_OFFSET}`;
}

export type AuctionRound = Readonly<{
  month: string;
  opensAt: string;
  closesAt: string;
  paymentDueAt: string;
  publishAt: string;
}>;

/**
 * 대상 월의 입찰 일정.
 * - 입찰 시작: 전월 1일 00:00
 * - 입찰 마감: 전월 20일 23:59:59
 * - 결제 기한: 전월 25일 23:59:59
 * - 게재 시작: 대상 월 1일 00:00 (관리자 검수를 통과한 경우)
 */
export function auctionRoundForMonth(month: string): AuctionRound {
  if (!isMonthKey(month)) throw new Error(`Invalid month key: ${month}`);
  const [year, monthNumber] = numbers(month, 2, "month key") as [number, number];
  const previousMonth = addMonths(month, -1);
  const [previousYear, previousMonthNumber] = numbers(previousMonth, 2, "month key") as [number, number];
  return {
    month,
    opensAt: kstIso(previousYear, previousMonthNumber, 1, 0, 0, 0),
    closesAt: kstIso(previousYear, previousMonthNumber, AUCTION_CLOSE_DAY, 23, 59, 59),
    paymentDueAt: kstIso(previousYear, previousMonthNumber, PAYMENT_DUE_DAY, 23, 59, 59),
    publishAt: kstIso(year, monthNumber, 1, 0, 0, 0),
  };
}

/**
 * 지금 화면에 보여 줄 회차.
 * - 이번 달 20일 이전이면 다음 달 게재분을 입찰받는다.
 * - 20일이 지나면 그 회차는 마감이고, 다음 회차(2개월 뒤 게재분)가 새로 열린다.
 *   새 회차는 전월 1일에 열리므로 그 전까지는 "시작 전" 상태다.
 */
export function currentRound(now: Date): AuctionRound {
  const thisMonth = monthOf(now);
  const candidate = auctionRoundForMonth(addMonths(thisMonth, 1));
  if (now.getTime() <= Date.parse(candidate.closesAt)) return candidate;
  return auctionRoundForMonth(addMonths(thisMonth, 2));
}

export type BidFieldError = Readonly<{ field: string; message: string }>;

const BLOCKED_KEYWORDS: ReadonlyArray<{ label: string; keywords: readonly string[] }> = [
  { label: "사행성·도박", keywords: ["카지노", "바카라", "토토", "사설토토", "스포츠토토", "홀덤", "경마", "도박", "복권방"] },
  { label: "불법 리딩·유사투자자문", keywords: ["리딩방", "주식리딩", "코인리딩", "선물리딩", "유사투자자문", "급등주", "작전주", "세력주", "선물옵션"] },
  { label: "성인·유흥", keywords: ["성인", "야동", "오피", "출장마사지", "조건만남", "룸싸롱", "유흥주점", "키스방"] },
  { label: "불법 상품", keywords: ["마약", "대마", "총기", "사제총", "복제판", "해킹 프로그램", "불법 프로그램"] },
  { label: "다단계·피라미드", keywords: ["다단계", "피라미드", "방문판매", "무한직급"] },
  { label: "보장형 수익 문구", keywords: ["원금보장", "원금 보장", "수익보장", "수익 보장", "100% 보장", "고수익 보장"] },
];

const REVIEW_KEYWORDS: ReadonlyArray<{ label: string; keywords: readonly string[] }> = [
  { label: "금융·투자", keywords: ["가상자산", "암호화폐", "코인", "투자", "펀드", "증권", "보험", "핀테크", "자산관리"] },
  { label: "대출·대부", keywords: ["대출", "대부", "채무", "신용대출", "담보대출"] },
  { label: "규제 업종", keywords: ["부동산", "의료", "병원", "성형", "다이어트", "건강기능식품", "화장품", "학원", "여행"] },
  { label: "성과 표현", keywords: ["부업", "수익화", "매출 보장", "1위 보장"] },
];

/**
 * 업종·상호·랜딩 주소에서 걸리는 말을 찾는다.
 * - BLOCK: 그 자체로 법적 위험이 큰 업종(사행성·불법 리딩·성인·다단계 등). 입찰을 받지 않는다.
 * - REVIEW: 합법이지만 표시광고 규제를 확인해야 하는 업종(금융·대출·의료 등). 관리자 검수에서 한 번 더 본다.
 */
export function screenAdvertiser(input: { industry: string; businessName: string; landingUrl: string }): SponsorScreening {
  const haystack = `${input.industry} ${input.businessName} ${input.landingUrl}`.toLowerCase();
  const blocked = BLOCKED_KEYWORDS.flatMap((rule) => rule.keywords.filter((keyword) => haystack.includes(keyword.toLowerCase())).map((keyword) => ({ label: rule.label, keyword })));
  if (blocked.length > 0) {
    const labels = [...new Set(blocked.map((item) => item.label))].join(", ");
    return {
      result: "BLOCK",
      reason: `${labels} 업종은 이 지면에 게재할 수 없습니다.`,
      matchedKeywords: blocked.map((item) => item.keyword),
    };
  }
  const review = REVIEW_KEYWORDS.flatMap((rule) => rule.keywords.filter((keyword) => haystack.includes(keyword.toLowerCase())).map((keyword) => ({ label: rule.label, keyword })));
  if (review.length > 0) {
    const labels = [...new Set(review.map((item) => item.label))].join(", ");
    return {
      result: "REVIEW",
      reason: `${labels} 업종은 표시광고 기준 확인을 위해 관리자 검수를 거칩니다.`,
      matchedKeywords: review.map((item) => item.keyword),
    };
  }
  return { result: "PASS", reason: null, matchedKeywords: [] };
}

export type NormalizedBidInput = Readonly<{
  slotId: string;
  amountKrw: number;
  businessName: string;
  managerName: string;
  phone: string;
  email: string;
  landingUrl: string;
  industry: string;
  screening: SponsorScreening;
}>;

export type BidValidation =
  | { ok: true; value: NormalizedBidInput }
  | { ok: false; errors: readonly BidFieldError[] };

function textLength(value: string) {
  return [...value].length;
}

function normalizeUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase();
    if (!host.includes(".")) return null;
    if (host === "localhost" || host.endsWith(".local") || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * 입찰서 검사. 금액 규칙은 그 회차의 최저 입찰가와 현재 1위 금액으로 정해진다.
 * 화면 검사와 서버 검사가 같은 함수를 쓰기 때문에 우회 입력도 같은 기준으로 막힌다.
 */
export function validateBidInput(
  raw: {
    amountKrw?: unknown;
    businessName?: unknown;
    managerName?: unknown;
    phone?: unknown;
    email?: unknown;
    landingUrl?: unknown;
    industry?: unknown;
    termsAccepted?: unknown;
  },
  context: { slot: SponsorSlot; minimumBidKrw: number },
): BidValidation {
  const errors: BidFieldError[] = [];
  const amountKrw = typeof raw.amountKrw === "number" ? raw.amountKrw : Number.NaN;
  const businessName = typeof raw.businessName === "string" ? raw.businessName.trim() : "";
  const managerName = typeof raw.managerName === "string" ? raw.managerName.trim() : "";
  const phoneRaw = typeof raw.phone === "string" ? raw.phone.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  const landingUrlRaw = typeof raw.landingUrl === "string" ? raw.landingUrl.trim() : "";
  const industry = typeof raw.industry === "string" ? raw.industry.trim() : "";

  if (!Number.isInteger(amountKrw)) errors.push({ field: "amountKrw", message: "입찰 금액을 숫자로 입력해 주세요." });
  else if (amountKrw < context.minimumBidKrw) errors.push({ field: "amountKrw", message: `최소 ${context.minimumBidKrw.toLocaleString("ko-KR")}원 이상이어야 합니다.` });
  else if (amountKrw > MAX_BID_KRW) errors.push({ field: "amountKrw", message: "입찰 금액이 너무 큽니다. 운영자에게 문의해 주세요." });
  else if (amountKrw % 1_000 !== 0) errors.push({ field: "amountKrw", message: "입찰 금액은 1,000원 단위로 입력해 주세요." });

  if (textLength(businessName) < 2 || textLength(businessName) > 60) errors.push({ field: "businessName", message: "사업자명(상호)을 2~60자로 입력해 주세요." });
  if (textLength(managerName) < 2 || textLength(managerName) > 30) errors.push({ field: "managerName", message: "담당자 이름을 2~30자로 입력해 주세요." });

  const phoneDigits = phoneRaw.replace(/[^0-9]/g, "");
  if (phoneDigits.length < 9 || phoneDigits.length > 15) errors.push({ field: "phone", message: "연락처를 숫자로 정확히 입력해 주세요." });

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) errors.push({ field: "email", message: "알림을 받을 이메일 주소를 확인해 주세요." });

  const landingUrl = normalizeUrl(landingUrlRaw);
  if (!landingUrl) errors.push({ field: "landingUrl", message: "공개된 https 주소(랜딩 페이지)를 입력해 주세요." });

  if (textLength(industry) < 2 || textLength(industry) > 40) errors.push({ field: "industry", message: "업종을 2~40자로 입력해 주세요." });

  if (raw.termsAccepted !== true) errors.push({ field: "termsAccepted", message: "입찰 약관과 광고 고지에 동의해 주세요." });

  if (errors.length > 0) return { ok: false, errors };

  const screening = screenAdvertiser({ businessName, industry, landingUrl: landingUrl as string });
  if (screening.result === "BLOCK") {
    return { ok: false, errors: [{ field: "industry", message: screening.reason ?? "게재할 수 없는 업종입니다." }] };
  }

  return {
    ok: true,
    value: {
      slotId: context.slot.id,
      amountKrw,
      businessName,
      managerName,
      phone: phoneRaw,
      email,
      landingUrl: landingUrl as string,
      industry,
      screening,
    },
  };
}

export type RankedBid = Readonly<{ bid: SponsorBid; rank: number }>;

function isRankable(bid: SponsorBid, reservePriceKrw: number) {
  return (bid.status === "ACTIVE" || bid.status === "WON") && bid.screening.result !== "BLOCK" && bid.amountKrw >= reservePriceKrw;
}

/**
 * 순위 계산.
 * - 같은 입찰자의 이전 입찰은 가장 높은 금액 하나만 남긴다(금액을 올리면 자동으로 갈음된다).
 * - 금액이 같으면 먼저 넣은 입찰이 앞선다. 이 규칙은 약관에도 적어 둔다.
 */
export function rankBids(bids: readonly SponsorBid[], reservePriceKrw: number): RankedBid[] {
  const best = new Map<string, SponsorBid>();
  for (const bid of bids) {
    if (!isRankable(bid, reservePriceKrw)) continue;
    const current = best.get(bid.bidderKey);
    if (!current) {
      best.set(bid.bidderKey, bid);
      continue;
    }
    if (bid.amountKrw > current.amountKrw) best.set(bid.bidderKey, bid);
    else if (bid.amountKrw === current.amountKrw && Date.parse(bid.createdAt) < Date.parse(current.createdAt)) best.set(bid.bidderKey, bid);
    else if (bid.amountKrw === current.amountKrw && Date.parse(bid.createdAt) === Date.parse(current.createdAt) && bid.id < current.id) best.set(bid.bidderKey, bid);
  }
  return [...best.values()]
    .sort((left, right) => right.amountKrw - left.amountKrw || Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id.localeCompare(right.id))
    .map((bid, index) => ({ bid, rank: index + 1 }));
}

/** 지금 넣을 수 있는 가장 낮은 금액. 1위가 있으면 1위 + 인상 폭, 없으면 최저 입찰가. */
export function minimumBidKrw(reservePriceKrw: number, ranked: readonly RankedBid[]): number {
  const leader = ranked[0];
  if (!leader) return reservePriceKrw;
  return leader.bid.amountKrw + BID_STEP_KRW;
}

export type SponsorPhase = "UPCOMING" | "OPEN" | "AWAITING_PAYMENT" | "PUBLISHED" | "HOUSE";

export type SponsorBoard = Readonly<{
  slotId: string;
  month: string;
  phase: SponsorPhase;
  opensAt: string;
  closesAt: string;
  paymentDueAt: string;
  publishAt: string;
  reservePriceKrw: number;
  highestBidKrw: number | null;
  minimumBidKrw: number;
  bidderCount: number;
  bidCount: number;
  awardStatus: SponsorAward["status"] | null;
  publishedSponsor: { businessName: string; landingUrl: string; industry: string } | null;
  houseAd: SponsorHouseAd;
}>;

/**
 * 화면에 보여 줄 공개 현황. 업체명은 게재가 확정된 광고에만 붙는다.
 * 다른 입찰자의 상호·연락처는 어떤 경우에도 내보내지 않는다.
 */
export function buildBoard(input: {
  slot: SponsorSlot;
  round: AuctionRound;
  bids: readonly SponsorBid[];
  award: SponsorAward | null;
  now: Date;
}): SponsorBoard {
  const { slot, round, bids, award } = input;
  const nowMs = input.now.getTime();
  const roundBids = bids.filter((bid) => bid.slotId === slot.id && bid.month === round.month);
  const ranked = rankBids(roundBids, slot.reservePriceKrw);

  let phase: SponsorPhase = "OPEN";
  if (nowMs < Date.parse(round.opensAt)) phase = "UPCOMING";
  else if (nowMs > Date.parse(round.closesAt)) phase = "AWAITING_PAYMENT";
  else phase = "OPEN";

  const awardActive = Boolean(award && award.status !== "FORFEITED" && award.status !== "REJECTED");
  if (award?.status === "PUBLISHED") phase = "PUBLISHED";
  else if (awardActive && nowMs > Date.parse(round.closesAt)) phase = "AWAITING_PAYMENT";
  else if (nowMs > Date.parse(round.closesAt) && ranked.length === 0) phase = "HOUSE";

  const publishedBid = award?.status === "PUBLISHED" ? roundBids.find((bid) => bid.id === award.bidId) ?? null : null;

  return {
    slotId: slot.id,
    month: round.month,
    phase,
    opensAt: round.opensAt,
    closesAt: round.closesAt,
    paymentDueAt: round.paymentDueAt,
    publishAt: round.publishAt,
    reservePriceKrw: slot.reservePriceKrw,
    highestBidKrw: ranked[0]?.bid.amountKrw ?? null,
    minimumBidKrw: minimumBidKrw(slot.reservePriceKrw, ranked),
    bidderCount: ranked.length,
    bidCount: roundBids.filter((bid) => bid.status === "ACTIVE" || bid.status === "WON").length,
    awardStatus: award?.status ?? null,
    publishedSponsor: publishedBid
      ? { businessName: publishedBid.businessName, landingUrl: publishedBid.landingUrl, industry: publishedBid.industry }
      : null,
    houseAd: slot.houseAd,
  };
}

export type MyBidView = Readonly<{
  hasBid: boolean;
  amountKrw: number | null;
  rank: number | null;
  outbid: boolean;
  minimumBidKrw: number;
}>;

/** 내 입찰의 현재 위치. 입찰자 키는 브라우저에만 있고 서버는 그 키로만 찾는다. */
export function myBidView(input: { bids: readonly SponsorBid[]; round: AuctionRound; slot: SponsorSlot; bidderKey: string | null }): MyBidView {
  const { bids, round, slot, bidderKey } = input;
  const ranked = rankBids(bids.filter((bid) => bid.slotId === slot.id && bid.month === round.month), slot.reservePriceKrw);
  const mine = bidderKey ? ranked.find((entry) => entry.bid.bidderKey === bidderKey) : undefined;
  return {
    hasBid: Boolean(mine),
    amountKrw: mine?.bid.amountKrw ?? null,
    rank: mine?.rank ?? null,
    outbid: Boolean(mine && mine.rank > 1),
    minimumBidKrw: minimumBidKrw(slot.reservePriceKrw, ranked),
  };
}

export type AuctionNoticeDraft = Readonly<{
  kind: "WIN" | "SUCCESSION" | "PAYMENT_DUE" | "PUBLISHED";
  bidId: string;
  to: string;
  subject: string;
  body: string;
}>;

export type Settlement = Readonly<{
  phase: SponsorPhase;
  award: SponsorAward | null;
  awardChanged: boolean;
  bidStatusChanges: readonly { bidId: string; status: SponsorBidStatus }[];
  notices: readonly AuctionNoticeDraft[];
}>;

function awardId(slotId: string, month: string, rank: number) {
  return `${slotId}:${month}:${rank}`;
}

function winnerNotice(bid: SponsorBid, slot: SponsorSlot, round: AuctionRound, rank: number, paymentDueAt: string): AuctionNoticeDraft {
  return {
    kind: rank === 1 ? "WIN" : "SUCCESSION",
    bidId: bid.id,
    to: bid.email,
    subject: rank === 1 ? `[${SITE_NAME}] ${monthLabel(round.month)} ${slot.name} 1위 입찰입니다` : `[${SITE_NAME}] ${monthLabel(round.month)} ${slot.name} 차순위 승계 안내`,
    body: [
      `${bid.managerName} 님, ${monthLabel(round.month)} ${slot.name} 입찰에서 ${rank}위로 확정되었습니다.`,
      `입찰 금액: ${bid.amountKrw.toLocaleString("ko-KR")}원 (부가세 별도)`,
      `결제 기한: ${paymentDueAt}`,
      "기한 안에 결제가 확인되지 않으면 다음 순위 광고주에게 자리가 넘어갑니다.",
      `결제 링크는 운영자가 확인 후 보내 드립니다. 문의: ${SITE_CONTACT_EMAIL}`,
    ].join("\n"),
  };
}

/**
 * 마감·미결제·게재 판정을 한 번에 계산한다.
 * 정산 작업은 이 결과를 저장하기만 하면 되고, 같은 시각에 두 번 돌아도 같은 답이 나온다(멱등).
 */
export function settleAuction(input: {
  slot: SponsorSlot;
  round: AuctionRound;
  bids: readonly SponsorBid[];
  award: SponsorAward | null;
  now: Date;
}): Settlement {
  const { slot, round } = input;
  const nowMs = input.now.getTime();
  const roundBids = input.bids.filter((bid) => bid.slotId === slot.id && bid.month === round.month);
  const ranked = rankBids(roundBids, slot.reservePriceKrw);
  const noChange: Settlement = { phase: "OPEN", award: input.award, awardChanged: false, bidStatusChanges: [], notices: [] };

  if (nowMs <= Date.parse(round.closesAt)) return noChange;

  const award = input.award;
  const needsFirstAward = !award;
  const needsSuccession = Boolean(award && (award.status === "FORFEITED" || award.status === "REJECTED"));

  // 1) 아직 수상 기록이 없거나, 앞 순위가 이탈(미결제·검수 거절)했다 → 다음 순위로 수상 기록을 만든다.
  if (needsFirstAward || needsSuccession) {
    const awardedBid = award ? roundBids.find((bid) => bid.id === award.bidId) ?? null : null;
    const excluded = new Set<string>(award ? [award.bidId] : []);
    const successor = ranked.find(
      (entry) => !excluded.has(entry.bid.id) && (awardedBid ? entry.bid.amountKrw < awardedBid.amountKrw : true),
    );
    const changes: { bidId: string; status: SponsorBidStatus }[] = [];
    if (awardedBid && awardedBid.status !== "LOST") changes.push({ bidId: awardedBid.id, status: "LOST" });

    if (!successor) {
      return {
        phase: "HOUSE",
        award: award
          ? { ...award, status: award.status === "REJECTED" ? "REJECTED" : "FORFEITED", updatedAt: input.now.toISOString(), note: award.note || "차순위 없음 · 자체 광고 노출" }
          : null,
        awardChanged: needsSuccession,
        bidStatusChanges: changes,
        notices: [],
      };
    }

    const rank = award ? award.rank + 1 : 1;
    const paymentDueAt = award
      ? new Date(
          Math.max(
            Math.min(nowMs + SUCCESSION_PAYMENT_DAYS * DAY_MS, Date.parse(round.publishAt) - DAY_MS),
            nowMs + DAY_MS,
          ),
        ).toISOString()
      : round.paymentDueAt;
    const nextAward: SponsorAward = {
      id: awardId(slot.id, round.month, rank),
      slotId: slot.id,
      month: round.month,
      bidId: successor.bid.id,
      rank,
      status: "PENDING_PAYMENT",
      paymentDueAt,
      createdAt: input.now.toISOString(),
      updatedAt: input.now.toISOString(),
      note: award ? `${award.rank}순위 이탈로 차순위 승계` : "",
    };
    return {
      phase: "AWAITING_PAYMENT",
      award: nextAward,
      awardChanged: true,
      bidStatusChanges: changes,
      notices: [winnerNotice(successor.bid, slot, round, rank, paymentDueAt)],
    };
  }

  // 2) 결제 기한이 지났다 → 이탈 처리한다(다음 실행 때 1)에서 차순위가 자동으로 올라온다).
  if (award.status === "PENDING_PAYMENT" && nowMs > Date.parse(award.paymentDueAt)) {
    return {
      phase: "AWAITING_PAYMENT",
      award: { ...award, status: "FORFEITED", updatedAt: input.now.toISOString(), note: "결제 기한 경과" },
      awardChanged: true,
      bidStatusChanges: [],
      notices: [],
    };
  }

  // 3) 결제·검수가 끝났고 게재일이 지났다 → 게재 확정.
  if ((award.status === "PAID" || award.status === "APPROVED") && nowMs >= Date.parse(round.publishAt)) {
    const winner = roundBids.find((bid) => bid.id === award.bidId);
    return {
      phase: "PUBLISHED",
      award: { ...award, status: "PUBLISHED", updatedAt: input.now.toISOString() },
      awardChanged: true,
      bidStatusChanges: winner && winner.status !== "WON" ? [{ bidId: winner.id, status: "WON" }] : [],
      notices: [],
    };
  }

  // 4) 결제 대기 중이거나 검수 중이다.
  return { ...noChange, phase: "AWAITING_PAYMENT", award };
}

export function phaseLabel(phase: SponsorPhase): string {
  switch (phase) {
    case "UPCOMING":
      return "입찰 시작 전";
    case "OPEN":
      return "입찰 진행 중";
    case "AWAITING_PAYMENT":
      return "마감 · 결제·검수 진행";
    case "PUBLISHED":
      return "게재 중";
    case "HOUSE":
      return "자체 광고 노출";
  }
}

/** 남은 시간을 "3일 04:12:09" 형태로. 끝났으면 "마감". */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return "마감";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return days > 0 ? `${days}일 ${clock}` : clock;
}

export function formatKrw(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

/** 한국 시각 "2026년 12월 20일 (일) 23:59". */
export function formatKstDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "long",
    timeZone: "Asia/Seoul",
    weekday: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export { TERMS_VERSION };
