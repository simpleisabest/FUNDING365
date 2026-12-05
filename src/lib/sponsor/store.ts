import type {
  SponsorAward,
  SponsorAwardStatus,
  SponsorBid,
  SponsorBidStatus,
  SponsorNotification,
  SponsorNotificationKind,
  SponsorScreening,
} from "./contracts";
import { sponsorSlots } from "./slots";

/**
 * 입찰 저장소.
 *
 * - 운영: Postgres(sponsor_* 테이블 4개). 스키마는 db/sponsor.sql 한 번 실행으로 만든다.
 *   표는 service role/직접 연결만 읽고 쓰며, 브라우저에는 어떤 권한도 주지 않는다.
 *   공개 화면은 항상 서버(route handler·server component)에서 읽어 필요한 값만 내보낸다.
 * - DATABASE_URL 이 없으면 프로세스 메모리 저장소를 쓴다. 메모리 모드는 durable=false 이고,
 *   이 상태에서는 실제 입찰 접수를 받지 않는다(광고주 입찰이 사라지면 안 되므로).
 * - 이 파일은 Node 전용이다. 클라이언트 컴포넌트에서 import 하지 않는다.
 */

export type SlotSetting = Readonly<{ reservePriceKrw: number; enabled: boolean }>;

export type BidFilter = Readonly<{
  slotId?: string;
  month?: string;
  bidderKey?: string;
  statuses?: readonly SponsorBidStatus[];
  limit?: number;
}>;

export type AwardFilter = Readonly<{ slotId?: string; month?: string; statuses?: readonly SponsorAwardStatus[] }>;

export interface SponsorStore {
  readonly durable: boolean;
  listSlotSettings(): Promise<Readonly<Record<string, SlotSetting>>>;
  setSlotSetting(slotId: string, setting: SlotSetting): Promise<void>;
  listBids(filter: BidFilter): Promise<SponsorBid[]>;
  getBid(id: string): Promise<SponsorBid | null>;
  insertBid(bid: SponsorBid): Promise<void>;
  updateBidStatus(id: string, status: SponsorBidStatus): Promise<void>;
  getAward(slotId: string, month: string): Promise<SponsorAward | null>;
  saveAward(award: SponsorAward): Promise<void>;
  listAwards(filter: AwardFilter): Promise<SponsorAward[]>;
  insertNotification(notification: SponsorNotification): Promise<void>;
  updateNotification(id: string, patch: { delivery: SponsorNotification["delivery"]; sentAt: string | null }): Promise<void>;
  listNotifications(filter: { bidId?: string; month?: string; limit?: number }): Promise<SponsorNotification[]>;
}

type BidRow = {
  id: string;
  slot_id: string;
  site: string;
  target_month: string;
  amount_krw: number;
  business_name: string;
  manager_name: string;
  phone: string;
  email: string;
  landing_url: string;
  industry: string;
  screening_result: SponsorScreening["result"];
  screening_reason: string | null;
  screening_keywords: string[] | null;
  bidder_key: string;
  status: SponsorBidStatus;
  terms_version: string;
  created_at: Date | string;
};

type AwardRow = {
  id: string;
  slot_id: string;
  target_month: string;
  bid_id: string;
  rank: number;
  status: SponsorAwardStatus;
  payment_due_at: Date | string;
  created_at: Date | string;
  updated_at: Date | string;
  note: string;
};

type NotificationRow = {
  bid_id: string;
  slot_id: string;
  target_month: string;
  kind: SponsorNotificationKind;
  recipient: string;
  subject: string;
  body: string;
  created_at: Date | string;
  sent_at: Date | string | null;
  delivery: SponsorNotification["delivery"];
  id: string;
};

type SettingsRow = { slot_id: string; reserve_price_krw: number; enabled: boolean };

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function monthKey(value: Date | string): string {
  const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
  return text.slice(0, 7);
}

function toBid(row: BidRow): SponsorBid {
  return {
    id: row.id,
    slotId: row.slot_id,
    site: row.site,
    month: monthKey(row.target_month),
    amountKrw: row.amount_krw,
    businessName: row.business_name,
    managerName: row.manager_name,
    phone: row.phone,
    email: row.email,
    landingUrl: row.landing_url,
    industry: row.industry,
    screening: { result: row.screening_result, reason: row.screening_reason, matchedKeywords: row.screening_keywords ?? [] },
    bidderKey: row.bidder_key,
    status: row.status,
    termsVersion: row.terms_version,
    createdAt: iso(row.created_at),
  };
}

