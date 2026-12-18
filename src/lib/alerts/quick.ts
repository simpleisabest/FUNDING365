import { randomUUID } from "node:crypto";
import { z } from "zod";
import { isValidMobile, normalizePhone } from "@/lib/phone";
import { hashPhone } from "@/lib/phone-hash";
import type { KvStore } from "@/lib/alerts/kv";

/**
 * 간편 알림 신청 — **성명 + 휴대폰 번호 두 칸**만 받는다.
 *
 * 대표님 지시(2026-12-18): "전화번호하고 이름만 남기면 웹 푸시 보낼 수 있잖아."
 * - 회원가입·비밀번호·이메일 없이, 알림에 꼭 필요한 두 가지만 받는다.
 * - 동의는 체크 1개(개인정보 수집·이용 + 알림 수신)로 묶어 입력 부담을 줄인다.
 * - 저장 키에는 전화번호 원문을 쓰지 않고 해시만 쓴다. (lead:<phoneHash>)
 */

export const QUICK_CONSENT_VERSION = "2026-12-18";
export const QUICK_ALERT_PREFIX = "lead:";

/** 화면 검증과 서버 검증이 같은 규칙을 쓴다. */
export const quickAlertSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "성명을 입력해 주세요.")
    .max(20, "성명은 20자 이내로 입력해 주세요.")
    .refine((value) => !/[<>{}]/.test(value), "성명에 사용할 수 없는 문자가 들어 있어요."),
  phone: z
    .string()
    .trim()
    .refine((value) => isValidMobile(value), "휴대폰 번호를 다시 확인해 주세요."),
  consent: z
    .boolean()
    .refine((value) => value === true, "개인정보 수집·이용 및 알림 수신에 동의해 주세요."),
  /** 유입 경로 (예: home-quick, dialog-header) */
  source: z.string().trim().max(40).optional(),
});

export type QuickAlertInput = z.infer<typeof quickAlertSchema>;

export interface QuickAlertRecord {
  id: string;
  name: string;
  phone: string;
  phoneHash: string;
  consent: {
    privacyVersion: string;
    notificationVersion: string;
    agreedAt: string;
  };
  createdAt: string;
  updatedAt: string;
  source: string;
  /** 연결된 웹 푸시 구독 ID (있으면) */
  pushSubscriptionId?: string;
  pushSubscribedAt?: string;
}

const SALT = process.env.ALERT_HASH_SALT ?? "funding365-dev-salt";

export function quickAlertKey(phoneHash: string): string {
  return `${QUICK_ALERT_PREFIX}${phoneHash.slice(0, 32)}`;
}

export function buildQuickAlertRecord(
  input: QuickAlertInput,
  options: { now?: Date; id?: string } = {},
): QuickAlertRecord {
  const now = options.now ?? new Date();
  const phone = normalizePhone(input.phone);
  if (!phone) throw new Error("invalid_phone");
  const iso = now.toISOString();

  return {
    id: options.id ?? `ql_${randomUUID().replaceAll("-", "").slice(0, 20)}`,
    name: input.name.trim(),
    phone,
    phoneHash: hashPhone(phone, SALT),
    consent: {
      privacyVersion: QUICK_CONSENT_VERSION,
      notificationVersion: QUICK_CONSENT_VERSION,
      agreedAt: iso,
    },
    createdAt: iso,
    updatedAt: iso,
    source: input.source?.trim() || "web",
  };
}

export interface SaveQuickAlertResult {
  record: QuickAlertRecord;
  duplicate: boolean;
  key: string;
}

/**
 * 간편 알림을 KV 에 저장한다.
 * 같은 번호로 다시 신청하면 새 줄을 만들지 않고 이름·동의 시각만 갱신한다(웹 푸시 연결은 유지).
 */
export async function saveQuickAlert(
  kv: KvStore,
  input: QuickAlertInput,
  options: { now?: Date } = {},
): Promise<SaveQuickAlertResult> {
  const fresh = buildQuickAlertRecord(input, options);
  const key = quickAlertKey(fresh.phoneHash);

  let existing: QuickAlertRecord | null = null;
  try {
    const raw = await kv.get(key);
    if (raw) existing = JSON.parse(raw) as QuickAlertRecord;
  } catch {
    existing = null;
  }

  if (existing) {
    const merged: QuickAlertRecord = {
      ...existing,
      name: fresh.name,
      phone: fresh.phone,
      consent: fresh.consent,
      updatedAt: fresh.updatedAt,
      source: fresh.source,
    };
    await kv.put(key, JSON.stringify(merged));
    return { record: merged, duplicate: true, key };
  }

  await kv.put(key, JSON.stringify(fresh));
  return { record: fresh, duplicate: false, key };
}

/** 저장된 간편 알림 한 건을 읽는다 (테스트·관리용) */
export async function readQuickAlert(kv: KvStore, key: string): Promise<QuickAlertRecord | null> {
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as QuickAlertRecord;
  } catch {
    return null;
  }
}

/** 간편 알림 수 (prefix 목록) */
export async function countQuickAlerts(kv: KvStore): Promise<number> {
  const list = await kv.list({ prefix: QUICK_ALERT_PREFIX });
  return list.keys.length;
}
