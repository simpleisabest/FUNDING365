import raw from "@/data/global-benefits.json";
import {
  findCountry,
  searchCountryPrograms,
  type GlobalBenefitProgram,
  type GlobalBenefitsDataset,
  type GlobalCategory,
  type GlobalCountry,
  type GlobalFinderQuery,
  type GlobalProgramHit,
  type GlobalProgramStatus,
} from "@/lib/global-finder-core";

/**
 * 글로벌 내 돈 찾기 — 6개국 공식 지원금·환급·세액공제 안내 엔진(서버·API·테스트용).
 *
 * 데이터 원본: work/global-benefits-finder/data/countries.json (검증기 통과 후 복사)
 * 모든 항목은 공식 정부·공공기관 URL과 기준일(asOf)·확인일(verifiedAt)을 가진다.
 * 신용 심사 기반 대출·보증 상품은 담지 않는다.
 */

export * from "@/lib/global-finder-core";

export const globalBenefits = raw as unknown as GlobalBenefitsDataset;

export function getCountry(codeOrSlug: string | undefined): GlobalCountry {
  return findCountry(globalBenefits, codeOrSlug);
}

export function getCategory(id: string): GlobalCategory | undefined {
  return globalBenefits.categories.find((category) => category.id === id);
}

export function findGlobalPrograms(query: GlobalFinderQuery = {}): GlobalProgramHit[] {
  return searchCountryPrograms(getCountry(query.country), query);
}

/** 전체 국가의 프로그램 수 (홈·API 요약용) */
export function countGlobalPrograms(): number {
  return globalBenefits.countries.reduce((sum, country) => sum + country.programs.length, 0);
}

export type { GlobalBenefitProgram, GlobalBenefitsDataset, GlobalCountry, GlobalProgramStatus };
