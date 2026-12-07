# 지원금365 (FUNDING365)

회원가입 없이 대한민국 지원금·지원사업을 찾아보는 무료 포털의 **G1 MVP**입니다.
운영 주소는 **https://fund.bizaito.com** (Cloudflare Workers)입니다.
검색·필터·비회원 맞춤 알림·공공데이터 수집 파이프라인까지 실제로 동작하며,
공공데이터 API 키를 연결하면 샘플 데이터가 실제 공고로 바뀝니다.

- **디자인 기준서:** [`DESIGN.md`](./DESIGN.md) — 색·타이포·간격·컴포넌트 규칙을 구현보다 먼저 고정
- **운영 안내:** [`docs/operations.md`](./docs/operations.md) — API 키, DB, 크론, 배포 절차

## 스택

| 영역 | 선택 | 이유 |
|:---|:---|:---|
| 프레임워크 | Next.js 16 (App Router) + React 19 | 서버 렌더링 검색 결과(SEO), Route Handler API |
| 언어 | TypeScript (strict, `noUncheckedIndexedAccess`) | 수집 데이터 정규화에서 타입이 곧 방어선 |
| 스타일 | Tailwind CSS 4 + CSS 변수 토큰 | `DESIGN.md` 토큰을 그대로 유틸리티로 사용 |
| 아이콘 | lucide-react (MIT) | 1px 스트로크 아이콘, 트리 셰이킹 |
| 검증 | zod 4 | 폼·API 입력 검증을 한 스키마로 공유 |
| DB | Postgres (Supabase/Neon) · 로컬은 JSONL | 서버리스 환경에서 파일 쓰기 불가 → 운영은 DB |
| 테스트 | Vitest | 매칭 엔진·정규화·디자인 토큰 명암비 검증 |

## 빠르게 실행하기

```bash
npm install
cp .env.example .env.local   # 선택: 없어도 샘플 데이터로 실행됩니다
npm run dev                  # http://localhost:3000
```

검증:

```bash
npm run typecheck
npm run lint
npm run test
npm run build                # next build --webpack
npm run smoke                # next start 후 주요 라우트·API 상태 확인 (PORT=3100)
npm run icons                # 공식 로고 → favicon/app 아이콘 재생성
npm run cf:build             # Cloudflare Workers(OpenNext) 번들 생성
```

### 검증 결과 (2026-12-05)

| 검사 | 결과 |
|:---|:---|
| `npm run typecheck` | 오류 0 (strict, `noUncheckedIndexedAccess`) |
| `npm run lint` | 경고·오류 0 (eslint-config-next) |
| `npm run test` | 9개 파일 · 105개 테스트 통과 |
| `npm run build` | Turbopack·webpack 모두 컴파일 성공, 13개 라우트 프리렌더 |
| `npm run smoke` | 33개 항목 통과 (화면 6, 문서 3, 상세 7, 알림 7, 크론·상태 4 …) |

테스트가 지키는 것: 수집 응답 정규화(날짜·분류·대상 추론), 지역 필터의 “전국 포함” 규칙,
마감 계산(한국 시간·D-Day·상시), 알림 매칭 점수, 동의 필수 검증, 디자인 토큰의 라이트/다크
명암비(AA 4.5:1), 카드·배지 마크업 렌더링, “확정·보장” 표현 부재.

## 구현된 것 (G1)

### 1. 검색 중심 첫 화면
- 통합 검색창 + 지역·대상·분야 필터 + 정렬(마감 임박 / 신규 / 인기)
- 필터는 URL 쿼리로 유지되어 공유·뒤로가기가 그대로 동작 (`/?region=서울&target=소상공인`)
- 마감 임박·신규·인기 섹션, 카드마다 `D-12` 배지와 출처·공식 원문 링크
- 지원금 확정·선정 보장 표현 없음. 모든 페이지에 "공식 원문 기준" 고지

