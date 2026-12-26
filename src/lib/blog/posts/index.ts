/**
 * 블로그 글 데이터.
 *
 * - 글은 MDX 대신 타입이 있는 객체로 둔다. 렌더러가 JSON-LD(Article·FAQPage)를
 *   같은 데이터에서 만들기 때문에, 구조와 메타데이터가 어긋날 일이 없다.
 * - 이미지는 모두 `public/blog/` 안의 자체 호스팅 파일이다(외부 CDN·추적 없음).
 *   사진 출처·라이선스는 `public/blog/CREDITS.md`에 적었다.
 * - 확인하지 않은 금액·마감일은 글에 쓰지 않는다. 제도 설명은 "공고문에서 확인"으로 안내한다.
 */

import type { BlogPost } from "./types";
import { PHOTO_CREDIT, POLICY_NOTICE } from "./types";
import { TAX_POSTS } from "./tax";
import { FINANCE_POSTS } from "./finance";
import { INSURANCE_POSTS } from "./insurance";
import { PENSION_POSTS } from "./pension";
import { DAILY_1210_POSTS } from "./daily-1210";
import { DAILY_1212_POSTS } from "./daily-1212";
import { DAILY_1213_POSTS } from "./daily-1213";
import { LIFE_FAMILY_POSTS } from "./life-family";
import { DAILY_1214_POSTS } from "./daily-1214";
import { DAILY_1218_POSTS } from "./daily-1218";
import { DAILY_1219_POSTS } from "./daily-1219";
import { DAILY_1220_POSTS } from "./daily-1220";
import { DAILY_1221_POSTS } from "./daily-1221";
import { DAILY_1226_POSTS } from "./daily-1226";
import { DAILY_1226_EQUITY_POSTS } from "./daily-1226-equity";
import { DAILY_1227_POSTS } from "./daily-1227";
import { UPGRADE_SECTIONS } from "./upgrade-2026-12";
import { DAILY_1215_POSTS } from "./daily-1215";
import { DAILY_1216_POSTS } from "./daily-1216";
import { DAILY_1217_POSTS } from "./daily-1217";
import { applyPostSectionUpgradeP2 } from "./upgrade-2026-12-p2";
import { applyPostSectionUpgradeP3 } from "./upgrade-2026-12-p3";
import { applyPostSectionUpgradeP4 } from "./upgrade-2026-12-p4";
import { applyPostSectionUpgradeP5 } from "./upgrade-2026-12-18-p5";
import { applyPostSectionUpgradeP6 } from "./upgrade-2026-12-19-p6";

export type { BlogFaq, BlogImage, BlogPost, BlogSection, BlogStep } from "./types";
export { POLICY_NOTICE } from "./types";

export const BLOG_FAMILY = [
  {
    name: "CHALLENZIA",
    tagline: "눈썰미·기억력·계산력, 하루 3분 두뇌 게임",
    href: "https://play.bizaito.com",
    logo: "/blog/family/challenzia-mark.png",
    logoWidth: 512,
    logoHeight: 512,
    screenshot: "/blog/family/challenzia-screen.jpg",
    screenshotAlt: "CHALLENZIA 실제 화면 — 눈썰미 보드와 오늘의 10분 루틴",
  },
  {
    name: "BIZAITO",
    tagline: "SaaS 스토어 · 뉴스 매거진 · 아카데미",
    href: "https://bizaito.com",
    logo: "/blog/family/bizaito-logo-web.png",
    logoWidth: 800,
    logoHeight: 295,
    screenshot: "/blog/family/bizaito-screen.jpg",
    screenshotAlt: "BIZAITO 실제 화면 — AI 전문 채널과 SaaS 스토어",
  },
] as const;

export const CREDITS_PATH = "/blog/credits";

