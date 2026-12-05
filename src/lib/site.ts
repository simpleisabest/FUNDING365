/**
 * 서비스 기본 정보. 법적 표기와 상담 연결은 한 곳에서만 정의한다.
 * 값이 바뀌면 푸터·약관·개인정보처리방침이 함께 바뀐다.
 */

export const siteConfig = {
  name: "지원금365",
  nameEn: "FUNDING365",
  title: "지원금365 — 내가 받을 수 있는 지원금을 3분 안에",
  description:
    "회원가입 없이 지역·대상·분야로 지원금과 지원사업을 찾아보세요. 마감 임박 공고와 공식 원문 링크를 한 화면에서 확인합니다.",
  url: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://jiwon365.com",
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
