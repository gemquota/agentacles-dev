CREATE TABLE review_docs (
  id integer PRIMARY KEY AUTOINCREMENT,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  date text NOT NULL,
  body text NOT NULL,
  sort integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
