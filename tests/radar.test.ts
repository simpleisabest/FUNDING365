import { describe, expect, it } from "vitest";

// 수집 스크립트는 순수 Node ESM이다. 파서 함수만 가져와 표 구조 변화에 대비한다.
const radar = (await import("../scripts/funding-radar.mjs")) as unknown as {
  parsePeriod: (text: string) => { start: string | null; end: string | null };
  parseListRows: (html: string) => {
    pblancId: string;
    field: string;
    title: string;
    period: string;
    organization: string;
    views: number;
  }[];
  inferRegions: (title: string, text?: string) => string[];
  inferYearsMax: (text: string) => number | undefined;
  inferRevenueMaxEok: (text: string) => number | undefined;
  inferEmployeesMax: (text: string) => number | undefined;
  inferSupportAmount: (text: string) => string | undefined;
  classifyCategory: (field: string, text?: string) => string;
  hashtagsFrom: (html: string) => string[];
  stableProgramId: (source: string, id: string) => string;
};

const LIST_FIXTURE = `
<table><tbody>
  <tr>
    <td>1118</td>
    <td>기술</td>
    <td class="txt_l">
      <a href="/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128284" title="이동">
        [전북] 2027년 전북 지역특화형 스마트공장 구축지원 사업 공고
      </a>
    </td>
    <td>2026-12-07 ~ 2027-01-06</td>
    <td>중소벤처기업부</td>
    <td>전북테크노파크</td>
    <td>2026-12-07</td>
    <td>1,740</td>
  </tr>
  <tr>
    <td>1117</td>
    <td>인력</td>
    <td class="txt_l">
      <a href="/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128283">청년 창업 교육 프로그램</a>
    </td>
    <td>상시</td>
    <td>중소벤처기업부</td>
    <td>창업진흥원</td>
    <td>2026-12-06</td>
    <td>18</td>
  </tr>
  <tr>
    <td>설명 행</td>
    <td>값</td>
  </tr>
</tbody></table>
`;

describe("레이더 목록 파서", () => {
  it("표 구조에서 공고만 뽑아낸다", () => {
    const rows = radar.parseListRows(LIST_FIXTURE);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      pblancId: "PBLN_000000000128284",
      field: "기술",
      title: "[전북] 2027년 전북 지역특화형 스마트공장 구축지원 사업 공고",
      period: "2026-12-07 ~ 2027-01-06",
      organization: "전북테크노파크",
      views: 1740,
    });
  });

  it("공고 ID가 없으면 버린다", () => {
    const rows = radar.parseListRows("<tr><td>설명</td></tr>");
    expect(rows).toHaveLength(0);
  });
});

describe("레이더 날짜 파서", () => {
  it("하이픈·점 표기를 모두 읽는다", () => {
    expect(radar.parsePeriod("2026-12-04 ~ 2026-12-28")).toEqual({
      start: "2026-12-04",
      end: "2026-12-28",
    });
    expect(radar.parsePeriod("2026.12.04 ~ 12.28")).toEqual({
      start: "2026-12-04",
      end: "2026-12-28",
    });
  });

  it("상시는 비워 둔다", () => {
    expect(radar.parsePeriod("상시")).toEqual({ start: null, end: null });
    expect(radar.parsePeriod("-")).toEqual({ start: null, end: null });
  });

  it("날짜가 하나뿐이면 마감일로 단정하지 않는다", () => {
    expect(radar.parsePeriod("2026-12-04")).toEqual({ start: "2026-12-04", end: null });
  });
});

describe("레이더 지역·조건 추론", () => {
  it("제목의 지역 표기를 가장 먼저 믿는다", () => {
    expect(radar.inferRegions("[전북] 스마트공장 공고")).toEqual(["전북"]);
    expect(radar.inferRegions("[전남광주] 통합 공고")).toEqual(["전남", "광주"]);
    expect(radar.inferRegions("전국 공모", "서울과 부산에서 진행")).toEqual(["서울", "부산"]);
    expect(radar.inferRegions("2027년 수출 지원")).toEqual(["전국"]);
  });

  it("창업연차·매출·고용 한도를 읽는다", () => {
    expect(radar.inferYearsMax("창업 7년 이내 소상공인")).toBe(7);
    expect(radar.inferYearsMax("업력 3년 미만 기업")).toBe(3);
    expect(radar.inferRevenueMaxEok("연 매출 5억원 이하")).toBe(5);
    expect(radar.inferRevenueMaxEok("매출액 8,000만원 이하")).toBe(0.8);
    expect(radar.inferEmployeesMax("상시근로자 5인 이하")).toBe(5);
    expect(radar.inferYearsMax("지원 대상 없음")).toBeUndefined();
  });

  it("지원 규모 문구만 뽑고, 없으면 비운다", () => {
    expect(radar.inferSupportAmount("최대 1억원 지원")).toBe("최대 1억원");
    expect(radar.inferSupportAmount("최대 5,000만원")).toBe("최대 5,000만원");
    expect(radar.inferSupportAmount("공고문 참조")).toBeUndefined();
  });

  it("지원분야를 카테고리로 옮긴다", () => {
    expect(radar.classifyCategory("금융", "정책자금 융자")).toBe("자금·융자");
    expect(radar.classifyCategory("기술", "스마트공장 구축")).toBe("R&D·기술");
    expect(radar.classifyCategory("", "수출 판로 개척")).toBe("수출·판로");
  });

  it("해시태그는 태그 목록에서만 읽는다 (CSS 색상값 제외)", () => {
    const html = `
      <style>.a{color:#005d92}</style>
      <li class='tag_li_list0'><span>#풀스택 양자컴퓨팅 시스템</span></li>
      <li class='tag_li_list1'><span>#양자컴퓨터</span></li>
    `;
    expect(radar.hashtagsFrom(html)).toEqual(["풀스택 양자컴퓨팅 시스템", "양자컴퓨터"]);
  });
});

describe("공고 식별자", () => {
  it("같은 공고는 다시 수집해도 같은 ID다", () => {
    const first = radar.stableProgramId("bizinfo", "PBLN_000000000128285");
    const second = radar.stableProgramId("bizinfo", "PBLN_000000000128285");
    expect(first).toBe(second);
    expect(first).toMatch(/^bizinfo-[0-9a-f]{16}$/);
  });
});
