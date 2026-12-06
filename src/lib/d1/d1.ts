/**
 * Cloudflare D1 클라이언트 — Supabase 대체용 경량 계층.
 *
 * 두 가지 실행 경로를 같은 인터페이스로 제공한다.
 *  1) 바인딩:  Cloudflare Workers / OpenNext (`env.DB`)
 *  2) HTTP:   Vercel·Node 등 Cloudflare 밖 런타임
 *             (`CLOUDFLARE_ACCOUNT_ID`, `D1_DATABASE_ID`, `CLOUDFLARE_D1_TOKEN`)
 *
 * 그 위에 Supabase `createClient().from()`과 비슷한 최소 쿼리 빌더를 얹었다.
 * 지원 범위(의도적으로 좁게 유지):
 *   select / insert / update / delete / upsert
 *   eq neq gt gte lt lte like ilike in is not
 *   order limit range single maybeSingle count(head)
 * 지원하지 않는 것은 조용히 틀리게 동작시키지 않고 D1QueryError로 알린다.
 *   - `select("*, other(*)")` 형태의 embedded join → 명시적 2차 쿼리로 바꿔 쓴다.
 *   - `.rpc()` → SQL/TS로 직접 구현한다(PL/pgSQL은 SQLite에 없다).
 */

/* ── 실행 계층 ──────────────────────────────────────────────────────── */

export interface D1Meta {
  changes?: number;
  last_row_id?: number;
  duration?: number;
}
export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}
export interface D1RunResult {
  success: boolean;
  meta: D1Meta;
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<D1RunResult>;
  readonly sql?: string;
  readonly params?: unknown[];
}
export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(sql: string): Promise<{ count: number; duration?: number }>;
}

export class D1QueryError extends Error {
  readonly code: string;
  readonly details?: unknown;
  constructor(message: string, code = "D1_ERROR", details?: unknown) {
    super(message);
    this.name = "D1QueryError";
    this.code = code;
    this.details = details;
  }
}

/** Cloudflare HTTP API 경로용 준비된 문장 */
class HttpStatement implements D1PreparedStatement {
  readonly sql: string;
  readonly params: unknown[];
  private readonly transport: HttpTransport;
  constructor(transport: HttpTransport, sql: string, params: unknown[] = []) {
    this.transport = transport;
    this.sql = sql;
    this.params = params;
  }
  bind(...values: unknown[]): D1PreparedStatement {
    return new HttpStatement(this.transport, this.sql, values.map(normalizeParam));
  }
  async all<T>(): Promise<D1Result<T>> {
    return this.transport.query<T>(this.sql, this.params);
  }
  async first<T>(): Promise<T | null> {
    const r = await this.transport.query<T>(this.sql, this.params);
    return r.results[0] ?? null;
  }
  async run(): Promise<D1RunResult> {
    const r = await this.transport.query(this.sql, this.params);
    return { success: r.success, meta: r.meta };
  }
}

