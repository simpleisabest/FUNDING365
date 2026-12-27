import { describe, expect, it } from "vitest";
import { programMetaDescription, META_DESCRIPTION_MAX, META_DESCRIPTION_MIN } from "@/lib/programs/meta";
import type { Program } from "@/lib/types";
import radar from "@/data/funding-radar.json";

const base = {
  id: "bizinfo-test",
  title: "2027년 벤처나라제품 지정 신청 공고",
  summary: "2027년 벤처나라제품 지정 신청 공고",
  organization: "직접수행",
  source: "bizinfo",
  sourceUrl: "https://www.bizinfo.go.kr/",
  category: "사업화·창업",
  targets: ["중소기업"],
  regions: ["전국"],
  applyStart: "2026-12-21",
  applyEnd: "2027-01-20",
  postedAt: "2026-12-21T00:00:00+09:00",
  views: 0,
  dataOrigin: "live",
  collectedAt: "2026-12-27T00:00:00.000Z",
} as Program;

describe("공고 상세 meta description", () => {
  it("요약이 제목과 같아 짧으면 기관·대상·신청 기간을 붙여 50자 이상으로 만든다", () => {
    const text = programMetaDescription(base);
    expect(Array.from(text).length).toBeGreaterThanOrEqual(META_DESCRIPTION_MIN);
    expect(Array.from(text).length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(text).toContain("직접수행");
    expect(text).toContain("2026.12.21 ~ 2027.01.20");
  });

  it("이미 알맞은 길이의 요약은 그대로 쓴다", () => {
    const summary = "2027년 소상공인 경영안정 바우처는 연매출 1억 400만 원 미만 소상공인에게 최대 25만 원을 카드형 바우처로 지급합니다.";
    expect(programMetaDescription({ ...base, summary })).toBe(summary);
  });

  it("198자처럼 긴 요약은 170자 안에서 정리한다", () => {
    const summary = "가".repeat(198);
    expect(Array.from(programMetaDescription({ ...base, summary })).length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
  });

  it("기업마당 레이더 공고 75곳 모두 50~170자다", () => {
    const programs = (radar as { programs: Program[] }).programs;
    expect(programs.length).toBeGreaterThan(0);
    for (const program of programs) {
      const length = Array.from(programMetaDescription(program)).length;
      expect(length, `${program.id} ${program.title}`).toBeGreaterThanOrEqual(META_DESCRIPTION_MIN);
      expect(length, `${program.id} ${program.title}`).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    }
  });
});
