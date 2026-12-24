-- Grateful's tables. Users live in neon_auth, which Neon Auth manages.
-- There is no row-level security: every query in src/lib/*.functions.ts
-- must filter on user_id.

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES neon_auth."user" (id) ON DELETE CASCADE,
  nickname text,
  homescreen_prompt_dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user" (id) ON DELETE CASCADE,
  mood smallint,
  specials text[] NOT NULL DEFAULT '{}',
  gratitude text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Set by a delete, cleared by undo. Rows deleted over a day ago go at the next save or delete.
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS entries_user_created_idx ON entries (user_id, created_at DESC);

-- At most one photo per entry, resized in the browser before upload. Kept out of `entries`
-- so listing the journal never reads image data.
CREATE TABLE IF NOT EXISTS photos (
  entry_id uuid PRIMARY KEY REFERENCES entries (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth."user" (id) ON DELETE CASCADE,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