interface HttpTransportOptions {
  accountId: string;
  databaseId: string;
  apiToken: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export class HttpTransport {
  private readonly accountId: string;
  private readonly databaseId: string;
  private readonly apiToken: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: HttpTransportOptions) {
    if (!opts.accountId || !opts.databaseId || !opts.apiToken)
      throw new D1QueryError("D1 HTTP 설정이 없습니다(accountId/databaseId/apiToken).", "D1_CONFIG");
    this.accountId = opts.accountId;
    this.databaseId = opts.databaseId;
    this.apiToken = opts.apiToken;
    this.baseUrl = opts.baseUrl ?? "https://api.cloudflare.com/client/v4";
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<D1Result<T>> {
    const url = `${this.baseUrl}/accounts/${this.accountId}/d1/database/${this.databaseId}/query`;
    const response = await this.fetchImpl(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ sql, params }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { success?: boolean; errors?: Array<{ message?: string; code?: number }>; result?: Array<{ results?: T[]; success?: boolean; meta?: D1Meta }> }
      | null;
    if (!response.ok || !payload?.success) {
      const message = payload?.errors?.map((e) => e.message).filter(Boolean).join("; ") || `D1 HTTP ${response.status}`;
      throw new D1QueryError(message, "D1_HTTP", payload?.errors);
    }
    const first = payload.result?.[0];
    return { results: first?.results ?? [], success: first?.success ?? true, meta: first?.meta ?? {} };
  }
}

export class HttpD1Database implements D1Database {
  private readonly transport: HttpTransport;
  constructor(transport: HttpTransport) {
    this.transport = transport;
  }
  prepare(sql: string): D1PreparedStatement {
    return new HttpStatement(this.transport, sql);
  }
  async batch<T>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
    // HTTP API에는 원자적 배치가 없으므로 순차 실행한다.
    // 원자성이 꼭 필요하면 하나의 SQL 문자열(다중 문장)이나 트랜잭션용 단일 문장을 쓴다.
    const out: D1Result<T>[] = [];
    for (const s of statements) {
      const stmt = s as HttpStatement;
      out.push(await this.transport.query<T>(stmt.sql, stmt.params));
    }
    return out;
  }
  async exec(sql: string): Promise<{ count: number; duration?: number }> {
    const r = await this.transport.query(sql);
    const count = r.meta.changes ?? 0;
    return r.meta.duration === undefined ? { count } : { count, duration: r.meta.duration };
  }
}

function normalizeParam(value: unknown): unknown {
  if (value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value !== null && typeof value === "object" && !(value instanceof Uint8Array))
    return JSON.stringify(value);
  return value;
}

/** 바인딩(D1Database)이 진짜 D1인지 최소 검사 */
export function isD1Database(value: unknown): value is D1Database {
  return (
    !!value &&
    typeof (value as D1Database).prepare === "function" &&
    typeof (value as D1Database).batch === "function"
  );
}

export interface D1LocatorOptions {
  binding?: unknown;
  env?: Record<string, unknown>;
  accountId?: string;
  databaseId?: string;
  apiToken?: string;
  fetchImpl?: typeof fetch;
}

/**
 * 실행 환경에서 D1을 찾는다.
 *  - 명시 바인딩 → env.DB → (OpenNext) getCloudflareContext().env.DB
 *  - 없으면 HTTP API 자격증명으로 폴백
 */
export async function resolveD1(options: D1LocatorOptions = {}): Promise<D1Database> {
  if (isD1Database(options.binding)) return options.binding;
  const env = options.env ?? readProcessEnv();
  if (isD1Database(env?.DB)) return env.DB as D1Database;

  // OpenNext/Next.js on Cloudflare
  try {
    const mod = await import("@opennextjs/cloudflare" as string);
    const ctx = (mod as { getCloudflareContext?: (o?: unknown) => { env?: Record<string, unknown> } }).getCloudflareContext?.({ async: true });
    const resolved = ctx instanceof Promise ? await ctx : ctx;
    const db = resolved?.env?.DB;
    if (isD1Database(db)) return db;
  } catch {
    // Cloudflare 밖 런타임이면 이 모듈이 없다.
  }

  const accountId = options.accountId ?? str(env?.CLOUDFLARE_ACCOUNT_ID);
  const databaseId = options.databaseId ?? str(env?.D1_DATABASE_ID);
  const apiToken = options.apiToken ?? str(env?.CLOUDFLARE_D1_TOKEN) ?? str(env?.CLOUDFLARE_API_TOKEN);
  if (accountId && databaseId && apiToken) {
    const transportOptions: HttpTransportOptions = { accountId, databaseId, apiToken };
    if (options.fetchImpl) transportOptions.fetchImpl = options.fetchImpl;
    return new HttpD1Database(new HttpTransport(transportOptions));
  }
  throw new D1QueryError(
    "D1에 연결할 수 없습니다. Workers라면 DB 바인딩을, 그 외 런타임이면 CLOUDFLARE_ACCOUNT_ID·D1_DATABASE_ID·CLOUDFLARE_D1_TOKEN을 설정하세요.",
    "D1_NOT_CONFIGURED",
  );
}

