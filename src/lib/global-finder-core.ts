/**
 * 글로벌 내 돈 찾기 — 데이터와 분리된 순수 타입·검색 함수.
 * 클라이언트 컴포넌트가 JSON 데이터를 번들에 중복 포함하지 않도록 여기에 둔다.
 */

export type GlobalProgramStatus = "open" | "always" | "seasonal" | "closed" | "upcoming";

export interface GlobalPortal {
  name: string;
  url: string;
  desc: string;
}

export interface GlobalBenefitProgram {
  id: string;
  title: string;
  titleLocal: string;
  org: string;
  category: string;
  audience: string[];
  benefitShort: string;
  benefitDetail: string;
  summary: string;
  eligibility: string[];
  howToApply: string[];
  applyPeriod: string;
  status: GlobalProgramStatus;
  statusNote: string;
  officialUrl: string;
  applyUrl: string;
  asOf: string;
  verifiedAt: string;
  httpCheck: string;
  keywords: string[];
}

export interface GlobalCountry {
  code: string;
  slug: string;
  flag: string;
  nameKo: string;
  nameEn: string;
  nameLocal: string;
  language: string;
  currency: string;
  officialDomainSuffixes: string[];
  portals: GlobalPortal[];
  chips: string[];
  note: string;
  programs: GlobalBenefitProgram[];
}

export interface GlobalCategory {
  id: string;
  label: string;
  emoji: string;
}

export interface GlobalAudience {
  id: string;
  label: string;
}

export interface GlobalBenefitsDataset {
  version: string;
  asOf: string;
  updatedAt: string;
  title: string;
  intro: string;
  disclaimer: string;
  principles: string[];
  categories: GlobalCategory[];
  audiences: GlobalAudience[];
  countries: GlobalCountry[];
}

export const STATUS_LABEL: Record<GlobalProgramStatus, string> = {
  open: "지금 신청 가능",
  always: "상시 신청",
  seasonal: "기간제 신청",
  closed: "이번 차수 마감",
  upcoming: "곧 시작",
};

const STATUS_ORDER: Record<GlobalProgramStatus, number> = {
  open: 0,
  always: 1,
  seasonal: 2,
  upcoming: 3,
  closed: 4,
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\s\-_.,/·()[\]{}"'“”‘’!?~:;]+/g, " ").trim();
}

/** 영문·숫자 토큰은 단어 경계로 찾아 'ssi'가 'assistance'에 걸리는 일을 막는다. */
function containsToken(hay: string, token: string): boolean {
  if (/^[a-z0-9]+$/.test(token)) {
    return new RegExp(`(^|[^a-z0-9])${token}([^a-z0-9]|$)`).test(hay);
  }
  return hay.includes(token);
}

export function findCategory(dataset: GlobalBenefitsDataset, id: string): GlobalCategory | undefined {
  return dataset.categories.find((category) => category.id === id);
}

export function findCountry(dataset: GlobalBenefitsDataset, codeOrSlug: string | undefined): GlobalCountry {
  const key = (codeOrSlug ?? "").toLowerCase();
  return (
    dataset.countries.find(
      (country) => country.code.toLowerCase() === key || country.slug.toLowerCase() === key,
    ) ?? dataset.countries[0]!
  );
}

export interface GlobalProgramHit {
  program: GlobalBenefitProgram;
  country: GlobalCountry;
  score: number;
}

export interface GlobalFinderQuery {
  country?: string;
  category?: string;
  audience?: string;
  q?: string;
  limit?: number;
}

function haystack(program: GlobalBenefitProgram): string {
  return normalize(
    [
      program.title,
      program.titleLocal,
      program.org,
      program.summary,
      program.benefitShort,
      program.benefitDetail,
      ...program.keywords,
      ...program.audience,
    ].join(" "),
  );
}

/**
 * 한 국가의 프로그램을 분야·대상·검색어로 찾는다.
 * - 검색어(q)가 있으면 점수 순으로 정렬하고 0점은 제외한다.
 * - 한·중·일 문자는 띄어쓰기가 없어도 찾을 수 있게 2글자 조각으로 나눠 검색한다.
 * - 검색어가 없으면 신청 가능한 항목(open → always → seasonal → upcoming → closed) 순.
 */
// 검색어에서 빼는 흔한 말 — 이 말만으로는 제도를 가려낼 수 없다.
const STOP_WORDS = new Set([
  "수", "것", "등", "때", "년", "월", "일", "세", "분", "내", "나", "제", "저",
  "있나요", "있어요", "있습니다", "합니다", "되나요", "인가요", "받을", "받는", "받고",
  "이상", "이하", "경우", "대한", "위해", "통해", "어떻게", "얼마", "얼마나", "어디", "무엇", "뭐",
  "그리고", "또는", "및", "좀", "사람", "부모님", "가장", "많이", "어느", "나라", "혜택",
  "do", "i", "the", "a", "an", "to", "for", "of", "and", "or", "is", "are", "can", "get",
  "what", "how", "much", "will", "my", "me", "you", "it", "if", "am", "with", "about", "from",
  "does", "there", "qualify", "eligible", "am", "in", "on", "at", "be",
  "wie", "viel", "ich", "habe", "ein", "eine", "mir", "was", "steht", "bekomme",
]);

export function searchCountryPrograms(country: GlobalCountry, query: GlobalFinderQuery = {}): GlobalProgramHit[] {
  const q = normalize(query.q ?? "");
  const rawTokens = q
    .split(" ")
    .filter((token) => token.length >= 1 && !STOP_WORDS.has(token));
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  const tokens: string[] = [];
  for (const token of rawTokens) {
    if (CJK.test(token) && token.length > 2) {
      for (let i = 0; i < token.length - 1; i += 1) tokens.push(token.slice(i, i + 2));
    } else {
      tokens.push(token);
    }
  }
  const uniqueTokens = Array.from(new Set(tokens));

  const hits: GlobalProgramHit[] = [];

  for (const program of country.programs) {
    if (query.category && program.category !== query.category) continue;
    if (query.audience && !program.audience.includes(query.audience)) continue;

    let score = 0;
    if (rawTokens.length > 0) {
      const text = haystack(program);
      const titleText = normalize(`${program.title} ${program.titleLocal}`);
      const keywordText = normalize(program.keywords.join(" "));
      for (const token of uniqueTokens) {
        if (containsToken(titleText, token)) score += 5;
        if (containsToken(keywordText, token)) score += 4;
        if (containsToken(text, token)) score += 2;
      }
      if (score === 0) continue;
    }

    hits.push({ program, country, score });
  }

  hits.sort((a, b) => {
    if (rawTokens.length > 0 && b.score !== a.score) return b.score - a.score;
    return STATUS_ORDER[a.program.status] - STATUS_ORDER[b.program.status];
  });

  return typeof query.limit === "number" ? hits.slice(0, query.limit) : hits;
}
