import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { collectPrograms } from "@/lib/sources/collect";
import { saveCollection } from "@/lib/programs/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function sameSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;

  const header = request.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const queryKey = new URL(request.url).searchParams.get("key") ?? "";
  return sameSecret(bearer, secret) || sameSecret(queryKey, secret);
}

/**
 * 공고 수집 스케줄러 엔드포인트.
 * Vercel Cron 또는 GitHub Actions가 CRON_SECRET과 함께 호출한다.
 * 설정된 어댑터가 하나도 없으면 아무 것도 저장하지 않고 그 사실을 그대로 알린다.
 */
async function run(request: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "cron_secret_missing",
          message: "CRON_SECRET 이 설정되지 않아 수집을 실행하지 않습니다.",
        },
      },
      { status: 503 },
    );
  }

  if (!authorized(request)) {
    return NextResponse.json(
      { ok: false, error: { code: "unauthorized", message: "인증에 실패했습니다." } },
      { status: 401 },
    );
  }

  const result = await collectPrograms({ limit: 300 });

  if (result.programs.length === 0) {
    return NextResponse.json({
      ok: true,
      stored: false,
      reason: "no_configured_sources",
      message:
        "설정된 공공데이터 API가 없어 저장하지 않았습니다. 화면은 기존 데이터/샘플을 유지합니다.",
      statuses: result.statuses,
      errors: result.errors,
      fetchedAt: result.fetchedAt,
    });
  }

  const target = await saveCollection({
    fetchedAt: result.fetchedAt,
    statuses: result.statuses,
    programs: result.programs,
  });

  return NextResponse.json({
    ok: true,
    stored: true,
    storage: target,
    itemCount: result.programs.length,
    liveCount: result.programs.filter((program) => program.dataOrigin === "live").length,
    statuses: result.statuses,
    errors: result.errors,
    fetchedAt: result.fetchedAt,
  });
}

export async function POST(request: Request) {
  return run(request);
}

export async function GET(request: Request) {
  return run(request);
}