function readProcessEnv(): Record<string, unknown> | undefined {
  // Node 타입 정의가 없는 프로젝트에서도 컴파일되도록 globalThis로 접근한다.
  const globalObject = globalThis as { process?: { env?: Record<string, unknown> } };
  return globalObject.process?.env;
}
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/* ── 쿼리 빌더 (Supabase 유사 최소 API) ─────────────────────────────── */

export type SupabaseResult<T> = {
  data: T | null;
  error: D1QueryError | null;
  count?: number | null;
  status: number;
  statusText: string;
};

type FilterOp = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "like" | "ilike" | "in" | "is" | "not";
type Filter = { column: string; op: FilterOp; value: unknown; negate?: boolean };

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
function ident(name: string): string {
  if (!IDENT.test(name)) throw new D1QueryError(`허용되지 않는 식별자: ${name}`, "D1_BAD_IDENTIFIER");
  return `"${name}"`;
}
function tableIdent(name: string): string {
  // 스키마 평탄화 규칙: private.foo → private_foo
  const flat = name.replace(/\./g, "_");
  if (!IDENT.test(flat)) throw new D1QueryError(`허용되지 않는 테이블 이름: ${name}`, "D1_BAD_IDENTIFIER");
  return `"${flat}"`;
}

function placeholders(n: number): string {
  return new Array(n).fill("?").join(", ");
}

export class QueryBuilder<T = Record<string, unknown>> implements PromiseLike<SupabaseResult<T>> {
  private filters: Filter[] = [];
  private orders: Array<{ column: string; ascending: boolean }> = [];
  private limitCount?: number;
  private offsetCount?: number;
  private selectColumns = "*";
  private countMode: "exact" | "planned" | "estimated" | undefined;
  private headOnly = false;
  private singleMode?: "single" | "maybeSingle";
  private mutation?:
    | { kind: "insert"; rows: Record<string, unknown>[]; onConflict?: string; ignoreDuplicates?: boolean; returning: boolean }
    | { kind: "update"; patch: Record<string, unknown>; returning: boolean }
    | { kind: "delete"; returning: boolean }
    | { kind: "upsert"; rows: Record<string, unknown>[]; onConflict: string; returning: boolean };

  private readonly db: D1Database;
  private readonly table: string;
  constructor(db: D1Database, table: string) {
    this.db = db;
    this.table = table;
  }

  /* filters */
  eq(column: string, value: unknown) { return this.addFilter("eq", column, value); }
  neq(column: string, value: unknown) { return this.addFilter("neq", column, value); }
  gt(column: string, value: unknown) { return this.addFilter("gt", column, value); }
  gte(column: string, value: unknown) { return this.addFilter("gte", column, value); }
  lt(column: string, value: unknown) { return this.addFilter("lt", column, value); }
  lte(column: string, value: unknown) { return this.addFilter("lte", column, value); }
  like(column: string, value: string) { return this.addFilter("like", column, value); }
  ilike(column: string, value: string) { return this.addFilter("ilike", column, value); }
  in(column: string, values: unknown[]) { return this.addFilter("in", column, values); }
  is(column: string, value: null | boolean) { return this.addFilter("is", column, value); }
  not(column: string, operator: FilterOp, value: unknown) { return this.addFilter(operator, column, value, true); }

  private addFilter(op: FilterOp, column: string, value: unknown, negate = false) {
    if (!IDENT.test(column)) throw new D1QueryError(`허용되지 않는 컬럼: ${column}`, "D1_BAD_IDENTIFIER");
    this.filters.push({ column, op, value, negate });
    return this;
  }

