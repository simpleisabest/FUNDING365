import { NextResponse } from "next/server";
import { resolveAlertsKv } from "@/lib/alerts/kv";
import { getBroadcastSecret, getVapidConfig } from "@/lib/push/env";
import { deletePushSubscription, listPushSubscriptions } from "@/lib/push/store";
import { sendWebPush } from "@/lib/push/webpush";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 웹 푸시 전체 발송 — POST /api/push/broadcast
 *
 * 헤더: Authorization: Bearer <PUSH_BROADCAST_SECRET>
 * body: { title, body, url?, tag?, dryRun? }
 *
 * - 새 지원금이 열리거나 마감이 임박했을 때 레이더 작업이 이 주소로 알림을 보낸다.
 * - 구독이 사라진 기기(404/410)는 그 줄만 지운다.
 * - 시크릿이 설정되지 않았으면 항상 503 (열려 있지 않다).
 */
export async function POST(request: Request) {
  const secret = await getBroadcastSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: { code: "broadcast_disabled", message: "푸시 발송이 설정되지 않았습니다." } },
      { status: 503 },
    );
  }
  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json(
      { ok: false, error: { code: "unauthorized", message: "발송 권한이 없습니다." } },
      { status: 401 },
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_json", message: "요청 형식을 확인해 주세요." } },
      { status: 400 },
    );
  }

  const title = typeof payload.title === "string" ? payload.title.trim().slice(0, 80) : "";
  const body = typeof payload.body === "string" ? payload.body.trim().slice(0, 200) : "";
  const url = typeof payload.url === "string" && payload.url.startsWith("/") ? payload.url.slice(0, 200) : "/";
  const tag = typeof payload.tag === "string" ? payload.tag.trim().slice(0, 40) || "funding365" : "funding365";
  const dryRun = payload.dryRun === true;

  if (!title || !body) {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_input", message: "title 과 body 를 입력해 주세요." } },
      { status: 400 },
    );
  }

  try {
    const kv = await resolveAlertsKv();
    const subscriptions = await listPushSubscriptions(kv);

    if (dryRun) {
      return NextResponse.json({ ok: true, dryRun: true, devices: subscriptions.length });
    }

    const vapid = await getVapidConfig();
    if (!vapid) {
      return NextResponse.json(
        { ok: false, error: { code: "push_not_ready", message: "VAPID 키가 설정되지 않았습니다." } },
        { status: 503 },
      );
    }

    const summary = { devices: subscriptions.length, sent: 0, gone: 0, failed: 0 };
    for (const subscription of subscriptions) {
      try {
        const outcome = await sendWebPush({
          subscription: {
            endpoint: subscription.endpoint,
            p256dh: subscription.p256dh,
            auth: subscription.auth,
          },
          payload: {
            title,
            body,
            url,
            tag,
            icon: "/icon-192.png",
            badge: "/icon-192.png",
          },
          vapid,
          urgency: "high",
          ttl: 12 * 60 * 60,
        });
        if (outcome.gone) {
          summary.gone += 1;
          await deletePushSubscription(kv, subscription.id);
        } else {
          summary.sent += 1;
        }
      } catch {
        summary.failed += 1;
      }
    }

    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("[funding365] 웹 푸시 발송 실패:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { ok: false, error: { code: "storage_unavailable", message: "발송 중 오류가 났습니다." } },
      { status: 503 },
    );
  }
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: { code: "method_not_allowed", message: "POST로 발송해 주세요." } },
    { status: 405, headers: { allow: "POST" } },
  );
}
