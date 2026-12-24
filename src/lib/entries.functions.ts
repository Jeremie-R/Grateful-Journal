import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/db.server";
import type { JournalEntry } from "@/lib/journal";

type EntryRow = Omit<JournalEntry, "created_at" | "updated_at"> & {
  created_at: Date;
  updated_at: Date;
};

const toEntry = (row: EntryRow): JournalEntry => ({
  ...row,
  created_at: row.created_at.toISOString(),
  updated_at: row.updated_at.toISOString(),
});

const IdSchema = z.object({ id: z.string().uuid() });

export const listEntries = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const rows = await db()`
      SELECT id, mood, specials, gratitude, note, created_at, updated_at
      FROM entries
      WHERE user_id = ${context.userId}
      ORDER BY created_at DESC`;
    return (rows as EntryRow[]).map(toEntry);
  });

export const getEntry = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator((input: unknown) => IdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const [row] = await db()`
      SELECT id, mood, specials, gratitude, note, created_at, updated_at
      FROM entries
      WHERE id = ${data.id} AND user_id = ${context.userId}`;
    return row ? toEntry(row as EntryRow) : null;
  });

const SaveSchema = z.object({
  id: z.string().uuid().optional(),
  mood: z.number().int().min(0).max(4).nullable(),
  specials: z.array(z.string()).max(8),
  gratitude: z.string().max(4000).nullable(),
  note: z.string().max(4000).nullable(),
  created_at: z.string().datetime().optional(),
});

export const saveEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => SaveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const createdAt = data.created_at ?? null;

    if (data.id) {
      const [row] = await db()`
        UPDATE entries
        SET mood = ${data.mood},
            specials = ${data.specials},
            gratitude = ${data.gratitude},
            note = ${data.note},
            created_at = COALESCE(${createdAt}::timestamptz, created_at),
            updated_at = now()
        WHERE id = ${data.id} AND user_id = ${context.userId}
        RETURNING id`;
      return row ? { id: row.id as string } : null;
    }

    const [row] = await db()`
      INSERT INTO entries (user_id, mood, specials, gratitude, note, created_at)
      VALUES (${context.userId}, ${data.mood}, ${data.specials}, ${data.gratitude}, ${data.note},
              COALESCE(${createdAt}::timestamptz, now()))
      RETURNING id`;
    return { id: row.id as string };
  });

export const deleteEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => IdSchema.parse(input))
  .handler(async ({ data, context }) => {
    await db()`DELETE FROM entries WHERE id = ${data.id} AND user_id = ${context.userId}`;
    return { ok: true };
  });

export const deleteAllEntries = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    await db()`DELETE FROM entries WHERE user_id = ${context.userId}`;
    return { ok: true };
  });
