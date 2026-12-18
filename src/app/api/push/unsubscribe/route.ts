import { NextResponse } from "next/server";
import { resolveAlertsKv } from "@/lib/alerts/kv";
import { deletePushSubscription, pushSubscriptionId } from "@/lib/push/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 웹 푸시 구독 해지 — POST /api/push/unsubscribe
 * body: { endpoint }  (브라우저 PushSubscription.endpoint)
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_json", message: "요청 형식을 확인해 주세요." } },
      { status: 400 },
    );
  }

  const endpoint =
    payload && typeof payload === "object"
      ? String((payload as Record<string, unknown>).endpoint ?? "")
      : "";
  if (!/^https:\/\/[^\s]{8,2048}$/i.test(endpoint)) {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_endpoint", message: "구독 주소가 올바르지 않습니다." } },
      { status: 422 },
    );
  }

  try {
    const kv = await resolveAlertsKv();
    await deletePushSubscription(kv, await pushSubscriptionId(endpoint));
    return NextResponse.json({ ok: true, unsubscribed: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "storage_unavailable", message: "잠시 후 다시 시도해 주세요." } },
      { status: 503 },
    );
  }
}
