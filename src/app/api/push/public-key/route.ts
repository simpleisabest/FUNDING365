import { NextResponse } from "next/server";
import { getVapidConfig } from "@/lib/push/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 웹 푸시 VAPID 공개키 — GET /api/push/public-key
 *
 * 브라우저가 pushManager.subscribe({ applicationServerKey }) 에 쓰는 공개키다.
 * 공개키는 원래 공개값이라 인증 없이 내려도 안전하고, 개인키(VAPID_PRIVATE_KEY)는
 * 절대 응답에 싣지 않는다.
 */
export async function GET() {
  const vapid = await getVapidConfig();
  if (!vapid) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "push_not_ready", message: "웹 푸시 설정이 아직 준비되지 않았어요. 잠시 후 다시 시도해 주세요." },
      },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    { ok: true, publicKey: vapid.publicKey, subject: vapid.subject },
    { headers: { "cache-control": "no-store" } },
  );
}
