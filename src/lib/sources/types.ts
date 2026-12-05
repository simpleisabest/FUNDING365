import type { Program, SourceId } from "@/lib/types";

/**
 * 공공데이터 수집 어댑터 계약.
 * 새 출처를 붙일 때는 이 인터페이스만 구현하고 collect.ts에 등록한다.
 * 어댑터는 "원본 응답 → Program" 정규화까지만 책임지고, 저장·알림은 하지 않는다.
 */

export type SourceEnv = Record<string, string | undefined>;

export interface FetchContext {
  now: Date;
  /** 한 번에 가져올 최대 건수 */
  limit: number;
  signal?: AbortSignal;
}

export interface SourceAdapter {
  id: SourceId;
  label: string;
  /** 필요한 환경변수가 모두 채워졌는지. false면 수집에서 건너뛴다. */
  isConfigured(env: SourceEnv): boolean;
  /** 인증키가 없을 때 로그에 남길 안내 문구 */
  configurationHint: string;
  fetchPrograms(env: SourceEnv, context: FetchContext): Promise<Program[]>;
}

export class SourceNotConfiguredError extends Error {
  constructor(readonly source: SourceId) {
    super(`source_not_configured:${source}`);
    this.name = "SourceNotConfiguredError";
  }
}

export function requireEnv(env: SourceEnv, key: string, source: SourceId): string {
  const value = env[key]?.trim();
  if (!value) throw new SourceNotConfiguredError(source);
  return value;
}

/** fetch에 타임아웃을 붙이고, 실패 시 어댑터가 이해할 수 있는 오류로 바꾼다. */
export async function fetchJson(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<unknown> {
  const { timeoutMs = 15_000, ...rest } = init;
  const response = await fetch(url, {
    ...rest,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      accept: "application/json",
      ...rest.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`upstream_${response.status}`);
  }

  const text = await response.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("upstream_invalid_json");
  }
}

/**
 * 공공데이터포털 계열 응답은 포장이 제각각이라 items 배열을 관대하게 찾아낸다.
 * (response.body.items.item / items.item / data / jsonArray)
 */
export function extractItems(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }
  if (!isRecord(payload)) return [];

  const candidates: unknown[] = [
    get(payload, "response.body.items.item"),
    get(payload, "response.body.items"),
    get(payload, "response.body.item"),
    get(payload, "body.items.item"),
    get(payload, "items.item"),
    get(payload, "items"),
    get(payload, "data"),
    get(payload, "jsonArray"),
    get(payload, "resultList"),
    get(payload, "list"),
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate.filter(isRecord);
    }
    if (isRecord(candidate)) {
      const nested = Object.values(candidate).find((value) => Array.isArray(value));
      if (Array.isArray(nested)) return nested.filter(isRecord);
      return [candidate];
    }
  }

  return [];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function get(record: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (isRecord(current)) return current[key];
    return undefined;
  }, record);
}