### 2. 비회원 맞춤 알림
- 모달(헤더)과 홈 섹션 두 곳에서 신청 가능. 회원가입·비밀번호·이메일 없음
- 입력: 지역, 대상(최소 1), 관심 분야(선택 3개), 업종 키워드(선택), 연령대(선택), 휴대폰 번호
- 필수 동의 2종(개인정보 수집·이용, 알림 수신)을 서버에서 강제
- `POST /api/alerts/subscribe` → 검증(zod) → 중복 판별(번호 해시) → 저장 → 매칭 건수·미리보기 URL 반환
- 저장소: `DATABASE_URL`이 있으면 Postgres, 없으면 `.data/alerts.jsonl`(로컬 전용)
- 매칭 엔진: 지역(전국/지역)·대상·분야·연령·업종 키워드 점수화, 기준 45점 이상만 알림 후보

### 3. 공공데이터 수집 파이프라인
- 어댑터: 기업마당(`bizinfo`), K-Startup(`kstartup`), 보조금24(`bojo24`)
- `GET|POST /api/cron/collect` (Bearer `CRON_SECRET`) → 병렬 수집 → 정규화 → 중복 제거 → 저장
- 출처별 성공·실패 상태를 `collect_runs`에 남기고 화면(`/about`)에 그대로 표시
- 키가 하나도 없으면 **아무 것도 저장하지 않고** 그 사실을 응답하며, 화면은 시드로 동작
- 시드 데이터는 카드·상세·사이트맵에서 `샘플`로 표시되고 상세 페이지는 `noindex`

### 4. 법적·신뢰 장치
- `/terms`, `/privacy` (알림 개인정보 항목·보유 1년·위탁·파기 절차 명시)
- 푸터 사업자 정보, "정부 공식 사이트 아님" 고지, 원문 확인 안내
- BIZAITO 상담 CTA(카카오톡 채널·전화) — 역설계 창업·AI 기업진단

### 5. 접근성·SEO
- 키보드 포커스 링, 스킵 링크, `aria-pressed`/`aria-current`, 네이티브 `<dialog>`
- 라이트가 기본 테마, 헤더 토글로만 다크 전환(OS 다크 모드 자동 적용 없음 · FOUC 방지 인라인 스크립트)
- `robots.txt`, `sitemap.xml`(실데이터 공고만), OG 메타데이터, 모바일 우선 레이아웃

## 디렉터리 구조

```
src/
├─ app/
│  ├─ page.tsx                 # 검색·필터·섹션·알림
│  ├─ programs/[id]/page.tsx   # 공고 상세(출처·신청 전 확인)
│  ├─ about|terms|privacy/     # 서비스 안내·약관·개인정보
│  ├─ api/
│  │  ├─ programs/route.ts     # 읽기 전용 JSON API
│  │  ├─ alerts/subscribe/     # 비회원 알림 등록
│  │  ├─ cron/collect/         # 수집 스케줄러
│  │  └─ health/               # 상태 확인
│  ├─ sitemap.ts · robots.ts · icon.svg
│  └─ globals.css              # 디자인 토큰(DESIGN.md와 1:1)
├─ components/                 # 카드·필터·알림폼·헤더·푸터·CTA
└─ lib/
   ├─ types.ts · dates.ts · filters.ts · matching.ts · phone.ts
   ├─ programs/{seed,store}.ts
   ├─ sources/{bizinfo,kstartup,bojo24,normalize,generic,collect}.ts
   ├─ alerts/{schema,repository}.ts
   └─ notify/{channel,solapi,aligo}.ts
tests/                          # 매칭·정규화·필터·알림·디자인 토큰
db/schema.sql                   # Postgres 스키마
docs/operations.md              # 운영 절차
```

## 환경변수

`.env.example` 참고. **아무 것도 없어도 실행됩니다**(샘플 모드).