const BASE_POSTS: BlogPost[] = [
  ...DAILY_1210_POSTS,
  ...DAILY_1212_POSTS,
  ...DAILY_1213_POSTS,
  ...LIFE_FAMILY_POSTS,
  ...DAILY_1214_POSTS,
  ...DAILY_1218_POSTS,
  ...DAILY_1219_POSTS,
  ...DAILY_1220_POSTS,
  ...DAILY_1221_POSTS,
  ...DAILY_1226_POSTS,
  ...DAILY_1226_EQUITY_POSTS,
  ...DAILY_1227_POSTS,
  ...DAILY_1215_POSTS,
  ...DAILY_1216_POSTS,
  ...DAILY_1217_POSTS,
  {
    slug: "small-business-funding-checklist",
    category: "subsidy",
    title: "소상공인 지원금, 신청 전에 이것부터 확인하세요 — 체크리스트 7",
    description:
      "소상공인 지원사업 공고를 보고 바로 신청하기 전에 확인해야 할 7가지를 정리했습니다. 마감일, 지원 제외 업종, 매출·고용 증빙, 대표자 자격까지 순서대로 확인하세요.",
    excerpt: "공고를 찾았다고 바로 신청하면 대부분 서류에서 걸립니다. 순서대로 확인하세요.",
    publishedAt: "2026-12-01T09:00:00+09:00",
    updatedAt: "2026-12-08T07:30:00+09:00",
    tags: ["소상공인지원금", "정책자금", "지원사업공고", "신청서류", "자격요건", "지원금365"],
    readingMinutes: 6,
    cover: {
      src: "/blog/photos/market.jpg",
      alt: "전통시장 골목의 상점들",
      caption: PHOTO_CREDIT.market,
    },
    sections: [
      {
        paragraphs: [
          "지원사업 공고는 생각보다 자주 올라옵니다. 문제는 공고를 못 보는 것이 아니라, 봐도 '내가 받을 수 있는지'를 몰라 지나치는 경우가 많다는 점입니다. 그래서 신청 전에 확인해야 할 순서를 7가지로 정리했습니다.",
          "아래 순서대로 확인하면, 준비할 가치가 있는 공고인지 10분 안에 판단할 수 있습니다.",
        ],
      },
      {
        heading: "1. 마감일보다 '접수 시작일'을 먼저 본다",
        paragraphs: [
          "공고문에는 접수 시작일과 마감일이 함께 적혀 있습니다. 마감일만 보면 이미 접수가 끝난 공고를 붙잡고 준비하는 일이 생깁니다. 접수 기간이 짧은 사업은 5일 안에 끝나는 경우도 있습니다.",
          "마감일은 대부분 '접수 마감일 18시'입니다. 마감 당일에는 접수 사이트가 느려지거나 오류가 나기도 하니, 최소 하루 전에 제출하는 계획을 세우세요.",
        ],
        image: {
          src: "/blog/charts/deadline-timeline.svg",
          width: 900,
          height: 1260,
          alt: "D-30부터 D-DAY까지 마감 관리 타임라인 도표",
          caption: "마감 관리는 D-14에 서류 발급을 끝내는 것이 핵심입니다.",
        },
      },
      {
        heading: "2. 내 업종이 '지원 제외 업종'인지 확인한다",
        paragraphs: [
          "소상공인 지원사업 상당수는 유흥·사행성 업종, 부동산 임대업, 금융업 등을 지원 대상에서 제외합니다. 업종 제한은 공고문 안의 표로만 적혀 있는 경우가 많아, 요약만 보고는 알 수 없습니다.",
          "사업자등록증의 업태·종목과 공고문의 업종 코드(한국표준산업분류)를 대조해 보세요. 애매하면 공고에 적힌 문의처에 전화해 확인하는 것이 가장 빠릅니다.",
        ],
      },
      {
        heading: "3. 매출·고용 기준은 '내 기억'이 아니라 증빙으로 판단된다",
        paragraphs: [
          "‘연매출 5억 이하’ 같은 조건은 신고된 매출을 기준으로 판정합니다. 부가세 과세표준증명, 사업장 현황 증명 같은 서류로 확인하니, 기준선 근처에 있다면 미리 증명서를 떼어 보세요.",
          "상시근로자 수 조건도 4대보험 가입내역으로 확인합니다. 알바생이 있는데 4대보험에 들어가 있지 않다면, 공고 조건과 실제 증빙이 달라질 수 있습니다.",
        ],
        image: {
          src: "/blog/charts/document-checklist.svg",
          width: 900,
          height: 1180,
          alt: "사업자등록증, 매출 증빙, 4대보험 가입내역 등 기본 서류 체크리스트 도표",
          caption: "기본 서류는 대부분 공통입니다. 발급에 1~3일 걸립니다.",
        },
      },
      {
        heading: "4. 대표자 개인 자격도 함께 본다",
        paragraphs: [
          "사업체가 조건을 채워도 대표자 개인에게 조건이 붙는 경우가 있습니다. 대표자의 연령, 거주 지역, 다른 사업체 중복 보유 여부, 신용 상태 등이 그렇습니다.",
          "‘중복 지원 불가’ 조건도 흔합니다. 같은 비용을 이미 다른 사업에서 지원받았다면 선정이 취소될 수 있으니, 최근 1~2년 지원 이력을 정리해 두세요.",
        ],
      },
      {
        heading: "5. 신청 사이트 계정을 미리 만들어 둔다",
        paragraphs: [
          "접수는 기관별 온라인 시스템에서 합니다. 처음 쓰는 시스템이면 회원가입, 본인인증, 사업자 인증에 시간이 걸립니다. 마감일에 처음 가입하면 그 자체로 시간이 부족해집니다.",
          "공고문에 안내된 신청 사이트에 미리 로그인해 보고, 필요한 인증서나 앱이 있는지 확인하세요.",
        ],
        image: {
          src: "/blog/photos/desk-work.jpg",
          alt: "노트북과 서류를 놓고 지원사업을 검토하는 모습",
          caption: PHOTO_CREDIT.deskWork,
        },
      },
      {
        heading: "6. 사업계획서는 '평가표' 순서대로 쓴다",
        paragraphs: [
          "사업계획서는 읽는 사람이 아니라 채점하는 사람이 봅니다. 공고문 뒤쪽에 붙어 있는 평가항목·배점표를 먼저 읽고, 그 순서대로 목차를 만드세요.",
          "분량 제한과 서식은 반드시 공고문이 제공한 파일을 그대로 씁니다. 임의로 만든 서식은 접수 단계에서 반려되는 경우가 있습니다.",
        ],
        bullets: [
          "평가항목 → 목차 → 근거 자료 순서로 구성",
          "숫자는 증빙과 일치하게 (매출, 고용, 거래처 수)",
          "계획은 1년 단위로 쪼개고, 확인 가능한 지표로 쓴다",
        ],
      },
      {
        heading: "7. 접수 후 증빙 원본과 접수번호를 보관한다",
        paragraphs: [
          "접수가 끝났다고 일이 끝난 것은 아닙니다. 보완 요청, 현장 확인, 협약 체결, 정산 단계에서 같은 서류를 다시 요구합니다. 접수번호와 제출 파일을 한 폴더에 모아 두면 이후가 훨씬 편합니다.",
        ],
        callout: {
          title: "지원금은 '받는 순간'보다 '쓰고 정산하는 과정'이 더 중요합니다",
          body: "선정 후에는 집행 계획, 증빙 보관, 결과 보고 의무가 따라옵니다. 정산 요건을 미리 읽어 두면 나중에 지원금을 반납하는 일을 피할 수 있습니다.",
        },
      },
    ],
    faq: [
      {
        question: "공고를 어디서 찾아야 하나요?",
        answer:
          "기업마당(중소벤처기업부)과 K-Startup에 대부분의 지원사업 공고가 올라옵니다. 지원금365는 기업마당의 공개 공고를 하루 한 번 정리해 마감이 가까운 순서로 보여 주고, 원문 링크를 함께 표시합니다.",
      },
      {
        question: "지원 대상이 아닌데 신청하면 불이익이 있나요?",
        answer:
          "대부분은 접수 단계에서 반려되지만, 선정 후 자격이 확인되지 않으면 협약이 해지되거나 지원금을 반환해야 할 수 있습니다. 신청 전에 지원 제외 대상과 중복 지원 조건을 확인하는 것이 안전합니다.",
      },
      {
        question: "회원가입 없이 내 조건에 맞는 공고만 볼 수 있나요?",
        answer:
          "지원금365의 자격 매칭 레이더에서 지역·창업연차·매출·고용 조건을 고르면 바로 필터링됩니다. 입력한 조건은 서버로 보내지 않고 브라우저에만 저장하며, 동의하지 않으면 저장하지 않습니다.",
      },
    ],
    cta: {
      title: "내 조건으로 바로 확인해 보세요",
      body: "지역·업력·매출·고용을 고르면 지금 신청 가능한 공고를 점수순으로 보여 드립니다.",
      href: "/match",
      label: "자격 매칭 레이더 열기",
    },
  },
  {
    slug: "preliminary-startup-package-guide",
    category: "startup",
    title: "예비창업패키지, 처음 준비하는 사람을 위한 순서",
    description:
      "예비창업패키지류 사업화 지원사업을 처음 준비할 때 필요한 순서를 정리했습니다. 공고 읽기, 자격 확인, 사업계획서 구조, 발표 평가 준비까지.",
    excerpt: "아이디어보다 먼저 준비할 것이 있습니다. 평가표를 읽는 것부터 시작하세요.",
    publishedAt: "2026-12-03T10:00:00+09:00",
    updatedAt: "2026-12-08T07:30:00+09:00",
    tags: ["예비창업패키지", "창업지원사업", "사업계획서", "예비창업자", "정부지원금", "지원금365"],
    readingMinutes: 7,
    cover: {
      src: "/blog/photos/desk-coffee.jpg",
      alt: "노트북과 커피를 두고 창업 준비를 하는 모습",
      caption: PHOTO_CREDIT.deskCoffee,
    },
    sections: [
      {
        paragraphs: [
          "창업을 준비할 때 가장 먼저 떠오르는 것은 아이디어입니다. 하지만 사업화 지원사업에서 실제로 점수를 가르는 것은 '아이디어의 참신함'보다 '검증 계획'입니다.",
          "예비창업패키지처럼 사업화 자금을 지원하는 사업은 매년 공고가 올라오고, 공고문에 평가 기준과 제출 서식이 함께 나옵니다. 순서대로 준비하면 처음이라도 흐름을 놓치지 않습니다.",
        ],
      },
      {
        heading: "1. 공고문을 '세 번' 읽는다",
        steps: [
          {
            title: "1회 — 자격",
            body: "신청 자격(예비창업자 정의, 업력, 나이, 지역, 중복 지원 제한)을 확인합니다.",
          },
          {
            title: "2회 — 평가",
            body: "평가항목과 배점, 발표 평가 여부, 가점 항목을 확인합니다.",
          },
          {
            title: "3회 — 의무",
            body: "협약 기간, 자부담 비율, 정산·보고 의무, 중도 포기 시 조건을 확인합니다.",
          },
        ],
        image: {
          src: "/blog/charts/apply-steps.svg",
          width: 900,
          height: 1180,
          alt: "지원사업 신청 5단계 도표",
          caption: "공고 찾기 → 자격 확인 → 서류 준비 → 온라인 접수 → 결과 확인",
        },
      },
      {
        heading: "2. '예비창업자'의 정의를 내 경우에 맞춰 확인한다",
        paragraphs: [
          "사업자등록 이력이 한 번이라도 있으면 예비창업자로 인정되지 않는 경우가 많습니다. 폐업 이력, 법인 대표 이력, 공동대표 이력까지 포함해 확인해야 합니다.",
          "공고문의 정의 조항을 그대로 읽고, 애매하면 주관기관에 문의해 답을 받아 두세요. 이 단계에서 걸러지면 나머지 준비가 모두 의미 없어집니다.",
        ],
      },
      {
        heading: "3. 사업계획서는 '문제 → 해결 → 검증 → 실행' 순서로",
        paragraphs: [
          "평가위원은 짧은 시간에 많은 계획서를 봅니다. 읽는 사람이 결론을 빨리 잡을 수 있도록, 각 항목의 첫 문장에 핵심을 쓰세요.",
        ],
        bullets: [
          "문제: 누가, 어떤 상황에서, 얼마나 불편한가 (가능하면 수치로)",
          "해결: 무엇을 어떻게 바꾸는가 (기능 나열이 아니라 변화로)",
          "검증: 이미 확인한 사실과 앞으로 확인할 방법",
          "실행: 1년 안에 할 수 있는 일로 쪼갠 일정과 자금 사용 계획",
        ],
        image: {
          src: "/blog/photos/gov.jpg",
          alt: "정부서울청사 본관",
          caption: PHOTO_CREDIT.gov,
        },
      },
      {
        heading: "4. 자금 사용 계획은 '정산 가능한 항목'으로 짠다",
        paragraphs: [
          "사업화 자금은 아무 데나 쓸 수 없습니다. 인건비, 외주 용역비, 기자재, 마케팅 등 공고문이 정한 비목 안에서만 집행하고 증빙을 남겨야 합니다.",
          "계획서에 쓴 금액이 나중에 정산에서 인정되지 않으면 자부담으로 메워야 합니다. 처음부터 '증빙이 남는 지출' 중심으로 계획을 세우세요.",
        ],
        callout: {
          title: "자부담이 있는 사업은 현금 흐름부터 계산하세요",
          body: "지원금은 보통 사업을 진행한 뒤 정산됩니다. 먼저 쓸 돈이 필요하므로, 자부담 비율과 지급 시점을 확인해 자금 계획을 세워야 합니다.",
        },
      },
      {
        heading: "5. 발표 평가는 '질문 목록'을 미리 만든다",
        paragraphs: [
          "서면 평가를 통과하면 발표 평가가 이어집니다. 발표 자료보다 중요한 것은 예상 질문에 대한 답입니다. 평가위원이 반드시 물어보는 것은 시장 규모, 경쟁사 대비 우위, 1년 뒤 성과 지표입니다.",
          "팀이 있다면 역할을 나눠 답할 사람을 정하고, 같은 질문에 다른 답이 나오지 않도록 미리 맞춰 두세요.",
        ],
        image: {
          src: "/blog/charts/score-weights.svg",
          width: 900,
          height: 1120,
          alt: "자격 매칭 점수 구성 도표",
          caption: "평가도 결국 항목별 배점입니다. 배점이 큰 항목부터 채우세요.",
        },
      },
      {
        heading: "정책 기준은 원문 공고에서 확인합니다",
        paragraphs: [
          "지원 금액·마감일·제출 서류는 공고 시점과 개정에 따라 달라집니다. 이 글은 확인 순서를 설명한 것이므로, 실제 신청 전에는 주관기관의 공식 공고문과 안내를 원문으로 확인하세요.",
        ],
        callout: { title: "정책 기준 확인", body: POLICY_NOTICE },
      },
    ],
    faq: [
      {
        question: "예비창업패키지는 언제 공고가 나오나요?",
        answer:
          "해마다 시기와 규모가 달라집니다. K-Startup과 기업마당의 공고를 확인하고, 지원금365에서 '사업화·창업' 분야를 골라 두면 새 공고가 올라올 때 알림으로 받아볼 수 있습니다.",
      },
      {
        question: "아이디어만 있으면 지원할 수 있나요?",
        answer:
          "가능하지만, 아이디어만으로는 평가에서 불리합니다. 시장 규모·고객 인터뷰·경쟁사 분석처럼 '확인한 사실'을 함께 준비하는 것이 좋습니다.",
      },
      {
        question: "떨어지면 다시 지원할 수 있나요?",
        answer:
          "대부분 다음 연도 공고에 다시 지원할 수 있습니다. 다만 일부 사업은 재지원 제한이나 선정 이력 조건이 있으니, 공고문의 신청 제한 조항을 확인하세요.",
      },
    ],
    cta: {
      title: "창업 지원사업, 내 조건에 맞는 것만 보기",
      body: "예비창업자·창업 3년 이내 같은 조건을 고르면 해당 공고만 남습니다.",
      href: "/match",
      label: "내 자격으로 공고 찾기",
    },
  },
  {
    slug: "how-to-match-my-eligibility",
    category: "grant-eligibility",
    title: "내 조건으로 지원금 찾는 법 — 자격 매칭 4단계",
    description:
      "지역·창업연차·매출·고용 조건을 정리하고, 공고의 자격 요건과 비교하는 방법을 4단계로 설명합니다. 지원금365 자격 매칭 레이더 사용법도 함께.",
    excerpt: "조건을 먼저 정리하면, 공고를 읽는 시간이 절반으로 줄어듭니다.",
    publishedAt: "2026-12-05T09:30:00+09:00",
    updatedAt: "2026-12-08T07:30:00+09:00",
    tags: ["자격매칭", "지원금찾기", "정부지원사업", "소상공인", "예비창업자", "지원금365", "무료알림"],
    readingMinutes: 5,
    cover: {
      src: "/blog/photos/street.jpg",
      alt: "골목 상점가의 간판들",
      caption: PHOTO_CREDIT.street,
    },
    sections: [
      {
        paragraphs: [
          "지원사업 공고는 하루에도 여러 건 올라옵니다. 전부 읽는 것은 비효율적입니다. 내 조건을 먼저 정리해 두면, 대부분의 공고를 30초 안에 걸러낼 수 있습니다.",
          "정리할 것은 네 가지입니다: 지역, 업력(창업연차), 규모(매출·근로자), 업종.",
        ],
      },
      {
        heading: "1단계 — 내 조건을 숫자로 적는다",
        bullets: [
          "지역: 사업장 소재지 (예: 서울, 경기 성남)",
          "업력: 사업자등록일 기준 몇 년 차인지",
          "규모: 최근 연매출, 상시근로자 수",
          "업종: 사업자등록증의 업태·종목",
        ],
        image: {
          src: "/blog/charts/score-weights.svg",
          width: 900,
          height: 1120,
          alt: "자격 매칭 점수 구성 도표",
          caption: "조건이 겹치는 항목이 많을수록 매칭 점수가 올라갑니다.",
        },
      },
      {
        heading: "2단계 — 공고의 '지원 대상' 문장을 조건과 맞춰 본다",
        paragraphs: [
          "공고문의 지원 대상은 보통 두세 문장입니다. 여기에 지역, 업력, 규모, 업종 조건이 모두 들어 있습니다. 읽으면서 내 조건과 다른 항목에 표시를 하세요.",
          "‘전국’이라고 적힌 공고는 지역 제한이 없다는 뜻이지만, 사업장이 특정 지역에 있어야 하는 후속 조건이 붙는 경우도 있습니다.",
        ],
      },
      {
        heading: "3단계 — 확인하지 못한 조건은 '확인 필요'로 남긴다",
        paragraphs: [
          "공고 요약에는 조건이 다 적혀 있지 않습니다. 첨부파일(HWP·PDF)에만 있는 조건도 많습니다. 모르는 조건을 '아마 될 것'으로 넘기면 나중에 반려됩니다.",
          "지원금365의 자격 매칭은 공고 데이터에 없는 조건을 점수에서 빼지 않고 '공고문 확인 필요'로 표시합니다. 확인이 필요한 항목을 먼저 읽으라는 뜻입니다.",
        ],
        image: {
          src: "/blog/photos/desk-work.jpg",
          alt: "노트북으로 공고를 비교하는 모습",
          caption: PHOTO_CREDIT.deskWork,
        },
      },
      {
        heading: "4단계 — 마감이 가까운 순서로 3건만 남긴다",
        paragraphs: [
          "모든 공고를 준비할 수는 없습니다. 마감이 가까운 순서로 3건을 고르고, 나머지는 알림으로 미뤄 두세요.",
          "지원금365는 마감이 가까운 순서로 정렬하고, 새 공고가 올라오면 카카오 알림톡·푸시로 알려 드립니다. 유료 문자는 쓰지 않습니다.",
        ],
        callout: {
          title: "조건은 브라우저에만 저장됩니다",
          body: "자격 매칭 레이더에 입력한 조건은 서버로 보내지 않습니다. 동의한 경우에만 내 브라우저에 저장되고, 언제든 삭제할 수 있습니다.",
        },
      },
      {
        heading: "5단계 — 매칭 결과는 '공고문 확인 목록'으로 씁니다",
        paragraphs: [
          "매칭 결과는 신청 가능 여부를 확정해 주는 값이 아닙니다. 내 조건과 공고 조건이 얼마나 겹치는지를 보여 주는 참고값이므로, 점수가 높은 공고부터 원문을 열어 확인하는 순서로 쓰세요.",
          "특히 금액·마감일·제출 서류는 요약과 원문이 다를 수 있습니다. 매칭 화면에서 확인한 내용은 메모해 두고, 접수 전에 공고문 원문과 대조하는 습관이 필요합니다.",
        ],
        callout: { title: "정책 기준 확인", body: POLICY_NOTICE },
      },
    ],
    faq: [
      {
        question: "조건을 입력하면 개인정보가 수집되나요?",
        answer:
          "지원금365의 자격 매칭은 입력값을 서버로 전송하지 않습니다. 동의한 경우 브라우저 저장소(localStorage)에만 저장하며, '저장한 조건 삭제' 버튼으로 즉시 지울 수 있습니다.",
      },
      {
        question: "매칭 점수가 높으면 무조건 선정되나요?",
        answer:
          "아닙니다. 점수는 내 조건과 공고 조건이 얼마나 겹치는지를 보여 주는 참고값입니다. 실제 선정은 공고문의 자격 요건과 평가 결과로 결정됩니다.",
      },
      {
        question: "알림은 어떻게 받나요?",
        answer:
          "무료 맞춤 알림은 휴대폰 번호와 동의만으로 신청할 수 있고, 카카오 알림톡 발송 준비가 끝나는 대로 순차 발송합니다. 브라우저 알림도 함께 켤 수 있습니다.",
      },
    ],
    cta: {
      title: "지금 내 조건으로 확인하기",
      body: "동의 후 조건을 고르면, 마감이 가까운 공고부터 점수와 함께 보여 드립니다.",
      href: "/match",
      label: "자격 매칭 시작",
    },
  },
  {
    slug: "december-2026-funding-deadline",
    category: "grant-deadline",
    title: "12월 지원사업 마감 관리 — 연말에 놓치기 쉬운 5가지",
    description:
      "연말에는 공고가 몰리고 담당자 연락도 어려워집니다. 12월 지원사업 마감을 놓치지 않기 위한 관리 방법 5가지를 정리했습니다.",
    excerpt: "연말은 공고가 몰리고 문의가 안 됩니다. 미리 해 둘 일이 있습니다.",
    publishedAt: "2026-12-07T08:00:00+09:00",
    updatedAt: "2026-12-08T07:30:00+09:00",
    tags: ["12월지원사업", "마감일", "연말정산", "정부지원금", "지원금캘린더", "지원금365"],
    readingMinutes: 5,
    cover: {
      src: "/blog/photos/gov.jpg",
      alt: "정부서울청사 본관",
      caption: PHOTO_CREDIT.gov,
    },
    sections: [
      {
        paragraphs: [
          "12월은 지원사업 공고가 한꺼번에 올라오고, 동시에 마감되는 달입니다. 다음 해 예산으로 넘어가기 전에 올해 사업을 정리하기 때문입니다.",
          "문제는 연말 분위기입니다. 담당자 부재, 증명서 발급 지연, 접수 사이트 점검이 겹칩니다. 미리 해 둘 일을 정리했습니다.",
        ],
      },
      {
        heading: "1. 마감일을 캘린더에 'D-14'로 넣는다",
        paragraphs: [
          "마감일만 캘린더에 넣으면 늦습니다. 서류 발급과 계획서 작성 시간을 생각해 마감 2주 전에 알림을 걸어 두세요.",
        ],
        image: {
          src: "/blog/charts/deadline-timeline.svg",
          width: 900,
          height: 1260,
          alt: "마감 관리 타임라인 도표",
          caption: "D-14에 서류, D-7에 초안, D-1에 최종 점검.",
        },
      },
      {
        heading: "2. 연말에 몰리는 증명서를 먼저 뗀다",
        paragraphs: [
          "12월 말에는 증명서 발급과 세무 관련 문의가 몰립니다. 미리 발급해 두면 마감 당일의 변수를 줄일 수 있습니다.",
        ],
        bullets: [
          "사업자등록증명, 부가세 과세표준증명",
          "4대보험 가입내역확인서",
          "지방세 납세증명서(필요한 공고에 한해)",
        ],
      },
      {
        heading: "3. '내년 사업'과 '올해 마감'을 구분한다",
        paragraphs: [
          "12월 공고 중에는 다음 연도 사업을 미리 공고하는 경우가 있습니다. 접수 시점은 올해지만 사업 기간은 내년인 경우가 많으니, 공고문의 사업 기간을 확인하세요.",
          "반대로 올해 예산으로 진행되는 사업은 연내 집행 조건이 붙습니다. 선정 후 바로 집행해야 하므로 자금 계획을 함께 세워야 합니다.",
        ],
        image: {
          src: "/blog/charts/apply-steps.svg",
          width: 900,
          height: 1180,
          alt: "지원사업 신청 5단계 도표",
          caption: "공고 찾기부터 결과 확인까지, 단계별로 준비하세요.",
        },
      },
      {
        heading: "4. 문의는 오전에, 답은 문서로 남긴다",
        paragraphs: [
          "연말에는 전화 연결이 어렵습니다. 오전 시간대에 문의하고, 통화 내용은 날짜·담당자·답변으로 정리해 두세요. 나중에 해석이 갈릴 때 근거가 됩니다.",
        ],
        image: {
          src: "/blog/photos/handshake.jpg",
          alt: "상담 자리에서 악수하는 모습",
          caption: PHOTO_CREDIT.handshake,
        },
      },
      {
        heading: "5. 결과 발표 일정까지 확인한다",
        paragraphs: [
          "접수만 하고 기다리면, 보완 요청 메일을 놓치는 경우가 있습니다. 결과 발표 예정일과 통보 방법(문자·이메일·사이트 공지)을 확인하고, 스팸함도 함께 확인하세요.",
        ],
        callout: {
          title: "새 공고는 알림으로 받으세요",
          body: "지원금365는 마감이 가까운 공고를 먼저 보여 주고, 새 공고가 올라오면 무료 알림으로 알려 드립니다.",
        },
      },
      {
        heading: "정책 기준은 원문 공고에서 확인합니다",
        paragraphs: [
          "지원 금액·마감일·제출 서류는 공고 시점과 개정에 따라 달라집니다. 이 글은 확인 순서를 설명한 것이므로, 실제 신청 전에는 주관기관의 공식 공고문과 안내를 원문으로 확인하세요.",
        ],
        callout: { title: "정책 기준 확인", body: POLICY_NOTICE },
      },
    ],
    faq: [
      {
        question: "12월에 올라온 공고는 올해 사업인가요?",
        answer:
          "공고마다 다릅니다. 공고문의 '사업 기간'과 '협약 기간'을 확인해야 합니다. 12월 접수·다음 연도 사업인 경우도 많습니다.",
      },
      {
        question: "마감일이 지난 공고도 볼 수 있나요?",
        answer:
          "지원금365는 마감이 지난 공고를 목록에서 제외합니다. 이미 마감된 공고를 준비하는 일을 막기 위해서입니다. 다만 비슷한 사업이 다음에 다시 공고되는 경우가 많으니 알림을 등록해 두면 좋습니다.",
      },
      {
        question: "연말에 지원금을 받으면 세금이 붙나요?",
        answer:
          "지원금의 성격에 따라 다릅니다. 보조금·지원금의 세무 처리는 사업 유형과 지급 목적에 따라 달라지므로, 세무 전문가나 국세청 상담을 통해 확인하세요.",
      },
    ],
    cta: {
      title: "12월 마감 공고, 지금 확인하기",
      body: "마감이 가까운 순서로 정리해 두었습니다. 내 조건을 넣으면 더 정확해집니다.",
      href: "/match",
      label: "마감 임박 공고 보기",
    },
  },
  ...TAX_POSTS,
  ...FINANCE_POSTS,
  ...INSURANCE_POSTS,
  ...PENSION_POSTS,
];

