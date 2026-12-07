/**
 * 서비스 기본 정보. 법적 표기와 상담 연결은 한 곳에서만 정의한다.
 * 값이 바뀌면 푸터·약관·개인정보처리방침이 함께 바뀐다.
 */

export const siteConfig = {
  name: "지원금365",
  nameEn: "FUNDING365",
  title: "지원금365 — 내 자격에 딱 맞는 지원금을 한눈에",
  description:
    "몰라서 못 받는 지원금 0원! 내 자격에 딱 맞는 보조금을 회원가입 없이 찾아보고, 새 공고가 뜨자마자 알림으로 받아보세요.",
  url: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://fund.bizaito.com",
  company: {
    name: "비자이토(BIZAITO)",
    ceo: "유광호",
    businessNumber: "496-11-03655",
    mailOrderNumber: "제2026-서울강서-3402호",
    email: "simpleisabest@gmail.com",
    phone: "010-8040-7997",
    phoneHref: "tel:+821080407997",
    kakaoChannel: "http://pf.kakao.com/_TxhpeX",
    kakaoChat: "http://pf.kakao.com/_TxhpeX/chat",
  },
  /** 알림·약관 문서의 시행일 */
  effectiveDate: "2026-12-05",
} as const;

export const legalFooter = `${siteConfig.company.name} · 대표 ${siteConfig.company.ceo} · 사업자등록번호 ${siteConfig.company.businessNumber} · 통신판매업 ${siteConfig.company.mailOrderNumber} · ${siteConfig.company.email}`;
