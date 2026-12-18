import { NextResponse } from "next/server";
import { resolveAlertsKv } from "@/lib/alerts/kv";
import { rateLimit } from "@/lib/rate-limit";
import {
  linkPushToLead,
  normalizePushSubscription,
  savePushSubscription,
} from "@/lib/push/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LEAD_KEY_PATTERN = /^lead:[0-9a-f]{32}$/;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/**
 * 브라우저 웹 푸시 구독 저장 — POST /api/push/subscribe
 *
 * body: { subscription: { endpoint, keys: { p256dh, auth } }, leadKey? }
 *  - 간편 알림 신청(성명+전화번호) 직후 브라우저가 구독을 만들면 여기로 보낸다.
 *  - 같은 기기(끝점)는 한 줄로 유지되고, KV(ALERTS_KV)의 push:sub:<해시> 에 저장한다.
 */
export async function POST(request: Request) {
  const limit = rateLimit(`push-sub:${clientIp(request)}`, { limit: 15, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "rate_limited", message: "잠시 후 다시 시도해 주세요." } },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_json", message: "요청 형식을 확인해 주세요." } },
      { status: 400 },
    );
  }

  const normalized = await normalizePushSubscription(payload);
  if (!normalized.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_subscription", message: normalized.error, field: normalized.field } },
      { status: 422 },
    );
  }

  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const rawLeadKey = typeof record.leadKey === "string" ? record.leadKey.trim() : "";
  const leadKey = LEAD_KEY_PATTERN.test(rawLeadKey) ? rawLeadKey : undefined;
  const name = typeof record.name === "string" ? record.name.trim().slice(0, 20) : undefined;

  try {
    const kv = await resolveAlertsKv();
    const saved = await savePushSubscription(kv, normalized.value, {
      leadKey,
      name,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    if (leadKey) await linkPushToLead(kv, leadKey, saved.id);
    return NextResponse.json({ ok: true, subscribed: true, id: saved.id });
  } catch (error) {
    console.error("[funding365] 웹 푸시 구독 저장 실패:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      {
        ok: false,
        error: { code: "storage_unavailable", message: "알림 구독을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." },
      },
      { status: 503 },
    );
  }
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: { code: "method_not_allowed", message: "POST로 구독해 주세요." } },
    { status: 405, headers: { allow: "POST" } },
  );
}
