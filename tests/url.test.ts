import { describe, expect, it } from "vitest";
import { buildProgramHref } from "@/lib/url";

describe("검색 URL 만들기", () => {
  it("조건이 없으면 루트", () => {
    expect(buildProgramHref({})).toBe("/");
  });

  it("조건을 유지하면서 한 값만 바꾼다", () => {
    const query = { q: "정책자금", region: "서울", target: "소상공인" } as const;
    expect(buildProgramHref(query, { category: "자금·융자" })).toBe(
      `/?q=${encodeURIComponent("정책자금")}&region=${encodeURIComponent("서울")}&target=${encodeURIComponent("소상공인")}&category=${encodeURIComponent("자금·융자")}`,
    );
  });

  it("null을 주면 그 조건만 지운다", () => {
    const href = buildProgramHref({ q: "창업", region: "부산" }, { region: null });
    expect(href).toBe(`/?q=${encodeURIComponent("창업")}`);
  });

  it("전체·빈 값은 URL에 넣지 않는다", () => {
    expect(buildProgramHref({ target: "개인" }, { target: null })).toBe("/");
    expect(buildProgramHref({ q: "" })).toBe("/");
  });

  it("정렬 기본값은 생략한다", () => {
    expect(buildProgramHref({}, { sort: "deadline" })).toBe("/?sort=deadline");
    expect(buildProgramHref({ sort: "new" }, { sort: null })).toBe("/");
  });
});
