-- FUNDING365 — Cloudflare D1 스키마
-- Supabase(PostgreSQL) → Cloudflare D1(SQLite) 변환본.
-- 생성: d1-migration/tools/pg2sqlite.mjs

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  source TEXT NOT NULL,
  data_origin TEXT NOT NULL check (data_origin in ('live', 'sample')),
  posted_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS programs_source_idx ON programs (source);

CREATE INDEX IF NOT EXISTS programs_posted_at_idx ON programs (posted_at DESC);

CREATE INDEX IF NOT EXISTS programs_origin_idx ON programs (data_origin);

CREATE TABLE IF NOT EXISTS collect_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fetched_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  statuses TEXT NOT NULL DEFAULT '[]',
  item_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS collect_runs_fetched_at_idx ON collect_runs (fetched_at DESC);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL,
  targets TEXT NOT NULL DEFAULT '[]',
  categories TEXT NOT NULL DEFAULT '[]',
  age_band TEXT,
  industry TEXT,
  consent TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'web',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE INDEX IF NOT EXISTS alerts_created_at_idx ON alerts (created_at DESC);

CREATE INDEX IF NOT EXISTS alerts_phone_hash_idx ON alerts (phone_hash);

CREATE TABLE IF NOT EXISTS sponsor_slot_settings (
  slot_id TEXT PRIMARY KEY,
  reserve_price_krw INTEGER NOT NULL check (reserve_price_krw between 0 and 100000000),
  enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS sponsor_bids (
  id TEXT PRIMARY KEY,
  slot_id TEXT NOT NULL,
  site TEXT NOT NULL DEFAULT 'FUNDING365',
  target_month TEXT NOT NULL,
  amount_krw INTEGER NOT NULL check (amount_krw between 1000 and 100000000),
  business_name TEXT NOT NULL,
  manager_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  landing_url TEXT NOT NULL,
  industry TEXT NOT NULL,
  screening_result TEXT NOT NULL check (screening_result in ('PASS', 'REVIEW', 'BLOCK')),
  screening_reason TEXT,
  screening_keywords TEXT NOT NULL DEFAULT '{}',
  bidder_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' check (status in ('ACTIVE', 'SUPERSEDED', 'WITHDRAWN', 'WON', 'LOST', 'DISQUALIFIED')),
  terms_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS sponsor_bids_slot_month ON sponsor_bids (slot_id, target_month, status);

CREATE INDEX IF NOT EXISTS sponsor_bids_bidder ON sponsor_bids (bidder_key, created_at DESC);

CREATE TABLE IF NOT EXISTS sponsor_awards (
  id TEXT PRIMARY KEY,
  slot_id TEXT NOT NULL,
  target_month TEXT NOT NULL,
  bid_id TEXT NOT NULL REFERENCES sponsor_bids (id),
  rank INTEGER NOT NULL check (rank between 1 and 99),
  status TEXT NOT NULL check (status in ('PENDING_PAYMENT', 'PAID', 'APPROVED', 'PUBLISHED', 'FORFEITED', 'REJECTED')),
  payment_due_at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CONSTRAINT sponsor_awards_one_per_rank unique (slot_id, target_month, rank)
);

CREATE INDEX IF NOT EXISTS sponsor_awards_month ON sponsor_awards (target_month, status);

CREATE TABLE IF NOT EXISTS sponsor_notifications (
  id TEXT PRIMARY KEY,
  bid_id TEXT NOT NULL REFERENCES sponsor_bids (id) on delete cascade,
  slot_id TEXT NOT NULL,
  target_month TEXT NOT NULL,
  kind TEXT NOT NULL check (kind in ('OUTBID', 'WIN', 'SUCCESSION', 'PAYMENT_DUE', 'PUBLISHED')),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  delivery TEXT NOT NULL DEFAULT 'queued' check (delivery in ('send', 'queued', 'failed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  sent_at TEXT
);

CREATE INDEX IF NOT EXISTS sponsor_notifications_month ON sponsor_notifications (target_month, delivery);