function toAward(row: AwardRow): SponsorAward {
  return {
    id: row.id,
    slotId: row.slot_id,
    month: monthKey(row.target_month),
    bidId: row.bid_id,
    rank: row.rank,
    status: row.status,
    paymentDueAt: iso(row.payment_due_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    note: row.note,
  };
}

function toNotification(row: NotificationRow): SponsorNotification {
  return {
    id: row.id,
    bidId: row.bid_id,
    slotId: row.slot_id,
    month: monthKey(row.target_month),
    kind: row.kind,
    to: row.recipient,
    subject: row.subject,
    body: row.body,
    createdAt: iso(row.created_at),
    sentAt: row.sent_at ? iso(row.sent_at) : null,
    delivery: row.delivery,
  };
}

type Sql = {
  /** postgres.js 의 파라미터 바인딩 호출. 값은 항상 파라미터로만 넘긴다. */
  unsafe: (query: string, values?: unknown[]) => Promise<unknown[]>;
  end: (options?: { timeout?: number }) => Promise<void>;
};

const globalCache = globalThis as unknown as { __f365SponsorSql?: Sql | null };

async function getSql(): Promise<Sql | null> {
  if (!process.env.DATABASE_URL) return null;
  if (globalCache.__f365SponsorSql !== undefined) return globalCache.__f365SponsorSql;
  try {
    const pgModule = await import("postgres");
    const sql = pgModule.default(process.env.DATABASE_URL, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    }) as unknown as Sql;
    globalCache.__f365SponsorSql = sql;
    return sql;
  } catch (error) {
    console.warn("[funding365] sponsor postgres 초기화 실패:", error);
    globalCache.__f365SponsorSql = null;
    return null;
  }
}

export class PostgresSponsorStore implements SponsorStore {
  readonly durable = true;
  constructor(private readonly sql: Sql) {}

  private async run<T>(query: { text: string; values: unknown[] }): Promise<T[]> {
    const rows = await this.sql.unsafe(query.text, query.values);
    return Array.isArray(rows) ? (rows as T[]) : [];
  }

  async listSlotSettings(): Promise<Readonly<Record<string, SlotSetting>>> {
    const rows = await this.run<SettingsRow>({ text: "select slot_id, reserve_price_krw, enabled from sponsor_slot_settings", values: [] });
    const settings: Record<string, SlotSetting> = {};
    for (const row of rows) settings[row.slot_id] = { reservePriceKrw: row.reserve_price_krw, enabled: row.enabled };
    return settings;
  }

  async setSlotSetting(slotId: string, setting: SlotSetting): Promise<void> {
    await this.run({
      text: `insert into sponsor_slot_settings (slot_id, reserve_price_krw, enabled, updated_at) values ($1, $2, $3, now())
             on conflict (slot_id) do update set reserve_price_krw = excluded.reserve_price_krw, enabled = excluded.enabled, updated_at = now()`,
      values: [slotId, setting.reservePriceKrw, setting.enabled],
    });
  }

  async listBids(filter: BidFilter): Promise<SponsorBid[]> {
    const values: unknown[] = [];
    const parts: string[] = [];
    if (filter.slotId) {
      values.push(filter.slotId);
      parts.push(`slot_id = $${values.length}`);
    }
    if (filter.month) {
      values.push(`${filter.month}-01`);
      parts.push(`target_month = $${values.length}::date`);
    }
    if (filter.bidderKey) {
      values.push(filter.bidderKey);
      parts.push(`bidder_key = $${values.length}::uuid`);
    }
    if (filter.statuses?.length) {
      values.push([...filter.statuses]);
      parts.push(`status = any($${values.length}::text[])`);
    }
    values.push(filter.limit ?? 500);
    const text = `select * from sponsor_bids${parts.length ? ` where ${parts.join(" and ")}` : ""} order by created_at asc limit $${values.length}`;
    const rows = await this.run<BidRow>({ text, values });
    return rows.map(toBid);
  }

  async getBid(id: string): Promise<SponsorBid | null> {
    const rows = await this.run<BidRow>({ text: "select * from sponsor_bids where id = $1::uuid limit 1", values: [id] });
    return rows[0] ? toBid(rows[0]) : null;
  }

  async insertBid(bid: SponsorBid): Promise<void> {
    // 같은 입찰자의 이전 입찰은 갈음 처리한다(순위 계산에서도 하나만 남지만, 관리자 이력을 위해 남긴다).
    await this.run({
      text: "update sponsor_bids set status = 'SUPERSEDED' where slot_id = $1 and target_month = $2::date and bidder_key = $3::uuid and status = 'ACTIVE'",
      values: [bid.slotId, `${bid.month}-01`, bid.bidderKey],
    });
    await this.run({
      text: `insert into sponsor_bids
        (id, slot_id, site, target_month, amount_krw, business_name, manager_name, phone, email, landing_url, industry,
         screening_result, screening_reason, screening_keywords, bidder_key, status, terms_version, created_at)
        values ($1::uuid, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::text[], $15::uuid, $16, $17, $18)`,
      values: [
        bid.id,
        bid.slotId,
        bid.site,
        `${bid.month}-01`,
        bid.amountKrw,
        bid.businessName,
        bid.managerName,
        bid.phone,
        bid.email,
        bid.landingUrl,
        bid.industry,
        bid.screening.result,
        bid.screening.reason,
        [...bid.screening.matchedKeywords],
        bid.bidderKey,
        bid.status,
        bid.termsVersion,
        bid.createdAt,
      ],
    });
  }

