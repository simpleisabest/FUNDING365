/**
 * 블로그 글의 타입과 공통 값.
 *
 * - 글은 MDX 대신 타입이 있는 객체로 둔다. 렌더러가 JSON-LD(Article·FAQPage)를
 *   같은 데이터에서 만들기 때문에, 구조와 메타데이터가 어긋날 일이 없다.
 * - 이미지는 모두 `public/blog/` 안의 자체 호스팅 파일이다(외부 CDN·추적 없음).
 *   사진 출처·라이선스는 `public/blog/CREDITS.md`에 적었다.
 * - 확인하지 않은 금액·마감일은 글에 쓰지 않는다. 제도 설명은 "공고문에서 확인"으로 안내한다.
 */

export interface BlogImage {
  src: string;
  alt: string;
  caption?: string;
  /** 원본 픽셀 크기 (모바일에서 비율이 흔들리지 않게) */
  width?: number;
  height?: number;
}

export interface BlogStep {
  title: string;
  body: string;
}

/** 본문 안 비교표 (2026-12-26). 모바일에서는 가로 스크롤 상자 안에서만 넘친다. */
export interface BlogTable {
  caption?: string;
  head: string[];
  rows: string[][];
}

export interface BlogSection {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: BlogStep[];
  table?: BlogTable;
  image?: BlogImage;
  callout?: { title: string; body: string };
}

/** 단계별 방법 안내표(HowTo 구조화 데이터) — 글 데이터에서 그대로 만든다. */
export interface BlogHowTo {
  name: string;
  description: string;
  steps: { name: string; text: string }[];
}

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  slug: string;
  /** 소속 디렉토리 (`/blog/{category}`) */
  category: string;
  title: string;
  /** 검색·SNS 설명 (150자 내외) */
  description: string;
  /** 목록 카드에서 쓰는 한 줄 요약 */
  excerpt: string;
  publishedAt: string;
  updatedAt: string;
  tags: string[];
  readingMinutes: number;
  cover: BlogImage;
  /** 첫 번째 이미지(9:16 포스터). 있으면 글 상단에 세로 포스터로 먼저 보여 주고 OG 이미지로 쓴다. */
  poster?: BlogImage;
  sections: BlogSection[];
  faq: BlogFaq[];
  /** 있으면 HowTo JSON-LD를 함께 낸다. */
  howto?: BlogHowTo;
  /** 글 끝에서 연결하는 자격 매칭 안내 문구 */
  cta?: { title: string; body: string; href: string; label: string };
}

/** 모든 글에 공통으로 넣는 정책 변동 안내 문구 */
export const POLICY_NOTICE =
  "정책 기준은 공고 시점과 개정에 따라 달라질 수 있으므로, 신청 전 반드시 주관기관의 공식 공고문과 안내를 확인하세요.";

export const PHOTO_CREDIT = {
  market: "사진: Visviva (퍼블릭 도메인), Wikimedia Commons",
  street: "사진: lumoplank (CC0), Wikimedia Commons",
  gov: "사진: Seoul Institute (CC BY 4.0), Wikimedia Commons",
  handshake: "사진: EU2016 SK (CC0), Wikimedia Commons",
  deskWork: "사진: Shixart1985 (CC BY 2.0), Wikimedia Commons",
  deskCoffee: "사진: Shixart1985 (CC BY 2.0), Wikimedia Commons",
} as const;
