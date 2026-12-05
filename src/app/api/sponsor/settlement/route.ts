import { NextResponse } from "next/server";

import { runSettlement } from "@/lib/sponsor/service";

export const dynamic = "force-dynamic";

/**
 * 마감 정산 작업(Vercel Cron 하루 1회 + 관리자 수동 실행).
 * - Vercel Cron 은 CRON_SECRET 을 정했을 때 Authorization: Bearer <값> 을 보낸다.
 * - 값이 없으면 열리지 않는다. 정산은 되돌리기 어려운 기록(수상·승계)을 만들기 때문이다.
 */
function authorized(request: Request): boolean {
  const secret = process.env.SPONSOR_CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ message: "정산 작업 권한이 없습니다.", ok: false }, { status: 401 });
  }
  try {
    const result = await runSettlement();
    return NextResponse.json({ ok: true, ...result }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "정산 작업이 실패했습니다.", ok: false }, { status: 500 });
  }
}
