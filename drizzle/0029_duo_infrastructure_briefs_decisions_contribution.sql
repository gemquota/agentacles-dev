ALTER TABLE board_state ADD COLUMN brief_json text;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN brief_json text;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN evidence_json text;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN play integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN idempotency_key text;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN contribution_json text;
--> statement-breakpoint
ALTER TABLE pieces ADD COLUMN frame_descriptions text;
--> statement-breakpoint
ALTER TABLE bonus_projects ADD COLUMN play integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE bonus_projects ADD COLUMN idempotency_key text;
--> statement-breakpoint
ALTER TABLE bonus_projects ADD COLUMN contribution_json text;
--> statement-breakpoint
ALTER TABLE bonus_projects ADD COLUMN frame_descriptions text;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN ack_nyx_at integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN ack_gang_at integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN timezone text;
--> statement-breakpoint
ALTER TABLE nudges ADD COLUMN idempotency_key text;
--> statement-breakpoint
CREATE TABLE decision_log (
  id integer PRIMARY KEY AUTOINCREMENT,
  person text NOT NULL,
  decision text NOT NULL,
  why text NOT NULL DEFAULT '',
  evidence text NOT NULL DEFAULT '',
  supersedes_id integer,
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE entity_versions (
  id integer PRIMARY KEY AUTOINCREMENT,
  entity_type text NOT NULL,
  entity_id integer NOT NULL,
  person text NOT NULL,
  snapshot text NOT NULL,
  summary text NOT NULL DEFAULT '',
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE contribution_events (
  id integer PRIMARY KEY AUTOINCREMENT,
  piece_id integer,
  actor text NOT NULL,
  event_type text NOT NULL,
  points integer NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT '',
  detail text,
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX pieces_idempotency_idx ON pieces (person, idempotency_key) WHERE idempotency_key IS NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX bonus_idempotency_idx ON bonus_projects (person, idempotency_key) WHERE idempotency_key IS NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX nudges_idempotency_idx ON nudges (from_person, idempotency_key) WHERE idempotency_key IS NOT NULL;
