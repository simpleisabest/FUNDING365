import { NextResponse } from "next/server";

import { clientAddress, rateLimit } from "@/lib/sponsor/rate-limit";
import { placeBid } from "@/lib/sponsor/service";

export const dynamic = "force-dynamic";

/** 한 사람이 10분에 8번까지. 자동화된 연속 입찰을 막는 최소 장치다. */
const LIMIT = 8;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid body");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "요청 형식이 올바르지 않습니다.", ok: false }, { status: 400 });
  }

  const address = clientAddress(request);
  const limit = rateLimit(`sponsor-bid:${address}`, LIMIT, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: "입찰 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.", ok: false },
      { headers: { "retry-after": String(limit.retryAfterSeconds) }, status: 429 },
    );
  }

  const slotId = typeof body.slotId === "string" ? body.slotId : "";
  const bidderKey = typeof body.bidderKey === "string" ? body.bidderKey : null;
  const result = await placeBid({ bidderKey, body, ipHash: null, slotId });
  if (!result.ok) {
    return NextResponse.json(
      { code: result.code, errors: result.errors, message: result.message, ok: false },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      bid: { amountKrw: result.bid.amountKrw, bidderKey: result.bid.bidderKey, id: result.bid.id, month: result.bid.month, status: result.bid.status },
      board: result.board,
      my: result.my,
      ok: true,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
