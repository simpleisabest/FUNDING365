import { NextResponse } from "next/server";
import { ADAPTERS } from "@/lib/sources/collect";

export const dynamic = "force-dynamic";

/** 배포·모니터링용 상태 확인. 비밀값은 절대 노출하지 않는다. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "funding365",
    time: new Date().toISOString(),
    database: Boolean(process.env.DATABASE_URL),
    cronSecret: Boolean(process.env.CRON_SECRET),
    sources: ADAPTERS.map((adapter) => ({
      id: adapter.id,
      label: adapter.label,
      configured: adapter.isConfigured(process.env),
    })),
  });
}
