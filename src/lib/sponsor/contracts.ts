/**
 * 월간 스폰서 광고 슬롯 — 공통 타입·상수.
 *
 * 원칙
 * - 화면·API·마감 정산이 같은 규칙을 쓰도록 규칙은 이 폴더 한 곳에만 둔다.
 * - 이 파일은 순수하다. DB·환경변수·현재 시각을 읽지 않는다.
 * - 여기서 파는 것은 "경매 낙찰"이 아니라 B2B 광고 지면의 1개월 배정이다.
 *   그래서 업체명은 공개하지 않고 금액·순위만 공개하며, 계약은 관리자 검수·결제 후에 성립한다.
 */

/** 이 지면을 운영하는 서비스 이름. 알림 메일 제목에 쓴다. */
export const SITE_NAME = "지원금365";

/** 스폰서 문의·이의 접수 메일. */
export const SITE_CONTACT_EMAIL = "support@fund.bizaito.com";

/** 계약 기간. 이번 단계는 1개월 단위만 다룬다. */
export const SPONSOR_TERM_MONTHS = 1;

/** 한 번 올릴 때의 최소 인상 폭(원). */
export const BID_STEP_KRW = 10_000;

/** 입찰 금액 상한(원). 실수로 0을 많이 붙인 입력을 막는다. */
export const MAX_BID_KRW = 100_000_000;

/** 입찰 화면과 저장 레코드에 함께 남기는 약관(고지) 버전. */
export const TERMS_VERSION = "funding365-sponsor-terms-2026-12-05";

/** 입찰 마감일: 대상 월의 전월 20일 23:59:59 (Asia/Seoul). */
export const AUCTION_CLOSE_DAY = 20;

/** 결제 기한: 대상 월의 전월 25일 23:59:59 (Asia/Seoul). */
export const PAYMENT_DUE_DAY = 25;

/** 1위가 미결제로 이탈했을 때 차순위에게 주는 결제 기한(일). */
export const SUCCESSION_PAYMENT_DAYS = 3;

/** 금액·순위만 공개한다. 업체명은 게재가 확정된 광고에만 붙인다. */
export type SponsorBidStatus = "ACTIVE" | "SUPERSEDED" | "WITHDRAWN" | "WON" | "LOST" | "DISQUALIFIED";

export type SponsorScreeningResult = "PASS" | "REVIEW" | "BLOCK";

export type SponsorAwardStatus = "PENDING_PAYMENT" | "PAID" | "APPROVED" | "PUBLISHED" | "FORFEITED" | "REJECTED";

export type SponsorHouseAd = Readonly<{
  serviceName: string;
  label: string;
  title: string;
  body: string;
  href: string;
  /** 제휴·추천 링크면 화면에 함께 밝힌다. */
  affiliate: boolean;
}>;

export type SponsorSlot = Readonly<{
  id: string;
  site: string;
  name: string;
  placement: string;
  description: string;
  /** 월 최저 입찰가(원). 이 값보다 낮은 입찰은 순위에 들지 않는다. */
  reservePriceKrw: number;
  /** 광고주가 참고하는 월 예상 노출(회). 실제 집계가 아니라 안내용 추정치다. */
  estimatedMonthlyViews: number;
  /** 유효 입찰이 없을 때 자동으로 채우는 대표님 자체 서비스 배너. */
  houseAd: SponsorHouseAd;
  enabled: boolean;
}>;

export type SponsorBidInput = Readonly<{
  slotId: string;
  amountKrw: number;
  businessName: string;
  managerName: string;
  phone: string;
  email: string;
  landingUrl: string;
  industry: string;
  termsAccepted: boolean;
  /** 기존 입찰자가 금액을 올릴 때 쓰는 키. 처음이면 비운다. */
  bidderKey?: string;
}>;

export type SponsorScreening = Readonly<{
  result: SponsorScreeningResult;
  reason: string | null;
  matchedKeywords: readonly string[];
}>;

export type SponsorBid = Readonly<{
  id: string;
  slotId: string;
  site: string;
  /** 대상 월 "YYYY-MM". 2027-01 이면 2027년 1월 게재분이다. */
  month: string;
  amountKrw: number;
  businessName: string;
  managerName: string;
  phone: string;
  email: string;
  landingUrl: string;
  industry: string;
  screening: SponsorScreening;
  bidderKey: string;
  status: SponsorBidStatus;
  termsVersion: string;
  createdAt: string;
}>;

export type SponsorAward = Readonly<{
  id: string;
  slotId: string;
  month: string;
  bidId: string;
  /** 1위가 1, 차순위가 2. 승계할 때 이 값이 올라간다. */
  rank: number;
  status: SponsorAwardStatus;
  paymentDueAt: string;
  createdAt: string;
  updatedAt: string;
  note: string;
}>;

export type SponsorNotificationKind = "OUTBID" | "WIN" | "SUCCESSION" | "PAYMENT_DUE" | "PUBLISHED";

export type SponsorNotification = Readonly<{
  id: string;
  bidId: string;
  slotId: string;
  month: string;
  kind: SponsorNotificationKind;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
  sentAt: string | null;
  /** send: 메일 발송 성공, queued: 발송 수단이 없어 기록만 남김, failed: 발송 실패 */
  delivery: "send" | "queued" | "failed";
}>;
