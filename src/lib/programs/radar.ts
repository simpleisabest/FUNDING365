import type { Program, SourceStatus } from "@/lib/types";
import snapshot from "@/data/funding-radar.json";

/**
 * 0원 지원금 레이더가 수집한 공개 공고 스냅샷.
 *
 * `scripts/funding-radar.mjs`가 기업마당 공개 공고 목록·상세를 읽어 만든 JSON을
 * 빌드 타임에 그대로 묶는다. DB(DATABASE_URL)도 파일(.data/programs.json)도 없을 때
 * 시드(화면 확인용 예시)보다 먼저 이 스냅샷을 쓴다. Worker·서버리스에서도 파일
 * 시스템 없이 동작하고, 화면에는 "실시간 수집 데이터"로 표시된다.
 *
 * 스냅샷의 fetchedAt이 오래되면(7일 초과) 화면에서 "수집 시각"을 함께 보여 주고,
 * GitHub Actions가 매일 새 스냅샷으로 갱신한다.
 */

export interface RadarSnapshot {
  fetchedAt: string;
  statuses: SourceStatus[];
  programs: Program[];
}

/** 스냅샷 신선도 기준 (일) */
export const RADAR_STALE_DAYS = 7;

function isProgram(value: unknown): value is Program {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Program;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.sourceUrl === "string" &&
    candidate.dataOrigin === "live"
  );
}

function readSnapshot(): RadarSnapshot | null {
  const raw = snapshot as unknown as {
    fetchedAt?: unknown;
    statuses?: unknown;
    programs?: unknown;
  };

  const programs = Array.isArray(raw.programs) ? raw.programs.filter(isProgram) : [];
  if (programs.length === 0) return null;

  const fetchedAt =
    typeof raw.fetchedAt === "string" && !Number.isNaN(Date.parse(raw.fetchedAt))
      ? raw.fetchedAt
      : programs[0]?.collectedAt ?? new Date().toISOString();

  const statuses = Array.isArray(raw.statuses)
    ? (raw.statuses as SourceStatus[]).filter((status) => typeof status?.id === "string")
    : [];

  return { fetchedAt, statuses, programs };
}

/** 화면이 쓰는 스냅샷. 없으면 null */
export function getRadarSnapshot(): RadarSnapshot | null {
  return readSnapshot();
}

/** 수집 시각이 오래되었는지 (스냅샷이 늦게 갱신되고 있다는 정직한 표시용) */
export function isRadarStale(fetchedAt: string | null, now: Date = new Date()): boolean {
  if (!fetchedAt) return false;
  const time = Date.parse(fetchedAt);
  if (Number.isNaN(time)) return false;
  return now.getTime() - time > RADAR_STALE_DAYS * 86_400_000;
}
