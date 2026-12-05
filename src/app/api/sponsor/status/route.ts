import { NextResponse } from "next/server";

import { getSlotView } from "@/lib/sponsor/service";

export const dynamic = "force-dynamic";

/**
 * 슬롯 하나의 공개 현황(폴링용).
 * 업체명·연락처는 내보내지 않는다. 금액·순위·마감 시각과, 게재가 확정된 광고의 상호만 포함한다.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slotId = url.searchParams.get("slot")?.trim() ?? "";
  const bidderKey = url.searchParams.get("bidder")?.trim() ?? null;
  if (!slotId) return NextResponse.json({ message: "slot 파라미터가 필요합니다.", ok: false }, { status: 400 });

  try {
    const view = await getSlotView(slotId, bidderKey);
    if (!view) return NextResponse.json({ message: "없는 광고 자리입니다.", ok: false }, { status: 404 });
    return NextResponse.json({ ok: true, ...view }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "현황을 불러오지 못했습니다.", ok: false }, { status: 503 });
  }
}
