ALTER TABLE board_state ADD COLUMN turn_started_at INTEGER;
--> statement-breakpoint
ALTER TABLE board_state ADD COLUMN brief_seq INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE board_state ADD COLUMN brief_source text;
--> statement-breakpoint
ALTER TABLE board_state ADD COLUMN brief_set_by text;
--> statement-breakpoint
ALTER TABLE board_state ADD COLUMN brief_set_at INTEGER;
--> statement-breakpoint
ALTER TABLE custom_prompts ADD COLUMN kind text;
--> statement-breakpoint
ALTER TABLE custom_prompts ADD COLUMN consumed_at INTEGER;