| 변수 | 필수 | 설명 |
|:---|:---|:---|
| `NEXT_PUBLIC_SITE_URL` | 배포 시 | canonical·사이트맵 기준 URL |
| `DATABASE_URL` | 운영 시 | Postgres 연결 문자열 (Supabase/Neon) |
| `ALERT_HASH_SALT` | 운영 시 | 휴대폰 번호 중복 판별 해시 salt |
| `CRON_SECRET` | 수집 시 | 수집 엔드포인트 인증 |
| `BIZINFO_API_KEY` | 선택 | 기업마당 공고 API |
| `KSTARTUP_API_URL`·`KSTARTUP_API_KEY` | 선택 | K-Startup(공공데이터포털) |
| `BOJO24_API_URL`·`BOJO24_API_KEY` | 선택 | 보조금24 목록 API |
| `SOLAPI_*` / `ALIGO_*` | 발송 시 | 카카오 알림톡 발송. **G1에서는 발송 잡을 켜지 않음** |

## 현재 상태 (2026-12-05)

- 공공데이터 API 키 미발급 → 화면은 **샘플 데이터**로 동작(카드·상세에 `샘플` 표시, 상세 `noindex`)
- 알림 신청은 실제로 저장되지만 **발송은 아직 하지 않습니다**(카카오 채널·템플릿 심사 전)
- 발송 어댑터(솔라피·알리고)는 코드만 준비되어 있고 호출하는 잡이 없습니다
- 약관·개인정보처리방침은 서비스 동작을 반영한 **초안**이며, 정식 오픈 전 법률 검토를 권장합니다

## 라이선스

비공개 저장소입니다. 포함된 오픈소스(Next.js, React, Tailwind CSS, lucide-react, zod, postgres)는
각 라이선스(MIT 등)를 따릅니다.

## 브랜드 아이콘

대표님이 제작한 공식 로고(`public/brand-source.png`, 투명 PNG)를 그대로 쓴다. 임의로 다시 그리지 않는다.

```bash
npm run icons
```

- `public/favicon.ico` (16/32/48 멀티 사이즈)
- `public/icon-192.png`, `public/icon-512.png`
- `public/apple-touch-icon.png` (180, 불투명 배경)
- `public/brand-logo.png` (256, 헤더·OG용)
- 연결: `src/app/layout.tsx`의 `metadata.icons`, `src/app/manifest.ts`, 헤더 로고

## 배포 (Cloudflare Workers · fund.bizaito.com)

`opennextjs-cloudflare`로 Next.js를 Workers에 올린다.

```bash
npm run cf:build     # next build + .open-next/worker.js 생성
npm run cf:preview   # 로컬 Workers 런타임 미리보기
npm run cf:deploy    # Cloudflare 계정 인증(CLOUDFLARE_API_TOKEN) 필요
```

- `wrangler.jsonc`: 워커 이름 `funding365`, `main: .open-next/worker.js`, `assets: .open-next/assets`, `nodejs_compat`
- 커스텀 도메인 `fund.bizaito.com` 라우트 포함. 배포 전 Cloudflare 대시보드에서 bizaito.com 존과 워커 연결을 확인한다.
- 환경변수(`DATABASE_URL`, 공공데이터 API 키)는 Workers 대시보드의 Variables/Secrets에 넣는다. 없으면 샘플 모드로 동작한다.
- 기준 URL은 `NEXT_PUBLIC_SITE_URL`(기본 `https://fund.bizaito.com`)이며 canonical·OG·sitemap·robots가 모두 이 값을 쓴다.

## 화면 검증

```bash
node scripts/verify-ui.mjs http://127.0.0.1:3100
```

- 390×844(모바일) · 1440×900(데스크톱) × 라이트/OS다크/토글다크 스크린샷 → `docs/screenshots/`
- 제목·본문 최소 명암비, 가로 스크롤 여부, favicon·아이콘·manifest HTTP 200을 함께 확인한다.
