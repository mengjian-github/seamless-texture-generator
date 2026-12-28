-- Session storage this site's /api/auth/me and /api/auth/logout fallbacks
-- read (and which lib/shipsite-auth.mjs writes once the broker is bound).
-- token_hash is the SHA-256 hex of the shipsite_session cookie token.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_sub TEXT NOT NULL,
  user_email TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_shipsite_sessions_token ON shipsite_sessions (token_hash);

-- Optional profile data keyed by the broker's user subject.
CREATE TABLE IF NOT EXISTS shipsite_identities (
  user_sub TEXT PRIMARY KEY,
  name TEXT,
  picture TEXT,
  email TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
