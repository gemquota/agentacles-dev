CREATE TABLE rre_saved_queries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person TEXT NOT NULL,
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,
  answer_mode TEXT NOT NULL DEFAULT 'solo',
  use_count INTEGER NOT NULL DEFAULT 0,
  last_used_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
