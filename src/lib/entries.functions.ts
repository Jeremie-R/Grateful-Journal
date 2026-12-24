import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/db.server";
import type { JournalEntry } from "@/lib/journal";

type EntryRow = Omit<JournalEntry, "created_at" | "updated_at" | "photo_at"> & {
  created_at: Date;
  updated_at: Date;
  photo_at: Date | null;
};

const toEntry = (row: EntryRow): JournalEntry => ({
  ...row,
  created_at: row.created_at.toISOString(),
  updated_at: row.updated_at.toISOString(),
  photo_at: row.photo_at?.toISOString() ?? null,
});

const IdSchema = z.object({ id: z.string().uuid() });

/** Clears entries whose delete can no longer be undone. */
const purgeDeleted = (userId: string) => db()`
  DELETE FROM entries
  WHERE user_id = ${userId} AND deleted_at < now() - interval '1 day'`;

export const listEntries = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const rows = await db()`
      SELECT e.id, e.mood, e.specials, e.gratitude, e.note, e.created_at, e.updated_at,
             p.created_at AS photo_at
      FROM entries e
      LEFT JOIN photos p ON p.entry_id = e.id
      WHERE e.user_id = ${context.userId} AND e.deleted_at IS NULL
      ORDER BY e.created_at DESC`;
    return (rows as EntryRow[]).map(toEntry);
  });

const SaveSchema = z.object({
  id: z.string().uuid(),
  mood: z.number().int().min(0).max(4).nullable(),
  specials: z.array(z.string().max(40)).max(20),
  gratitude: z.string().max(20000).nullable(),
  note: z.string().max(20000).nullable(),
  created_at: z.string().datetime(),
});

/**
 * Creates or updates an entry, and brings it back if it was deleted. The browser picks the id, so
 * a retried save never duplicates.
 */
export const saveEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => SaveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const [row] = await db()`
      INSERT INTO entries (id, user_id, mood, specials, gratitude, note, created_at)
      VALUES (${data.id}, ${context.userId}, ${data.mood}, ${data.specials}, ${data.gratitude},
              ${data.note}, ${data.created_at}::timestamptz)
      ON CONFLICT (id) DO UPDATE
      SET mood = EXCLUDED.mood,
          specials = EXCLUDED.specials,
          gratitude = EXCLUDED.gratitude,
          note = EXCLUDED.note,
          created_at = EXCLUDED.created_at,
          updated_at = now(),
          deleted_at = NULL
      WHERE entries.user_id = EXCLUDED.user_id
      RETURNING updated_at`;
    if (!row) throw new Error("Not found");
    await purgeDeleted(context.userId);
    return { updated_at: (row.updated_at as Date).toISOString() };
  });

export const deleteEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => IdSchema.parse(input))
  .handler(async ({ data, context }) => {
    await db()`
      UPDATE entries SET deleted_at = now()
      WHERE id = ${data.id} AND user_id = ${context.userId}`;
    await purgeDeleted(context.userId);
    return { ok: true };
  });

export const deleteAllEntries = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    await db()`DELETE FROM entries WHERE user_id = ${context.userId}`;
    return { ok: true };
  });

const PhotoSchema = z.object({
  id: z.string().uuid(),
  // About 1.5 MB of JPEG. The browser sends a tenth of that (src/lib/photo.ts).
  jpeg: z.string().max(2_000_000),
});

export const savePhoto = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => PhotoSchema.parse(input))
  .handler(async ({ data, context }) => {
    const bytes = Buffer.from(data.jpeg, "base64");
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)
      throw new Error("Only JPEG photos can be stored");
    const [row] = await db()`
      INSERT INTO photos (entry_id, user_id, data)
      SELECT id, user_id, decode(${bytes.toString("base64")}, 'base64')
      FROM entries
      WHERE id = ${data.id} AND user_id = ${context.userId}
      ON CONFLICT (entry_id) DO UPDATE SET data = EXCLUDED.data, created_at = now()
      RETURNING created_at`;
    if (!row) throw new Error("Not found");
    return { photo_at: (row.created_at as Date).toISOString() };
  });

export const deletePhoto = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => IdSchema.parse(input))
  .handler(async ({ data, context }) => {
    await db()`DELETE FROM photos WHERE entry_id = ${data.id} AND user_id = ${context.userId}`;
    return { ok: true };
  });
