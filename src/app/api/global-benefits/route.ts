import { NextResponse } from "next/server";
import { findGlobalPrograms, getCountry, globalBenefits, STATUS_LABEL } from "@/lib/global-finder";

export const dynamic = "force-dynamic";

/**
 * 글로벌 내 돈 찾기 읽기 전용 API.
 * 돌피니 어댑터(2027-01-01 공개 후)와 외부 화면이 같은 데이터를 쓸 수 있게 연다.
 * 개인정보를 받지 않으며, 공식 원문 링크와 기준일만 돌려준다.
 *
 * 예: GET /api/global-benefits?country=jp&q=児童手当
 *     GET /api/global-benefits?country=us&category=tax&limit=5
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const countryParam = url.searchParams.get("country") ?? undefined;
  const category = url.searchParams.get("category") ?? undefined;
  const audience = url.searchParams.get("audience") ?? undefined;
  const q = url.searchParams.get("q") ?? undefined;
  const limitRaw = Number(url.searchParams.get("limit") ?? "0");
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(50, Math.floor(limitRaw)) : undefined;

  const country = getCountry(countryParam);
  const hits = findGlobalPrograms({ country: country.code, category, audience, q, limit });

  return NextResponse.json(
    {
      ok: true,
      asOf: globalBenefits.asOf,
      disclaimer: globalBenefits.disclaimer,
      country: {
        code: country.code,
        slug: country.slug,
        flag: country.flag,
        nameKo: country.nameKo,
        nameEn: country.nameEn,
      },
      total: hits.length,
      items: hits.map(({ program }) => ({
        id: program.id,
        title: program.title,
        titleLocal: program.titleLocal,
        org: program.org,
        category: program.category,
        audience: program.audience,
        benefitShort: program.benefitShort,
        benefitDetail: program.benefitDetail,
        summary: program.summary,
        eligibility: program.eligibility,
        howToApply: program.howToApply,
        applyPeriod: program.applyPeriod,
        status: program.status,
        statusLabel: STATUS_LABEL[program.status],
        statusNote: program.statusNote,
        officialUrl: program.officialUrl,
        applyUrl: program.applyUrl,
        asOf: program.asOf,
        verifiedAt: program.verifiedAt,
      })),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
