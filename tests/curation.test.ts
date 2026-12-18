import { describe, expect, it } from "vitest";
import {
  VOUCHER_APPLY_URL,
  VOUCHER_PROGRAM_ID,
  curateProgram,
  curatePrograms,
  featuredPrograms,
  isVoucherProgram,
} from "@/lib/programs/curation";
import type { Program } from "@/lib/types";

const RAW_VOUCHER: Program = {
  id: VOUCHER_PROGRAM_ID,
  title: "소상공인 경영안정 바우처 지원사업 시행 수정 공고",
  summary: "소상공인의 경영부담 완화를 위한 사업입니다.",
  organization: "소상공인시장진흥공단",
  source: "bizinfo",
  sourceUrl:
    "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128398",
  applicationUrl: "https://voucher.sbiz24.kr/coming-soon",
  category: "세무·회계",
  targets: ["소상공인"],
  targetsInferred: false,
  regions: ["전국"],
  applyStart: null,
  applyEnd: null,
  postedAt: "2026-12-15T00:00:00+09:00",
  views: 100,
  dataOrigin: "live",
  collectedAt: "2026-12-17T20:26:05.756Z",
};

const NOW = new Date("2026-12-18T09:00:00+09:00");

describe("소상공인 경영안정 바우처 큐레이션", () => {
  it("마감일·지원 금액·신청 주소를 수정 공고 기준으로 채운다", () => {
    const curated = curateProgram(RAW_VOUCHER);
    expect(curated.applyEnd).toBe("2026-12-31");
    expect(curated.supportAmount).toBe("최대 25만 원");
    expect(curated.applicationUrl).toBe(VOUCHER_APPLY_URL);
    expect(curated.category).toBe("자금·융자");
    expect(curated.revenueMaxEok).toBe(1.04);
    expect(curated.featured).toBe(true);
    expect(curated.highlights?.length).toBeGreaterThanOrEqual(3);
    expect(curated.summary).toContain("2026년 12월 31일");
    expect(curated.summary).toContain("96.4%");
    expect(curated.applyNote).toContain("18시");
    expect(curated.contact).toContain("1533-0600");
  });

  it("공고번호가 같거나 제목에 프로그램 이름이 있으면 바우처로 인식한다", () => {
    expect(isVoucherProgram({ id: VOUCHER_PROGRAM_ID, title: "아무 제목" })).toBe(true);
    expect(isVoucherProgram({ id: "other", title: "「소상공인 경영안정 바우처」 안내" })).toBe(true);
    expect(isVoucherProgram({ id: "other", title: "청년 창업 지원" })).toBe(false);
  });

  it("레이더 목록에 바우처가 빠졌어도 마감 전이면 기본 레코드로 채운다", () => {
    const list = curatePrograms([], NOW);
    const voucher = list.find((program) => program.id === VOUCHER_PROGRAM_ID);
    expect(voucher).toBeTruthy();
    expect(voucher?.applyEnd).toBe("2026-12-31");
    expect(voucher?.featured).toBe(true);
  });

  it("마감(2027-01-01)이 지나면 첫 화면 노출 대상에서 빠진다", () => {
    const afterDeadline = new Date("2027-01-01T09:00:00+09:00");
    const curated = curatePrograms([RAW_VOUCHER], afterDeadline);
    expect(featuredPrograms(curated, afterDeadline)).toHaveLength(0);
    // 마감 전에는 첫 화면 노출 대상으로 잡힌다
    expect(featuredPrograms(curatePrograms([RAW_VOUCHER], NOW), NOW)).toHaveLength(1);
  });

  it("다른 공고는 건드리지 않는다", () => {
    const other: Program = { ...RAW_VOUCHER, id: "bizinfo-other", title: "청년 창업 지원" };
    expect(curateProgram(other)).toBe(other);
  });
});
