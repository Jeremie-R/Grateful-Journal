-- Brings a database created before this date up to db/schema.sql. Safe to run twice.
ALTER TABLE entries ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE TABLE IF NOT EXISTS photos (
  entry_id uuid PRIMARY KEY REFERENCES entries (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth."user" (id) ON DELETE CASCADE,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
