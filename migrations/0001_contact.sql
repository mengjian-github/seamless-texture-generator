-- Contact messages, table shape required by owner-accounts.md so the
-- owner's Studio inbox can read production's rows.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
