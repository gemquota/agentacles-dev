DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE review_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  page TEXT NOT NULL,
  subpage TEXT NOT NULL,
  component TEXT NOT NULL,
  verdict TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'proposed',
  priority TEXT NOT NULL DEFAULT 'P2',
  evidence TEXT NOT NULL DEFAULT 'probe',
  why TEXT NOT NULL,
  benefit TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