  select(columns = "*", options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }) {
    if (columns.includes("(")) {
      throw new D1QueryError(
        `embedded select는 지원하지 않습니다: ${columns} — 별도 쿼리로 나눠 주세요.`,
        "D1_UNSUPPORTED_EMBED",
      );
    }
    this.selectColumns = columns.trim() || "*";
    this.countMode = options?.count;
    this.headOnly = options?.head ?? false;
    if (this.mutation) this.mutation.returning = !this.headOnly;
    return this;
  }

  insert(rows: Record<string, unknown> | Record<string, unknown>[]) {
    this.mutation = { kind: "insert", rows: toRows(rows), returning: false };
    return this;
  }

  upsert(
    rows: Record<string, unknown> | Record<string, unknown>[],
    options: { onConflict?: string; ignoreDuplicates?: boolean } = {},
  ) {
    this.mutation = {
      kind: "upsert",
      rows: toRows(rows),
      onConflict: options.onConflict ?? "id",
      returning: false,
    };
    return this;
  }

  update(patch: Record<string, unknown>) {
    this.mutation = { kind: "update", patch, returning: false };
    return this;
  }

  delete() {
    this.mutation = { kind: "delete", returning: false };
    return this;
  }

  order(column: string, options: { ascending?: boolean } = {}) {
    if (!IDENT.test(column)) throw new D1QueryError(`허용되지 않는 컬럼: ${column}`, "D1_BAD_IDENTIFIER");
    this.orders.push({ column, ascending: options.ascending !== false });
    return this;
  }

  limit(n: number) { this.limitCount = n; return this; }
  range(from: number, to: number) { this.offsetCount = from; this.limitCount = to - from + 1; return this; }
  single() { this.singleMode = "single"; this.limitCount ??= 1; return this; }
  maybeSingle() { this.singleMode = "maybeSingle"; this.limitCount ??= 1; return this; }

  private whereClause(): { sql: string; params: unknown[] } {
    if (!this.filters.length) return { sql: "", params: [] };
    const parts: string[] = [];
    const params: unknown[] = [];
    for (const f of this.filters) {
      const col = ident(f.column);
      switch (f.op) {
        case "eq": parts.push(`${col} = ?`); params.push(f.value); break;
        case "neq": parts.push(`${col} <> ?`); params.push(f.value); break;
        case "gt": parts.push(`${col} > ?`); params.push(f.value); break;
        case "gte": parts.push(`${col} >= ?`); params.push(f.value); break;
        case "lt": parts.push(`${col} < ?`); params.push(f.value); break;
        case "lte": parts.push(`${col} <= ?`); params.push(f.value); break;
        case "like": parts.push(`${col} LIKE ?`); params.push(f.value); break;
        case "ilike": parts.push(`${col} LIKE ? COLLATE NOCASE`); params.push(f.value); break;
        case "in": {
          const list = (f.value as unknown[]) ?? [];
          if (!list.length) { parts.push("0 = 1"); break; }
          parts.push(`${col} IN (${placeholders(list.length)})`);
          params.push(...list);
          break;
        }
        case "is": {
          const v = f.value;
          if (v === null) parts.push(`${col} IS NULL`);
          else if (v === true) parts.push(`${col} = 1`);
          else if (v === false) parts.push(`${col} = 0`);
          else throw new D1QueryError("is()는 null/true/false만 받습니다.", "D1_BAD_IS");
          break;
        }
        default: throw new D1QueryError(`지원하지 않는 연산: ${f.op}`, "D1_UNSUPPORTED_OP");
      }
    }
    let sql = parts.join(" AND ");
    if (this.filters.some((f) => f.negate)) {
      // Supabase `.not(col, op, value)`는 개별 조건 부정이다. 단순화: 해당 조건만 NOT으로 감싼다.
      const rebuilt: string[] = [];
      params.length = 0;
      for (const f of this.filters) {
        const col = ident(f.column);
        let clause = "";
        const push = (c: string, ...p: unknown[]) => { rebuilt.push(f.negate ? `NOT (${c})` : c); params.push(...p); };
        switch (f.op) {
          case "eq": clause = `${col} = ?`; push(clause, f.value); break;
          case "neq": clause = `${col} <> ?`; push(clause, f.value); break;
          case "gt": clause = `${col} > ?`; push(clause, f.value); break;
          case "gte": clause = `${col} >= ?`; push(clause, f.value); break;
          case "lt": clause = `${col} < ?`; push(clause, f.value); break;
          case "lte": clause = `${col} <= ?`; push(clause, f.value); break;
          case "like": clause = `${col} LIKE ?`; push(clause, f.value); break;
          case "ilike": clause = `${col} LIKE ? COLLATE NOCASE`; push(clause, f.value); break;
          case "in": {
            const list = (f.value as unknown[]) ?? [];
            if (!list.length) { push("0 = 1"); break; }
            push(`${col} IN (${placeholders(list.length)})`, ...list);
            break;
          }
          case "is": {
            if (f.value === null) { rebuilt.push(f.negate ? `${col} IS NOT NULL` : `${col} IS NULL`); }
            else { rebuilt.push(`${col} = ?`); params.push(f.value ? 1 : 0); }
            break;
          }
        }
      }
      sql = rebuilt.join(" AND ");
    }
    return { sql: sql ? ` WHERE ${sql}` : "", params };
  }

  private selectList(): string {
    if (this.selectColumns.trim() === "*") return "*";
    const cols = this.selectColumns.split(",").map((c) => c.trim()).filter(Boolean);
    for (const c of cols) if (!IDENT.test(c)) throw new D1QueryError(`허용되지 않는 컬럼: ${c}`, "D1_BAD_IDENTIFIER");
    return cols.map(ident).join(", ");
  }

  private build(): { sql: string; params: unknown[] } {
    const t = tableIdent(this.table);
    if (!this.mutation) {
      const where = this.whereClause();
      const order = this.orders.length
        ? ` ORDER BY ${this.orders.map((o) => `${ident(o.column)} ${o.ascending ? "ASC" : "DESC"}`).join(", ")}`
        : "";
      const limit = this.limitCount !== undefined ? ` LIMIT ${Math.max(0, Math.floor(this.limitCount))}` : "";
      const offset = this.offsetCount !== undefined ? ` OFFSET ${Math.max(0, Math.floor(this.offsetCount))}` : "";
      return {
        sql: `SELECT ${this.selectList()} FROM ${t}${where.sql}${order}${limit}${offset}`,
        params: where.params,
      };
    }

    if (this.mutation.kind === "insert" || this.mutation.kind === "upsert") {
      const rows = this.mutation.rows;
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      for (const c of cols) if (!IDENT.test(c)) throw new D1QueryError(`허용되지 않는 컬럼: ${c}`, "D1_BAD_IDENTIFIER");
      const values: unknown[] = [];
      const tuples = rows.map((row) => `(${cols.map((c) => { values.push(normalizeParam(row[c] ?? null)); return "?"; }).join(", ")})`);
      let sql = `INSERT INTO ${t} (${cols.map(ident).join(", ")}) VALUES ${tuples.join(", ")}`;
      if (this.mutation.kind === "upsert") {
        const conflictKeys = this.mutation.onConflict.split(",").map((c) => c.trim());
        const conflictCols = conflictKeys.map((c) => ident(c)).join(", ");
        const updates = cols.filter((c) => !conflictKeys.includes(c));
        sql += ` ON CONFLICT (${conflictCols}) DO ${updates.length ? `UPDATE SET ${updates.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")}` : "NOTHING"}`;
      } else if (this.mutation.kind === "insert" && this.mutation.ignoreDuplicates) {
        sql += " ON CONFLICT DO NOTHING";
      }
      if (this.mutation.returning) sql += ` RETURNING ${this.selectList()}`;
      return { sql, params: values };
    }

    if (this.mutation.kind === "update") {
      const entries = Object.entries(this.mutation.patch);
      for (const [c] of entries) if (!IDENT.test(c)) throw new D1QueryError(`허용되지 않는 컬럼: ${c}`, "D1_BAD_IDENTIFIER");
      const where = this.whereClause();
      const sets = entries.map(([c]) => `${ident(c)} = ?`);
      const sql =
        `UPDATE ${t} SET ${sets.join(", ")}${where.sql}` + (this.mutation.returning ? ` RETURNING ${this.selectList()}` : "");
      return { sql, params: [...entries.map(([, v]) => normalizeParam(v)), ...where.params] };
    }

    const where = this.whereClause();
    const sql = `DELETE FROM ${t}${where.sql}` + (this.mutation.returning ? ` RETURNING ${this.selectList()}` : "");
    return { sql, params: where.params };
  }

  async execute(): Promise<SupabaseResult<T>> {
    try {
      const statements: D1PreparedStatement[] = [];
      if (this.countMode === "exact" && !this.mutation) {
        const where = this.whereClause();
        statements.push(this.db.prepare(`SELECT COUNT(*) AS count FROM ${tableIdent(this.table)}${where.sql}`).bind(...where.params));
      }
      const { sql, params } = this.build();
      statements.push(this.db.prepare(sql).bind(...params));

      if (this.headOnly && this.countMode) {
        const [countResult] = await this.db.batch<{ count: number }>(statements);
        const count = Number(countResult?.results?.[0]?.count ?? 0);
        return { data: null, error: null, count, status: 200, statusText: "OK" };
      }

      const results = await this.db.batch<T>(statements);
      const last = results[results.length - 1];
      let data: unknown = last?.results ?? [];

      if (this.mutation?.kind === "insert" || this.mutation?.kind === "upsert") {
        data = this.mutation.returning ? data : null;
      } else if (this.mutation?.kind === "update" || this.mutation?.kind === "delete") {
        data = this.mutation.returning ? data : null;
      }

      if (this.singleMode) {
        const rows = (data as unknown[]) ?? [];
        if (rows.length === 0) {
          if (this.singleMode === "maybeSingle") return { data: null, error: null, status: 200, statusText: "OK" };
          return {
            data: null,
            error: new D1QueryError("결과가 없습니다(single).", "PGRST116"),
            status: 406,
            statusText: "Not Acceptable",
          };
        }
        if (rows.length > 1)
          return {
            data: null,
            error: new D1QueryError("결과가 2건 이상입니다(single).", "PGRST116"),
            status: 406,
            statusText: "Not Acceptable",
          };
        data = rows[0];
      }

      const countRow = results.length > 1 ? (results[0]?.results?.[0] as Record<string, unknown> | undefined) : undefined;
      const count = this.countMode === "exact" && countRow ? Number(countRow.count ?? 0) : null;
      return { data: data as T | null, error: null, count, status: 200, statusText: "OK" };
    } catch (error) {
      const err = error instanceof D1QueryError ? error : new D1QueryError(String((error as Error)?.message ?? error));
      return { data: null, error: err, status: 500, statusText: "Internal Server Error" };
    }
  }

  then<R1 = SupabaseResult<T>, R2 = never>(
    onfulfilled?: ((value: SupabaseResult<T>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

function toRows(rows: Record<string, unknown> | Record<string, unknown>[]): Record<string, unknown>[] {
  const list = Array.isArray(rows) ? rows : [rows];
  if (!list.length) throw new D1QueryError("빈 insert/upsert는 지원하지 않습니다.", "D1_EMPTY_ROWS");
  return list;
}

export function createDbClient(db: D1Database) {
  return {
    from<T = Record<string, unknown>>(table: string) {
      return new QueryBuilder<T>(db, table);
    },
    /** SQL을 그대로 실행해야 할 때(집계·다중 조인·배치) */
    all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      return db.prepare(sql).bind(...params).all<T>();
    },
    first<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      return db.prepare(sql).bind(...params).first<T>();
    },
    run(sql: string, params: unknown[] = []) {
      return db.prepare(sql).bind(...params).run();
    },
    batch(statements: D1PreparedStatement[]) {
      return db.batch(statements);
    },
    raw: db,
  };
}
export type DbClient = ReturnType<typeof createDbClient>;

/** 편의: 연결 + 클라이언트를 한 번에 */
export async function createD1(options: D1LocatorOptions = {}) {
  const db = await resolveD1(options);
  return { db, client: createDbClient(db) };
}
