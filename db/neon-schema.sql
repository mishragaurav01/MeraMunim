-- ShopLens Neon PostgreSQL Schema (V1.1)
-- Run this once in your Neon SQL Editor to initialize cloud sync tables.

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
