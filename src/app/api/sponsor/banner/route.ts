import { NextResponse } from "next/server";

import { getActiveBanner } from "@/lib/sponsor/service";

export const dynamic = "force-dynamic";

/** 사이트 지면 배너(게재 확정 광고 또는 자체 광고). 개인정보를 담지 않는다. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slotId = url.searchParams.get("slot")?.trim() ?? "";
  if (!slotId) return NextResponse.json({ message: "slot 파라미터가 필요합니다.", ok: false }, { status: 400 });
  const banner = await getActiveBanner(slotId);
  return NextResponse.json({ banner, ok: true }, { headers: { "cache-control": "no-store" } });
}
