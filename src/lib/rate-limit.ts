/**
 * 아주 단순한 인메모리 요청 제한.
 *
 * Vercel 서버리스에서는 인스턴스마다 메모리가 분리되므로 완전한 방어가 아니다.
 * G1에서는 폼 남용을 줄이는 1차 장치로만 쓰고, 운영 전환 시 Upstash Redis 같은
 * 공유 저장소 기반 제한으로 교체한다(docs/operations.md 참고).
 */

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5_000;

export interface RateLimitOptions {
  /** 허용 횟수 */
  limit: number;
  /** 윈도우 길이(ms) */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(
  key: string,
  options: RateLimitOptions,
  now: number = Date.now(),
): RateLimitResult {
  const windowStart = now - options.windowMs;
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((timestamp) => timestamp > windowStart);

  if (bucket.hits.length >= options.limit) {
    const oldest = bucket.hits[0] ?? now;
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000)),
    };
  }

  bucket.hits.push(now);
  buckets.set(key, bucket);

  if (buckets.size > MAX_KEYS) {
    const excess = buckets.size - MAX_KEYS;
    const keys = buckets.keys();
    for (let index = 0; index < excess; index += 1) {
      const entry = keys.next();
      if (entry.done) break;
      buckets.delete(entry.value);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - bucket.hits.length),
    retryAfterSeconds: 0,
  };
}

/** 테스트에서 상태를 비울 때 */
export function resetRateLimit(): void {
  buckets.clear();
}
