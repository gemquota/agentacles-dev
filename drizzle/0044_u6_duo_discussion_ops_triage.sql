ALTER TABLE piece_comments ADD COLUMN parent_id INTEGER;
--> statement-breakpoint
ALTER TABLE piece_comments ADD COLUMN stance TEXT NOT NULL DEFAULT 'comment';
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN assignee TEXT;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN due_at INTEGER;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN escalation_level INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN escalated_at INTEGER;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN last_reminded_at INTEGER;
--> statement-breakpoint
ALTER TABLE inbox_messages ADD COLUMN ack_nyx_at INTEGER;
--> statement-breakpoint
ALTER TABLE inbox_messages ADD COLUMN ack_gang_at INTEGER;
--> statement-breakpoint
ALTER TABLE inbox_messages ADD COLUMN snooze_nyx_until INTEGER;
--> statement-breakpoint
ALTER TABLE inbox_messages ADD COLUMN snooze_gang_until INTEGER;
--> statement-breakpoint
ALTER TABLE inbox_messages ADD COLUMN escalated_at INTEGER;
--> statement-breakpoint
ALTER TABLE decision_log ADD COLUMN ack_nyx_at INTEGER;
--> statement-breakpoint
ALTER TABLE decision_log ADD COLUMN ack_gang_at INTEGER;
