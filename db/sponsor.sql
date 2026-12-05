-- 지원금365 (FUNDING365) — 월간 스폰서 광고 슬롯 입찰 스키마
-- Supabase SQL Editor 또는 `psql "$DATABASE_URL" -f db/sponsor.sql` 로 1회 실행.
--
-- 원칙
-- - 이 파일은 표를 새로 만들기만 하며 기존 데이터를 바꾸지 않는다.
-- - 공개 화면도 서버(직접 연결)에서만 읽는다. Supabase anon·authenticated 에는 어떤 권한도 주지 않는다.
-- - 이 표가 없거나 DATABASE_URL 이 비어 있으면 앱은 입찰 접수를 자동으로 닫는다(STORAGE_NOT_CONFIGURED).

create table if not exists sponsor_slot_settings (
  slot_id text primary key,
  reserve_price_krw integer not null check (reserve_price_krw between 0 and 100000000),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint sponsor_slot_settings_slot_id_format check (slot_id ~ '^[a-z0-9][a-z0-9-]{1,40}$')
);

comment on table sponsor_slot_settings is '슬롯별 월 최저 입찰가·판매 여부. 행이 없으면 코드의 기본값을 쓴다.';

create table if not exists sponsor_bids (
  id uuid primary key,
  slot_id text not null,
  site text not null default 'FUNDING365',
  target_month date not null,
  amount_krw integer not null check (amount_krw between 1000 and 100000000),
  business_name text not null check (char_length(business_name) between 2 and 60),
  manager_name text not null check (char_length(manager_name) between 2 and 30),
  phone text not null check (char_length(phone) between 9 and 20),
  email text not null check (char_length(email) between 5 and 120 and position('@' in email) > 1),
  landing_url text not null check (landing_url ~ '^https?://'),
  industry text not null check (char_length(industry) between 2 and 40),
  screening_result text not null check (screening_result in ('PASS', 'REVIEW', 'BLOCK')),
  screening_reason text,
  screening_keywords text[] not null default '{}',
  bidder_key uuid not null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUPERSEDED', 'WITHDRAWN', 'WON', 'LOST', 'DISQUALIFIED')),
  terms_version text not null check (char_length(terms_version) between 4 and 60),
  created_at timestamptz not null default now(),
  constraint sponsor_bids_month_is_first_day check (target_month = date_trunc('month', target_month)::date)
);

comment on table sponsor_bids is '광고주 입찰 기록. 금액·순위만 공개하고 상호·연락처는 게재 확정 전까지 외부에 내보내지 않는다.';
create index if not exists sponsor_bids_slot_month on sponsor_bids (slot_id, target_month, status);
create index if not exists sponsor_bids_bidder on sponsor_bids (bidder_key, created_at desc);

create table if not exists sponsor_awards (
  id text primary key,
  slot_id text not null,
  target_month date not null,
  bid_id uuid not null references sponsor_bids (id),
  rank integer not null check (rank between 1 and 99),
  status text not null check (status in ('PENDING_PAYMENT', 'PAID', 'APPROVED', 'PUBLISHED', 'FORFEITED', 'REJECTED')),
  payment_due_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sponsor_awards_month_is_first_day check (target_month = date_trunc('month', target_month)::date),
  constraint sponsor_awards_one_per_rank unique (slot_id, target_month, rank)
);

comment on table sponsor_awards is '회차별 수상·승계 기록. id 는 slot:month:rank 로 정해져 같은 정산을 두 번 돌려도 한 행만 남는다.';
create index if not exists sponsor_awards_month on sponsor_awards (target_month, status);

create table if not exists sponsor_notifications (
  id uuid primary key,
  bid_id uuid not null references sponsor_bids (id) on delete cascade,
  slot_id text not null,
  target_month date not null,
  kind text not null check (kind in ('OUTBID', 'WIN', 'SUCCESSION', 'PAYMENT_DUE', 'PUBLISHED')),
  recipient text not null check (char_length(recipient) between 5 and 120),
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 4000),
  delivery text not null default 'queued' check (delivery in ('send', 'queued', 'failed')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint sponsor_notifications_month_is_first_day check (target_month = date_trunc('month', target_month)::date)
);

comment on table sponsor_notifications is '추월·낙찰·승계 알림 기록. 메일 발송 수단이 없으면 queued 로 남겨 관리자가 확인한다.';
create index if not exists sponsor_notifications_month on sponsor_notifications (target_month, delivery);

-- Supabase 에서 실행하는 경우: 브라우저 역할에는 아무 권한도 주지 않는다.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'alter table sponsor_slot_settings enable row level security';
    execute 'alter table sponsor_bids enable row level security';
    execute 'alter table sponsor_awards enable row level security';
    execute 'alter table sponsor_notifications enable row level security';
    execute 'revoke all on sponsor_slot_settings, sponsor_bids, sponsor_awards, sponsor_notifications from anon, authenticated';
  end if;
end $$;
