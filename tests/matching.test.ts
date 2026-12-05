import { describe, expect, it } from "vitest";
import { MATCH_THRESHOLD, matchPrograms, scoreProgram } from "@/lib/matching";
import type { Program } from "@/lib/types";

const NOW = new Date("2026-12-05T09:00:00+09:00");

function makeProgram(overrides: Partial<Program> = {}): Program {
  return {
    id: "test-1",
    title: "소상공인 온라인 판로 지원",
    summary: "온라인 쇼핑몰 입점을 지원합니다.",
    organization: "테스트기관",
    source: "sample",
    sourceUrl: "https://example.com",
    category: "수출·판로",
    targets: ["소상공인"],
    regions: ["전국"],
    applyStart: "2026-11-20",
    applyEnd: "2026-12-20",
    postedAt: "2026-12-01T00:00:00+09:00",
    views: 100,
    dataOrigin: "sample",
    collectedAt: "2026-12-01T00:00:00+09:00",
    ...overrides,
  };
}

describe("매칭 점수", () => {
  it("전국 공고 + 대상 일치면 기본 통과 점수를 넘는다", () => {
    const scored = scoreProgram({ region: "서울", targets: ["소상공인"] }, makeProgram());
    expect(scored.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
    expect(scored.reasons.map((reason) => reason.code)).toContain("target");
  });

  it("지역이 맞지 않으면 0점", () => {
    const program = makeProgram({ regions: ["부산"] });
    const scored = scoreProgram({ region: "서울", targets: ["소상공인"] }, program);
    expect(scored.score).toBe(0);
    expect(scored.reasons).toHaveLength(0);
  });

  it("대상이 하나도 겹치지 않으면 0점", () => {
    const scored = scoreProgram({ region: "서울", targets: ["중소기업"] }, makeProgram());
    expect(scored.score).toBe(0);
  });

  it("분야가 맞으면 가점", () => {
    const withCategory = scoreProgram(
      { region: "서울", targets: ["소상공인"], categories: ["수출·판로"] },
      makeProgram(),
    );
    const withoutCategory = scoreProgram({ region: "서울", targets: ["소상공인"] }, makeProgram());
    expect(withCategory.score).toBeGreaterThan(withoutCategory.score);
  });

  it("연령 제한이 있는 공고는 나이대에 따라 가감된다", () => {
    const youth = makeProgram({ ageMin: 19, ageMax: 39 });
    const pass = scoreProgram({ region: "서울", targets: ["소상공인"], ageBand: "30대" }, youth);
    const fail = scoreProgram({ region: "서울", targets: ["소상공인"], ageBand: "60대 이상" }, youth);
    expect(pass.score).toBeGreaterThan(fail.score);
  });

  it("업종 키워드가 제목·요약에 있으면 최대 24점까지 오른다", () => {
    const program = makeProgram({
      title: "카페·음식점 온라인 판로 지원",
      summary: "카페와 음식점의 배달 채널 입점을 지원합니다.",
    });
    const scored = scoreProgram(
      { region: "서울", targets: ["소상공인"], industry: "카페, 음식점" },
      program,
    );
    const keyword = scored.reasons.find((reason) => reason.code === "keyword");
    expect(keyword?.points).toBe(16);
    expect(scored.score).toBeGreaterThanOrEqual(70);
  });

  it("설명 가능한 이유를 항상 남긴다", () => {
    const scored = scoreProgram(
      { region: "부산", targets: ["소상공인"], categories: ["수출·판로"] },
      makeProgram({ regions: ["부산"] }),
    );
    expect(scored.reasons.length).toBeGreaterThanOrEqual(3);
    for (const reason of scored.reasons) {
      expect(reason.label.length).toBeGreaterThan(0);
      expect(reason.points).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("매칭 목록", () => {
  it("기준 점수 미만은 제외하고 점수·마감 순으로 정렬한다", () => {
    const programs = [
      makeProgram({ id: "a", views: 10 }),
      makeProgram({ id: "b", applyEnd: "2026-12-08" }),
      makeProgram({ id: "c", regions: ["제주"] }),
    ];
    const matched = matchPrograms({ region: "서울", targets: ["소상공인"] }, programs, { now: NOW });
    expect(matched.map((item) => item.program.id)).not.toContain("c");
    expect(matched).toHaveLength(2);
    // 같은 점수면 마감이 가까운 공고가 먼저
    expect(matched[0]?.program.id).toBe("b");
  });

  it("마감된 공고는 기본적으로 알림 대상이 아니다", () => {
    const program = makeProgram({ applyEnd: "2026-12-01" });
    const matched = matchPrograms({ region: "서울", targets: ["소상공인"] }, [program], {
      now: NOW,
    });
    expect(matched).toHaveLength(0);
    const including = matchPrograms({ region: "서울", targets: ["소상공인"] }, [program], {
      now: NOW,
      includeClosed: true,
    });
    expect(including).toHaveLength(1);
  });
});
