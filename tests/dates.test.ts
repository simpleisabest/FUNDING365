import { describe, expect, it } from "vitest";
import {
  dateKeyOffset,
  diffDays,
  formatDate,
  formatRange,
  getDeadlineInfo,
  isOpen,
  todayInKst,
  toDateKey,
} from "@/lib/dates";

const NOW = new Date("2026-12-05T09:00:00+09:00");

describe("한국 시간 날짜 계산", () => {
  it("UTC 시각이 달라도 서울 날짜를 기준으로 오늘을 계산한다", () => {
    // 2026-12-04 15:30 UTC = 2026-12-05 00:30 KST
    expect(todayInKst(new Date("2026-12-04T15:30:00Z"))).toBe("2026-12-05");
    // 2026-12-04 14:59 UTC = 2026-12-04 23:59 KST
    expect(todayInKst(new Date("2026-12-04T14:59:00Z"))).toBe("2026-12-04");
  });

  it("날짜 키를 정규화하고 잘못된 값은 null로 만든다", () => {
    expect(toDateKey("2026-12-31")).toBe("2026-12-31");
    expect(toDateKey("2026-12-31T23:59:59+09:00")).toBe("2026-12-31");
    expect(toDateKey("2026.12.31")).toBeNull();
    expect(toDateKey("")).toBeNull();
    expect(toDateKey(null)).toBeNull();
  });

  it("두 날짜의 일수 차이를 계산한다", () => {
    expect(diffDays("2026-12-05", "2026-12-31")).toBe(26);
    expect(diffDays("2026-12-31", "2026-12-05")).toBe(-26);
    expect(diffDays("2026-12-05", "2026-12-05")).toBe(0);
  });

  it("상대 날짜 오프셋이 월 경계를 넘어간다", () => {
    expect(dateKeyOffset(-5, new Date("2026-12-03T12:00:00+09:00"))).toBe("2026-11-28");
    expect(dateKeyOffset(30, new Date("2026-12-05T12:00:00+09:00"))).toBe("2027-01-04");
  });
});

describe("마감 배지", () => {
  it("종료일이 없으면 상시", () => {
    const info = getDeadlineInfo({ applyStart: "2026-01-01", applyEnd: null }, NOW);
    expect(info.tone).toBe("always");
    expect(info.label).toBe("상시");
    expect(info.daysLeft).toBeNull();
  });

  it("3일 이내는 urgent, 7일 이내는 soon", () => {
    expect(getDeadlineInfo({ applyStart: null, applyEnd: "2026-12-08" }, NOW).tone).toBe("urgent");
    expect(getDeadlineInfo({ applyStart: null, applyEnd: "2026-12-09" }, NOW).tone).toBe("soon");
    expect(getDeadlineInfo({ applyStart: null, applyEnd: "2026-12-13" }, NOW).tone).toBe("normal");
  });

  it("당일은 D-Day, 지난 날짜는 마감", () => {
    expect(getDeadlineInfo({ applyStart: null, applyEnd: "2026-12-05" }, NOW).label).toBe("D-Day");
    const closed = getDeadlineInfo({ applyStart: null, applyEnd: "2026-12-04" }, NOW);
    expect(closed.tone).toBe("closed");
    expect(closed.label).toBe("마감");
  });

  it("시작일이 미래면 접수 예정으로 표시한다", () => {
    const info = getDeadlineInfo({ applyStart: "2026-12-20", applyEnd: "2026-12-31" }, NOW);
    expect(info.tone).toBe("upcoming");
    expect(info.notStarted).toBe(true);
    expect(info.label).toBe("D-15");
  });

  it("마감된 공고는 isOpen이 false", () => {
    expect(isOpen({ applyStart: null, applyEnd: "2026-12-04" }, NOW)).toBe(false);
    expect(isOpen({ applyStart: null, applyEnd: "2026-12-05" }, NOW)).toBe(true);
    expect(isOpen({ applyStart: null, applyEnd: null }, NOW)).toBe(true);
  });
});

describe("날짜 표기", () => {
  it("점 표기와 범위 표기", () => {
    expect(formatDate("2026-12-31")).toBe("2026.12.31");
    expect(formatDate(null)).toBe("상시");
    expect(formatRange("2026-12-01", "2026-12-31")).toBe("2026.12.01 ~ 2026.12.31");
    expect(formatRange(null, null)).toBe("상시 접수");
    expect(formatRange("2026-12-01", null)).toBe("2026.12.01 ~ 상시");
  });
});
