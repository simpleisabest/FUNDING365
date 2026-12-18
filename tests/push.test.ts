import { describe, expect, it } from "vitest";
import { createMemoryKv } from "@/lib/alerts/kv";
import {
  PUSH_SUB_PREFIX,
  deletePushSubscription,
  listPushSubscriptions,
  normalizePushSubscription,
  pushSubscriptionId,
  pushSubscriptionKey,
  savePushSubscription,
} from "@/lib/push/store";
import {
  base64UrlToBytes,
  buildVapidHeaders,
  bytesToBase64Url,
  generateVapidKeys,
  readVapidConfig,
  sendWebPush,
} from "@/lib/push/webpush";

function randomBase64Url(bytes: number): string {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function randomP256dh(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(65));
  bytes[0] = 4;
  return bytesToBase64Url(bytes);
}

/** 실제 브라우저 구독처럼 곡선 위의 유효한 P-256 공개키 + 16바이트 인증값 */
async function validSubscriptionKeys(): Promise<{ p256dh: string; auth: string }> {
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  return { p256dh: bytesToBase64Url(raw), auth: randomBase64Url(16) };
}

describe("웹 푸시 구독 검증", () => {
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    keys: { p256dh: randomP256dh(), auth: randomBase64Url(16) },
  };

  it("브라우저 구독(끝점·키)을 받아들인다", async () => {
    const result = await normalizePushSubscription({ subscription });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.endpoint).toBe(subscription.endpoint);
      expect(result.value.id).toBe(await pushSubscriptionId(subscription.endpoint));
    }
  });

  it("http 주소나 잘못된 키는 거부한다", async () => {
    expect((await normalizePushSubscription({ subscription: { ...subscription, endpoint: "http://x.dev/a" } })).ok).toBe(false);
    const badKey = await normalizePushSubscription({
      subscription: { ...subscription, keys: { ...subscription.keys, p256dh: randomBase64Url(10) } },
    });
    expect(badKey.ok).toBe(false);
    const badAuth = await normalizePushSubscription({
      subscription: { ...subscription, keys: { ...subscription.keys, auth: randomBase64Url(4) } },
    });
    expect(badAuth.ok).toBe(false);
  });

  it("같은 기기는 한 줄로 유지하고, 목록·삭제가 된다", async () => {
    const kv = createMemoryKv();
    const normalized = await normalizePushSubscription({ subscription });
    if (!normalized.ok) throw new Error("invalid");
    const first = await savePushSubscription(kv, normalized.value, {
      leadKey: `lead:${"a".repeat(32)}`,
      name: "홍길동",
      now: new Date("2026-12-18T09:00:00+09:00"),
    });
    expect(pushSubscriptionKey(first.id).startsWith(PUSH_SUB_PREFIX)).toBe(true);

    await savePushSubscription(kv, normalized.value, { now: new Date("2026-12-18T10:00:00+09:00") });
    const list = await listPushSubscriptions(kv);
    expect(list).toHaveLength(1);
    expect(list[0]?.createdAt).toBe("2026-12-18T00:00:00.000Z");
    expect(list[0]?.leadKey).toBe(`lead:${"a".repeat(32)}`);

    await deletePushSubscription(kv, first.id);
    expect(await listPushSubscriptions(kv)).toHaveLength(0);
  });
});

describe("Web Push (VAPID + aes128gcm)", () => {
  it("VAPID 키 쌍을 만들고 설정으로 읽는다", async () => {
    const keys = await generateVapidKeys();
    expect(base64UrlToBytes(keys.publicKey).length).toBe(65);
    expect(base64UrlToBytes(keys.privateKey).length).toBe(32);
    const config = readVapidConfig({
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
      VAPID_SUBJECT: "mailto:test@example.com",
    });
    expect(config?.subject).toBe("mailto:test@example.com");
    expect(readVapidConfig({ VAPID_PUBLIC_KEY: keys.publicKey })).toBeNull();
  });

  it("VAPID 서명 헤더와 암호문 본문을 만든다", async () => {
    const keys = await generateVapidKeys();
    const vapid = readVapidConfig({
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
    })!;
    const endpoint = "https://fcm.googleapis.com/fcm/send/abc123";
    const headers = await buildVapidHeaders({ endpoint, vapid });
    expect(headers.Authorization.startsWith("vapid t=")).toBe(true);
    expect(headers.Authorization).toContain(`k=${keys.publicKey}`);

    const captured: { url?: string; init?: RequestInit } = {};
    const fakeFetch = (async (url: string, init: RequestInit) => {
      captured.url = url;
      captured.init = init;
      return new Response(null, { status: 201 });
    }) as unknown as typeof fetch;

    const outcome = await sendWebPush({
      subscription: {
        endpoint,
        ...(await validSubscriptionKeys()),
      },
      payload: { title: "새 지원금", body: "지금 확인해 보세요" },
      vapid,
      fetchImpl: fakeFetch,
    });
    expect(outcome.ok).toBe(true);
    expect(captured.url).toBe(endpoint);
    const sentHeaders = (captured.init?.headers ?? {}) as Record<string, string>;
    expect(sentHeaders["Content-Encoding"]).toBe("aes128gcm");
    expect(String(sentHeaders.Authorization).startsWith("vapid t=")).toBe(true);
    expect(captured.init?.body).toBeInstanceOf(Uint8Array);
  });

  it("사라진 구독(410)은 gone으로 알린다", async () => {
    const keys = await generateVapidKeys();
    const vapid = readVapidConfig({
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
    })!;
    const fakeFetch = (async () => new Response(null, { status: 410 })) as unknown as typeof fetch;
    const outcome = await sendWebPush({
      subscription: {
        endpoint: "https://push.example.com/gone",
        ...(await validSubscriptionKeys()),
      },
      payload: { title: "t" },
      vapid,
      fetchImpl: fakeFetch,
    });
    expect(outcome).toEqual({ ok: false, status: 410, gone: true });
  });
});
