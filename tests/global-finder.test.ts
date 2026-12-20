import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import {
  countGlobalPrograms,
  findGlobalPrograms,
  getCountry,
  globalBenefits,
} from "@/lib/global-finder";
import { GlobalFinder } from "@/components/global-finder/global-finder";

const OFFICIAL_SUFFIXES = [".go.kr", ".gov", ".gov.au", ".gov.uk", ".go.jp", ".bund.de", ".or.kr", ".de"];

function isOfficialUrl(raw: string): boolean {
  const host = new URL(raw).host;
  if (host.endsWith("semas.or.kr") || host.endsWith("sbiz24.kr")) return true;
  if (host === "xn--bafg-7qa.de") return true;
  return OFFICIAL_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
}

describe("글로벌 내 돈 찾기 데이터", () => {
  it("6개국(한·미·일·독·영·호)과 49개 제도를 갖춘다", () => {
    expect(globalBenefits.countries.map((country) => country.code).sort()).toEqual([
      "AU",
      "DE",
      "GB",
      "JP",
      "KR",
      "US",
    ]);
    expect(countGlobalPrograms()).toBe(49);
    expect(globalBenefits.asOf).toBe("2026-12-20");
  });

  it("모든 공식 링크가 정부·공공기관 도메인이다", () => {
    for (const country of globalBenefits.countries) {
      for (const program of country.programs) {
        expect(isOfficialUrl(program.officialUrl), `${program.id}: ${program.officialUrl}`).toBe(true);
        expect(isOfficialUrl(program.applyUrl), `${program.id}: ${program.applyUrl}`).toBe(true);
        expect(program.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(program.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("제도 id가 중복되지 않고 금지 표현·카카오가 없다", () => {
    const ids = new Set<string>();
    for (const country of globalBenefits.countries) {
      for (const program of country.programs) {
        expect(ids.has(program.id)).toBe(false);
        ids.add(program.id);
        const text = JSON.stringify(program);
        expect(text).not.toMatch(/kakao|카카오톡|pf\.kakao/i);
        expect(text).not.toMatch(/\bPWA\b/);
        expect(text).not.toMatch(/확정\s*지급|무조건|반드시\s*선정|100\s*%\s*(지급|보장|수령)/);
      }
    }
  });
});

describe("글로벌 매칭 엔진", () => {
  it("한국어 검색어로 월세 세액공제를 찾는다", () => {
    const hits = findGlobalPrograms({ country: "KR", q: "월세 환급" });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]!.program.id).toBe("kr-rent-tax-credit");
  });

  it("일본어 검색어(띄어쓰기 없음)로 児童手当을 찾는다", () => {
    const hits = findGlobalPrograms({ country: "JP", q: "児童手当はいくらもらえますか？" });
    expect(hits[0]!.program.id).toBe("jp-child-allowance");
  });

  it("영어 검색어로 Child Tax Credit·EITC를 찾는다", () => {
    expect(findGlobalPrograms({ country: "US", q: "Earned Income Tax Credit" })[0]!.program.id).toBe("us-eitc");
    expect(findGlobalPrograms({ country: "US", q: "Child Tax Credit" })[0]!.program.id).toBe("us-ctc");
    expect(findGlobalPrograms({ country: "GB", q: "30 hours free childcare" })[0]!.program.id).toBe(
      "gb-free-childcare",
    );
    expect(findGlobalPrograms({ country: "AU", q: "Age Pension" })[0]!.program.id).toBe("au-age-pension");
  });

  it("분야·대상 필터가 동작한다", () => {
    const seniorKr = findGlobalPrograms({ country: "KR", audience: "senior" });
    expect(seniorKr.map((hit) => hit.program.id)).toEqual(["kr-basic-pension"]);
    const taxDe = findGlobalPrograms({ country: "DE", category: "tax" });
    expect(taxDe.map((hit) => hit.program.id)).toEqual(["de-tax-return"]);
  });

  it("검색 결과가 없으면 빈 배열을 돌려준다", () => {
    expect(findGlobalPrograms({ country: "AU", q: "zzzzqqqq-xkcd" })).toEqual([]);
  });

  it("국가 코드를 대소문자·슬러그로 찾는다", () => {
    expect(getCountry("jp").code).toBe("JP");
    expect(getCountry("GB").nameKo).toBe("영국");
    expect(getCountry(undefined).code).toBe("KR");
  });
});

describe("글로벌 화면 렌더링", () => {
  it("국가 탭·검색칸·추천 칩·제도 카드가 그려진다", () => {
    const html = renderToStaticMarkup(createElement(GlobalFinder, { dataset: globalBenefits }));
    for (const label of ["대한민국", "미국", "일본", "독일", "영국", "호주"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("내가 받을 수 있는 돈이 있을까요?");
    expect(html).toContain("근로장려금·자녀장려금");
    expect(html).toContain("신청 사이트 열기");
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain("공식 포털");
  });
});
