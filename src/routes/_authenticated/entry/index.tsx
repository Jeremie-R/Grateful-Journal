import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Starts a new entry. It gets its id and address right away, so the page can save from the first
 * tap and a reload comes back to the same entry. The widgets open this with a mood.
 */
export const Route = createFileRoute("/_authenticated/entry/")({
  validateSearch: z.object({
    mood: z.number().int().min(0).max(4).optional().catch(undefined),
    day: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .catch(undefined),
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/entry/$id",
      params: { id: crypto.randomUUID() },
      search: { new: true, ...search },
      replace: true,
    });
  },
});
