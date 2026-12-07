/**
 * Cloudflare Workers 진입점 (wrangler.jsonc의 `main`).
 *
 * OpenNext가 만든 워커(`.open-next/worker.js`)를 그대로 두르고, 공개 HTML 응답만
 * 엣지 캐시(Cache API)로 먼저 응답한다. 캐시 적중 시 Next SSR·DB 조회를 하지 않으므로
 * 무료 플랜 CPU 한도(10ms)를 넘기지 않는다.
 *
 * - 캐시 대상: `/`, `/programs/...`, `/about`, `/privacy`, `/terms`
 * - 제외: `/saved`, `/sponsor`(실시간 입찰), `/sponsor-admin`, `/api/*`, `/programs`(없는 경로)
 */
import openNextWorker from './.open-next/worker.js';
import { withEdgeCache } from './src/lib/edge-cache';

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

const PUBLIC_PATHS = [/^\/$/, /^\/programs\/[^/]+\/?$/, /^\/about\/?$/, /^\/privacy\/?$/, /^\/terms\/?$/];

/** 엣지 캐시해도 되는 공개 경로인지. */
export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((pattern) => pattern.test(pathname));
}

export default {
  fetch: withEdgeCache(openNextWorker.fetch, {
    isPublicPath,
    // 공고 마감·상태가 자주 바뀌므로 신선도는 30분.
    freshSeconds: 1800,
    staleSeconds: 86400,
    cacheHost: 'https://funding365.edge-cache.invalid',
  }),
};
