import { promises as fs } from "node:fs";
import path from "node:path";
import { getCfEnv } from "@/lib/cf-env";

/**
 * 알림(리드)·웹푸시 구독 저장소 — Cloudflare KV.
 *
 * - 운영: Workers 바인딩 `ALERTS_KV` (wrangler.jsonc). 무료 한도 안에서 쓴다.
 * - 로컬/테스트: `.data/kv/` 파일 또는 메모리 저장소로 대신한다.
 *
 * KV 는 목록(prefix) 조회와 개별 get/put/delete 만 쓴다.
 * 키에는 전화번호 원문을 넣지 않는다(해시 또는 임의 ID만).
 */

export interface KvListResult {
  keys: { name: string }[];
  list_complete: boolean;
  cursor?: string;
}

export interface KvStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string; limit?: number }): Promise<KvListResult>;
}

interface CloudflareKvLike {
  get(key: string): Promise<unknown>;
  put(key: string, value: string): Promise<unknown>;
  delete(key: string): Promise<unknown>;
  list(options?: { prefix?: string; cursor?: string; limit?: number }): Promise<unknown>;
}

function isCloudflareKv(value: unknown): value is CloudflareKvLike {
  if (!value || typeof value !== "object") return false;
  const candidate = value as CloudflareKvLike;
  return (
    typeof candidate.get === "function" &&
    typeof candidate.put === "function" &&
    typeof candidate.delete === "function" &&
    typeof candidate.list === "function"
  );
}

function wrapCloudflareKv(kv: CloudflareKvLike): KvStore {
  return {
    async get(key) {
      const value = await kv.get(key);
      return typeof value === "string" ? value : null;
    },
    async put(key, value) {
      await kv.put(key, value);
    },
    async delete(key) {
      await kv.delete(key);
    },
    async list(options) {
      const raw = (await kv.list(options ?? {})) as Partial<KvListResult> | null;
      return {
        keys: Array.isArray(raw?.keys) ? raw!.keys.map((item) => ({ name: String(item.name) })) : [],
        list_complete: raw?.list_complete !== false,
        cursor: raw?.cursor,
      };
    },
  };
}

/** 로컬 개발용 파일 KV (.data/kv) */
function createFileKv(): KvStore {
  const dir =
    process.env.FUNDING365_KV_DIR ??
    path.join(process.env.FUNDING365_DATA_DIR ?? path.join(process.cwd(), ".data"), "kv");

  const fileFor = (key: string) => path.join(dir, `${encodeURIComponent(key)}.txt`);

  return {
    async get(key) {
      try {
        return await fs.readFile(fileFor(key), "utf8");
      } catch {
        return null;
      }
    },
    async put(key, value) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(fileFor(key), value, "utf8");
    },
    async delete(key) {
      try {
        await fs.unlink(fileFor(key));
      } catch {
        // 없으면 그만
      }
    },
    async list(options) {
      try {
        const names = await fs.readdir(dir);
        const prefix = options?.prefix ?? "";
        const keys = names
          .filter((name) => name.endsWith(".txt"))
          .map((name) => decodeURIComponent(name.slice(0, -4)))
          .filter((name) => name.startsWith(prefix))
          .map((name) => ({ name }));
        return { keys, list_complete: true };
      } catch {
        return { keys: [], list_complete: true };
      }
    },
  };
}

/** 테스트용 메모리 KV */
export function createMemoryKv(): KvStore {
  const store = new Map<string, string>();
  return {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
    async delete(key) {
      store.delete(key);
    },
    async list(options) {
      const prefix = options?.prefix ?? "";
      const keys = [...store.keys()].filter((name) => name.startsWith(prefix)).map((name) => ({ name }));
      return { keys, list_complete: true };
    },
  };
}

/**
 * 운영 KV 바인딩을 찾는다. Workers 밖(로컬 빌드·테스트)이면 파일 KV 로 떨어진다.
 * 테스트에서는 createMemoryKv() 를 직접 넘겨 쓴다.
 */
export async function resolveAlertsKv(): Promise<KvStore> {
  const env = await getCfEnv();
  const bound = env?.ALERTS_KV;
  if (isCloudflareKv(bound)) return wrapCloudflareKv(bound);
  return createFileKv();
}

/** 이 실행 환경이 실제 Cloudflare KV 바인딩인지 (로컬 파일 KV 와 구별) */
export async function hasBoundKv(): Promise<boolean> {
  const env = await getCfEnv();
  return isCloudflareKv(env?.ALERTS_KV);
}
