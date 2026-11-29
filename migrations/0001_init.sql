-- Purebreed database schema (Cloudflare D1 / SQLite).
-- Run once: paste into  Cloudflare dashboard -> Workers & Pages -> D1 -> your database -> Console.

CREATE TABLE IF NOT EXISTS products (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  name_en        TEXT NOT NULL,
  name_bn        TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_bn TEXT NOT NULL DEFAULT '',
  category       TEXT NOT NULL DEFAULT 'grocery',
  price          REAL NOT NULL,
  discount_price REAL,
  unit           TEXT NOT NULL DEFAULT '',
  image_url      TEXT NOT NULL DEFAULT '',
  stock          INTEGER NOT NULL DEFAULT 0,
  is_active      INTEGER NOT NULL DEFAULT 1,
  is_featured    INTEGER NOT NULL DEFAULT 0,
  is_rnd         INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_listing  ON products (is_active, is_rnd, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (is_active, is_rnd, category, created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id                      TEXT PRIMARY KEY,          -- the order number, e.g. PB-20261127-4821
  status                  TEXT NOT NULL DEFAULT 'pending',
  customer_name           TEXT NOT NULL,
  customer_phone          TEXT NOT NULL,
  customer_address        TEXT NOT NULL DEFAULT '',
  customer_area           TEXT NOT NULL DEFAULT '',
  delivery_method         TEXT NOT NULL,
  items                   TEXT NOT NULL,             -- JSON snapshot of what was bought, at the price paid
  subtotal                REAL NOT NULL,
  delivery_fee            REAL NOT NULL,
  total                   REAL NOT NULL,
  payment_method          TEXT NOT NULL,
  payment_txn_id          TEXT,
  payment_sender_phone    TEXT,
  payment_verified        INTEGER NOT NULL DEFAULT 0,
  notes                   TEXT NOT NULL DEFAULT '',
  -- Steadfast courier
  courier_provider        TEXT,
  courier_consignment_id  TEXT,
  courier_tracking_code   TEXT,
  courier_tracking_link   TEXT,
  courier_status          TEXT,
  courier_cod_amount      REAL,
  courier_booked_at       TEXT,
  courier_synced_at       TEXT,
  courier_lock            TEXT,                      -- set while a booking is in progress (double-click guard)
  created_at              TEXT NOT NULL,
  updated_at              TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created        ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS wholesale_requests (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  company          TEXT NOT NULL DEFAULT '',
  phone            TEXT NOT NULL,
  estimated_qty    TEXT NOT NULL DEFAULT '',
  partnership_type TEXT NOT NULL DEFAULT '',
  notes            TEXT NOT NULL DEFAULT '',
  status           TEXT NOT NULL DEFAULT 'new',
  created_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wholesale_created ON wholesale_requests (created_at DESC);

-- Brute-force / spam protection (admin login, order and wholesale submissions).
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
