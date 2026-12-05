import type { ProgramQuery } from "@/lib/types";

type ParamKey = "q" | "region" | "target" | "category" | "sort";
type ParamPatch = Partial<Record<ParamKey, string | null>>;

/**
 * 현재 검색 조건을 유지한 채 한 파라미터만 바꾼 URL을 만든다.
 * 필터 칩·정렬 탭이 모두 이 함수를 쓰므로, 조건을 바꿔도 다른 조건이 날아가지 않는다.
 */
export function buildProgramHref(query: ProgramQuery, patch: ParamPatch = {}): string {
  const current: Record<ParamKey, string | undefined> = {
    q: query.q,
    region: query.region,
    target: query.target,
    category: query.category,
    sort: query.sort,
  };

  const merged = { ...current, ...patch };
  const params = new URLSearchParams();
  for (const key of ["q", "region", "target", "category", "sort"] as ParamKey[]) {
    const value = merged[key];
    if (value && value.length > 0 && value !== "전체") params.set(key, value);
  }

  const search = params.toString();
  return search ? `/?${search}` : "/";
}

/** 상세 페이지에서 돌아갈 목록 URL (조건 유지) */
export function backToListHref(query: ProgramQuery): string {
  return buildProgramHref(query);
}
