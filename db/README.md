# db/ — Cloudflare D1

Supabase(PostgreSQL) 스키마를 Cloudflare D1(SQLite)로 옮긴 결과물이다.

| 파일 | 내용 |
|---|---|
| `d1-schema.sql` | D1 스키마. `wrangler d1 execute`로 그대로 적용된다. |
| `d1-schema-notes.md` | 변환 노트. RLS·함수·트리거·정규식 CHECK 등 **옮기지 못한 것의 전체 목록**. |

## 적용

```bash
npx wrangler d1 create <DB_NAME>
npx wrangler d1 execute <DB_NAME> --remote --file db/d1-schema.sql
```

## 다시 생성하기

원본 마이그레이션이 바뀌면 저장소 루트의 변환 도구로 재생성한다.

```bash
node <d1-migration>/tools/build-schemas.mjs --repo <REPO>
```

변환기는 `supabase/migrations`(또는 지정한 폴더)를 읽어 테이블·인덱스·시드를 옮기고,
SQLite에 없는 기능은 notes에 남긴다.

## 주의

- SQLite에는 스키마가 없다. `private.x` 같은 이름은 `private_x`로 평탄화했다.
- RLS는 없다. 권한 검사는 애플리케이션 코드가 책임진다.
- `foreign_keys` PRAGMA는 기본 OFF다(시드·이관 순서 보호). 필요하면 연결 시 켠다.