  async updateBidStatus(id: string, status: SponsorBidStatus): Promise<void> {
    await this.run({ text: "update sponsor_bids set status = $2 where id = $1::uuid", values: [id, status] });
  }

  async getAward(slotId: string, month: string): Promise<SponsorAward | null> {
    const rows = await this.run<AwardRow>({
      text: "select * from sponsor_awards where slot_id = $1 and target_month = $2::date order by created_at desc limit 1",
      values: [slotId, `${month}-01`],
    });
    return rows[0] ? toAward(rows[0]) : null;
  }

  async saveAward(award: SponsorAward): Promise<void> {
    await this.run({
      text: `insert into sponsor_awards (id, slot_id, target_month, bid_id, rank, status, payment_due_at, note, created_at, updated_at)
             values ($1, $2, $3::date, $4::uuid, $5, $6, $7, $8, $9, $10)
             on conflict (id) do update set status = excluded.status, payment_due_at = excluded.payment_due_at,
               note = excluded.note, updated_at = excluded.updated_at`,
      values: [
        award.id,
        award.slotId,
        `${award.month}-01`,
        award.bidId,
        award.rank,
        award.status,
        award.paymentDueAt,
        award.note,
        award.createdAt,
        award.updatedAt,
      ],
    });
  }

  async listAwards(filter: AwardFilter): Promise<SponsorAward[]> {
    const values: unknown[] = [];
    const parts: string[] = [];
    if (filter.slotId) {
      values.push(filter.slotId);
      parts.push(`slot_id = $${values.length}`);
    }
    if (filter.month) {
      values.push(`${filter.month}-01`);
      parts.push(`target_month = $${values.length}::date`);
    }
    if (filter.statuses?.length) {
      values.push([...filter.statuses]);
      parts.push(`status = any($${values.length}::text[])`);
    }
    const rows = await this.run<AwardRow>({
      text: `select * from sponsor_awards${parts.length ? ` where ${parts.join(" and ")}` : ""} order by created_at desc limit 100`,
      values,
    });
    return rows.map(toAward);
  }

  async insertNotification(notification: SponsorNotification): Promise<void> {
    await this.run({
      text: `insert into sponsor_notifications (id, bid_id, slot_id, target_month, kind, recipient, subject, body, created_at, sent_at, delivery)
             values ($1::uuid, $2::uuid, $3, $4::date, $5, $6, $7, $8, $9, $10, $11)`,
      values: [
        notification.id,
        notification.bidId,
        notification.slotId,
        `${notification.month}-01`,
        notification.kind,
        notification.to,
        notification.subject,
        notification.body,
        notification.createdAt,
        notification.sentAt,
        notification.delivery,
      ],
    });
  }

  async updateNotification(id: string, patch: { delivery: SponsorNotification["delivery"]; sentAt: string | null }): Promise<void> {
    await this.run({
      text: "update sponsor_notifications set delivery = $2, sent_at = $3 where id = $1::uuid",
      values: [id, patch.delivery, patch.sentAt],
    });
  }

  async listNotifications(filter: { bidId?: string; month?: string; limit?: number }): Promise<SponsorNotification[]> {
    const values: unknown[] = [];
    const parts: string[] = [];
    if (filter.bidId) {
      values.push(filter.bidId);
      parts.push(`bid_id = $${values.length}::uuid`);
    }
    if (filter.month) {
      values.push(`${filter.month}-01`);
      parts.push(`target_month = $${values.length}::date`);
    }
    values.push(filter.limit ?? 100);
    const rows = await this.run<NotificationRow>({
      text: `select * from sponsor_notifications${parts.length ? ` where ${parts.join(" and ")}` : ""} order by created_at desc limit $${values.length}`,
      values,
    });
    return rows.map(toNotification);
  }
}

type MemoryState = {
  settings: Map<string, SlotSetting>;
  bids: SponsorBid[];
  awards: Map<string, SponsorAward>;
  notifications: SponsorNotification[];
};

const memoryKey = Symbol.for("funding365.sponsor.memory-store.v1");

function memoryState(): MemoryState {
  const holder = globalThis as typeof globalThis & { [memoryKey]?: MemoryState };
  if (!holder[memoryKey]) {
    holder[memoryKey] = { awards: new Map(), bids: [], notifications: [], settings: new Map() };
  }
  return holder[memoryKey];
}

