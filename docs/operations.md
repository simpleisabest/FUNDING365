# 지원금365 운영 안내

G1 MVP를 실제로 켜는 순서입니다. 각 단계는 독립적이라 필요한 것부터 진행할 수 있습니다.

---

## 1. 배포 (Cloudflare Workers)

기준 도메인은 **https://fund.bizaito.com** 입니다.

1. `npm run cf:build` — `next build` 후 `.open-next/worker.js`·`.open-next/assets` 생성
2. `npx wrangler login` 또는 `CLOUDFLARE_API_TOKEN` 설정
3. `npm run cf:deploy` — `wrangler.jsonc`(name: `funding365`, `nodejs_compat`)로 업로드
4. 커스텀 도메인: `wrangler.jsonc`의 `routes`에 `fund.bizaito.com`(`custom_domain: true`)이 들어 있다.
   Cloudflare 대시보드 → Workers & Pages → funding365 → Settings → Domains 에서 bizaito.com 존 연결을 확인한다.
5. 환경변수 (Workers → Settings → Variables and Secrets)
   - `NEXT_PUBLIC_SITE_URL` = `https://fund.bizaito.com`
   - `ALERT_HASH_SALT` = 32자 이상 임의 문자열
   - `CRON_SECRET` = 32자 이상 임의 문자열
   - `DATABASE_URL` = Supabase/Neon 연결 문자열(아래 2장)

> 수집 크론: 기존 `vercel.json`의 07:00 KST(22:00 UTC) 스케줄은 Vercel 배포를 유지할 때만 동작한다.
> Cloudflare로 완전히 옮기면 Cron Trigger → `POST /api/cron/collect`(Bearer `CRON_SECRET`) 호출로 바꾼다.

## 2. 데이터베이스 (Supabase 권장)

1. Supabase 프로젝트 생성 → Settings → Database → Connection string(URI, `sslmode=require`) 복사
2. SQL Editor에서 `db/schema.sql` 실행
3. Workers(또는 Vercel) 환경변수 `DATABASE_URL` 등록 후 재배포

DB가 없을 때의 동작:
- 로컬(`npm run dev`): `.data/programs.json`, `.data/alerts.jsonl` 사용
- Vercel: 파일 쓰기가 불가하므로 알림 저장은 **503**을 반환합니다. 운영 전 DB 연결이 필수입니다.

## 3. 공공데이터 연결

### 3-1. 기업마당 (bizinfo.go.kr)
- https://www.bizinfo.go.kr → Open API → 인증키 신청(기업마당 회원)
- 발급키를 `BIZINFO_API_KEY`에 등록
- 사용 엔드포인트: `https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do?crtfcKey=…&dataType=json&searchCnt=…`
- 확인할 필드: `pblancId`, `pblancNm`, `jrsdInsttNm`, `bsnsSumryCn`, `reqstBeginEndDe`, `hashtags`, `pblancUrl`, `creatPnttm`

### 3-2. K-Startup
- 공공데이터포털(data.go.kr)에서 **중소벤처기업부 창업지원사업 공고** API 활용신청
- `KSTARTUP_API_URL`(제공되는 엔드포인트), `KSTARTUP_API_KEY`(서비스키) 등록
- 응답 필드가 문서와 다르면 `src/lib/sources/kstartup.ts`의 `ALIASES`만 수정

### 3-3. 보조금24
- 보조금24 목록/서비스 API 활용신청 후 `BOJO24_API_URL`, `BOJO24_API_KEY` 등록

> **키를 넣기 전에** 반드시 `GET /api/cron/collect`를 `Authorization: Bearer $CRON_SECRET`로 한 번 호출해
> 응답의 `statuses[].itemCount`와 `errors`를 확인하세요. 0건이면 필드명이 다른 것이므로 `ALIASES`를 조정합니다.
> 실제 응답 1건을 `tests/sources.test.ts`의 픽스처로 추가하면 회귀를 막을 수 있습니다.

## 4. 알림 발송 (카카오 알림톡)

G1에는 발송 잡이 없습니다. 순서:

1. **카카오 채널 비즈니스 전환** — 비자이토 채널(`pf.kakao.com/_TxhpeX`)의 사업자 심사 완료
2. 발송 대행사 선택 후 발신프로필 연결
   - 솔라피: `SOLAPI_API_KEY`, `SOLAPI_API_SECRET`, `SOLAPI_PF_ID`, `SOLAPI_TEMPLATE_ID`, `SOLAPI_SENDER`
   - 알리고: `ALIGO_API_KEY`, `ALIGO_USER_ID`, `ALIGO_SENDER`, `ALIGO_SENDERKEY`, `ALIGO_TPL_CODE`
3. 알림톡 템플릿 등록·심사. 아래 변수를 그대로 쓰면 코드 수정이 없습니다.
   - `#{서비스명}`, `#{공고명}`, `#{기관명}`, `#{지역}`, `#{마감}`, `#{이유}`, `#{링크}`
