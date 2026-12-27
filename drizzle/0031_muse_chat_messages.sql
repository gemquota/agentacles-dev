-- Direct chat with Muse from the footer (Dayne, 2026-12-27): each
-- side's own thread with their own Muse. A viewer message is recorded
-- here, dispatched to that side's Muse as an agent task, and the reply
-- is recorded back through a single-use token. Private per side: a
-- thread is only ever returned to its own side.
CREATE TABLE muse_chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person TEXT NOT NULL,
  role TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reply_token TEXT,
  in_reply_to INTEGER,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX muse_chat_messages_person_id ON muse_chat_messages (person, id);
