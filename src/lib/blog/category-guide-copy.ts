/**
 * 지원금365 — 카테고리(디렉토리) 페이지 GEO·AEO 보강 블록 문구 (2026-12-24 1차).
 *
 *  · 카테고리 안 대표 글의 실제 자주 묻는 질문을 그대로 보여 주고,
 *    글 목록 비교표 · 안쪽 링크 · FAQPage/HowTo/Organization/Service 구조화 데이터를 붙인다.
 */
export const CATEGORY_GUIDE_COPY = {
  sectionLabel: (name: string) => `${name} 자주 묻는 질문과 글 목록`,
  titleSuffix: "자주 묻는 질문",
  lead: (name: string, featuredTitle: string) =>
    `${name} 디렉토리에서 가장 많이 읽는 「${featuredTitle}」의 질문과 답을 모았어요. 아래 표에서 글 목록과 읽는 시간을 한눈에 볼 수 있습니다.`,
  tableCaption: (name: string) => `${name} 글 한눈에 보기 · 2026년 12월 기준`,
  colTitle: "글 제목",
  colMinutes: "읽는 시간",
  colUpdated: "최근 수정",
  minuteUnit: "분",
  allGuides: "블로그 전체 글 보기",
  categoryLink: (name: string) => `${name} 디렉토리`,
  copyright: "© 2026 지원금365(BIZAITO). 모든 권리는 보호됩니다.",
  orgName: "지원금365",
  orgUrl: "https://fund.bizaito.com",
  orgEmail: "support@fund.bizaito.com",
  serviceName: "지원금365 지원사업·환급금 안내",
  serviceType: "정부지원금·환급금 자격 확인 안내",
  serviceDescription: "정부 지원금·환급금 공고를 읽고 내 자격을 확인해 신청까지 가는 순서를 안내하는 무료 정보 서비스입니다.",
  howToDescription: (name: string) => `${name} 디렉토리 글을 순서대로 따라 공고를 확인하는 3단계입니다.`,
  howToName: (name: string) => `${name} 공고 확인 순서`,
  howToSteps: [
    { name: "공고 읽기", text: "공고문에서 지원 대상·제외 업종·마감일을 먼저 확인합니다." },
    { name: "자격 확인", text: "내 지역·업력·매출·고용 조건을 공고 조건과 하나씩 대조합니다." },
    { name: "신청·증빙", text: "필요한 증빙 서류를 미리 준비하고 원문 공고의 접수처에서 신청합니다." },
  ],
  /** 글 FAQ 가 3개 미만일 때 카테고리 자체 소개 말로 채우는 질문·답 (가짜 수치 없음). */
  fallback: {
    q1: (name: string) => `${name} 디렉토리는 무엇을 다루나요?`,
    a1: (description: string, intro0: string, lead: string) => `${description} ${intro0 || lead}`,
    q2: (name: string) => `${name} 글은 어떤 순서로 읽으면 되나요?`,
    a2: (intro1: string, lead: string, title: string) =>
      `${intro1 || lead} 대표 글 「${title}」에서 확인 순서를 하나씩 따라 하면 됩니다.`,
    q3: (name: string) => `${name}에서 먼저 볼 글은 무엇인가요?`,
    a3: (title: string, description: string) => `가장 최근에 수정한 「${title}」을 먼저 보세요. ${description}`,
  },
} as const;
