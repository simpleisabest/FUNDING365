import type { Program, SourceId } from "@/lib/types";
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
import { fetchJson, extractItems, type FetchContext, type SourceEnv } from "@/lib/sources/types";

/**
 * 공공데이터포털 계열(K-Startup, 보조금24) 응답을 Program으로 바꾸는 공용 정규화기.
 * 기관마다 필드명이 달라서 별칭 목록으로 흡수한다. 실제 서비스키를 발급받으면
 * `docs/operations.md`의 절차대로 응답 필드를 확인하고 ALIASES만 손보면 된다.
 */

export interface AliasMap {
  id: string[];
  title: string[];
  summary: string[];
  organization: string[];
  startDate: string[];
  endDate: string[];
  url: string[];
  postedAt: string[];
  views: string[];
  target: string[];
  region: string[];
}

export function normalizeGenericItem(
  source: SourceId,
  aliases: AliasMap,
  item: Record<string, unknown>,
  now: Date = new Date(),
): Program | null {
  const title = stripHtml(pick(item, aliases.title) ?? "");
  if (!title) return null;

  const summaryRaw = stripHtml(pick(item, aliases.summary) ?? "");
  const organization = pick(item, aliases.organization) ?? SOURCES[source].label;

  const explicitStart = pick(item, aliases.startDate);
  const explicitEnd = pick(item, aliases.endDate);
  const ranged = parseDateRange([explicitStart, explicitEnd].filter(Boolean).join(" ~ "));
  const fallback = parseDateRange(explicitStart ?? explicitEnd);

  const start = ranged.start ?? fallback.start;
  const end = ranged.end ?? (ranged.start ? null : fallback.end);

  const targetText = pick(item, aliases.target) ?? "";
  const regionText = pick(item, aliases.region) ?? "";
  const text = `${title} ${summaryRaw} ${targetText} ${regionText}`;

  const externalId =
    pick(item, aliases.id) ?? `${title}|${organization}|${start ?? ""}|${end ?? ""}`;

  const postedRaw = pick(item, aliases.postedAt);
  const postedAt =
    postedRaw && !Number.isNaN(Date.parse(postedRaw))
      ? new Date(postedRaw).toISOString()
      : now.toISOString();

  const viewsRaw = pick(item, aliases.views);
  const views = viewsRaw && /^\d+$/.test(viewsRaw) ? Number(viewsRaw) : 0;

  const url = pick(item, aliases.url);
  const sourceUrl =
    url && (url.startsWith("http://") || url.startsWith("https://"))
      ? url
      : SOURCES[source].homepage;

  return {
    id: stableProgramId(source, externalId),
    title,
    summary:
      truncate(summaryRaw, 200) || "지원 대상과 신청 기간은 공식 공고 원문에서 확인하세요.",
    organization,
    source,
    sourceUrl,
    category: inferCategory(text),
    targets: inferTargets(`${targetText} ${title} ${summaryRaw}`),
    regions: inferRegions(`${regionText} ${title}`),
    applyStart: start,
    applyEnd: end,
    postedAt,
    views,
    ...inferAgeLimit(text),
    industries: [],
    tags: [],
    dataOrigin: "live",
    collectedAt: now.toISOString(),
  };
}

export async function fetchGenericPrograms(options: {
  source: SourceId;
  env: SourceEnv;
  urlKey: string;
  keyKey: string;
  keyParam: string;
  aliases: AliasMap;
  context: FetchContext;
}): Promise<Program[]> {
  const { source, env, urlKey, keyKey, keyParam, aliases, context } = options;
  const base = env[urlKey]?.trim();
  const key = env[keyKey]?.trim();
  if (!base || !key) return [];

  const url = new URL(base);
  url.searchParams.set(keyParam, key);
  url.searchParams.set("numOfRows", String(Math.min(Math.max(context.limit, 1), 500)));
  url.searchParams.set("pageNo", "1");
  if (!url.searchParams.has("type")) url.searchParams.set("type", "json");

  const payload = await fetchJson(url.toString(), { signal: context.signal });
  return extractItems(payload)
    .map((item) => normalizeGenericItem(source, aliases, item, context.now))
    .filter((program): program is Program => program !== null);
}
