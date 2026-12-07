/**
 * 엣지 캐시 (Cloudflare Workers Cache API)
 *
 * 배경: 무료 플랜 Worker는 요청당 CPU 10ms를 넘기면 503으로 끊긴다. 지원금365의 공개
 * 페이지는 매 요청마다 Postgres에서 공고를 읽고 필터·마감 계산을 다시 하면서
 * 최근 24시간 1.25k 호출 중 250건이 CPU 초과(평균 23ms)였다.
 *
 * 해결: 공개 GET HTML 응답을 Cloudflare Cache API(`caches.default`)에 URL 단위로 저장하고,
 * 캐시 적중 시 Next 서버(SSR·DB 조회)를 아예 실행하지 않는다.
 *
 * 개인화·입찰·어드민·API 경로는 캐시하지 않는다(`isPublicPath` 화이트리스트).
 */

export type EdgeCacheOptions = {
  /** 캐시해도 되는 공개 경로인지 판별한다(개인화·어드민·API는 false). */
  isPublicPath: (pathname: string) => boolean;
  /** 캐시가 신선한 시간(초). 지나면 즉시 응답 + 백그라운드 갱신. */
  freshSeconds?: number;
  /** 신선 시간이 지난 뒤에도 응답할 수 있는 최대 시간(초). 지나면 캐시 미스로 처리. */
  staleSeconds?: number;
  /** 캐시 키로만 쓰는 가상 호스트. 실제 도메인과 겹치지 않게 둔다. */
  cacheHost?: string;
};

type WaitUntil = { waitUntil: (promise: Promise<unknown>) => void };
type EdgeCache = {
  match: (key: Request) => Promise<Response | undefined>;
  put: (key: Request, response: Response) => Promise<void>;
};
type Handler = (request: Request, env: unknown, ctx: WaitUntil) => Promise<Response>;

const DEFAULTS = {
  freshSeconds: 1800,
  staleSeconds: 86400,
  cacheHost: 'https://edge-cache.invalid',
};

function edgeCache(): EdgeCache | null {
  const storage = (globalThis as unknown as { caches?: { default: EdgeCache } }).caches;
  return storage?.default ?? null;
}

/** 캐시 가능한 요청인지 — GET 문서 요청만, RSC 프리페치·API·인증 요청은 제외. */
export function isCacheableRequest(request: Request, isPublicPath: (pathname: string) => boolean) {
  if (request.method !== 'GET') return false;
  if (request.headers.get('authorization')) return false;
  if (request.headers.get('rsc') === '1') return false;
  if (request.headers.get('next-router-prefetch')) return false;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return false;
  if (url.searchParams.has('_rsc')) return false;
  return isPublicPath(url.pathname);
}

/** 캐시 키 — 쿼리까지 포함한 URL. 쿠키·헤더는 키에 넣지 않는다. */
export function cacheKeyFor(request: Request, cacheHost = DEFAULTS.cacheHost) {
  const url = new URL(request.url);
  return new Request(`${cacheHost}${url.pathname}${url.search}`, { method: 'GET' });
}

/** 저장해도 되는 응답인지 — 200 HTML이며 Set-Cookie가 없는 응답만. */
export function isStorableResponse(response: Response) {
  if (response.status !== 200) return false;
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return false;
  if (response.headers.has('set-cookie')) return false;
  return true;
}

function withEdgeHeaders(response: Response, state: 'HIT' | 'STALE', ageSeconds: number) {
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  headers.set('x-edge-cache', state);
  headers.set('age', String(Math.max(0, Math.round(ageSeconds))));
  headers.delete('x-edge-stored-at');
  return new Response(response.body, { status: response.status, headers });
}

function storable(response: Response, freshSeconds: number, staleSeconds: number) {
  const headers = new Headers(response.headers);
  headers.delete('set-cookie');
  headers.delete('age');
  headers.set('cache-control', `public, max-age=0, s-maxage=${freshSeconds}, stale-while-revalidate=${staleSeconds}`);
  headers.set('x-edge-stored-at', String(Date.now()));
  return new Response(response.body, { status: response.status, headers });
}

/**
 * Next(OpenNext) 워커를 감싸 공개 HTML 응답을 엣지 캐시한다.
 * 캐시 적중이면 워커의 Next 핸들러를 호출하지 않으므로 SSR·DB CPU가 들지 않는다.
 */
export function withEdgeCache(handler: Handler, options: EdgeCacheOptions) {
  const { isPublicPath } = options;
  const freshSeconds = options.freshSeconds ?? DEFAULTS.freshSeconds;
  const staleSeconds = options.staleSeconds ?? DEFAULTS.staleSeconds;
  const cacheHost = options.cacheHost ?? DEFAULTS.cacheHost;

  return async function fetch(request: Request, env: unknown, ctx: WaitUntil): Promise<Response> {
    const cache = edgeCache();
    if (!cache || !isCacheableRequest(request, isPublicPath)) {
      return handler(request, env, ctx);
    }

    const key = cacheKeyFor(request, cacheHost);
    const cached = await cache.match(key);
    if (cached) {
      const storedAt = Number(cached.headers.get('x-edge-stored-at') ?? 0);
      const ageSeconds = storedAt > 0 ? (Date.now() - storedAt) / 1000 : Infinity;
      if (ageSeconds < freshSeconds) return withEdgeHeaders(cached, 'HIT', ageSeconds);
      if (ageSeconds < freshSeconds + staleSeconds) {
        ctx.waitUntil(
          handler(request, env, ctx)
            .then(async (response) => {
              if (isStorableResponse(response)) {
                await cache.put(key, storable(response.clone(), freshSeconds, staleSeconds));
              }
            })
            .catch(() => undefined),
        );
        return withEdgeHeaders(cached, 'STALE', ageSeconds);
      }
    }

    const response = await handler(request, env, ctx);
    if (isStorableResponse(response)) {
      ctx.waitUntil(cache.put(key, storable(response.clone(), freshSeconds, staleSeconds)));
    }
    return response;
  };
}