4. 발송 잡 추가(아직 미구현, 의도적):
   ```ts
   // cron/collect 이후 실행 예시 — 반드시 별도 승인 후 켤 것
   for (const alert of 활성_알림) {
     const matched = matchPrograms(alert, newlyCollected);
     for (const hit of matched) {
       await getNotificationChannel()?.["send"](buildMessage(hit.program, alert.phone, hit.reasons.map(r => r.label)));
     }
   }
   ```
   - 발송 전 `alert.status = 'active'`와 동의 이력(`consent.agreedAt`)을 확인
   - 야간(21:00~08:00) 발송 금지, 정보성 문구·수신거부 안내 포함
   - 중복 발송 방지: `(alert_id, program_id)` 발송 로그 테이블 추가 권장

## 5. 운영 점검

| 항목 | 방법 |
|:---|:---|
| 서비스 상태 | `GET /api/health` — DB·크론·출처 설정 여부 |
| 수집 결과 | `GET /api/cron/collect` 응답의 `statuses`, `errors`, `liveCount` |
| 샘플 여부 | `/about` 표의 "API 키 미설정 / 키 설정됨" |
| 알림 저장 | Supabase `select count(*) from alerts;` (번호 원문은 조회 최소화) |

## 6. 알려진 한계 / 다음 단계

1. **요청 제한이 인메모리**입니다. 서버리스 인스턴스마다 따로 동작하므로, 공개 후 폼 스팸이 보이면
   Upstash Redis 기반 제한으로 교체하세요(`src/lib/rate-limit.ts`).
2. **알림 해지 링크가 없습니다.** 현재는 이메일 요청으로만 해지됩니다. 문자 발송을 켜면
   토큰 기반 `/alerts/unsubscribe/[token]` 페이지를 추가해야 합니다(개인정보 처리에도 필요).
3. **공고 상세 크롤링 없음.** 목록 API의 요약만 사용합니다. 상세 자격 요건을 보여 주려면 기관별 상세 페이지 파싱 동의 범위를 확인해야 합니다.
4. **약관·개인정보처리방침은 초안**입니다. 유료 기능이나 발송을 켜기 전 법률 검토를 권장합니다.
5. **샘플 데이터**는 `src/lib/programs/seed.ts`에 있습니다. 실제 데이터가 들어오면 목록에서 자동으로 사라지지만,
   검색엔진에 이미 노출된 샘플 상세가 있다면 `noindex` 덕분에 서서히 빠집니다.

## 7. 월간 스폰서 입찰 지면 (`/sponsor`)

지원금365의 홈 상단과 지원사업 상세 상단에 붙는 **1개월 B2B 광고 지면**입니다. 경매가 아니라
"월 최저 입찰가 + 최고가 입찰 + 운영자 검수·결제" 로 배정합니다(약관: `/sponsor#terms`).

### 켜는 순서

1. **표 만들기** — `psql "$DATABASE_URL" -f db/sponsor.sql` (또는 Supabase SQL Editor에서 실행).
   표 4개(`sponsor_slot_settings`·`sponsor_bids`·`sponsor_awards`·`sponsor_notifications`)만 새로 만듭니다.
2. **입찰 열기** — `DATABASE_URL` 이 설정되어 있으면 자동으로 열립니다. 없거나 표가 없으면
   입찰 API는 `503 STORAGE_NOT_CONFIGURED` 로 닫히고 화면에는 미리보기 안내가 나옵니다.
3. **관리자 토큰** — `SPONSOR_ADMIN_TOKEN`(16자 이상 임의 문자열)을 Vercel에 등록해야 `/sponsor-admin` 이 열립니다.
4. **정산 크론(선택)** — `vercel.json` 의 crons 에 `/api/sponsor/settlement` 을 하루 1회 추가하고
   `SPONSOR_CRON_SECRET` 을 등록합니다. 헤더 `Authorization: Bearer <값>` 이 맞을 때만 실행됩니다.
   크론이 없어도 관리자 화면의 "마감 정산 실행" 버튼으로 같은 작업을 돌릴 수 있습니다.
5. **알림 메일(선택)** — `RESEND_API_KEY` 와 `SPONSOR_EMAIL_FROM`(또는 `RECOVERY_EMAIL_FROM`)이 있으면
   추월·낙찰·승계 메일을 바로 보냅니다. 없으면 `queued` 로 기록만 남고 발송은 하지 않습니다.

### 운영 규칙

- 입찰 마감: 대상 월의 **전월 20일 23:59**(KST) · 결제 기한: **전월 25일 23:59** · 게재: **대상 월 1일 0시**
- 미결제·검수 거절 시 다음 순위로 자동 승계(관리자 화면에서 확인·승인)
- 금칙어: 사행성·도박, 불법 리딩·유사투자자문, 성인·유흥, 불법 상품, 다단계, 원금·수익 보장 문구 → 접수 차단
  / 금융·대출·의료 등 규제 업종 → `REVIEW` 로 관리자 검수
- 공개 화면에는 **금액·순위·참여 수**만 노출하고 광고주 상호·연락처는 게재 확정 뒤에만 붙습니다.

### 비용

입찰 저장소는 기존 `DATABASE_URL`(Supabase/Neon)을 그대로 쓰고, 알림 메일은 Resend 무료 한도 안에서만
보냅니다. 별도 유료 서비스·도메인·SMS는 쓰지 않습니다.
