import snapshot from "@/data/gov-radar.json";

/**
 * 0원 정부·국세청·공공기관 실시간 소식 레이더 스냅샷.
 *
 * `scripts/gov-radar.mjs`가 국세청·대통령실·중소벤처기업부·대한민국 정책브리핑·
 * 서울특별시·기업마당의 공개 목록·RSS·공개 브리핑을 하루 한 번 읽어 만든 JSON을
 * 빌드 타임에 그대로 묶는다. 원문을 통째로 옮기지 않고 제목·출처·날짜·원문 링크와
 * 160자 이내 짧은 요약만 담는다.
 */

export interface GovRadarItem {
  id: string;
  sourceId: string;
  sourceLabel: string;
  channel: string;
  title: string;
  summary?: string;
  organization?: string;
  publishedAt?: string | null;
  url: string;
  category: string;
  applyEnd?: string | null;
  dataOrigin?: string;
}

export interface GovRadarSource {
  id: string;
  label: string;
  url: string;
  ok: boolean;
  itemCount: number;
  fetchedAt?: string;
  note?: string;
  error?: string;
}

export interface GovRadarSnapshot {
  fetchedAt: string;
  title: string;
  note: string;
  categories: string[];
  cta: { url: string; label: string; text: string };
  sources: GovRadarSource[];
  stats: {
    total: number;
    collected: number;
    byCategory: Record<string, number>;
  };
  items: GovRadarItem[];
}

export const GOV_RADAR_STALE_DAYS = 3;

function isItem(value: unknown): value is GovRadarItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as GovRadarItem;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.url === "string" &&
    typeof item.sourceLabel === "string"
  );
}

/** 화면이 쓰는 스냅샷. 항목이 없으면 null */
export function getGovRadar(): GovRadarSnapshot | null {
  const raw = snapshot as unknown as Partial<GovRadarSnapshot>;
  const items = Array.isArray(raw.items) ? raw.items.filter(isItem) : [];
  if (items.length === 0) return null;
  return {
    fetchedAt: typeof raw.fetchedAt === "string" ? raw.fetchedAt : items[0]?.publishedAt ?? new Date().toISOString(),
    title: raw.title ?? "정부·국세청·공공기관 실시간 소식 레이더",
    note: raw.note ?? "",
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    cta: {
      url: raw.cta?.url ?? "https://autoaction.site",
      label: raw.cta?.label ?? "내 사업 홍보·자동화 상담 보기",
      text: raw.cta?.text ?? "",
    },
    sources: Array.isArray(raw.sources) ? raw.sources : [],
    stats: {
      total: raw.stats?.total ?? items.length,
      collected: raw.stats?.collected ?? items.length,
      byCategory: raw.stats?.byCategory ?? {},
    },
    items,
  };
}

export function filterGovItems(items: GovRadarItem[], category: string | null): GovRadarItem[] {
  if (!category) return items;
  return items.filter((item) => item.category === category);
}

/** 마지막 수집 시각이 오래되었는지 — 화면에 정직하게 표시하기 위한 값 */
export function isGovRadarStale(fetchedAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!fetchedAt) return false;
  const time = Date.parse(fetchedAt);
  if (Number.isNaN(time)) return false;
  return now.getTime() - time > GOV_RADAR_STALE_DAYS * 86_400_000;
}

/** Asia/Seoul 기준 "12월 17일" 표기 */
export function formatGovDate(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
  }).format(date);
}
