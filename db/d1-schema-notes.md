# FUNDING365 — D1 스키마 변환 노트

Supabase(PostgreSQL) 스키마를 Cloudflare D1(SQLite)로 옮기면서
SQLite에 존재하지 않는 기능을 어떻게 처리했는지 기록한다.

## 옮긴 것
- 테이블 7개: programs, collect_runs, alerts, sponsor_slot_settings, sponsor_bids, sponsor_awards, sponsor_notifications
- 인덱스 10개
- 초기 데이터 INSERT 0건

## 옮기지 못한 것 (앱 코드에서 대체 구현 필요)
### other (1)
- `do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then execute 'alter table sponsor_slot_settings enable row level secur`

### CHECK 제약 — SQLite가 평가할 수 없어 제거 (15)
정규식(`~`), `char_length`, `jsonb_typeof`, `pg_column_size` 등은 SQLite에 없다.
애플리케이션 검증으로 대체해야 한다.

- `sponsor_slot_settings: CONSTRAINT sponsor_slot_settings_slot_id_format check (slot_id ~ '^[a-z0-9][a-z0-9-]{1,40}$')`
- `sponsor_bids.business_name: char_length(business_name) between 2 and 60`
- `sponsor_bids.manager_name: char_length(manager_name) between 2 and 30`
- `sponsor_bids.phone: char_length(phone) between 9 and 20`
- `sponsor_bids.email: char_length(email) between 5 and 120 and position('@' in email) > 1`
- `sponsor_bids.landing_url: landing_url ~ '^https?://'`
- `sponsor_bids.industry: char_length(industry) between 2 and 40`
- `sponsor_bids.terms_version: char_length(terms_version) between 4 and 60`
- `sponsor_bids: CONSTRAINT sponsor_bids_month_is_first_day check (target_month = date_trunc('month', target_month)::date)`
- `sponsor_awards.note: char_length(note) <= 300`
- `sponsor_awards: CONSTRAINT sponsor_awards_month_is_first_day check (target_month = date_trunc('month', target_month)::date)`
- `sponsor_notifications.recipient: char_length(recipient) between 5 and 120`
- `sponsor_notifications.subject: char_length(subject) between 1 and 200`
- `sponsor_notifications.body: char_length(body) between 1 and 4000`
- `sponsor_notifications: CONSTRAINT sponsor_notifications_month_is_first_day check (target_month = date_trunc('month', target_month)::date)`

## 스키마 이름 매핑
SQLite에는 스키마가 없으므로 접두사로 평탄화했다.
- 없음(public만 사용)
