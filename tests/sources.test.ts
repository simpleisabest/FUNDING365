import { describe, expect, it } from "vitest";
import {
  inferAgeLimit,
  inferCategory,
  inferRegions,
  inferTargets,
  parseDateRange,
  stableProgramId,
  stripHtml,
  truncate,
} from "@/lib/sources/normalize";
import { extractItems } from "@/lib/sources/types";
import { normalizeBizinfoItem } from "@/lib/sources/bizinfo";
import { normalizeGenericItem } from "@/lib/sources/generic";
import type { AliasMap } from "@/lib/sources/generic";

describe("날짜 범위 파싱", () => {
  it("하이픈·점·한글 표기를 모두 읽는다", () => {
    expect(parseDateRange("2026-12-01 ~ 2026-12-31")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(parseDateRange("2026.12.01 ~ 2026.12.31")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(parseDateRange("2026년 12월 1일 ~ 12월 31일")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
  });

  it("두 번째 날짜에 연도가 없어도 첫 날짜의 연도를 쓴다", () => {
    expect(parseDateRange("2026.11.20 ~ 12.05")).toEqual({
      start: "2026-11-20",
      end: "2026-12-05",
    });
  });

  it("시각이 붙어 있어도 날짜만 남긴다", () => {
    expect(parseDateRange("2026-12-01 09:00 ~ 2026-12-31 18:00")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
  });

  it("상시·예산 소진 표기는 날짜 없음", () => {
    expect(parseDateRange("상시")).toEqual({ start: null, end: null });
    expect(parseDateRange("예산 소진 시까지")).toEqual({ start: null, end: null });
    expect(parseDateRange(null)).toEqual({ start: null, end: null });
  });
});

describe("분류 추론", () => {
  it("키워드로 분야를 고른다", () => {
    expect(inferCategory("중소기업 정책자금 융자 지원")).toBe("자금·융자");
    expect(inferCategory("2026 예비창업패키지 사업화 지원")).toBe("사업화·창업");
    expect(inferCategory("AI 바우처 기술개발")).toBe("R&D·기술");
    expect(inferCategory("온라인 쇼핑몰 입점 수출 지원")).toBe("수출·판로");
    expect(inferCategory("세무·회계 무료 상담")).toBe("세무·회계");
  });

  it("지원 대상을 고른다", () => {
    expect(inferTargets("소상공인 대상")).toContain("소상공인");
    expect(inferTargets("예비창업자 모집")).toContain("예비창업자");
    expect(inferTargets("중소기업 R&D")).toContain("중소기업");
  });

  it("지역을 찾고, 없으면 전국으로 본다", () => {
    expect(inferRegions("부산 지역 소상공인")).toEqual(["부산"]);
    expect(inferRegions("전국 소상공인")).toEqual(["전국"]);
  });

  it("연령 제한을 읽는다", () => {
    expect(inferAgeLimit("만 39세 이하 청년")).toEqual({ min: 19, max: 39 });
    expect(inferAgeLimit("만 19세 이상")).toEqual({ min: 19, max: 120 });
    expect(inferAgeLimit("만 19세 ~ 34세")).toEqual({ min: 19, max: 34 });
    expect(inferAgeLimit("관련 없음")).toEqual({});
  });
});

describe("정리 도구", () => {
  it("HTML을 평문으로 만든다", () => {
    expect(stripHtml("<p>지원&nbsp;사업<br/>안내</p>")).toBe("지원 사업 안내");
  });

  it("긴 문자열을 자른다", () => {
    expect(truncate("가".repeat(30), 10)).toBe(`${"가".repeat(9)}…`);
    expect(truncate("짧음", 10)).toBe("짧음");
  });

  it("같은 원본 키는 항상 같은 ID가 된다", () => {
    expect(stableProgramId("bizinfo", "PBLANC-1")).toBe(stableProgramId("bizinfo", "PBLANC-1"));
    expect(stableProgramId("bizinfo", "PBLANC-1")).not.toBe(stableProgramId("bizinfo", "PBLANC-2"));
    expect(stableProgramId("bizinfo", "PBLANC-1")).toMatch(/^bizinfo-[0-9a-f]{16}$/);
  });
});

describe("응답 items 추출", () => {
  it("공공데이터포털 포장을 관대하게 벗긴다", () => {
    expect(extractItems([{ a: 1 }, { b: 2 }])).toHaveLength(2);
    expect(extractItems({ jsonArray: [{ a: 1 }] })).toHaveLength(1);
    expect(extractItems({ response: { body: { items: { item: [{ a: 1 }, { b: 2 }] } } } })).toHaveLength(2);
    expect(extractItems({ data: [{ a: 1 }] })).toHaveLength(1);
    expect(extractItems({})).toHaveLength(0);
    expect(extractItems(null)).toHaveLength(0);
  });
});

describe("기업마당 정규화", () => {
  const item = {
    pblancId: "PBLN_0000000001",
    pblancNm: "2026년 소상공인 <b>정책자금</b> 지원사업",
    jrsdInsttNm: "소상공인시장진흥공단",
    excInsttNm: "",
    bsnsSumryCn: "소상공인의 경영 안정을 위한 융자 지원",
    reqstBeginEndDe: "2026.11.20 ~ 12.05",
    hashtags: "#소상공인,#정책자금,#융자",
    pblancUrl: "https://www.bizinfo.go.kr/web/example",
    creatPnttm: "2026-11-19 10:00:00",
    inqireCnt: "1523",
  };

  const program = normalizeBizinfoItem(item, new Date("2026-12-05T09:00:00+09:00"));

  it("필수 필드를 채운다", () => {
    expect(program).not.toBeNull();
    expect(program?.title).toBe("2026년 소상공인 정책자금 지원사업");
    expect(program?.organization).toBe("소상공인시장진흥공단");
    expect(program?.source).toBe("bizinfo");
    expect(program?.dataOrigin).toBe("live");
    expect(program?.applyStart).toBe("2026-11-20");
    expect(program?.applyEnd).toBe("2026-12-05");
    expect(program?.views).toBe(1523);
    expect(program?.category).toBe("자금·융자");
    expect(program?.targets).toContain("소상공인");
    expect(program?.tags).toContain("정책자금");
    expect(program?.sourceUrl).toBe("https://www.bizinfo.go.kr/web/example");
  });

  it("제목이 없으면 버린다", () => {
    expect(normalizeBizinfoItem({ pblancId: "x" })).toBeNull();
  });

  it("상대 경로 링크는 기업마당 도메인을 붙인다", () => {
    const relative = normalizeBizinfoItem({ ...item, pblancUrl: "/web/detail.do?id=1" });
    expect(relative?.sourceUrl).toBe("https://www.bizinfo.go.kr/web/detail.do?id=1");
  });

  it("링크가 없으면 공식 포털 첫 화면으로 보낸다", () => {
    const noUrl = normalizeBizinfoItem({ ...item, pblancUrl: "" });
    expect(noUrl?.sourceUrl).toBe("https://www.bizinfo.go.kr");
  });
});

describe("범용 정규화(K-Startup/보조금24)", () => {
  const aliases: AliasMap = {
    id: ["bizPbancSn"],
    title: ["bizPbancNm"],
    summary: ["bizSumry"],
    organization: ["pbancInstNm"],
    startDate: ["aplyBgnDe"],
    endDate: ["aplyEndDe"],
    url: ["bizPbancUrl"],
    postedAt: ["regDt"],
    views: ["inqCnt"],
    target: ["sprtTrgtNm"],
    region: ["suptReginNm"],
  };

  it("분리된 시작·종료일을 합친다", () => {
    const program = normalizeGenericItem(
      "kstartup",
      aliases,
      {
        bizPbancSn: "1",
        bizPbancNm: "예비창업패키지",
        bizSumry: "사업화 자금 지원",
        pbancInstNm: "창업진흥원",
        aplyBgnDe: "2026-11-01",
        aplyEndDe: "2026-12-15",
        bizPbancUrl: "https://www.k-startup.go.kr/example",
        regDt: "2026-10-30",
        inqCnt: "900",
        sprtTrgtNm: "예비창업자",
        suptReginNm: "서울",
      },
      new Date("2026-12-05T09:00:00+09:00"),
    );

    expect(program?.applyStart).toBe("2026-11-01");
    expect(program?.applyEnd).toBe("2026-12-15");
    expect(program?.regions).toEqual(["서울"]);
    expect(program?.targets).toContain("예비창업자");
    expect(program?.source).toBe("kstartup");
  });

  it("URL이 http가 아니면 공식 포털로 대체한다", () => {
    const program = normalizeGenericItem(
      "bojo24",
      aliases,
      { bizPbancSn: "2", bizPbancNm: "보조금 안내", bizPbancUrl: "javascript:alert(1)" },
      new Date(),
    );
    expect(program?.sourceUrl).toBe("https://www.gov.kr/portal/rcvfvrSvc/main");
  });
});
