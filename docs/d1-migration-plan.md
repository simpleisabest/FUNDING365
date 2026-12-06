# FUNDING365 — Supabase → Cloudflare D1 이전 계획

작성: 2026-12-06

## 1. 현재 의존

| 영역 | 내용 |
|---|---|
| 테이블 | 7개 (`programs`, `collect_runs`, `alerts`, `sponsor_*`) |
| 드라이버 | `postgres` (DATABASE_URL), 없으면 `.data/programs.json` 파일 |
| Auth | 없음 |
| Storage | 없음 |
| 배포 | 아직 도메인 미연결 (Vercel) |

## 2. 이번 PR

- `db/d1-schema.sql` (7 테이블) + `db/d1-schema-notes.md`
- `src/lib/d1/d1.ts` D1 클라이언트
- 이 계획 문서
런타임 코드는 건드리지 않는다.

## 3. 남은 작업 (0.5~1일)

1. `src/lib/programs/store.ts`의 `getDb()`에 D1 분기 추가
   - `DATABASE_URL` → D1 → 파일 → 시드 순.
   - 쿼리는 단순 select/insert/upsert라 `createDbClient(db).from("programs")`로 그대로 옮겨진다.
2. `src/lib/alerts/repository.ts`의 insert/카운트를 D1로.
3. `src/lib/sponsor/store.ts`의 입찰 트랜잭션을 D1 `batch()`로.
4. `/api/cron/collect`의 대량 upsert를 50행 배치로.

## 4. 주의

- 스폰서 입찰은 **금액이 걸린 쓰기**다. D1 `batch()` 원자성으로 동시 입찰 순위가 깨지지 않는지 테스트가 필요하다.
- `sponsor_bids.screening_keywords`는 Postgres `text[]`였다. D1에서는 JSON 텍스트로 저장한다(스키마 노트 참고).
- 라이브 전이므로 지금 이전하면 데이터 이관 부담이 없다.
