CREATE TABLE sequence_bank (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person TEXT NOT NULL,
  name TEXT NOT NULL,
  instrument TEXT NOT NULL,
  steps TEXT NOT NULL,
  durations TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
