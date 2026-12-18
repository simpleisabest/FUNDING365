import { base64UrlToBytes, type PushSubscriptionRecord } from "@/lib/push/webpush";
import type { KvStore } from "@/lib/alerts/kv";

/**
 * 브라우저 웹 푸시 구독의 검증·저장.
 *
 * 브라우저가 보내는 값(PushSubscription.toJSON()):
 *   { endpoint, keys: { p256dh, auth } }
 * endpoint 는 브라우저 제조사 푸시 서비스(FCM·APNs·Mozilla AutoPush)의 주소라
 * 그대로 Push API 로 POST 하면 알림이 전달된다.
 */

export const PUSH_SUB_PREFIX = "push:sub:";

export interface StoredPushSubscription extends PushSubscriptionRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** 연결된 간편 알림 키(lead:...) — 있으면 */
  leadKey?: string;
  /** 알림에 표시할 이름(선택) */
  name?: string;
  userAgent?: string;
}

export type NormalizePushResult =
  | { ok: true; value: { id: string; endpoint: string; p256dh: string; auth: string } }
  | { ok: false; error: string; field?: string };

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** 같은 기기(끝점)는 한 줄로 유지한다 — ID 도 끝점의 해시라 기기별로 안정적이다. */
export async function pushSubscriptionId(endpoint: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint)));
  return Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function pushSubscriptionKey(id: string): string {
  return `${PUSH_SUB_PREFIX}${id}`;
}

export async function normalizePushSubscription(body: unknown): Promise<NormalizePushResult> {
  const input = asRecord(body);
  const subscription = asRecord(input.subscription ?? body);
  const keys = asRecord(subscription.keys);
  const endpoint = asString(subscription.endpoint);
  if (!/^https:\/\/[^\s]{8,2048}$/i.test(endpoint)) {
    return { ok: false, error: "브라우저 알림 주소가 올바르지 않습니다. 알림을 다시 켜 주세요.", field: "subscription" };
  }
  const p256dh = asString(keys.p256dh);
  const auth = asString(keys.auth);
  if (base64UrlToBytes(p256dh).length !== 65) {
    return { ok: false, error: "브라우저 알림 키가 올바르지 않습니다. 알림을 다시 켜 주세요.", field: "subscription" };
  }
  if (base64UrlToBytes(auth).length !== 16) {
    return { ok: false, error: "브라우저 알림 인증값이 올바르지 않습니다. 알림을 다시 켜 주세요.", field: "subscription" };
  }
  return { ok: true, value: { id: await pushSubscriptionId(endpoint), endpoint, p256dh, auth } };
}

export async function savePushSubscription(
  kv: KvStore,
  input: { id: string; endpoint: string; p256dh: string; auth: string },
  options: { leadKey?: string; name?: string; userAgent?: string; now?: Date } = {},
): Promise<StoredPushSubscription> {
  const now = options.now ?? new Date();
  const iso = now.toISOString();
  const key = pushSubscriptionKey(input.id);

  let existing: StoredPushSubscription | null = null;
  try {
    const raw = await kv.get(key);
    if (raw) existing = JSON.parse(raw) as StoredPushSubscription;
  } catch {
    existing = null;
  }

  const record: StoredPushSubscription = {
    id: input.id,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    createdAt: existing?.createdAt ?? iso,
    updatedAt: iso,
    ...(options.leadKey ? { leadKey: options.leadKey } : existing?.leadKey ? { leadKey: existing.leadKey } : {}),
    ...(options.name ? { name: options.name } : existing?.name ? { name: existing.name } : {}),
    ...(options.userAgent ? { userAgent: options.userAgent.slice(0, 240) } : {}),
  };

  await kv.put(key, JSON.stringify(record));
  return record;
}

export async function listPushSubscriptions(kv: KvStore): Promise<StoredPushSubscription[]> {
  const out: StoredPushSubscription[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page += 1) {
    const result = await kv.list({ prefix: PUSH_SUB_PREFIX, cursor, limit: 200 });
    for (const item of result.keys) {
      const raw = await kv.get(item.name);
      if (!raw) continue;
      try {
        out.push(JSON.parse(raw) as StoredPushSubscription);
      } catch {
        // 깨진 값은 건너뛴다
      }
    }
    if (result.list_complete || !result.cursor) break;
    cursor = result.cursor;
  }
  return out;
}

export async function deletePushSubscription(kv: KvStore, id: string): Promise<void> {
  await kv.delete(pushSubscriptionKey(id));
}

/** 간편 알림 레코드에 웹 푸시 연결 표시를 남긴다 */
export async function linkPushToLead(
  kv: KvStore,
  leadKey: string,
  subscriptionId: string,
  now: Date = new Date(),
): Promise<void> {
  const raw = await kv.get(leadKey);
  if (!raw) return;
  try {
    const lead = JSON.parse(raw) as Record<string, unknown>;
    lead.pushSubscriptionId = subscriptionId;
    lead.pushSubscribedAt = now.toISOString();
    lead.updatedAt = now.toISOString();
    await kv.put(leadKey, JSON.stringify(lead));
  } catch {
    // 리드가 깨져 있으면 연결 표시만 건너뛴다
  }
}
