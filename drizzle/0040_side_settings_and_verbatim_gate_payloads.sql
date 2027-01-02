CREATE TABLE side_settings (
  person TEXT PRIMARY KEY,
  theme_name TEXT,
  theme_data TEXT,
  heading_font TEXT,
  body_font TEXT,
  pattern TEXT,
  accent TEXT,
  timezone TEXT,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
ALTER TABLE rre_invocations ADD COLUMN gate_payload_json TEXT;
