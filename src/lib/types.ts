/**
 * 지원금365 도메인 타입.
 * 데이터 파이프라인(수집 어댑터) → 저장소 → 검색/필터 → 알림 매칭이
 * 모두 이 하나의 모델을 공유한다. 필드를 늘릴 때는 어댑터 정규화와
 * 시드 데이터, 매칭 엔진을 같은 커밋에서 함께 갱신한다.
 */

export const TARGETS = ["예비창업자", "소상공인", "중소기업", "개인"] as const;
export type Target = (typeof TARGETS)[number];

export const CATEGORIES = [
  "자금·융자",
  "사업화·창업",
  "R&D·기술",
  "수출·판로",
  "인력·교육",
  "컨설팅·멘토링",
  "시설·공간",
  "세무·회계",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const REGIONS = [
  "전국",
  "서울",
  "부산",
  "대구",
  "인천",
  "광주",
  "대전",
  "울산",
  "세종",
  "경기",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
] as const;
export type Region = (typeof REGIONS)[number];

export const AGE_BANDS = ["20대", "30대", "40대", "50대", "60대 이상"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const SOURCE_IDS = ["bizinfo", "kstartup", "bojo24", "sample"] as const;
export type SourceId = (typeof SOURCE_IDS)[number];

export interface ProgramSource {
  id: SourceId;
  /** 화면에 노출하는 출처 이름 */
  label: string;
  /** 공식 포털 주소 (원문 링크가 없을 때의 대체 목적지) */
  homepage: string;
}

export const SOURCES: Record<SourceId, ProgramSource> = {
  bizinfo: {
    id: "bizinfo",
    label: "기업마당",
    homepage: "https://www.bizinfo.go.kr",
  },
  kstartup: {
    id: "kstartup",
    label: "K-Startup",
    homepage: "https://www.k-startup.go.kr",
  },
  bojo24: {
    id: "bojo24",
    label: "보조금24",
    homepage: "https://www.gov.kr/portal/rcvfvrSvc/main",
  },
  sample: {
    id: "sample",
    label: "샘플 데이터",
    homepage: "/about",
  },
};

/** 데이터가 실제 공고인지, 화면 확인용 샘플인지 */
export type DataOrigin = "live" | "sample";

export interface Program {
  /** 출처별 원본 키를 해시한 안정적인 식별자 */
  id: string;
  title: string;
  /** 한두 문장 요약. 원문을 복사하지 않고 중립적으로 요약한다. */
  summary: string;
  /** 주관·수행 기관 */
  organization: string;
  source: SourceId;
  /** 공식 원문 신청/공고 링크 */
  sourceUrl: string;
  /** 공고가 안내하는 실제 온라인 접수 페이지 (없으면 원문 링크를 쓴다) */
  applicationUrl?: string;
  category: Category;
  targets: Target[];
  regions: Region[];
  /** 지원 규모를 짧게 표현한 문구 (예: "최대 1억원") */
  supportAmount?: string;
  applyStart: string | null;
  applyEnd: string | null;
  postedAt: string;
  /** 인기 정렬용 조회수. 수집 시점 값을 보관한다. */
  views: number;
  ageMin?: number;
  ageMax?: number;
  industries?: string[];
  tags?: string[];
  /** 공고문에서 확인한 창업연차 상한(년). 확인하지 못했으면 비어 있다. */
  yearsMax?: number;
  /** 공고문에서 확인한 연매출 상한(억원). 확인하지 못했으면 비어 있다. */
  revenueMaxEok?: number;
  /** 공고문에서 확인한 상시근로자 상한(명). 확인하지 못했으면 비어 있다. */
  employeesMax?: number;
  /** 대상이 키워드 추정인지. true면 "대상은 공고문 확인"으로 안내한다. */
  targetsInferred?: boolean;
  /** 공고에 적힌 마감 시각·유의 문구 (예: "2026.12.31(목) 18시 마감 · 예산 96.4% 소진") */
  applyNote?: string;
  /** 지원금 사용 기한 (예: "2027.2.26(금)까지") */
  usagePeriod?: string;
  /** 문의처 (예: "소상공인 경영안정 바우처 전용 콜센터 1533-0600") */
  contact?: string;
  /** 공고 원문에서 확인한 핵심 요약 (3~5줄) */
  highlights?: string[];
  /** 첫 화면 상단에 우선 노출할 레이더 포착 공고 */
  featured?: boolean;
  dataOrigin: DataOrigin;
  /** 수집기가 마지막으로 원본을 확인한 시각 (ISO) */
  collectedAt: string;
}

export type SortKey = "deadline" | "new" | "popular";

export interface ProgramQuery {
  q?: string;
  region?: Region;
  target?: Target;
  category?: Category;
  sort?: SortKey;
}

export interface ProgramCollection {
  programs: Program[];
  /** live = 실제 수집 데이터가 1건 이상, sample = 시드 데이터만 */
  origin: DataOrigin;
  collectedAt: string | null;
  /** 각 출처의 연동 상태를 사용자에게 정직하게 알리기 위한 정보 */
  sources: SourceStatus[];
}

export interface SourceStatus {
  id: SourceId;
  label: string;
  configured: boolean;
  lastFetchedAt: string | null;
  itemCount: number;
  error?: string;
}
