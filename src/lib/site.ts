/**
 * 서비스 기본 정보. 법적 표기와 상담 연결은 한 곳에서만 정의한다.
 * 값이 바뀌면 푸터·약관·개인정보처리방침이 함께 바뀐다.
 */

export const siteConfig = {
  name: "지원금365",
  nameEn: "FUNDING365",
  title: "지원금365 — 숨은 환급금·지원금 [?][?][?]만 원 찾기",
  description:
    "숨은 환급금·지원금 [?][?][?]만 원! 내 자격에 딱 맞는 정부 지원금을 회원가입 없이 30초 만에 확인하고, 새 공고가 뜨면 웹 푸시로 받아보세요. 실제 금액은 공고와 자격에 따라 다릅니다.",
  url: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://fund.bizaito.com",
  /** 2026-12-20 대표님 지시(`[#132980]`·`[#132995]`) — 푸터 최하단 `[편지] support@도메인` 한 줄. */
  supportEmail: "support@fund.bizaito.com",
  company: {
    name: "비자이토(BIZAITO)",
    ceo: "유광호",
    businessNumber: "496-11-03655",
    mailOrderNumber: "제2026-서울강서-3402호",
    email: "support@fund.bizaito.com",
    phone: "0507-0179-3889",
    phoneHref: "tel:050701793889",
  },
  /** 알림·약관 문서의 시행일 */
  effectiveDate: "2026-12-05",
} as const;

export const legalFooter = `${siteConfig.company.name} · 대표 ${siteConfig.company.ceo} · 사업자등록번호 ${siteConfig.company.businessNumber} · 통신판매업 ${siteConfig.company.mailOrderNumber}`;
