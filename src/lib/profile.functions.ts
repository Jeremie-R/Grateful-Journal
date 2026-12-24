import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/db.server";

interface ProfileRow {
  id: string;
  nickname: string | null;
  created_at: Date;
  homescreen_prompt_dismissed: boolean;
}

const toProfile = (row: ProfileRow) => ({ ...row, created_at: row.created_at.toISOString() });

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    // Creates the profile on first visit; the no-op update makes RETURNING yield an existing row.
    const [row] = await db()`
      INSERT INTO profiles (user_id) VALUES (${context.userId})
      ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
      RETURNING id, nickname, created_at, homescreen_prompt_dismissed`;
    return toProfile(row as ProfileRow);
  });

export const updateNickname = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ nickname: z.string().max(60).nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    const [row] = await db()`
      UPDATE profiles SET nickname = ${data.nickname}, updated_at = now()
      WHERE user_id = ${context.userId}
      RETURNING id, nickname, created_at, homescreen_prompt_dismissed`;
    return row ? toProfile(row as ProfileRow) : null;
  });

export const dismissHomescreenPrompt = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const [row] = await db()`
      UPDATE profiles SET homescreen_prompt_dismissed = true, updated_at = now()
      WHERE user_id = ${context.userId}
      RETURNING id, nickname, created_at, homescreen_prompt_dismissed`;
    return row ? toProfile(row as ProfileRow) : null;
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    // Cascades to sessions, linked sign-ins, profile and entries.
    await db()`DELETE FROM neon_auth."user" WHERE id = ${context.userId}`;
    return { ok: true };
  });
