#!/usr/bin/env node
/**
 * 0원 정부·국세청·공공기관 실시간 레이더.
 *
 * 유료 API·인증키·사람 손 없이 공개된 공식 누리집의 목록·RSS·공개 JSON만 읽어
 * "오늘 올라온 정부 소식"을 한 파일로 모은다.
 *
 * 수집 출처 (모두 0원 공개)
 *   nts        국세청 보도자료·보도설명·공지사항        https://www.nts.go.kr
 *   president  대통령실 뉴스룸 브리핑                    https://www.president.go.kr/briefings
 *   mss        중소벤처기업부 보도자료·사업공고          https://www.mss.go.kr/site/smba
 *   korea      대한민국 정책브리핑 보도자료              https://www.korea.kr/briefing/pressReleaseList.do
 *   seoul      서울특별시 보도자료 RSS (지자체)          https://news.seoul.go.kr/gov/feed
 *   bizinfo    기업마당 공개 공고 (기존 funding-radar.json 재사용)  https://www.bizinfo.go.kr
 *   sbiz       소상공인시장진흥공단 공고 (기업마당 공고 중 기관명으로 분류)
 *
 * 지키는 선
 *   - robots.txt 가 막지 않은 공개 목록만, 하루 1회, 순차 요청 + 간격으로 읽는다.
 *   - 원문을 통째로 복사하지 않는다. 제목·출처·날짜·링크와 160자 이내 짧은 요약만 담는다.
 *   - 모든 항목에 원문 링크(url)와 출처(sourceLabel)를 남긴다. 확인 못 한 값은 비운다.
 *   - 마크다운 기호(** ## ]( 등)는 글에서 걷어 낸다. 경쟁사 실명·수익보장 문구는 넣지 않는다.
 *   - 회원(사업자) 사이트·영문 심사 사이트에는 아무것도 쓰지 않는다. 이 파일은 지원금365 전용이다.
 *
 * 실행
 *   node scripts/gov-radar.mjs            # 전체 수집 → src/data/gov-radar.json + public/gov-radar.json
 *   node scripts/gov-radar.mjs --dry      # 파일을 쓰지 않고 결과만 확인
 *   node scripts/gov-radar.mjs --limit=80 # 항목 수 상한
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUTPUT_PATH = path.join(ROOT, "src", "data", "gov-radar.json");
export const PUBLIC_PATH = path.join(ROOT, "public", "gov-radar.json");
export const FUNDING_RADAR_PATH = path.join(ROOT, "src", "data", "funding-radar.json");

const USER_AGENT = "Funding365-GovRadar/1.0 (+https://fund.bizaito.com; contact support@fund.bizaito.com)";
const CTA = {
  url: "https://autoaction.site",
  label: "내 사업 홍보·자동화 상담 보기",
  text: "정부 소식을 읽고 우리 가게에 맞춰 움직이고 싶다면, 홍보·홈페이지·자동화 상담을 받아 보세요.",
};

export const CATEGORIES = [
  "세금·연말정산",
  "지원금·공고",
  "소상공인·중기부",
  "정부정책",
  "대통령실",
  "지자체",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ────────────────────────────── 텍스트 도구 ────────────────────────────── */

export function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&nbsp;/g, " ")
    .replace(/&middot;/g, "·")
    .replace(/&hellip;/g, "…")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, "&");
}

