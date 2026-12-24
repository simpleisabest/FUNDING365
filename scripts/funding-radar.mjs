#!/usr/bin/env node
/**
 * 0원 지원금 레이더 — 공개 공고 수집기.
 *
 * 목적
 * - 유료 API·인증키·사람 손 없이, 정부 공개 포털(기업마당)의 **공개 공고 목록과
 *   상세 페이지**를 읽어 실제 지원사업 데이터를 만든다.
 * - 결과는 `src/data/funding-radar.json` 에 저장한다. 앱은 DB가 없을 때 이 스냅샷을
 *   읽어 "실시간 수집 데이터"로 표시한다.
 *
 * 지키는 선
 * - robots.txt 에서 막지 않은 경로만, 하루 1회, 순차 요청 + 간격으로 읽는다.
 * - 원문을 복사하지 않는다. 제목·기관·기간·링크와 짧은 요약(사업개요 앞부분)만 담는다.
 * - 마감일이 지난 공고는 담지 않는다. 확인하지 못한 값은 비워 둔다(지어내지 않는다).
 * - 모든 공고에 원문 링크(sourceUrl)와 출처(기업마당)를 남긴다.
 *
 * 실행
 *   node scripts/funding-radar.mjs            # 3페이지(45건) 수집
 *   node scripts/funding-radar.mjs --pages=5  # 5페이지(75건)
 *   node scripts/funding-radar.mjs --dry      # 파일을 쓰지 않고 결과만 확인
 */

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUTPUT_PATH = path.join(ROOT, "src", "data", "funding-radar.json");

const BASE = "https://www.bizinfo.go.kr";
const LIST_PATH = "/sii/siia/selectSIIA200View.do";
const DETAIL_PATH = "/sii/siia/selectSIIA200Detail.do";
const USER_AGENT =
  "FUNDING365-Radar/1.0 (+https://fund.bizaito.com; contact support@fund.bizaito.com)";

export const CATEGORIES = [
  "자금·융자",
  "사업화·창업",
  "R&D·기술",
  "수출·판로",
  "인력·교육",
  "컨설팅·멘토링",
  "시설·공간",
  "세무·회계",
];

export const REGIONS = [
  "전국",
  "서울",
  "부산",
  "대구",
  "인천",
  "광주",
  "대전",
  "울산",
  "세종",
  "경기",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
];

/* ────────────────────────────── 텍스트 도구 ────────────────────────────── */

export function decodeEntities(value) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

export function stripTags(value) {
  return decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function squash(value) {
  return stripTags(value).replace(/\s+/g, " ").trim();
}

export function truncate(value, max = 220) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function stableProgramId(source, externalId) {
  const digest = createHash("sha1").update(`${source}:${externalId}`).digest("hex").slice(0, 16);
  return `${source}-${digest}`;
}

/* ────────────────────────────── 날짜 파싱 ────────────────────────────── */

const FULL_DATE = /(\d{4})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})/;

