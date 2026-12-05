/**
 * 입찰 API 남용 방지용 메모리 카운터.
 *
 * - 서버리스 인스턴스마다 따로 세므로 완벽한 방어가 아니다. 대신 비용 0원이고 설정이 없다.
 * - 실제 피해(자동 대량 입찰)가 보이면 Cloudflare·Vercel 방화벽 규칙을 추가한다.
 */

type Bucket = { count: number; resetsAt: number };

const key = Symbol.for("funding365.sponsor.rate-limit.v1");

function buckets(): Map<string, Bucket> {
  const holder = globalThis as typeof globalThis & { [key]?: Map<string, Bucket> };
  if (!holder[key]) holder[key] = new Map();
  return holder[key];
}

export function rateLimit(id: string, limit: number, windowMs: number, now: number = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
  const map = buckets();
  const current = map.get(id);
  if (!current || current.resetsAt <= now) {
    map.set(id, { count: 1, resetsAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((current.resetsAt - now) / 1000)) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}
