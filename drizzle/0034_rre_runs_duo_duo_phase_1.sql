CREATE TABLE rre_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  asker TEXT NOT NULL,
  asker_side TEXT NOT NULL,
  state_number INTEGER NOT NULL,
  symbolic TEXT NOT NULL,
  answer_kind TEXT NOT NULL,
  answerers TEXT NOT NULL,
  wrapped TEXT,
  mode TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  init_prompt TEXT NOT NULL,
  parent_run_id TEXT,
  prompt_edited INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued',
  close_reason TEXT,
  evaluator_ads_id TEXT NOT NULL DEFAULT 'unset',
  evaluator_version TEXT NOT NULL DEFAULT 'unset',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
--> statement-breakpoint
CREATE INDEX rre_runs_status_id ON rre_runs (status, id);
--> statement-breakpoint
CREATE INDEX rre_runs_parent ON rre_runs (parent_run_id);
--> statement-breakpoint
ALTER TABLE rre_invocations ADD COLUMN run_id TEXT;
--> statement-breakpoint
ALTER TABLE rre_invocations ADD COLUMN acceptance_mode TEXT NOT NULL DEFAULT 'none';
--> statement-breakpoint
UPDATE rre_invocations SET acceptance_mode = 'partner' WHERE partner IS NOT NULL;
--> statement-breakpoint
CREATE INDEX rre_invocations_run_id ON rre_invocations (run_id, id);
