-- RRE core-13 invocations (Dayne, 2026-12-28): append-only
-- invocation records for the Duo Refinement Engine. Definitions
-- and policy live in server/src/rre.ts (registry-owned); rows here
-- never carry caller-asserted policy. Idempotency key unique.
CREATE TABLE rre_invocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invocation_id TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  operation_id TEXT NOT NULL,
  operation_version INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  partner TEXT,
  parameters TEXT NOT NULL DEFAULT '{}',
  input_hash TEXT NOT NULL,
  context_snapshot TEXT NOT NULL DEFAULT '',
  checkpoint_ref TEXT,
  evaluator_ads_id TEXT NOT NULL DEFAULT 'unset',
  evaluator_version TEXT NOT NULL DEFAULT 'unset',
  status TEXT NOT NULL DEFAULT 'proposed',
  rationale TEXT,
  partner_response_by TEXT,
  partner_response_rationale TEXT,
  partner_responded_at INTEGER,
  reply_token TEXT,
  dispatched_at INTEGER,
  result_text TEXT,
  evidence_refs TEXT NOT NULL DEFAULT '[]',
  validation_outcome TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX rre_invocations_status_id ON rre_invocations (status, id);
--> statement-breakpoint
CREATE INDEX rre_invocations_operation_id ON rre_invocations (operation_id, id);