/** "2026-12-04 ~ 2026-12-28", "2026.12.04~12.28", "상시" 등에서 기간을 뽑는다. */
export function parsePeriod(text) {
  if (!text) return { start: null, end: null };
  const normalized = squash(text);
  if (!normalized || normalized === "-") return { start: null, end: null };

  const parts = normalized.split(/~|∼|～|부터|까지/).map((part) => part.trim());
  const first = parts[0] ? FULL_DATE.exec(parts[0]) : null;
  const secondRaw = parts.length > 1 ? parts.slice(1).join(" ") : "";
  const second = secondRaw ? FULL_DATE.exec(secondRaw) : null;

  const toKey = (y, m, d) => {
    const month = Number(m);
    const day = Number(d);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  if (first && second) {
    return { start: toKey(first[1], first[2], first[3]), end: toKey(second[1], second[2], second[3]) };
  }

  if (first) {
    const single = toKey(first[1], first[2], first[3]);
    const short = /(\d{1,2})[.\-/월]\s*(\d{1,2})/.exec(secondRaw);
    if (short) {
      return { start: single, end: toKey(first[1], short[1], short[2]) };
    }
    // 날짜가 하나뿐이면 시작일로만 쓴다(마감일로 단정하지 않는다).
    return { start: single, end: null };
  }

  return { start: null, end: null };
}

export function todayKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/* ────────────────────────────── 분류·자격 추론 ────────────────────────────── */

const FIELD_CATEGORY = {
  금융: "자금·융자",
  기술: "R&D·기술",
  인력: "인력·교육",
  수출: "수출·판로",
  내수: "수출·판로",
  창업: "사업화·창업",
  경영: "컨설팅·멘토링",
  기타: "사업화·창업",
};

const CATEGORY_KEYWORDS = {
  "자금·융자": ["융자", "정책자금", "자금지원", "대출", "보증", "이자", "투자유치", "임차료"],
  "사업화·창업": ["사업화", "창업", "시제품", "브랜딩", "마케팅", "비즈니스모델"],
  "R&D·기술": ["R&D", "연구개발", "기술개발", "바우처", "특허", "인증", "스마트공장", "AI", "디지털"],
  "수출·판로": ["수출", "판로", "해외", "온라인몰", "쇼핑몰", "입점", "박람회", "전시회", "무역"],
  "인력·교육": ["교육", "아카데미", "양성", "채용", "인력", "고용", "연수", "멘토링"],
  "컨설팅·멘토링": ["컨설팅", "자문", "멘토", "코칭", "진단"],
  "시설·공간": ["입주", "공간", "센터", "시설", "임대", "오피스", "점포환경"],
  "세무·회계": ["세무", "회계", "세금", "보험료", "노무", "4대보험"],
};

/** 목록의 '지원분야'를 우선 쓰고, 없으면 본문 키워드로 보정한다. */
export function classifyCategory(field, text = "") {
  const mapped = FIELD_CATEGORY[squash(field ?? "")];
  const haystack = squash(text).toLowerCase();

  let best = null;
  let bestScore = 0;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.reduce(
      (total, keyword) => total + (haystack.includes(keyword.toLowerCase()) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }

  if (mapped && (!best || bestScore < 2)) return mapped;
  return best ?? mapped ?? "사업화·창업";
}

const REGION_ALIASES = {
  서울: ["서울"],
  부산: ["부산"],
  대구: ["대구"],
  인천: ["인천"],
  광주: ["광주"],
  대전: ["대전"],
  울산: ["울산"],
  세종: ["세종"],
  경기: ["경기"],
  강원: ["강원"],
  충북: ["충북", "충청북도"],
  충남: ["충남", "충청남도"],
  전북: ["전북", "전라북도"],
  전남: ["전남", "전라남도"],
  경북: ["경북", "경상북도"],
  경남: ["경남", "경상남도"],
  제주: ["제주"],
};

/**
 * 지역 판정은 제목의 `[전북]` 같은 표기를 가장 신뢰한다.
 * 표기가 없으면 본문에서 지역명을 찾고, 그것도 없으면 전국으로 둔다.
 */
export function inferRegions(title, text = "") {
  const lead = /^\s*\[([^\]]{2,10})\]/.exec(title ?? "");
  if (lead) {
    const tag = lead[1].replace(/\s/g, "");
    if (tag.includes("전남") && tag.includes("광주")) return ["전남", "광주"];
    for (const [region, aliases] of Object.entries(REGION_ALIASES)) {
      if (aliases.some((alias) => tag === alias || tag.startsWith(alias))) return [region];
    }
  }

  const haystack = squash(text);
  const found = Object.entries(REGION_ALIASES)
    .filter(([, aliases]) => aliases.some((alias) => haystack.includes(alias)))
    .map(([region]) => region);

  return found.length > 0 ? found.slice(0, 3) : ["전국"];
}

const TARGET_KEYWORDS = {
  예비창업자: ["예비창업", "창업희망", "창업 준비", "초기창업", "창업자"],
  소상공인: ["소상공인", "자영업", "소규모 사업자", "점포", "상인", "자영업자"],
  중소기업: ["중소기업", "중견", "벤처", "스타트업", "기업부설", "주관연구개발기관"],
  개인: ["개인", "국민", "청년", "구직자", "프리랜서", "학생", "대학원"],
};

export function inferTargets(text) {
  const haystack = squash(text);
  const found = Object.entries(TARGET_KEYWORDS)
    .filter(([, keywords]) => keywords.some((keyword) => haystack.includes(keyword)))
    .map(([target]) => target);
  return found;
}

/** "창업 7년 이내", "업력 3년 미만" 같은 조건에서 상한만 뽑는다. */
export function inferYearsMax(text) {
  const haystack = squash(text);
  const patterns = [
    /(?:창업|업력|사업\s*개시)[^\d]{0,12}(\d{1,2})\s*년\s*(?:이내|미만|이하)/,
    /(\d{1,2})\s*년\s*(?:이내|차)\s*(?:의)?\s*(?:창업|기업|소상공인)/,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(haystack);
    if (match) {
      const value = Number(match[1]);
      if (value > 0 && value <= 30) return value;
    }
  }
  return undefined;
}

/** "연 매출 5억원 이하" → 5 (억원). */
export function inferRevenueMaxEok(text) {
  const haystack = squash(text);
  const eok = /(?:연\s*)?매출(?:액)?[^\d]{0,12}(\d+(?:\.\d+)?)\s*억\s*(?:원)?\s*(?:이내|이하|미만)/.exec(
    haystack,
  );
  if (eok) {
    const value = Number(eok[1]);
    if (value > 0) return value;
  }
  const man = /(?:연\s*)?매출(?:액)?[^\d]{0,12}([\d,]{3,})\s*만\s*원\s*(?:이내|이하|미만)/.exec(haystack);
  if (man) {
    const value = Number(man[1].replace(/,/g, "")) / 10_000;
    if (value > 0) return Math.round(value * 10) / 10;
  }
  return undefined;
}

/** "상시근로자 5인 이하" → 5 */
export function inferEmployeesMax(text) {
  const haystack = squash(text);
  const match =
    /(?:상시\s*(?:근로자|종업원|근로)\s*(?:수)?|상시근로)[^\d]{0,8}(\d{1,4})\s*(?:인|명)\s*(?:이내|이하|미만)/
      .exec(haystack) ??
    /(?:종업원|근로자)\s*(?:수)?[^\d]{0,6}(\d{1,4})\s*(?:인|명)\s*(?:이내|이하|미만)/.exec(haystack);
  if (!match) return undefined;
  const value = Number(match[1]);
  return value > 0 ? value : undefined;
}

const AGE_RANGE = /(?:만\s*)?(\d{2})\s*세\s*[~\-–]\s*(?:만\s*)?(\d{2})\s*세/;
const AGE_UNDER = /(?:만\s*)?(\d{2})\s*세\s*(?:이하|미만)/;
const AGE_OVER = /(?:만\s*)?(\d{2})\s*세\s*(?:이상|부터|초과)/;

export function inferAgeLimit(text) {
  const haystack = squash(text);
  const range = AGE_RANGE.exec(haystack);
  if (range) return { ageMin: Number(range[1]), ageMax: Number(range[2]) };
  const under = AGE_UNDER.exec(haystack);
  if (under) return { ageMin: 19, ageMax: Number(under[1]) };
  const over = AGE_OVER.exec(haystack);
  if (over) return { ageMin: Number(over[1]), ageMax: 120 };
  return {};
}

/** 본문에서 "최대 1억원", "최대 5,000만원" 같은 지원 규모 문구만 뽑는다. */
export function inferSupportAmount(text) {
  const haystack = squash(text);
  const eok = /최대\s*(\d+(?:\.\d+)?)\s*억\s*원/.exec(haystack);
  if (eok) return `최대 ${eok[1]}억원`;
  const man = /최대\s*([\d,]{2,})\s*만\s*원/.exec(haystack);
  if (man) return `최대 ${man[1]}만원`;
  const won = /(?:지원\s*)?(?:금액|한도)[^\d]{0,6}([\d,]{5,})\s*원/.exec(haystack);
  if (won) {
    const value = Number(won[1].replace(/,/g, ""));
    if (value >= 100_000_000) return `최대 ${Math.round((value / 100_000_000) * 10) / 10}억원`;
    if (value >= 10_000) return `최대 ${Math.round(value / 10_000).toLocaleString("ko-KR")}만원`;
  }
  return undefined;
}

const HEX_COLOR = /^[0-9a-f]{3,8}$/i;

/**
 * 상세 페이지의 해시태그 목록만 읽는다.
 * 본문 어디서나 `#`을 긁으면 CSS 색상값(#005d92)까지 잡히므로
 * 기업마당이 해시태그를 그리는 `li.tag_li_listN > span` 구조만 본다.
 */
export function hashtagsFrom(html) {
  const tags = new Set();
  for (const match of html.matchAll(/tag_li_list\d{0,2}['"][^>]*>\s*<span>\s*#([^<]{2,25}?)\s*<\/span>/g)) {
    const tag = match[1].replace(/\s+/g, " ").trim();
    if (tag.length < 2 || tag.length > 20) continue;
    if (HEX_COLOR.test(tag) || /^\d+$/.test(tag)) continue;
    tags.add(tag);
  }
  return [...tags].slice(0, 8);
}

/* ────────────────────────────── HTML 파싱 ────────────────────────────── */

/** 목록 페이지의 <tr> 한 줄 → 공고 요약. 파서는 표 구조에만 의존한다. */
export function parseListRows(html) {
  const rows = [];
  const rowPattern = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;

  for (const rowMatch of html.matchAll(rowPattern)) {
    const row = rowMatch[1];
    const idMatch = /pblancId=(PBLN_\d+)/.exec(row);
    if (!idMatch) continue;

    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
      squash(cell[1]),
    );
    const titleMatch = /<a\b[^>]*>([\s\S]*?)<\/a>/i.exec(row);
    const title = squash(titleMatch ? titleMatch[1] : cells[2] ?? "");
    if (!title) continue;

    rows.push({
      pblancId: idMatch[1],
      field: cells[1] ?? "",
      title,
      period: cells[3] ?? "",
      ministry: cells[4] ?? "",
      organization: cells[5] ?? "",
      postedAt: cells[6] ?? "",
      views: Number((cells[7] ?? "0").replace(/[^\d]/g, "")) || 0,
    });
  }

  return rows;
}

/** 상세 페이지에서 사업개요·신청방법·신청사이트 주소를 뽑는다. */
export function parseDetailPage(html) {
  const sections = new Map();
  const itemPattern =
    /<span class="s_title">([\s\S]*?)<\/span>\s*<div class="txt"[^>]*>([\s\S]*?)<\/div>\s*<\/li>/gi;

  for (const match of html.matchAll(itemPattern)) {
    const label = squash(match[1]);
    const value = match[2];
    if (label && !sections.has(label)) sections.set(label, value);
  }

  const applyLink = /<a\b[^>]+href="(https?:\/\/[^"]+)"[^>]*class="[^"]*btn-sky-bg/i.exec(html);
  const contact = sections.get("문의처") ? truncate(squash(sections.get("문의처")), 160) : undefined;

  return {
    overview: sections.get("사업개요") ? stripTags(sections.get("사업개요")) : "",
    method: sections.get("사업신청 방법") ? squash(sections.get("사업신청 방법")) : "",
    applyUrl: applyLink ? decodeEntities(applyLink[1]) : undefined,
    contact,
    tags: hashtagsFrom(html),
  };
}

function buildDetailUrl(pblancId) {
  return `${BASE}${DETAIL_PATH}?pblancId=${encodeURIComponent(pblancId)}`;
}

/* ────────────────────────────── 정규화 ────────────────────────────── */

export function toProgram(row, detail, now = new Date()) {
  const period = parsePeriod(row.period);
  const overview = detail?.overview ?? "";
  const text = [row.title, overview, detail?.method ?? "", (detail?.tags ?? []).join(" ")].join(" ");

  const postedKey = /(\d{4})-(\d{2})-(\d{2})/.exec(row.postedAt ?? "");
  const postedAt = postedKey
    ? `${postedKey[1]}-${postedKey[2]}-${postedKey[3]}T00:00:00+09:00`
    : now.toISOString();

  const summarySource = overview || row.title;
  const summary = summarySource
    ? truncate(
        summarySource
          .replace(/^[-–•☞※\s]+/gm, "")
          .replace(/\n+/g, " ")
          .trim(),
        200,
      )
    : "지원 대상과 신청 기간은 공식 공고 원문에서 확인하세요.";

  const organization = row.organization || row.ministry || "기업마당";
  const targets = inferTargets(text);

  return {
    id: stableProgramId("bizinfo", row.pblancId),
    title: row.title,
    summary,
    organization,
    source: "bizinfo",
    sourceUrl: buildDetailUrl(row.pblancId),
    applicationUrl: detail?.applyUrl,
    category: classifyCategory(row.field, text),
    targets: targets.length > 0 ? targets : ["중소기업"],
    targetsInferred: targets.length === 0,
    regions: inferRegions(row.title, overview),
    supportAmount: inferSupportAmount(text),
    applyStart: period.start,
    applyEnd: period.end,
    postedAt,
    views: row.views,
    ...inferAgeLimit(text),
    yearsMax: inferYearsMax(text),
    revenueMaxEok: inferRevenueMaxEok(text),
    employeesMax: inferEmployeesMax(text),
    industries: (detail?.tags ?? []).slice(0, 6),
    tags: (detail?.tags ?? []).slice(0, 4),
    dataOrigin: "live",
    collectedAt: now.toISOString(),
  };
}

/* ────────────────────────────── 큐레이션 ────────────────────────────── */

/**
 * 기업마당 목록의 신청기간이 "예산 소진 시까지"라 날짜가 없거나 신청 주소가 임시 주소로 잡힌
 * 공고를 **수정 공고 원문에서 확인한 값으로 보정**한다.
 * (앱은 src/lib/programs/curation.ts 에서 같은 규칙을 읽을 때 한 번 더 적용한다)
 */
const VOUCHER_ID = "bizinfo-dff2305c2f80bb38";
const VOUCHER_PATCH = {
  title: "소상공인 경영안정 바우처 (최대 25만 원)",
  summary:
    "중소벤처기업부 수정 공고(제2026-673호)로 접수 마감이 2026년 12월 31일(목) 18시까지 연장됐어요. 2025년 연매출 0원 초과~1억 400만 원 미만이면서 2025년 12월 31일 이전에 개업한 소상공인이면 사업체당 최대 25만 원을 카드형 바우처로 받아 공과금·4대 보험료·차량 연료비·전통시장 화재공제료에 쓸 수 있어요. 예산이 96.4% 소진돼 조기 마감될 수 있고, 사용 기한은 2027년 2월 26일까지예요.",
  organization: "소상공인시장진흥공단",
  applicationUrl: "https://voucher.sbiz24.kr",
  category: "자금·융자",
  targets: ["소상공인"],
  targetsInferred: false,
  regions: ["전국"],
  supportAmount: "최대 25만 원",
  applyStart: null,
  applyEnd: "2026-12-31",
  applyNote: "2026.12.31(목) 18시 마감 · 예산 96.4% 소진으로 조기 마감 가능",
  usagePeriod: "2027.2.26(금)까지 (기한 내 쓰지 않은 잔액은 이월 없이 환수)",
  contact: "소상공인 경영안정 바우처 전용 콜센터 1533-0600",
  revenueMaxEok: 1.04,
  highlights: [
    "지원 금액: 소상공인 1개 사업체당 최대 25만 원 (카드형 디지털 바우처)",
    "신청 자격: 2025.12.31 이전 개업해 영업 중이고, 2025년 연매출 0원 초과~1억 400만 원 미만",
    "접수 기한: 2026.12.31(목) 18시까지 · 예산 96.4% 소진으로 조기 마감 가능",
    "사용 기한: 2027.2.26(금)까지 — 전기·가스·수도 등 공과금, 4대 보험료, 차량 연료비, 전통시장 화재공제료",
    "신청 방법: voucher.sbiz24.kr 온라인 접수 · 문의 1533-0600",
  ],
  tags: ["소상공인", "경영안정바우처", "25만원", "공과금", "4대보험료", "차량연료비"],
  industries: ["소상공인", "경영안정바우처", "공과금", "4대보험료", "차량연료비", "전통시장"],
  featured: true,
};

export function applyCuration(programs) {
  return programs.map((program) => {
    const isVoucher =
      program.id === VOUCHER_ID || /소상공인\s*경영안정\s*바우처/.test(program.title ?? "");
    return isVoucher ? { ...program, ...VOUCHER_PATCH } : program;
  });
}

/* ────────────────────────────── 수집 ────────────────────────────── */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchHtml(url, { timeoutMs = 20_000, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml",
          "accept-language": "ko-KR,ko;q=0.9",
        },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "follow",
      });
      if (!response.ok) throw new Error(`upstream_${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(1_200);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("upstream_unknown");
}

export function listUrl(page) {
  const params = new URLSearchParams({
    schEndAt: "N", // 마감된 공고 제외
    rows: "15",
    cpage: String(page),
  });
  return `${BASE}${LIST_PATH}?${params.toString()}`;
}

const NON_FUNDING = /(대학원|석사\s*과정|박사\s*과정|학사\s*과정|신입생\s*(?:추가\s*)?모집|입학\s*전형)/;

export async function collect({ pages = 5, detailLimit = 75, now = new Date(), log = () => {} } = {}) {
  const today = todayKey(now);
  const rows = [];

  for (let page = 1; page <= pages; page += 1) {
    const html = await fetchHtml(listUrl(page));
    const parsed = parseListRows(html);
    log(`목록 ${page}페이지: ${parsed.length}건`);
    if (parsed.length === 0) break;
    rows.push(...parsed);
    await sleep(600);
  }

  const seen = new Set();
  const unique = rows.filter((row) => {
    if (seen.has(row.pblancId)) return false;
    seen.add(row.pblancId);
    return true;
  });

  const programs = [];
  const failed = [];
  let detailCalls = 0;

  for (const row of unique) {
    const period = parsePeriod(row.period);
    if (period.end && period.end < today) {
      log(`건너뜀(마감) ${row.title.slice(0, 40)}`);
      continue;
    }
    if (NON_FUNDING.test(row.title)) {
      // 학위 과정 모집처럼 지원금 공고가 아닌 글은 담지 않는다.
      log(`건너뜀(지원사업 아님) ${row.title.slice(0, 40)}`);
      continue;
    }

    let detail = null;
    if (detailCalls < detailLimit) {
      try {
        const html = await fetchHtml(buildDetailUrl(row.pblancId));
        detail = parseDetailPage(html);
        detailCalls += 1;
      } catch (error) {
        failed.push({ id: row.pblancId, error: error instanceof Error ? error.message : "unknown" });
      }
      await sleep(500);
    }

    programs.push(toProgram(row, detail, now));
  }

  programs.sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));
  const curated = applyCuration(programs);

  return {
    fetchedAt: now.toISOString(),
    generator: "scripts/funding-radar.mjs",
    source: {
      id: "bizinfo",
      label: "기업마당",
      listUrl: listUrl(1),
      note: "중소벤처기업부 기업마당 공개 공고 목록·상세. 원문 링크를 함께 표시합니다.",
    },
    statuses: [
      {
        id: "bizinfo",
        label: "기업마당",
        configured: true,
        lastFetchedAt: now.toISOString(),
        itemCount: curated.length,
      },
    ],
    stats: { listRows: rows.length, unique: unique.length, details: detailCalls, failed: failed.length },
    programs: curated,
  };
}

/* ────────────────────────────── 실행 ────────────────────────────── */

function parseArgs(argv) {
  const options = { pages: 5, detailLimit: 75, dry: false };
  for (const arg of argv) {
    if (arg === "--dry") options.dry = true;
    else if (arg.startsWith("--pages=")) options.pages = Number(arg.slice(8)) || 3;
    else if (arg.startsWith("--details=")) options.detailLimit = Number(arg.slice(10)) || 45;
  }
  return options;
}

export async function main() {
  const options = parseArgs(process.argv.slice(2));
  const log = (message) => console.log(`[funding-radar] ${message}`);

  log(`수집 시작 — 목록 ${options.pages}페이지, 상세 최대 ${options.detailLimit}건`);
  const result = await collect({
    pages: options.pages,
    detailLimit: options.detailLimit,
    now: new Date(),
    log,
  });

  const live = result.programs.filter((program) => program.dataOrigin === "live");
  log(`수집 완료 — ${live.length}건 (상세 ${result.stats.details}건, 실패 ${result.stats.failed}건)`);

  if (options.dry) {
    console.log(JSON.stringify(result.programs.slice(0, 3), null, 2));
    return result;
  }

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  log(`저장 — ${path.relative(ROOT, OUTPUT_PATH)}`);
  return result;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error("[funding-radar] 실패:", error);
    process.exitCode = 1;
  });
}
