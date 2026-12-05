import { NextResponse } from "next/server";
import { getProgramCollection } from "@/lib/programs/store";
import { filterPrograms, parseProgramQuery } from "@/lib/filters";
import { getDeadlineInfo } from "@/lib/dates";

export const dynamic = "force-dynamic";

/**
 * 읽기 전용 공고 API. 다른 화면(추후 앱·위젯)이 같은 데이터를 쓸 수 있게 열어 둔다.
 * 개인정보는 포함하지 않는다.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params: Record<string, string | undefined> = {};
  for (const key of ["q", "region", "target", "category", "sort"]) {
    const value = url.searchParams.get(key);
    if (value) params[key] = value;
  }

  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  const query = parseProgramQuery(params);
  const now = new Date();
  const collection = await getProgramCollection(now);
  const { items, total } = filterPrograms(collection.programs, query, now);

  const start = (page - 1) * limit;
  const pageItems = items.slice(start, start + limit);

  return NextResponse.json({
    ok: true,
    origin: collection.origin,
    collectedAt: collection.collectedAt,
    total: items.length,
    availableTotal: total,
    page,
    limit,
    hasMore: start + limit < items.length,
    items: pageItems.map((program) => ({
      id: program.id,
      title: program.title,
      summary: program.summary,
      organization: program.organization,
      category: program.category,
      targets: program.targets,
      regions: program.regions,
      supportAmount: program.supportAmount ?? null,
      applyStart: program.applyStart,
      applyEnd: program.applyEnd,
      deadline: getDeadlineInfo(program, now),
      postedAt: program.postedAt,
      views: program.views,
      source: program.source,
      sourceUrl: program.sourceUrl,
      dataOrigin: program.dataOrigin,
    })),
  });
}
