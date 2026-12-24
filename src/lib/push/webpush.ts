/**
 * Web Push (VAPID + aes128gcm) — Cloudflare Workers·Node 표준 Web Crypto 만으로 구현.
 *
 * 외부 푸시 서비스·유료 라이브러리 없이, 브라우저가 준 구독(endpoint·p256dh·auth)에
 * RFC 8291(aes128gcm)로 암호화한 JSON 을 RFC 8292(VAPID) 서명과 함께 POST 한다.
 * (같은 계정의 NEORA-PARTNER worker/webpush.ts 에서 검증한 구현을 그대로 옮겼다)
 */

const encoder = new TextEncoder();

/** TS 5.9 의 Uint8Array<ArrayBufferLike> 와 WebCrypto BufferSource 사이의 좁힘용. */
const bs = (value: Uint8Array): BufferSource => value as unknown as BufferSource;

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface PushSubscriptionRecord {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export class PushError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "PushError";
    this.status = status;
  }
}

/** base64url → Uint8Array (패딩 없음). */
export function base64UrlToBytes(value: unknown): Uint8Array {
  const text = String(value ?? "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text.replace(/=+$/, ""))) return new Uint8Array(0);
  const padded = text + "=".repeat((4 - (text.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
    return out;
  } catch {
    return new Uint8Array(0);
  }
}

/** Uint8Array → base64url (패딩 없음). */
export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function uint32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, false);
  return out;
}

async function hkdf(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", bs(ikm), "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: bs(salt), info: bs(info) },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

/**
 * VAPID 키 설정을 환경변수에서 읽는다.
 *   VAPID_PUBLIC_KEY  : 비압축 P-256 공개키(65바이트) base64url
 *   VAPID_PRIVATE_KEY : 개인키 스칼라(32바이트) base64url
 *   VAPID_SUBJECT     : mailto: 또는 https: 연락처(푸시 서비스가 문의할 주소)
 */
export function readVapidConfig(env: Record<string, unknown> | null | undefined): VapidConfig | null {
  const publicKey = typeof env?.VAPID_PUBLIC_KEY === "string" ? env.VAPID_PUBLIC_KEY.trim() : "";
  const privateKey = typeof env?.VAPID_PRIVATE_KEY === "string" ? env.VAPID_PRIVATE_KEY.trim() : "";
  const subject =
    (typeof env?.VAPID_SUBJECT === "string" && env.VAPID_SUBJECT.trim()) ||
    "mailto:support@fund.bizaito.com";
  if (!publicKey || !privateKey) return null;
  if (base64UrlToBytes(publicKey).length !== 65 || base64UrlToBytes(privateKey).length !== 32) return null;
  return { publicKey, privateKey, subject };
}

async function importVapidSigner(vapid: VapidConfig): Promise<CryptoKey> {
  const publicBytes = base64UrlToBytes(vapid.publicKey);
  const privateBytes = base64UrlToBytes(vapid.privateKey);
  if (publicBytes.length !== 65 || publicBytes[0] !== 4 || privateBytes.length !== 32) {
    throw new PushError("invalid_vapid_key", 0);
  }
  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    d: bytesToBase64Url(privateBytes),
    x: bytesToBase64Url(publicBytes.slice(1, 33)),
    y: bytesToBase64Url(publicBytes.slice(33, 65)),
  };
  return crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

/** VAPID Authorization 헤더 — 12시간짜리 ES256 JWT. */
export async function buildVapidHeaders({
  endpoint,
  vapid,
  now = Date.now(),
}: {
  endpoint: string;
  vapid: VapidConfig;
  now?: number;
}): Promise<{ Authorization: string; jwt: string }> {
  const audience = new URL(endpoint).origin;
  const header = { typ: "JWT", alg: "ES256" };
  const claims = { aud: audience, exp: Math.floor(now / 1000) + 12 * 60 * 60, sub: vapid.subject };
  const signingInput = `${bytesToBase64Url(encoder.encode(JSON.stringify(header)))}.${bytesToBase64Url(
    encoder.encode(JSON.stringify(claims)),
  )}`;
  const signer = await importVapidSigner(vapid);
  // Web Crypto 의 ECDSA 서명은 JOSE 가 요구하는 r||s(64바이트) 원형 그대로다.
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signer, encoder.encode(signingInput)),
  );
  if (signature.length !== 64) throw new PushError("invalid_signature", 0);
  const token = `${signingInput}.${bytesToBase64Url(signature)}`;
  return { Authorization: `vapid t=${token}, k=${vapid.publicKey}`, jwt: token };
}

