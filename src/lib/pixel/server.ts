import {
  normalizePixelEvent,
  normalizePixelPath,
  pixelEvents,
  sanitizePixelMetadata,
  PIXEL_VISITOR_PATTERN,
  type PixelEventName,
} from "./core";

/**
 * 자체 재방문 픽셀 수집 지점(POST /api/pixel/event).
 *
 * - 개인 식별 정보는 받지 않는다. 본문에서 허용된 이벤트·경로·짧은 메타데이터만 읽는다.
 * - 같은 출처의 JSON 요청만 받고, 본문 크기와 호출량을 제한한다.
 * - 저장은 인스턴스 메모리의 최근 기록까지다(코스트 제로). 영구 저장이 필요해지면
 *   이 파일의 recordPixelEvent 만 저장소로 바꾸면 된다.
 */

const MAX_BODY_BYTES = 2048;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_REQUESTS = 600;

type PixelRecord = Readonly<{
  at: number;
  event: PixelEventName;
  path: string;
  returning: boolean;
  identified: boolean;
}>;

const recentEvents: PixelRecord[] = [];
const eventCounts: Partial<Record<PixelEventName, number>> = {};
let rateWindowStart = Date.now();
let rateWindowCount = 0;

function takeRateToken(now = Date.now()): boolean {
  if (now - rateWindowStart >= RATE_WINDOW_MS) {
    rateWindowStart = now;
    rateWindowCount = 0;
  }
  rateWindowCount += 1;
  return rateWindowCount <= RATE_LIMIT_REQUESTS;
}

function recordPixelEvent(record: PixelRecord): void {
  eventCounts[record.event] = (eventCounts[record.event] ?? 0) + 1;
  recentEvents.push(record);
  if (recentEvents.length > 100) recentEvents.shift();
}

/** 운영 점검용 집계. 개인 식별 정보도, 방문자 ID 도 담지 않는다. */
export function pixelSnapshot(): Readonly<{
  counts: Partial<Record<PixelEventName, number>>;
  recent: readonly PixelRecord[];
}> {
  return { counts: { ...eventCounts }, recent: recentEvents.slice(-20) };
}

/** 테스트용 초기화. */
export function resetPixelStoreForTest(): void {
  recentEvents.length = 0;
  for (const key of Object.keys(eventCounts) as PixelEventName[]) delete eventCounts[key];
  rateWindowStart = Date.now();
  rateWindowCount = 0;
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost: string;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    originHost = parsed.host;
  } catch {
    return false;
  }
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    ?.trim();
  return Boolean(host) && originHost === host;
}

async function readLimitedBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  const text = await request.text();
  return text.length > MAX_BODY_BYTES ? null : text;
}

function statusBody(): Record<string, unknown> {
  return {
    ok: true,
    endpoint: "/api/pixel/event",
    policy: "fail-closed",
    events: pixelEvents,
    externalPixels: {
      meta: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
      ga4: Boolean(process.env.NEXT_PUBLIC_GA_ID ?? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
    },
    counts: pixelSnapshot().counts,
  };
}

export async function handlePixelEvent(request: Request): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return json(200, statusBody());
  if (method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });

  if (!isSameOrigin(request)) return json(403, { ok: false, error: "origin_rejected" });

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return json(415, { ok: false, error: "json_required" });
  }

  if (!takeRateToken()) return json(429, { ok: false, error: "rate_limited" });

  const raw = await readLimitedBody(request);
  if (raw === null) return json(413, { ok: false, error: "payload_too_large" });

  let payload: unknown;
  try {
    payload = JSON.parse(raw) as unknown;
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return json(400, { ok: false, error: "invalid_payload" });
  }

  const input = payload as Record<string, unknown>;
  const event = normalizePixelEvent(input.event);
  if (!event) return json(400, { ok: false, error: "unknown_event", allowed: pixelEvents });

  const path = normalizePixelPath(input.path);
  const metadata = sanitizePixelMetadata(input.metadata);
  const visitor =
    typeof input.visitor === "string" && PIXEL_VISITOR_PATTERN.test(input.visitor) ? input.visitor : null;
  const returning = Boolean(visitor) && input.returning === true;

  recordPixelEvent({ at: Date.now(), event, path, returning, identified: Boolean(visitor) });
  if (event === "page_view" && returning) {
    recordPixelEvent({ at: Date.now(), event: "revisit", path, returning: true, identified: true });
  }

  return json(200, {
    ok: true,
    recorded: true,
    event,
    returning,
    identified: Boolean(visitor),
    // 마케팅 수신 동의 없이는 알림·메시지 발송 대상이 될 수 없다(Fail-Closed).
    messagingEligible: false,
    metadata,
  });
}
