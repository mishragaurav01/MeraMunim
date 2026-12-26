-- ShopLens Neon PostgreSQL Schema (V2.0 — Udhaar-First)
-- Run via `npm run db:migrate` to initialize or upgrade cloud sync tables.

CREATE TABLE IF NOT EXISTS shops (
  id UUID PRIMARY KEY,
  shop_code TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY,
  shop_code TEXT NOT NULL REFERENCES shops(shop_code) ON DELETE CASCADE,
  business_date DATE NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'UPI', 'Other')),
  note TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_shop_date ON sales(shop_code, business_date);
CREATE INDEX IF NOT EXISTS idx_sales_shop_sync ON sales(shop_code, server_updated_at);

CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY,
  shop_code TEXT NOT NULL REFERENCES shops(shop_code) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  category TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'UPI', 'Other')),
  expense_date DATE NOT NULL,
  description TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_shop_date ON expenses(shop_code, expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_shop_sync ON expenses(shop_code, server_updated_at);

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY,
  shop_code TEXT NOT NULL REFERENCES shops(shop_code) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_shop_sync ON customers(shop_code, server_updated_at);

CREATE TABLE IF NOT EXISTS udhaar_entries (
  id UUID PRIMARY KEY,
  shop_code TEXT NOT NULL REFERENCES shops(shop_code) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('gave', 'got')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  entry_date DATE NOT NULL,
  note TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_udhaar_shop_customer ON udhaar_entries(shop_code, customer_id);
CREATE INDEX IF NOT EXISTS idx_udhaar_shop_sync ON udhaar_entries(shop_code, server_updated_at);
