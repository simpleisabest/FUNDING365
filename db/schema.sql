-- 지원금365 (FUNDING365) — Postgres 스키마
-- Supabase SQL Editor 또는 `psql "$DATABASE_URL" -f db/schema.sql` 로 1회 실행.
-- 앱은 DATABASE_URL이 있을 때 이 테이블들을 사용한다.

create table if not exists programs (
  id            text primary key,
  payload       jsonb not null,
  source        text not null,
  data_origin   text not null check (data_origin in ('live', 'sample')),
  posted_at     timestamptz,
  updated_at    timestamptz not null default now()
);

create index if not exists programs_source_idx on programs (source);
create index if not exists programs_posted_at_idx on programs (posted_at desc);
create index if not exists programs_origin_idx on programs (data_origin);

-- 수집 실행 기록: 어떤 출처가 성공/실패했는지 화면에 그대로 보여 주기 위함
create table if not exists collect_runs (
  id          bigserial primary key,
  fetched_at  timestamptz not null default now(),
  statuses    jsonb not null default '[]'::jsonb,
  item_count  integer not null default 0
);

create index if not exists collect_runs_fetched_at_idx on collect_runs (fetched_at desc);

-- 비회원 맞춤 알림
create table if not exists alerts (
  id           text primary key,
  phone        text not null,
  phone_hash   text not null,
  dedupe_key   text not null unique,
  region       text not null,
  targets      jsonb not null default '[]'::jsonb,
  categories   jsonb not null default '[]'::jsonb,
  age_band     text,
  industry     text,
  consent      jsonb not null,
  source       text not null default 'web',
  created_at   timestamptz not null default now(),
  -- 보유 기간 1년: 만료 후 파기 작업이 참조한다.
  status       text not null default 'active'
);

create index if not exists alerts_created_at_idx on alerts (created_at desc);
create index if not exists alerts_phone_hash_idx on alerts (phone_hash);

-- 파기 작업 예시 (1년 경과 건 삭제). 운영에서는 pg_cron으로 매일 실행 권장.
-- delete from alerts where created_at < now() - interval '1 year';

-- 개인정보 최소화: 번호 원문은 발송 목적으로만 쓰고, 로그·통계에는 phone_hash를 쓴다.
comment on column alerts.phone is '알림 발송용 휴대폰 번호(정규화). 1년 후 파기';
comment on column alerts.phone_hash is '중복 판별용 해시(SALT 포함). 번호 원문 복원 불가';
