-- Orders and entitlements for Stripe fulfillment (webhook + relay share it).
-- shipsite_plans mirrors the shape lib/shipsite-auth.mjs reads on /api/auth/me:
-- one row per (client_ref, tier), status active/refunded, period end in ms.
CREATE TABLE IF NOT EXISTS shipsite_orders (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'stripe',
  livemode INTEGER NOT NULL DEFAULT 0,
  client_ref TEXT,
  user_sub TEXT,
  user_email TEXT,
  tier TEXT NOT NULL,
  period TEXT,
  price_id TEXT,
  amount_usd REAL,
  currency TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  stripe_session_id TEXT,
  stripe_subscription_id TEXT,
  stripe_invoice_id TEXT,
  stripe_payment_intent_id TEXT,
  refunded_at TEXT,
  metadata TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_shipsite_orders_session ON shipsite_orders (stripe_session_id);
CREATE TABLE IF NOT EXISTS shipsite_plans (
  client_ref TEXT NOT NULL,
  tier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  current_period_end INTEGER,
  updated_at TEXT,
  PRIMARY KEY (client_ref, tier)
);
CREATE TABLE IF NOT EXISTS shipsite_processed_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at_ms INTEGER NOT NULL
);
