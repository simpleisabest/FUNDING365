import type { Program } from "@/lib/types";
import { SOURCES } from "@/lib/types";
import {
  inferAgeLimit,
  inferCategory,
  inferRegions,
  inferTargets,
  parseDateRange,
  pick,
  stableProgramId,
  stripHtml,
  truncate,
} from "@/lib/sources/normalize";
import {
  extractItems,
  fetchJson,
  isRecord,
  requireEnv,
  type FetchContext,
  type SourceAdapter,
  type SourceEnv,
} from "@/lib/sources/types";

/**
 * 기업마당(bizinfo.go.kr) 지원사업 공고 어댑터.
 *
 * 공개 API: https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do?crtfcKey=…&dataType=json
 * - 응답 항목: pblancId, pblancNm, jrsdInsttNm, excInsttNm, bsnsSumryCn,
 *   reqstBeginEndDe, hashtags, pblancUrl, creatPnttm
 * - 필드명은 2026년 기준 공개 문서를 따랐고, 실제 응답으로 재확인해야 한다.
 */

const ENDPOINT = "https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do";

export function normalizeBizinfoItem(
  item: Record<string, unknown>,
  now: Date = new Date(),
): Program | null {
  const title = stripHtml(pick(item, ["pblancNm", "title", "subject"]) ?? "");
  if (!title) return null;

  const summaryRaw = stripHtml(
    pick(item, ["bsnsSumryCn", "summary", "description", "pblancCn"]) ?? "",
  );
  const organization =
    pick(item, ["jrsdInsttNm", "excInsttNm", "organization", "insttNm"]) ?? "기업마당";
  const period = pick(item, ["reqstBeginEndDe", "reqstDt", "applyPeriod", "period"]);
  const { start, end } = parseDateRange(period);
  const hashtags = pick(item, ["hashtags", "hashTag", "keyword"]) ?? "";
  const text = `${title} ${summaryRaw} ${hashtags}`;
  const externalId =
    pick(item, ["pblancId", "id", "sn"]) ?? `${title}|${organization}|${start ?? ""}|${end ?? ""}`;

  const postedRaw = pick(item, ["creatPnttm", "regDt", "postedAt"]);
  const postedAt = postedRaw && !Number.isNaN(Date.parse(postedRaw))
    ? new Date(postedRaw).toISOString()
    : now.toISOString();

  const viewsRaw = pick(item, ["inqireCnt", "views", "viewCnt"]);
  const views = viewsRaw && /^\d+$/.test(viewsRaw) ? Number(viewsRaw) : 0;

  const sourceUrl = pick(item, ["pblancUrl", "url", "link"]);

  return {
    id: stableProgramId("bizinfo", externalId),
    title,
    summary:
      truncate(summaryRaw, 200) ||
      "지원 대상과 신청 기간은 공식 공고 원문에서 확인하세요.",
    organization,
    source: "bizinfo",
    sourceUrl: normalizeUrl(sourceUrl) ?? SOURCES.bizinfo.homepage,
    category: inferCategory(text),
    targets: inferTargets(text),
    regions: inferRegions(text),
    applyStart: start,
    applyEnd: end,
    postedAt,
    views,
    ...inferAgeLimit(text),
    industries: hashtagList(hashtags),
    tags: hashtagList(hashtags).slice(0, 4),
    dataOrigin: "live",
    collectedAt: now.toISOString(),
  };
}

function hashtagList(value: string): string[] {
  return value
    .split(/[,;·#]+/)
    .map((tag) => tag.trim())
    .filter((tag) => tag.length >= 2)
    .slice(0, 6);
}

function normalizeUrl(value: string | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("/")) return `https://www.bizinfo.go.kr${value}`;
  return null;
}

export const bizinfoAdapter: SourceAdapter = {
  id: "bizinfo",
  label: "기업마당",
  configurationHint: "BIZINFO_API_KEY 를 설정하면 기업마당 공고를 수집합니다.",
  isConfigured(env: SourceEnv) {
    return Boolean(env.BIZINFO_API_KEY?.trim());
  },
  async fetchPrograms(env: SourceEnv, context: FetchContext): Promise<Program[]> {
    const key = requireEnv(env, "BIZINFO_API_KEY", "bizinfo");
    const url = new URL(env.BIZINFO_API_URL?.trim() || ENDPOINT);
    url.searchParams.set("crtfcKey", key);
    url.searchParams.set("dataType", "json");
    url.searchParams.set("searchCnt", String(Math.min(Math.max(context.limit, 1), 500)));

    const payload = await fetchJson(url.toString(), { signal: context.signal });
    const items = isRecord(payload) && Array.isArray(payload.jsonArray)
      ? payload.jsonArray.filter(isRecord)
      : extractItems(payload);

    return items
      .map((item) => normalizeBizinfoItem(item, context.now))
      .filter((program): program is Program => program !== null);
  },
};