export class MemorySponsorStore implements SponsorStore {
  readonly durable = false;

  async listSlotSettings(): Promise<Readonly<Record<string, SlotSetting>>> {
    return Object.fromEntries(memoryState().settings);
  }

  async setSlotSetting(slotId: string, setting: SlotSetting): Promise<void> {
    memoryState().settings.set(slotId, setting);
  }

  async listBids(filter: BidFilter): Promise<SponsorBid[]> {
    return memoryState()
      .bids.filter((bid) => (filter.slotId ? bid.slotId === filter.slotId : true))
      .filter((bid) => (filter.month ? bid.month === filter.month : true))
      .filter((bid) => (filter.bidderKey ? bid.bidderKey === filter.bidderKey : true))
      .filter((bid) => (filter.statuses?.length ? filter.statuses.includes(bid.status) : true))
      .slice(0, filter.limit ?? 500);
  }

  async getBid(id: string): Promise<SponsorBid | null> {
    return memoryState().bids.find((bid) => bid.id === id) ?? null;
  }

  async insertBid(bid: SponsorBid): Promise<void> {
    const state = memoryState();
    state.bids = state.bids.map((existing) =>
      existing.slotId === bid.slotId && existing.month === bid.month && existing.bidderKey === bid.bidderKey && existing.status === "ACTIVE"
        ? { ...existing, status: "SUPERSEDED" as const }
        : existing,
    );
    state.bids.push(bid);
  }

  async updateBidStatus(id: string, status: SponsorBidStatus): Promise<void> {
    const state = memoryState();
    state.bids = state.bids.map((bid) => (bid.id === id ? { ...bid, status } : bid));
  }

  async getAward(slotId: string, month: string): Promise<SponsorAward | null> {
    return memoryState().awards.get(`${slotId}:${month}`) ?? null;
  }

  async saveAward(award: SponsorAward): Promise<void> {
    memoryState().awards.set(`${award.slotId}:${award.month}`, award);
  }

  async listAwards(filter: AwardFilter): Promise<SponsorAward[]> {
    return [...memoryState().awards.values()]
      .filter((award) => (filter.slotId ? award.slotId === filter.slotId : true))
      .filter((award) => (filter.month ? award.month === filter.month : true))
      .filter((award) => (filter.statuses?.length ? filter.statuses.includes(award.status) : true));
  }

  async insertNotification(notification: SponsorNotification): Promise<void> {
    memoryState().notifications.push(notification);
  }

  async updateNotification(id: string, patch: { delivery: SponsorNotification["delivery"]; sentAt: string | null }): Promise<void> {
    const state = memoryState();
    state.notifications = state.notifications.map((notification) => (notification.id === id ? { ...notification, ...patch } : notification));
  }

  async listNotifications(filter: { bidId?: string; month?: string; limit?: number }): Promise<SponsorNotification[]> {
    return memoryState()
      .notifications.filter((notification) => (filter.bidId ? notification.bidId === filter.bidId : true))
      .filter((notification) => (filter.month ? notification.month === filter.month : true))
      .slice(0, filter.limit ?? 100);
  }
}

export type SponsorStorageMode = "postgres" | "memory";

export function sponsorStorageMode(): SponsorStorageMode {
  if (process.env.SPONSOR_STORE === "memory") return "memory";
  return process.env.DATABASE_URL ? "postgres" : "memory";
}

let cached: Promise<SponsorStore> | null = null;

/**
 * 저장소 한 개를 만들어 재사용한다.
 * - DATABASE_URL 이 있고 연결이 되면 Postgres(durable).
 * - 없거나 연결에 실패하면 메모리 저장소로 떨어지고, 입찰 접수는 자동으로 닫힌다(STORAGE_NOT_CONFIGURED).
 */
export async function getSponsorStore(): Promise<SponsorStore> {
  if (!cached) {
    cached = (async () => {
      const sql = await getSql();
      return sql ? new PostgresSponsorStore(sql) : new MemorySponsorStore();
    })();
  }
  return cached;
}

/** 테스트가 저장소 상태를 갈아끼울 때만 쓴다. */
export function resetSponsorStoreForTests(store: SponsorStore | null = null): void {
  cached = store ? Promise.resolve(store) : null;
}

/** 설정값이 없는 슬롯은 config 기본 최저가로 채운다. */
export async function resolveSlotSettings(store: SponsorStore): Promise<Map<string, { slot: (typeof sponsorSlots)[number]; setting: SlotSetting }>> {
  const overrides = await store.listSlotSettings();
  return new Map(
    sponsorSlots.map((slot) => [
      slot.id,
      {
        setting: overrides[slot.id] ?? { enabled: slot.enabled, reservePriceKrw: slot.reservePriceKrw },
        slot,
      },
    ]),
  );
}
