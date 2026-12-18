import { promises as fs } from "node:fs";
import path from "node:path";
import type { Program, ProgramCollection, SourceStatus } from "@/lib/types";
import { createSeedPrograms } from "@/lib/programs/seed";
import { getRadarSnapshot } from "@/lib/programs/radar";
import { curatePrograms } from "@/lib/programs/curation";
import { configuredSourceCount } from "@/lib/sources/collect";

/**
 * 프로그램 저장소.
 *
 * 1) DATABASE_URL 이 있으면 Postgres(Supabase/Neon)에서 읽고 쓴다. (운영)
 * 2) 없으면 .data/programs.json 파일을 쓴다. (로컬 개발·데모)
 * 3) 그것도 없으면 0원 레이더가 수집한 공개 공고 스냅샷(src/data/funding-radar.json)을 쓴다.
 * 4) 스냅샷도 없으면 시드 데이터로 화면을 채운다. (샘플 배지 노출)
 *
 * 수집된 데이터가 1건이라도 있으면 origin은 live가 되고, 화면의 샘플 안내가 사라진다.
 */

export interface StoredCollection {
  fetchedAt: string;
  statuses: SourceStatus[];
  programs: Program[];
}

const DATA_DIR = process.env.FUNDING365_DATA_DIR ?? path.join(process.cwd(), ".data");
const FILE_PATH = path.join(DATA_DIR, "programs.json");
const MAX_PROGRAMS = 3_000;

type PgClient = {
  (strings: TemplateStringsArray, ...values: unknown[]): Promise<unknown[]>;
  json: (value: unknown) => unknown;
  end: (options?: { timeout?: number }) => Promise<void>;
};

const globalCache = globalThis as unknown as { __f365Sql?: PgClient | null };

async function getDb(): Promise<PgClient | null> {
  if (!process.env.DATABASE_URL) return null;
  if (globalCache.__f365Sql !== undefined) return globalCache.__f365Sql;

  try {
    const pgModule = await import("postgres");
    const sql = pgModule.default(process.env.DATABASE_URL, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    }) as unknown as PgClient;
    globalCache.__f365Sql = sql;
    return sql;
  } catch (error) {
    console.warn("[funding365] postgres 초기화 실패:", error);
    globalCache.__f365Sql = null;
    return null;
  }
}

function safeProgram(value: unknown): Program | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Program;
  if (typeof candidate.id !== "string" || typeof candidate.title !== "string") return null;
  return candidate;
}

async function readDbCollection(): Promise<StoredCollection | null> {
  const sql = await getDb();
  if (!sql) return null;

  try {
    const rows = (await sql`
      select payload from programs
      order by updated_at desc
      limit ${MAX_PROGRAMS}
    `) as { payload: unknown }[];

    const programs = rows
      .map((row) => safeProgram(row.payload))
      .filter((program): program is Program => program !== null);

    if (programs.length === 0) return null;

    const runs = (await sql`
      select fetched_at, statuses from collect_runs
      order by fetched_at desc
      limit 1
    `) as { fetched_at: string | Date; statuses: unknown }[];

    const latest = runs[0];
    const statuses = Array.isArray(latest?.statuses) ? (latest.statuses as SourceStatus[]) : [];

    return {
      fetchedAt:
        latest?.fetched_at instanceof Date
          ? latest.fetched_at.toISOString()
          : String(latest?.fetched_at ?? programs[0]?.collectedAt ?? new Date().toISOString()),
      statuses,
      programs,
    };
  } catch (error) {
    console.warn("[funding365] Postgres 읽기 실패, 파일/시드로 폴백:", error);
    return null;
  }
}

async function readFileCollection(): Promise<StoredCollection | null> {
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoredCollection>;
    const programs = Array.isArray(parsed.programs)
      ? parsed.programs
          .map((program) => safeProgram(program))
          .filter((program): program is Program => program !== null)
      : [];
    if (programs.length === 0) return null;
    return {
      fetchedAt: parsed.fetchedAt ?? programs[0]?.collectedAt ?? new Date().toISOString(),
      statuses: Array.isArray(parsed.statuses) ? parsed.statuses : [],
      programs,
    };
  } catch {
    return null;
  }
}

export async function saveCollection(collection: StoredCollection): Promise<"db" | "file"> {
  const programs = collection.programs.slice(0, MAX_PROGRAMS);

  const sql = await getDb();
  if (sql) {
    try {
      for (const program of programs) {
        await sql`
          insert into programs (id, payload, source, data_origin, posted_at, updated_at)
          values (
            ${program.id},
            ${sql.json(program)},
            ${program.source},
            ${program.dataOrigin},
            ${program.postedAt},
            now()
          )
          on conflict (id) do update set
            payload = excluded.payload,
            source = excluded.source,
            data_origin = excluded.data_origin,
            posted_at = excluded.posted_at,
            updated_at = now()
        `;
      }

      await sql`
        insert into collect_runs (fetched_at, statuses, item_count)
        values (${collection.fetchedAt}, ${sql.json(collection.statuses)}, ${programs.length})
      `;

      return "db";
    } catch (error) {
      console.warn("[funding365] Postgres 저장 실패, 파일로 폴백:", error);
    }
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const temporary = `${FILE_PATH}.${process.pid}.tmp`;
  await fs.writeFile(temporary, JSON.stringify({ ...collection, programs }, null, 2), "utf8");
  await fs.rename(temporary, FILE_PATH);
  return "file";
}

function defaultStatuses(): SourceStatus[] {
  return [
    { id: "bizinfo", label: "기업마당", configured: Boolean(process.env.BIZINFO_API_KEY) },
    { id: "kstartup", label: "K-Startup", configured: Boolean(process.env.KSTARTUP_API_KEY) },
    { id: "bojo24", label: "보조금24", configured: Boolean(process.env.BOJO24_API_KEY) },
  ].map((status) => ({
    ...status,
    lastFetchedAt: null,
    itemCount: 0,
  })) as SourceStatus[];
}

/** 화면이 사용하는 단일 진입점 */
export async function getProgramCollection(now: Date = new Date()): Promise<ProgramCollection> {
  const stored =
    (await readDbCollection()) ?? (await readFileCollection()) ?? getRadarSnapshot();

  if (stored) {
    const isLive = stored.programs.some((program) => program.dataOrigin === "live");
    return {
      // 레이더 스냅샷 위에 큐레이션(마감일·지원 금액 보정)을 읽을 때마다 적용한다.
      programs: curatePrograms(stored.programs, now),
      origin: isLive ? "live" : "sample",
      collectedAt: stored.fetchedAt,
      sources: stored.statuses.length > 0 ? stored.statuses : defaultStatuses(),
    };
  }

  return {
    programs: curatePrograms(createSeedPrograms(now), now),
    origin: "sample",
    collectedAt: null,
    sources: defaultStatuses(),
  };
}

export async function findProgramById(id: string): Promise<Program | null> {
  const collection = await getProgramCollection();
  return collection.programs.find((program) => program.id === id) ?? null;
}

export function connectionSummary(): { database: boolean; configuredSources: number } {
  return {
    database: Boolean(process.env.DATABASE_URL),
    configuredSources: configuredSourceCount(process.env),
  };
}
