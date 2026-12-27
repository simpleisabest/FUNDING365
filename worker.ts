/**
 * Cloudflare Workers 진입점 (wrangler.jsonc의 `main`).
 *
 * OpenNext가 만든 워커(`.open-next/worker.js`)를 그대로 두르고, 공개 HTML 응답만
 * 엣지 캐시(Cache API)로 먼저 응답한다. 캐시 적중 시 Next SSR·DB 조회를 하지 않으므로
 * 무료 플랜 CPU 한도(10ms)를 넘기지 않는다.
 *
 * - 캐시 대상: `/`, `/programs/...`, `/about`, `/privacy`, `/terms`
 * - 제외: `/saved`, `/sponsor`(실시간 입찰), `/sponsor-admin`, `/api/*`, `/programs`(없는 경로)
 *
 * 2026-12-10 전 사이트 SEO 100점 작업
 * - 모든 응답에 HSTS(최신 보안 잠금 기준)를 붙인다.
 * - 공개 HTML 페이지만 `Cache-Control: public` 계열로 내보낸다. 개인화 화면(/saved 등)은
 *   Next가 준 `private` 를 그대로 둔다(공용 캐시에 남의 화면이 섞이지 않게).
 */
import openNextWorker from './.open-next/worker.js';
import { isCacheableRequest, withEdgeCache } from './src/lib/edge-cache';

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

const PUBLIC_PATHS = [/^\/$/, /^\/programs\/[^/]+\/?$/, /^\/about\/?$/, /^\/privacy\/?$/, /^\/terms\/?$/, /^\/news\/?$/];

/** 엣지 캐시해도 되는 공개 경로인지. */
export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((pattern) => pattern.test(pathname));
}

const HSTS = 'max-age=31536000; includeSubDomains';
/** 공개 HTML 의 캐시 정책(브라우저 10분 · 엣지 30분 · 하루까지 재검증 없이 응답). */
const PUBLIC_HTML_CACHE = 'public, max-age=600, s-maxage=1800, stale-while-revalidate=86400';

/**
 * 엣지 캐시에는 넣지 않지만(월간 입찰 현황은 실시간에 가깝게 갱신) 누구에게나 같은 공개 HTML 인 경로.
 * 브라우저가 1분만 기억하게 해 '공유 캐시 가능' 기준을 지키고, 입찰 현황은 1분 안에 다시 받아 온다.
 */
const SHORT_CACHE_PATHS = [/^\/sponsor\/?$/];
const SHORT_HTML_CACHE = 'public, max-age=60, s-maxage=60, stale-while-revalidate=300';

function isShortCachePath(pathname: string) {
  return SHORT_CACHE_PATHS.some((pattern) => pattern.test(pathname));
}

type Handler = (request: Request, env: unknown, ctx: { waitUntil: (promise: Promise<unknown>) => void }) => Promise<Response>;

function withSeoHeaders(handler: Handler): Handler {
  return async function fetch(request, env, ctx) {
    const response = await handler(request, env, ctx);
    const headers = new Headers(response.headers);
    headers.set('strict-transport-security', HSTS);
    // 공개 페이지 화이트리스트(isPublicPath)만 대상으로 한다. 이 목록은 모두 HTML 문서라
    // content-type 이 응답 중간에 붙는 경우(private 스트리밍)에도 캐시 정책을 놓치지 않게 한다.
    if (isCacheableRequest(request, isPublicPath) && response.status === 200) {
      headers.set('cache-control', PUBLIC_HTML_CACHE);
    } else if (
      request.method === 'GET' &&
      response.status === 200 &&
      !request.headers.get('authorization') &&
      isShortCachePath(new URL(request.url).pathname)
    ) {
      headers.set('cache-control', SHORT_HTML_CACHE);
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  };
}

export default {
  fetch: withSeoHeaders(
    withEdgeCache(openNextWorker.fetch, {
      isPublicPath,
      // 공고 마감·상태가 자주 바뀌므로 신선도는 30분.
      freshSeconds: 1800,
      staleSeconds: 86400,
      cacheHost: 'https://funding365.edge-cache.invalid/v2-20261227b',
    }),
  ),
};
