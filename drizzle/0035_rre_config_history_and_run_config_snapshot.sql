CREATE TABLE rre_config_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_json TEXT NOT NULL,
  previous_config_json TEXT NOT NULL,
  changed_by TEXT NOT NULL,
  invocation_id TEXT UNIQUE,
  checkpoint_ref TEXT,
  rationale TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
ALTER TABLE rre_runs ADD COLUMN config_json TEXT;
--> statement-breakpoint
ALTER TABLE rre_runs ADD COLUMN config_edited INTEGER NOT NULL DEFAULT 0;
