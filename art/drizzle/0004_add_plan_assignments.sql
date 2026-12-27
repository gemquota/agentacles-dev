CREATE TABLE plan_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_code TEXT NOT NULL UNIQUE,
  update_id TEXT NOT NULL,
  category TEXT NOT NULL,
  steps TEXT NOT NULL,
  ads TEXT NOT NULL,
  plan_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
