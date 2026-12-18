import type { Program } from "@/lib/types";
import { getDeadlineInfo, isOpen } from "@/lib/dates";

/**
 * 레이더가 긁어 온 공고 중 **꼭 챙겨야 할 공고**를 공고 원문 기준으로 바로잡는 큐레이션.
 *
 * 왜 필요한가
 * - 0원 레이더(scripts/funding-radar.mjs)는 기업마당 목록의 '신청기간' 칸을 그대로 읽는다.
 *   그런데 소상공인 경영안정 바우처처럼 "예산 소진 시까지"로 적힌 공고는 기간 칸에 날짜가
 *   없어서 마감일이 비고, 상세 페이지의 신청 사이트 주소도 임시 주소(/coming-soon)로 잡힌다.
 * - 그래서 수정 공고(2026.12.15)에서 확인한 마감일·지원 금액·자격·사용처를 여기서 채운다.
 * - 매일 자동 갱신되는 스냅샷(funding-radar.json) 위에 읽을 때마다 적용되므로,
 *   레이더가 다시 돌아도 값이 사라지지 않는다. (같은 규칙을 수집 스크립트에도 둔다)
 *
 * 원칙
 * - 공고 원문(기업마당 수정 공고)에서 확인한 사실만 적는다. 추정·과장 금지.
 * - 마감일(2026-12-31)이 지나면 자동으로 목록에서 빠지고, 첫 화면 노출도 멈춘다.
 */

/** 기업마당 공고번호 PBLN_000000000128398 → stableProgramId("bizinfo", ...) */
export const VOUCHER_PROGRAM_ID = "bizinfo-dff2305c2f80bb38";

/** 수정 공고 기준 공식 신청 주소 */
export const VOUCHER_APPLY_URL = "https://voucher.sbiz24.kr";

/** 소상공인 경영안정 바우처 — 중소벤처기업부 수정 공고(제2026-673호, 2026-12-15) */
const VOUCHER_PATCH: Partial<Program> = {
  title: "소상공인 경영안정 바우처 (최대 25만 원)",
  summary:
    "중소벤처기업부 수정 공고(제2026-673호)로 접수 마감이 2026년 12월 31일(목) 18시까지 연장됐어요. 2025년 연매출 0원 초과~1억 400만 원 미만이면서 2025년 12월 31일 이전에 개업한 소상공인이면 사업체당 최대 25만 원을 카드형 바우처로 받아 공과금·4대 보험료·차량 연료비·전통시장 화재공제료에 쓸 수 있어요. 예산이 96.4% 소진돼 조기 마감될 수 있고, 사용 기한은 2027년 2월 26일까지예요.",
  organization: "소상공인시장진흥공단",
  applicationUrl: VOUCHER_APPLY_URL,
  category: "자금·융자",
  targets: ["소상공인"],
  targetsInferred: false,
  regions: ["전국"],
  supportAmount: "최대 25만 원",
  applyStart: null,
  applyEnd: "2026-12-31",
  applyNote: "2026.12.31(목) 18시 마감 · 예산 96.4% 소진으로 조기 마감 가능",
  usagePeriod: "2027.2.26(금)까지 (기한 내 쓰지 않은 잔액은 이월 없이 환수)",
  contact: "소상공인 경영안정 바우처 전용 콜센터 1533-0600",
  revenueMaxEok: 1.04,
  highlights: [
    "지원 금액: 소상공인 1개 사업체당 최대 25만 원 (카드형 디지털 바우처)",
    "신청 자격: 2025.12.31 이전 개업해 영업 중이고, 2025년 연매출 0원 초과~1억 400만 원 미만",
    "접수 기한: 2026.12.31(목) 18시까지 · 예산 96.4% 소진으로 조기 마감 가능",
    "사용 기한: 2027.2.26(금)까지 — 전기·가스·수도 등 공과금, 4대 보험료, 차량 연료비, 전통시장 화재공제료",
    "신청 방법: voucher.sbiz24.kr 온라인 접수 · 문의 1533-0600",
  ],
  tags: ["소상공인", "경영안정바우처", "25만원", "공과금", "4대보험료", "차량연료비"],
  industries: ["소상공인", "경영안정바우처", "공과금", "4대보험료", "차량연료비", "전통시장"],
  featured: true,
};

/** 레이더 목록에서 이 공고를 찾는 기준 — 공고번호(ID) 또는 제목의 프로그램 이름 */
export function isVoucherProgram(program: Pick<Program, "id" | "title">): boolean {
  if (program.id === VOUCHER_PROGRAM_ID) return true;
  return /소상공인\s*경영안정\s*바우처/.test(program.title ?? "");
}

/** 레이더 목록에 없더라도 마감 전이면 첫 화면에 보여 줄 기본 레코드 */
function voucherFallback(now: Date): Program {
  return {
    id: VOUCHER_PROGRAM_ID,
    title: VOUCHER_PATCH.title ?? "소상공인 경영안정 바우처",
    summary: VOUCHER_PATCH.summary ?? "",
    organization: "소상공인시장진흥공단",
    source: "bizinfo",
    sourceUrl:
      "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128398",
    applicationUrl: VOUCHER_APPLY_URL,
    category: "자금·융자",
    targets: ["소상공인"],
    targetsInferred: false,
    regions: ["전국"],
    supportAmount: "최대 25만 원",
    applyStart: null,
    applyEnd: "2026-12-31",
    postedAt: "2026-12-15T00:00:00+09:00",
    views: 0,
    dataOrigin: "live",
    collectedAt: now.toISOString(),
    ...VOUCHER_PATCH,
  };
}

/** 공고 하나에 큐레이션 규칙을 적용한다. 해당 없으면 그대로 반환. */
export function curateProgram(program: Program): Program {
  if (!isVoucherProgram(program)) return program;
  return { ...program, ...VOUCHER_PATCH };
}

/**
 * 공고 목록 전체에 큐레이션을 적용한다.
 * 바우처 공고가 레이더 목록에서 빠졌더라도 마감 전이면 기본 레코드로 채워 넣는다.
 */
export function curatePrograms(programs: Program[], now: Date = new Date()): Program[] {
  let found = false;
  const curated = programs.map((program) => {
    if (!isVoucherProgram(program)) return program;
    found = true;
    return curateProgram(program);
  });

  if (!found) {
    const fallback = voucherFallback(now);
    if (isOpen(fallback, now)) curated.push(fallback);
  }

  return curated;
}

/**
 * 첫 화면 상단에 우선 노출할 '레이더 포착' 공고.
 * featured 표시가 있고 아직 마감 전인 공고만, 마감이 가까운 순서로 돌려준다.
 */
export function featuredPrograms(
  programs: Program[],
  now: Date = new Date(),
  limit = 2,
): Program[] {
  return programs
    .filter((program) => program.featured === true && isOpen(program, now))
    .sort((a, b) => {
      const aDays = getDeadlineInfo(a, now).daysLeft ?? Number.MAX_SAFE_INTEGER;
      const bDays = getDeadlineInfo(b, now).daysLeft ?? Number.MAX_SAFE_INTEGER;
      return aDays - bDays;
    })
    .slice(0, limit);
}
