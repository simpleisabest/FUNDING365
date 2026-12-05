import type { Program, SourceStatus } from "@/lib/types";
import { bizinfoAdapter } from "@/lib/sources/bizinfo";
import { kstartupAdapter } from "@/lib/sources/kstartup";
import { bojo24Adapter } from "@/lib/sources/bojo24";
import type { SourceAdapter, SourceEnv } from "@/lib/sources/types";

/**
 * 수집 파이프라인.
 * 스케줄러(/api/cron/collect 또는 GitHub Actions)가 호출하면
 * 설정된 어댑터를 병렬로 돌리고, 실패한 출처는 상태에 남긴 채 나머지로 진행한다.
 * 어떤 출처도 설정되지 않았다면 결과는 빈 배열이며, 저장소 계층이 시드로 폴백한다.
 */

export const ADAPTERS: SourceAdapter[] = [bizinfoAdapter, kstartupAdapter, bojo24Adapter];

export interface CollectOptions {
  env?: SourceEnv;
  now?: Date;
  limit?: number;
  adapters?: SourceAdapter[];
  timeoutMs?: number;
}

export interface CollectResult {
  programs: Program[];
  statuses: SourceStatus[];
  fetchedAt: string;
  errors: string[];
}

function dedupe(programs: Program[]): Program[] {
  const seen = new Map<string, Program>();
  for (const program of programs) {
    const existing = seen.get(program.id);
    // 같은 ID가 다시 오면 더 최근에 수집된 것을 남긴다.
    if (!existing || existing.collectedAt < program.collectedAt) {
      seen.set(program.id, program);
    }
  }
  return [...seen.values()].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
}

export async function collectPrograms(options: CollectOptions = {}): Promise<CollectResult> {
  const env = options.env ?? process.env;
  const now = options.now ?? new Date();
  const limit = options.limit ?? 200;
  const adapters = options.adapters ?? ADAPTERS;

  const results = await Promise.all(
    adapters.map(async (adapter) => {
      if (!adapter.isConfigured(env)) {
        return {
          status: {
            id: adapter.id,
            label: adapter.label,
            configured: false,
            lastFetchedAt: null,
            itemCount: 0,
          } satisfies SourceStatus,
          programs: [] as Program[],
          error: null as string | null,
        };
      }

      try {
        const programs = await adapter.fetchPrograms(env, {
          now,
          limit,
          signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
        });
        return {
          status: {
            id: adapter.id,
            label: adapter.label,
            configured: true,
            lastFetchedAt: now.toISOString(),
            itemCount: programs.length,
          } satisfies SourceStatus,
          programs,
          error: null,
        };
      } catch (error) {
        // 원본 응답 본문은 저장하지 않는다. 오류 코드만 남긴다.
        const code = error instanceof Error ? error.message.slice(0, 80) : "unknown_error";
        return {
          status: {
            id: adapter.id,
            label: adapter.label,
            configured: true,
            lastFetchedAt: now.toISOString(),
            itemCount: 0,
            error: code,
          } satisfies SourceStatus,
          programs: [] as Program[],
          error: `${adapter.id}:${code}`,
        };
      }
    }),
  );

  return {
    programs: dedupe(results.flatMap((result) => result.programs)),
    statuses: results.map((result) => result.status),
    fetchedAt: now.toISOString(),
    errors: results.map((result) => result.error).filter((value): value is string => Boolean(value)),
  };
}

export function configuredSourceCount(env: SourceEnv = process.env): number {
  return ADAPTERS.filter((adapter) => adapter.isConfigured(env)).length;
}
