-- Migration 0002: coupon codes + stock reservation bookkeeping.
-- Run ONCE per database (the ALTER TABLE lines fail if run twice).
--   Production : Cloudflare dashboard -> Workers & Pages -> D1 -> purebreed-db -> Console, paste this file.
--                (Export a backup first: see DATABASE.md.)
--   Local      : `npm run db:local` runs 0001 then 0002 for you.

CREATE TABLE IF NOT EXISTS coupons (
  id            TEXT PRIMARY KEY,
  code          TEXT NOT NULL UNIQUE,        -- always stored UPPERCASE
  type          TEXT NOT NULL,               -- 'percent' or 'fixed'
  value         REAL NOT NULL,               -- percent (1-100) or taka amount
  min_subtotal  REAL NOT NULL DEFAULT 0,     -- cart subtotal needed to use it
  max_discount  REAL,                        -- cap for percent coupons (NULL = no cap)
  usage_limit   INTEGER,                     -- total uses allowed (NULL = unlimited)
  used_count    INTEGER NOT NULL DEFAULT 0,
  starts_at     TEXT,                        -- 'YYYY-MM-DD' (Bangladesh date), NULL = already started
  expires_at    TEXT,                        -- 'YYYY-MM-DD' inclusive, NULL = never expires
  is_active     INTEGER NOT NULL DEFAULT 1,
  note          TEXT NOT NULL DEFAULT '',    -- admin-only reminder
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

-- What was applied to each order, and whether its stock/coupon use is currently held.
ALTER TABLE orders ADD COLUMN coupon_id TEXT;
ALTER TABLE orders ADD COLUMN coupon_code TEXT;
ALTER TABLE orders ADD COLUMN discount REAL NOT NULL DEFAULT 0;
-- 1 = this order's stock (and coupon use) was taken when it was placed and has not been returned yet.
-- Orders placed BEFORE this migration stay 0, so cancelling them never adds stock that was never taken.
ALTER TABLE orders ADD COLUMN stock_reserved INTEGER NOT NULL DEFAULT 0;