/** 2026-12-17(48차): 오늘 3편 상한에 맞춰 2차 보강을 적용할 두 편. */
const P2_APPLIED_1217 = new Set(["senior-job-application-order", "housing-support-loan-or-grant"]);

/** 2026-12 보강 섹션을 원문 뒤에 이어 붙인다(원문은 그대로). */
export const POSTS: BlogPost[] = BASE_POSTS.map((post) => {
  const added = UPGRADE_SECTIONS[post.slug];
  if (!added || added.length === 0) return post;
  return {
    ...post,
    updatedAt: "2026-12-15T09:00:00+09:00",
    sections: [...post.sections, ...added],
  };
})
  // 12/17(48차) 오늘 3편 상한: 2차(p2) 보강은 2편만 적용한다. 남은 1편(local-grant-three-routes)은 12/18에 연다.
  .map((post) => (P2_APPLIED_1217.has(post.slug) ? applyPostSectionUpgradeP2(post) : post))
  .map(applyPostSectionUpgradeP3)
  .map(applyPostSectionUpgradeP4)
  .map(applyPostSectionUpgradeP5)
  .map(applyPostSectionUpgradeP6);

export function getAllPosts(): BlogPost[] {
  return [...POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getPost(slug: string): BlogPost | null {
  return POSTS.find((post) => post.slug === slug) ?? null;
}

/** 디렉토리 하나에 속한 글 (최신순) */
export function postsByCategory(category: string): BlogPost[] {
  return getAllPosts().filter((post) => post.category === category);
}

export function relatedPosts(slug: string, limit = 2): BlogPost[] {
  const current = getPost(slug);
  if (!current) return getAllPosts().slice(0, limit);
  return getAllPosts()
    .filter((post) => post.slug !== slug)
    .map((post) => ({
      post,
      // 같은 디렉토리 글을 먼저 보여 주고, 그다음 해시태그가 겹치는 순서로.
      score:
        (post.category === current.category ? 10 : 0) +
        post.tags.filter((tag) => current.tags.includes(tag)).length,
    }))
    .sort((a, b) => b.score - a.score || b.post.publishedAt.localeCompare(a.post.publishedAt))
    .slice(0, limit)
    .map((entry) => entry.post);
}

/** 글 하나에 들어간 시각 자료 수 (표지 포함) */
export function countVisuals(post: BlogPost): number {
  return 1 + post.sections.filter((section) => Boolean(section.image)).length;
}