/** 태그를 걷어 내고 공백을 정리한 순수 텍스트. 마크다운 기호도 함께 걷어 낸다. */
export function cleanText(value) {
  if (!value) return "";
  let text = decodeEntities(value);
  text = decodeEntities(text); // &amp;nbsp; 처럼 두 번 인코딩된 값을 한 번 더 푼다.
  text = text.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  text = text.replace(/<[^>]+>/g, " ");
  text = text.replace(/[\u00a0\t\r\n]+/g, " ");
  text = text.replace(/\*\*/g, "").replace(/__/g, "").replace(/`/g, "");
  text = text.replace(/\]\(/g, " ").replace(/\[|\]/g, " ");
  text = text.replace(/(^|\s)#{1,6}\s*/g, "$1");
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

/** 짧은 요약 — 문장 경계에서 자른다. 원문 전문은 옮기지 않는다. */
export function summarize(value, max = 160) {
  let text = cleanText(value);
  // 보도자료 머리말(보도 시점·배포)을 걷어 낸다.
  text = text.replace(/^(국세청\s*)?(보도참고자료|보도자료)\s*/g, "");
  text = text.replace(/보도\s*시점\s*[\d./\s()주월화수목금토일:~]+배포\s*[\d./\s()주월화수목금토일:~]+/g, " ");
  text = text.replace(/\s+/g, " ").trim();
  const bullet = text.search(/[□○◈◇?·■▶]/);
  if (bullet >= 0 && bullet < 80) text = text.slice(bullet + 1).trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("다. "), cut.lastIndexOf("요. "));
  if (lastSentence >= max * 0.55) return cut.slice(0, lastSentence + 1).trim();
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

function toIsoDate(raw) {
  const m = String(raw ?? "").match(/(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/);
  if (!m) return null;
  const [, y, mo, d] = m;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00+09:00`;
}

function toIsoDateTime(raw) {
  const m = String(raw ?? "").match(/(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return toIsoDate(raw);
  const [, y, mo, d, h, mi, s] = m;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:${mi}:${s ?? "00"}+09:00`;
}

export function itemId(sourceId, key) {
  return `${sourceId}-${createHash("sha1").update(String(key)).digest("hex").slice(0, 12)}`;
}

export function normalizeTitle(title) {
  return cleanText(title).replace(/[\s"'“”‘’·ㆍ.,:;!?()\[\]~\-—…]/g, "").toLowerCase();
}

/** 카테고리 분류 — 출처와 제목·요약 키워드로만 판정한다. */
export function classify(item) {
  const text = `${item.title} ${item.summary ?? ""}`;
  if (item.sourceId === "president") return "대통령실";
  if (item.sourceId === "seoul") return "지자체";
  if (item.sourceId === "nts") return "세금·연말정산";
  if (item.sourceId === "bizinfo") {
    if (/소상공인|자영업|전통시장/.test(text)) return "소상공인·중기부";
    if (/지방자치|시|군|구|도\s/.test(item.organization ?? "")) return "지자체";
    return "지원금·공고";
  }
  if (item.channel === "사업공고") return /소상공인|자영업|전통시장/.test(text) ? "소상공인·중기부" : "지원금·공고";
  if (/소상공인|자영업|전통시장|중소기업|중기부|스타트업|창업/.test(text)) return "소상공인·중기부";
  if (/세금|세제|연말정산|종합소득세|부가가치세|납세|환급|징수|체납|현금영수증/.test(text)) return "세금·연말정산";
  if (/지원금|지원사업|공모|모집 공고|보조금|바우처|융자/.test(text)) return "지원금·공고";
  return "정부정책";
}

/* ────────────────────────────── HTTP ────────────────────────────── */

async function fetchText(url, { timeout = 25_000, headers = {}, attempts = 2 } = {}) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      const response = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          "accept-language": "ko-KR,ko;q=0.9",
          ...headers,
        },
        redirect: "follow",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      if (i + 1 < attempts) await sleep(800);
    }
  }
  throw lastError;
}

async function postForm(url, fields, { timeout = 25_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "user-agent": USER_AGENT,
        "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
        "x-requested-with": "XMLHttpRequest",
        referer: "https://www.president.go.kr/briefings",
      },
      body: new URLSearchParams(fields).toString(),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

/* ────────────────────────────── 1) 국세청 ────────────────────────────── */

const NTS_BOARDS = [
  { bbsId: "1028", mi: "2201", channel: "보도자료", detail: true },
  { bbsId: "1041", mi: "2203", channel: "보도설명", detail: false },
  { bbsId: "1011", mi: "2207", channel: "공지사항", detail: false },
];

export function parseNtsList(html, channel) {
  const rows = html.split(/<tr[^>]*>/i).slice(1);
  const items = [];
  for (const row of rows) {
    if (!/data-table="subject"/.test(row)) continue;
    const idMatch = row.match(/<a[^>]*data-id="(\d+)"[^>]*title="([^"]*)"/);
    if (!idMatch) continue;
    const [, nttSn, rawTitle] = idMatch;
    if (!rawTitle.trim() || /^(공지|안내)$/.test(rawTitle.trim())) continue;
    const deptMatch = row.match(/<td data-table="write">([\s\S]*?)<\/td>/);
    const dateMatch = row.match(/<td data-table="date">([\s\S]*?)<\/td>/);
    items.push({
      nttSn,
      title: cleanText(rawTitle),
      department: deptMatch ? cleanText(deptMatch[1]) : "",
      publishedAt: toIsoDate(dateMatch ? cleanText(dateMatch[1]) : ""),
      channel,
    });
  }
  return items;
}

export function parseNtsDetail(html) {
  const cont = html.match(/<div class="bbsV_cont">([\s\S]*?)<\/div>\s*<\/div>/);
  const body = cont ? cont[1] : html;
  return summarize(body, 160);
}

async function collectNts() {
  const items = [];
  for (const board of NTS_BOARDS) {
    const listUrl = `https://www.nts.go.kr/nts/na/ntt/selectNttList.do?mi=${board.mi}&bbsId=${board.bbsId}`;
    const html = await fetchText(listUrl);
    const rows = parseNtsList(html, board.channel).slice(0, 10);
    for (const row of rows) {
      const url = `https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?mi=${board.mi}&bbsId=${board.bbsId}&nttSn=${row.nttSn}`;
      let summary = "";
      if (board.detail) {
        try {
          await sleep(250);
          const detailHtml = await fetchText(url);
          summary = parseNtsDetail(detailHtml);
        } catch {
          summary = "";
        }
      }
      items.push({
        id: itemId("nts", `${board.bbsId}-${row.nttSn}`),
        sourceId: "nts",
        sourceLabel: "국세청",
        channel: row.channel,
        title: row.title,
        summary,
        organization: row.department || "국세청",
        publishedAt: row.publishedAt,
        url,
        dataOrigin: "live",
      });
    }
    await sleep(250);
  }
  return items;
}

/* ────────────────────────────── 2) 대한민국 정책브리핑 ────────────────────────────── */

export function parseKoreaList(html) {
  const items = [];
  const blocks = html.split(/<li>\s*<a href="\/briefing\/pressReleaseView\.do\?newsId=/).slice(1);
  for (const block of blocks) {
    const nid = block.match(/^(\d+)/)?.[1];
    if (!nid) continue;
    const titleMatch = block.match(/<strong>([\s\S]*?)<\/strong>/);
    const leadMatch = block.match(/<span class="lead">([\s\S]*?)<\/span>\s*<span class="source">/);
    const sourceMatch = block.match(/<span class="source">\s*<span>([\s\S]*?)<\/span>\s*<span>([\s\S]*?)<\/span>/);
    if (!titleMatch) continue;
    items.push({
      newsId: nid,
      title: cleanText(titleMatch[1]),
      summary: summarize(leadMatch ? leadMatch[1] : "", 160),
      publishedAt: toIsoDate(sourceMatch ? cleanText(sourceMatch[1]) : ""),
      organization: sourceMatch ? cleanText(sourceMatch[2]) : "정부부처",
      url: `https://www.korea.kr/briefing/pressReleaseView.do?newsId=${nid}`,
    });
  }
  return items;
}

async function collectKorea() {
  const feeds = [
    { url: "https://www.korea.kr/briefing/pressReleaseList.do", label: "전체" },
    { url: "https://www.korea.kr/briefing/pressReleaseList.do?repCode=A00032", label: "중소벤처기업부" },
    { url: "https://www.korea.kr/briefing/pressReleaseList.do?repCode=B00004", label: "국세청" },
  ];
  const seen = new Set();
  const items = [];
  for (const feed of feeds) {
    const html = await fetchText(feed.url);
    for (const row of parseKoreaList(html)) {
      if (seen.has(row.newsId)) continue;
      seen.add(row.newsId);
      items.push({
        id: itemId("korea", row.newsId),
        sourceId: "korea",
        sourceLabel: "대한민국 정책브리핑",
        channel: "보도자료",
        title: row.title,
        summary: row.summary,
        organization: row.organization,
        publishedAt: row.publishedAt,
        url: row.url,
        dataOrigin: "live",
      });
    }
    await sleep(300);
  }
  return items;
}

/* ────────────────────────────── 3) 대통령실 ────────────────────────────── */

export function parsePresident(data) {
  const list = Array.isArray(data?.data?.list) ? data.data.list : [];
  const items = [];
  for (const row of list) {
    const title = cleanText(row.SUBJECT ?? "");
    if (!title) continue;
    const code = String(row.BBS_CD ?? row.BBS_SEQ ?? "");
    items.push({
      id: itemId("president", code || title),
      sourceId: "president",
      sourceLabel: "대통령실",
      channel: "브리핑",
      title,
      summary: summarize(row.CONTENTS ?? "", 160),
      organization: "대통령실",
      publishedAt: toIsoDateTime(row.WRITE_DT || row.WRITE_DATE || ""),
      url: `https://www.president.go.kr/briefings/${code}`,
      dataOrigin: "live",
    });
  }
  return items;
}

async function collectPresident() {
  const text = await postForm("https://www.president.go.kr/ajaxf/frBoard/bbsViewGalleryList.do", {
    pageNo: "1",
    pagePerCnt: "16",
    MENU_CD: "nFSy219D",
    CONTENTS_CD: "vqNUjDNc",
    pSiteNo: "2",
    pBoardSeq: "2",
    SHORT_URL: "briefings",
  });
  return parsePresident(JSON.parse(text));
}

/* ────────────────────────────── 4) 중소벤처기업부 ────────────────────────────── */

export function parseMssList(html, cbIdx, channel) {
  const items = [];
  const rows = html.split(/<tr[^>]*onclick="doBbsFView\(/).slice(1);
  for (const row of rows) {
    const head = row.match(/^([\s\S]*?)\);"/);
    if (!head) continue;
    const ids = [...head[1].matchAll(/'([^']*)'/g)].map((m) => m[1]);
    const titleMatch = row.match(/<tr[^>]*title="([^"]*)"/) || row.match(/title="([^"]*)"/);
    if (!titleMatch || !ids[1]) continue;
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cleanText(m[1]));
    const date = cells.find((c) => /\d{4}\.\d{2}\.\d{2}/.test(c)) ?? "";
    const dept = cells.find((c) => /과$|실$|국$|팀$|본부$|청$|원$/.test(c)) ?? "";
    items.push({
      bcIdx: ids[1],
      title: cleanText(titleMatch[1]),
      department: dept,
      publishedAt: toIsoDate(date),
      url: `https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=${cbIdx}&bcIdx=${ids[1]}&parentSeq=${ids[1]}`,
      channel,
    });
  }
  return items;
}

export function parseMssDetail(html) {
  const match = html.match(/<textarea[^>]*id="editContents"[^>]*>([\s\S]*?)<\/textarea>/i);
  return summarize(match ? match[1] : "", 150);
}

async function collectMss() {
  const boards = [
    { cbIdx: "86", channel: "보도자료" },
    { cbIdx: "310", channel: "사업공고" },
  ];
  const items = [];
  for (const board of boards) {
    const html = await fetchText(`https://www.mss.go.kr/site/smba/ex/bbs/List.do?cbIdx=${board.cbIdx}`);
    for (const row of parseMssList(html, board.cbIdx, board.channel).slice(0, 10)) {
      let summary = "";
      try {
        await sleep(200);
        const detailHtml = await fetchText(row.url);
        summary = parseMssDetail(detailHtml);
      } catch {
        summary = "";
      }
      items.push({
        id: itemId("mss", `${board.cbIdx}-${row.bcIdx}`),
        sourceId: "mss",
        sourceLabel: "중소벤처기업부",
        channel: row.channel,
        title: row.title,
        summary,
        organization: row.department || "중소벤처기업부",
        publishedAt: row.publishedAt,
        url: row.url,
        dataOrigin: "live",
      });
    }
    await sleep(300);
  }
  return items;
}

/* ────────────────────────────── 5) 지자체 — 서울시 RSS ────────────────────────────── */

export function parseRss(xml, { sourceId, sourceLabel, limit = 12 }) {
  const items = [];
  const unwrap = (value) => String(value ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
  const blocks = xml.split(/<item>/i).slice(1);
  for (const block of blocks.slice(0, limit)) {
    const title = unwrap(block.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
    const link = unwrap(block.match(/<link>([\s\S]*?)<\/link>/i)?.[1]);
    const pub = unwrap(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1]);
    const creator = unwrap(block.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/i)?.[1]);
    const descMatch = unwrap(block.match(/<description>([\s\S]*?)<\/description>/i)?.[1]);
    if (!title || !link) continue;
    items.push({
      id: itemId(sourceId, link.trim()),
      sourceId,
      sourceLabel,
      channel: "보도자료",
      title: cleanText(title),
      summary: summarize(descMatch, 160),
      organization: cleanText(creator) || sourceLabel,
      publishedAt: toIsoDateTime(pub),
      url: link.trim(),
      dataOrigin: "live",
    });
  }
  return items;
}

async function collectSeoul() {
  const xml = await fetchText("https://news.seoul.go.kr/gov/feed");
  return parseRss(xml, { sourceId: "seoul", sourceLabel: "서울특별시", limit: 12 });
}

/* ────────────────────────────── 6) 기업마당·소진공 (기존 레이더 재사용) ────────────────────────────── */

export async function collectBizinfo(now = new Date()) {
  let snapshot;
  try {
    snapshot = JSON.parse(await readFile(FUNDING_RADAR_PATH, "utf8"));
  } catch {
    return [];
  }
  const programs = Array.isArray(snapshot?.programs) ? snapshot.programs : [];
  const today = now.toISOString().slice(0, 10);
  const items = [];
  for (const program of programs) {
    if (!program?.title || !program?.sourceUrl) continue;
    const end = typeof program.applyEnd === "string" ? program.applyEnd.slice(0, 10) : "";
    if (end && end < today) continue;
    const organization = cleanText(program.organization ?? "기업마당");
    const isSbiz = /소상공인시장진흥공단/.test(organization);
    items.push({
      id: itemId(isSbiz ? "sbiz" : "bizinfo", program.id ?? program.sourceUrl),
      sourceId: isSbiz ? "sbiz" : "bizinfo",
      sourceLabel: isSbiz ? "소상공인시장진흥공단" : "기업마당",
      channel: "지원사업 공고",
      title: cleanText(program.title),
      summary: summarize(program.summary ?? "", 140),
      organization,
      publishedAt: program.postedAt ?? program.collectedAt ?? snapshot.fetchedAt ?? null,
      url: program.sourceUrl,
      applyEnd: program.applyEnd ?? null,
      dataOrigin: "live",
    });
  }
  items.sort((a, b) => String(b.publishedAt ?? "").localeCompare(String(a.publishedAt ?? "")));
  return items.slice(0, 24);
}

/* ────────────────────────────── 조립 ────────────────────────────── */

function isSafeText(value) {
  return typeof value === "string" && !/\*\*|##|\]\(/.test(value);
}

export function buildSnapshot(collected, sources, { now = new Date(), limit = 120 } = {}) {
  const seen = new Map();
  const all = collected.flat();
  for (const item of all) {
    if (!item.title || !item.url) continue;
    const key = normalizeTitle(item.title);
    if (!key) continue;
    const existing = seen.get(key);
    if (existing) {
      // 같은 보도자료를 국세청·정책브리핑이 함께 올리면 먼저 들어온 원 출처를 남긴다.
      if (!existing.summary && item.summary) existing.summary = item.summary;
      continue;
    }
    const withCategory = { ...item, category: classify(item) };
    if (!withCategory.summary) delete withCategory.summary;
    if (!isSafeText(withCategory.title)) withCategory.title = cleanText(withCategory.title);
    if (withCategory.summary && !isSafeText(withCategory.summary)) withCategory.summary = cleanText(withCategory.summary);
    seen.set(key, withCategory);
  }
  const items = [...seen.values()]
    .sort((a, b) => Date.parse(b.publishedAt ?? 0) - Date.parse(a.publishedAt ?? 0))
    .slice(0, limit);

  const counts = Object.fromEntries(
    sources.map((source) => [source.id, items.filter((item) => item.sourceId === source.id || (source.id === "sbiz" && item.sourceId === "sbiz")).length]),
  );

  return {
    fetchedAt: now.toISOString(),
    generator: "scripts/gov-radar.mjs",
    title: "정부·국세청·공공기관 실시간 소식 레이더",
    note: "각 기관의 공개 목록·RSS·공개 브리핑만 하루 한 번 읽어 제목·출처·날짜·원문 링크와 짧은 요약으로 정리합니다. 내용은 원문 기관에서 확인하세요.",
    categories: CATEGORIES,
    cta: CTA,
    sources: sources.map((source) => ({ ...source, itemCount: counts[source.id] ?? 0 })),
    stats: {
      total: items.length,
      collected: all.length,
      byCategory: Object.fromEntries(
        CATEGORIES.map((category) => [category, items.filter((item) => item.category === category).length]),
      ),
    },
    items,
  };
}

async function safeCollect(label, fn, sources) {
  const started = new Date();
  try {
    const items = await fn();
    sources.push({ id: label.id, label: label.label, url: label.url, ok: true, itemCount: items.length, fetchedAt: started.toISOString() });
    console.log(`  ✓ ${label.label}: ${items.length}건`);
    return items;
  } catch (error) {
    sources.push({ id: label.id, label: label.label, url: label.url, ok: false, itemCount: 0, error: String(error?.message ?? error).slice(0, 200), fetchedAt: started.toISOString() });
    console.warn(`  ✗ ${label.label}: ${error?.message ?? error}`);
    return [];
  }
}

async function main() {
  const dry = process.argv.includes("--dry");
  const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) || 120 : 120;
  const now = new Date();
  console.log("0원 정부·국세청·공공기관 레이더 시작 —", now.toISOString());

  const sources = [];
  const collected = [];
  collected.push(await safeCollect({ id: "nts", label: "국세청", url: "https://www.nts.go.kr" }, collectNts, sources));
  collected.push(await safeCollect({ id: "president", label: "대통령실", url: "https://www.president.go.kr/briefings" }, collectPresident, sources));
  collected.push(await safeCollect({ id: "mss", label: "중소벤처기업부", url: "https://www.mss.go.kr/site/smba" }, collectMss, sources));
  collected.push(await safeCollect({ id: "korea", label: "대한민국 정책브리핑", url: "https://www.korea.kr/briefing/pressReleaseList.do" }, collectKorea, sources));
  collected.push(await safeCollect({ id: "seoul", label: "서울특별시", url: "https://news.seoul.go.kr/gov/feed" }, collectSeoul, sources));

  // 기업마당 스냅샷은 이미 funding-radar.mjs 가 수집한 파일을 그대로 읽는다(추가 요청 0회).
  const bizinfoItems = await safeCollect({ id: "bizinfo", label: "기업마당", url: "https://www.bizinfo.go.kr" }, () => collectBizinfo(now), sources);
  collected.push(bizinfoItems.filter((item) => item.sourceId === "bizinfo"));
  collected.push(bizinfoItems.filter((item) => item.sourceId === "sbiz"));
  sources.push({ id: "sbiz", label: "소상공인시장진흥공단", url: "https://www.bizinfo.go.kr", ok: true, itemCount: 0, fetchedAt: now.toISOString(), note: "소상공인시장진흥공단 공고는 기업마당 공개 공고 중 기관명으로 분류합니다." });

  const snapshot = buildSnapshot(collected, sources.filter((source, index, arr) => arr.findIndex((s) => s.id === source.id) === index), { now, limit });

  console.log(`\n수집 완료 — ${snapshot.stats.total}건 (원본 ${snapshot.stats.collected}건)`);
  console.log("카테고리:", snapshot.stats.byCategory);
  console.log("출처:", snapshot.sources.map((s) => `${s.label} ${s.itemCount}`).join(" · "));

  if (dry) {
    console.log(JSON.stringify(snapshot.items.slice(0, 3), null, 2));
    return;
  }
  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await mkdir(path.dirname(PUBLIC_PATH), { recursive: true });
  const json = JSON.stringify(snapshot, null, 2);
  await writeFile(OUTPUT_PATH, json + "\n", "utf8");
  await writeFile(PUBLIC_PATH, json + "\n", "utf8");
  console.log(`저장: ${path.relative(ROOT, OUTPUT_PATH)} · ${path.relative(ROOT, PUBLIC_PATH)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
