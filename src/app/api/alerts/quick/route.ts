import { NextResponse } from "next/server";
import { quickAlertSchema, saveQuickAlert, QUICK_CONSENT_VERSION } from "@/lib/alerts/quick";
import { resolveAlertsKv } from "@/lib/alerts/kv";
import { maskPhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { getVapidConfig } from "@/lib/push/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_048;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/**
 * 간편 알림 신청 — 성명 + 휴대폰 번호 두 칸.
 *
 * 받는 것: 성명, 휴대폰 번호, 동의 1개(개인정보 수집·이용 + 알림 수신), 유입 경로.
 * 하지 않는 것: 회원가입, 비밀번호, 이메일 수집, 즉시 문자·알림톡 발송.
 * 저장: Cloudflare KV(ALERTS_KV) — 키는 전화번호 해시(lead:<해시>)라 번호 원문이 키에 남지 않는다.
 */
export async function POST(request: Request) {
  const limit = rateLimit(`quick-alerts:${clientIp(request)}`, { limit: 8, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "rate_limited", message: "신청이 너무 많아요. 잠시 후 다시 시도해 주세요." } },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: { code: "payload_too_large", message: "요청이 너무 큽니다." } },
      { status: 413 },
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

  const parsed = quickAlertSchema.safeParse(payload);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join(".") || "form";
      if (!fields[field]) fields[field] = issue.message;
    }
    return NextResponse.json(
      {
        ok: false,
        error: { code: "invalid_input", message: "입력값을 확인해 주세요.", fields },
      },
      { status: 400 },
    );
  }

  let saved;
  try {
    const kv = await resolveAlertsKv();
    saved = await saveQuickAlert(kv, parsed.data);
  } catch (error) {
    console.error("[funding365] 간편 알림 저장 실패:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "storage_unavailable",
          message: "지금은 알림 신청을 저장할 수 없어요. 잠시 후 다시 시도해 주세요.",
        },
      },
      { status: 503 },
    );
  }

  const vapid = await getVapidConfig().catch(() => null);

  return NextResponse.json(
    {
      ok: true,
      id: saved.record.id,
      leadKey: saved.key,
      name: saved.record.name,
      maskedPhone: maskPhone(saved.record.phone),
      duplicate: saved.duplicate,
      webPushReady: Boolean(vapid),
      consents: {
        version: QUICK_CONSENT_VERSION,
        agreedAt: saved.record.consent.agreedAt,
      },
    },
    { status: saved.duplicate ? 200 : 201 },
  );
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: { code: "method_not_allowed", message: "POST로 신청해 주세요." } },
    { status: 405, headers: { allow: "POST" } },
  );
}
