import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { AgeBand, Category, Region, Target } from "@/lib/types";
import { hashPhone } from "@/lib/phone-hash";
import { normalizePhone } from "@/lib/phone";
import {
  NOTIFICATION_CONSENT_VERSION,
  PRIVACY_VERSION,
  type AlertSubscriptionInput,
} from "@/lib/alerts/schema";

/**
 * 알림 구독 저장소.
 * - 운영: Postgres (DATABASE_URL)
 * - 로컬: .data/alerts.jsonl (한 줄에 한 건, append-only)
 * 개인정보 최소화: 번호 원문은 발송을 위해 필요하므로 저장하되,
 * 중복 판별 키(dedupe_key)에는 해시만 사용한다.
 */

export interface AlertRecord {
  id: string;
  phone: string;
  phoneHash: string;
  region: Region;
  targets: Target[];
  categories: Category[];
  ageBand?: AgeBand;
  industry?: string;
  consent: {
    privacyVersion: string;
    notificationVersion: string;
    agreedAt: string;
  };
  createdAt: string;
  source: string;
}

export interface SaveAlertResult {
  duplicate: boolean;
  id: string;
}

export interface AlertRepository {
  save(record: AlertRecord): Promise<SaveAlertResult>;
  count(): Promise<number>;
}

const SALT = process.env.ALERT_HASH_SALT ?? "funding365-dev-salt";

export function buildAlertRecord(
  input: AlertSubscriptionInput,
  options: { now?: Date; id?: string; source?: string } = {},
): AlertRecord {
  const now = options.now ?? new Date();
  const phone = normalizePhone(input.phone);
  if (!phone) {
    throw new Error("invalid_phone");
  }

  return {
    id: options.id ?? `al_${randomUUID().replaceAll("-", "").slice(0, 20)}`,
    phone,
    phoneHash: hashPhone(phone, SALT),
    region: input.region,
    targets: input.targets,
    categories: input.categories ?? [],
    ageBand: input.ageBand,
    industry: input.industry,
    consent: {
      privacyVersion: PRIVACY_VERSION,
      notificationVersion: NOTIFICATION_CONSENT_VERSION,
      agreedAt: now.toISOString(),
    },
    createdAt: now.toISOString(),
    source: options.source ?? input.source ?? "web",
  };
}

/** 같은 번호 + 같은 조건이면 중복으로 본다. */
export function dedupeKey(record: AlertRecord): string {
  const profile = [
    record.phoneHash,
    record.region,
    [...record.targets].sort().join(","),
    [...record.categories].sort().join(","),
    record.ageBand ?? "",
    record.industry ?? "",
  ].join("|");
  return createHash("sha256").update(profile).digest("hex");
}

class FileAlertRepository implements AlertRepository {
  private readonly filePath: string;

  constructor() {
    const dir = process.env.FUNDING365_DATA_DIR ?? path.join(process.cwd(), ".data");
    this.filePath = path.join(dir, "alerts.jsonl");
  }

  private async readAll(): Promise<AlertRecord[]> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      return raw
        .split("\n")
        .filter((line) => line.trim().length > 0)
        .map((line) => JSON.parse(line) as AlertRecord);
    } catch {
      return [];
    }
  }

  async save(record: AlertRecord): Promise<SaveAlertResult> {
    const existing = await this.readAll();
    const key = dedupeKey(record);
    const duplicate = existing.some((item) => dedupeKey(item) === key);

    if (!duplicate) {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.appendFile(
        this.filePath,
        `${JSON.stringify({ ...record, dedupeKey: key })}\n`,
        "utf8",
      );
    }

    return { duplicate, id: record.id };
  }

  async count(): Promise<number> {
    const all = await this.readAll();
    return all.length;
  }
}

type PgClient = {
  (strings: TemplateStringsArray, ...values: unknown[]): Promise<unknown[]>;
  json: (value: unknown) => unknown;
};

const globalCache = globalThis as unknown as { __f365AlertSql?: PgClient | null };

async function getDb(): Promise<PgClient | null> {
  if (!process.env.DATABASE_URL) return null;
  if (globalCache.__f365AlertSql !== undefined) return globalCache.__f365AlertSql;

  try {
    const pgModule = await import("postgres");
    const sql = pgModule.default(process.env.DATABASE_URL, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    }) as unknown as PgClient;
    globalCache.__f365AlertSql = sql;
    return sql;
  } catch (error) {
    console.warn("[funding365] postgres 초기화 실패(alerts):", error);
    globalCache.__f365AlertSql = null;
    return null;
  }
}

class PostgresAlertRepository implements AlertRepository {
  constructor(private readonly sql: PgClient) {}

  async save(record: AlertRecord): Promise<SaveAlertResult> {
    const key = dedupeKey(record);
    const rows = (await this.sql`
      insert into alerts (
        id, phone, phone_hash, dedupe_key, region, targets, categories,
        age_band, industry, consent, source, created_at
      ) values (
        ${record.id}, ${record.phone}, ${record.phoneHash}, ${key},
        ${record.region}, ${this.sql.json(record.targets)}, ${this.sql.json(record.categories)},
        ${record.ageBand ?? null}, ${record.industry ?? null},
        ${this.sql.json(record.consent)}, ${record.source}, ${record.createdAt}
      )
      on conflict (dedupe_key) do nothing
      returning id
    `) as { id: string }[];

    return { duplicate: rows.length === 0, id: rows[0]?.id ?? record.id };
  }

  async count(): Promise<number> {
    const rows = (await this.sql`select count(*)::int as count from alerts`) as {
      count: number;
    }[];
    return rows[0]?.count ?? 0;
  }
}

let cachedRepository: AlertRepository | null = null;

export async function getAlertRepository(): Promise<AlertRepository> {
  if (cachedRepository) return cachedRepository;
  const sql = await getDb();
  cachedRepository = sql ? new PostgresAlertRepository(sql) : new FileAlertRepository();
  return cachedRepository;
}

/** 테스트에서 저장소 선택을 초기화할 때 사용 */
export function resetAlertRepository(): void {
  cachedRepository = null;
}
