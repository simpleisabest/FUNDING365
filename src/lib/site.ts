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

/**
 * 공유 카드(OG 이미지) — 2026-12-12 대표님 지시.
 * 카카오톡 미리보기에서 작은 글씨·빈 여백 없이 큰 한글 후크와 전용 그림이 보이도록
 * 1200×630 전용 이미지를 페이지별로 둔다(`scripts/generate-og.mjs`가 만든다).
 */
export const OG_IMAGES = {
  home: {
    url: "/og/fund-home.png",
    width: 1200,
    height: 630,
    alt: "지원금365 — 몰라서 못 받는 지원금 0원",
  },
  credit: {
    url: "/og/fund-credit.png",
    width: 1200,
    height: 630,
    alt: "신용점수, 어디서 막히나 — 무료 자가진단",
  },
  seniorCare: {
    url: "/og/fund-senior-care.png",
    width: 1200,
    height: 630,
    alt: "부모님 기초연금, 받을 수 있을까? — 2026년 월 최대 349,700원",
  },
} as const;

/** 공유 미리보기 제목·설명. 짧고 굵게 — 잘리지 않는 길이로 유지한다. */
export const OG_COPY = {
  home: {
    title: "몰라서 못 받는 지원금 0원",
    description: "내 자격에 맞는 지원사업, 회원가입 없이 3분이면 찾습니다.",
  },
} as const;