/**
 * aes128gcm 본문(RFC 8188 + RFC 8291) — salt(16) | rs(4) | idlen(1) | 공개키(65) | 암호문.
 * `payload` 는 JSON 직렬화해 넣는다.
 */
export async function encryptPushPayload({
  payload,
  p256dh,
  auth,
}: {
  payload: unknown;
  p256dh: string;
  auth: string;
}): Promise<{ body: Uint8Array; salt: Uint8Array; asPublic: Uint8Array; recordSize: number }> {
  const uaPublic = base64UrlToBytes(p256dh);
  const authSecret = base64UrlToBytes(auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new PushError("invalid_p256dh", 0);
  if (authSecret.length !== 16) throw new PushError("invalid_auth", 0);

  const uaKey = await crypto.subtle.importKey("raw", bs(uaPublic), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, ephemeral.privateKey, 256),
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));

  const keyInfo = concatBytes(encoder.encode("WebPush: info\0"), uaPublic, asPublic);
  const ikm = await hkdf(sharedSecret, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, encoder.encode("Content-Encoding: nonce\0"), 12);

  const body = concatBytes(encoder.encode(JSON.stringify(payload)), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey("raw", bs(cek), "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(nonce), tagLength: 128 }, aesKey, bs(body)),
  );

  const recordSize = 4096;
  return {
    salt,
    recordSize,
    asPublic,
    body: concatBytes(salt, uint32(recordSize), new Uint8Array([asPublic.length]), asPublic, cipher),
  };
}

/**
 * 구독 하나에 푸시 하나를 보낸다.
 * gone=true 면 구독이 사라진 것(404/410). 그 밖의 실패는 PushError(status) 로 던진다.
 */
export async function sendWebPush({
  subscription,
  payload,
  vapid,
  now = Date.now(),
  ttl = 3600,
  urgency = "normal",
  fetchImpl = fetch,
}: {
  subscription: PushSubscriptionRecord;
  payload: unknown;
  vapid: VapidConfig;
  now?: number;
  ttl?: number;
  urgency?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: boolean; status: number; gone: boolean }> {
  if (!subscription?.endpoint || !subscription?.p256dh || !subscription?.auth) {
    throw new PushError("invalid_subscription", 400);
  }
  const { Authorization } = await buildVapidHeaders({ endpoint: subscription.endpoint, vapid, now });
  const { body } = await encryptPushPayload({ payload, p256dh: subscription.p256dh, auth: subscription.auth });

  let response: Response;
  try {
    response = await fetchImpl(subscription.endpoint, {
      method: "POST",
      headers: {
        Authorization,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(ttl),
        Urgency: urgency,
      },
      body: body as unknown as BodyInit,
    });
  } catch (cause) {
    throw new PushError(`push_network: ${cause instanceof Error ? cause.message : String(cause)}`, 0);
  }

  const status = Number(response?.status) || 0;
  if (status >= 200 && status < 300) return { ok: true, status, gone: false };
  if (status === 404 || status === 410) return { ok: false, status, gone: true };
  throw new PushError(`push_http_${status}`, status);
}

/** 새 VAPID 키 쌍(P-256)을 만든다. `node scripts/generate-vapid.mjs`·테스트에서 사용. */
export async function generateVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const privateKey = base64UrlToBytes(jwk.d);
  return { publicKey: bytesToBase64Url(raw), privateKey: bytesToBase64Url(privateKey) };
}
