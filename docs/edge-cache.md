# 엣지 캐시 — 공개 페이지 CPU 0에 가깝게 (Cloudflare Workers 무료 플랜)

## 왜 필요했나

무료 플랜 Worker는 **요청 1건당 CPU 10ms**를 넘기면 503으로 끊긴다. 지원금365의 공개
페이지는 매 요청마다 Postgres에서 공고를 읽고 필터·마감 계산을 다시 했다.

최근 24시간 1.25k 호출 중 **250건 CPU 초과(503)**, 평균 23ms · P50 118ms.

## 구조

```
요청 → worker.ts (엣지 캐시 래퍼)
        ├─ 캐시 적중(HIT/STALE) → Cache API 응답 (SSR·DB 조회 없음)
        └─ 캐시 미스 → OpenNext 워커(SSR) → 응답 + 백그라운드 저장
```

| 파일 | 역할 |
| --- | --- |
| `worker.ts` | wrangler `main`. OpenNext 워커를 감싸고 공개 경로 화이트리스트(`isPublicPath`)를 정의 |
| `src/lib/edge-cache.ts` | 캐시 판정·키·저장·서빙 로직 (`withEdgeCache`) |
| `tests/edge-cache.test.ts` | 공개/비공개 경로, RSC·인증 제외, Set-Cookie 미저장 규칙 테스트 |

## 캐시하는 것 / 하지 않는 것

| 경로 | 캐시 |
| --- | --- |
| `/` (홈 · 필터 쿼리 포함) | ✅ |
| `/programs/[id]` (공고 상세) | ✅ |
| `/about`, `/privacy`, `/terms` | ✅ |
| `/news` (정부·공공기관 소식 · 분류 쿼리 포함) | ✅ |
| `/sponsor` (월간 입찰 현황 · 공개 문서, 60초만 캐시) | ❌ (머리글만 `public, max-age=60, s-maxage=60`) |
| `/sponsor/[slot]` (실시간 입찰) | ❌ |
| `/sponsor-admin` | ❌ |
| `/saved` (브라우저 저장 목록) | ❌ |
| `/api/*` | ❌ |
| RSC 프리페치(`RSC: 1`, `_rsc`), `POST` 등 | ❌ |

- 캐시 키는 **URL(경로+쿼리)** 이다. `/?category=…&page=2` 같은 필터 변형도 각각 따로 저장된다.
- `/news`는 `revalidate = 1800`을 두고도 `searchParams`를 읽느라 매 요청 SSR로 돌던 페이지라 엣지 캐시에 넣었다(분류 쿼리도 URL별로 따로 저장).
- `/sponsor`는 엣지 캐시에는 넣지 않지만, 누구에게나 같은 공개 HTML이라 응답 머리글에 짧은 `Cache-Control`(브라우저·공유 60초)만 붙인다. 입찰 현황은 1분 안에 다시 받아 온다.
- `Set-Cookie`가 붙은 응답, 200이 아닌 응답, HTML이 아닌 응답은 **저장하지 않는다**.

## 신선도

| 값 | 기본값 | 동작 |
| --- | --- | --- |
| `freshSeconds` | 1800 (30분) | 이 안에서는 즉시 응답 |
| `staleSeconds` | 86400 (24시간) | 30분~24.5시간 사이에는 **STALE 응답 + 백그라운드 갱신** |
| 그 이후 | — | 캐시 미스로 처리(SSR) |

공고 마감·상태가 자주 바뀌므로 꽃바로(1시간)보다 짧은 30분을 쓴다.

응답 헤더로 확인한다.

- `x-edge-cache: HIT` — 엣지 캐시에서 응답(SSR·DB 조회 없음)
- `x-edge-cache: STALE` — 오래된 캐시 응답 + 백그라운드 갱신
- 헤더 없음 — 캐시 미스(SSR)

## 배포 후 확인

```sh
B=https://fund.bizaito.com
curl -s -o /dev/null -D - $B/ | grep -i x-edge-cache    # 1번째: 없음(미스)
curl -s -o /dev/null -D - $B/ | grep -i x-edge-cache    # 2번째: HIT
curl -s -o /dev/null -D - $B/sponsor | grep -i x-edge-cache   # 없음(캐시 안 함)
```
