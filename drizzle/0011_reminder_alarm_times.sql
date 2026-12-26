ALTER TABLE notices ADD COLUMN remind_at integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_for text;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_fired_at integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_delivered_at integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_delivered_to text;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_seen_nyx integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_seen_gang integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_snooze_nyx integer;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN alarm_snooze_gang integer;
