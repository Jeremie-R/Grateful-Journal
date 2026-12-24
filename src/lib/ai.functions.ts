import { createServerFn } from "@tanstack/react-start";
import { generateText, RetryError } from "ai";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/db.server";

const MOOD_LABELS = ["Sad", "Mild", "Average", "Okay", "Good"];

interface ReflectionRow {
  mood: number | null;
  specials: string[];
  gratitude: string | null;
  note: string | null;
  created_at: Date;
}

export const generateReflection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const entries = (await db()`
      SELECT mood, specials, gratitude, note, created_at
      FROM entries
      WHERE user_id = ${context.userId}
      ORDER BY created_at DESC
      LIMIT 120`) as ReflectionRow[];

    if (entries.length === 0) {
      return {
        summary:
          "You haven't written any entries yet. Once you add a few, I'll gently reflect on the patterns in your gratitude and mood here.",
      };
    }

    const lines = entries
      .map((e) => {
        const mood = e.mood != null ? MOOD_LABELS[e.mood] : "—";
        const date = e.created_at.toISOString().slice(0, 10);
        const specials = e.specials.join(", ") || "—";
        const grat = e.gratitude?.trim() || "—";
        const note = e.note?.trim() || "";
        return `• ${date} | mood: ${mood} | special: ${specials} | grateful: ${grat}${note ? ` | note: ${note}` : ""}`;
      })
      .join("\n");

    try {
      const { text } = await generateText({
        // A plain model id goes through Vercel AI Gateway, which authenticates deployments itself.
        model: "google/gemini-3-flash",
        system:
          "You are a warm, gentle journaling companion. Given a person's gratitude journal entries, write a short, encouraging reflection (3-5 sentences). Highlight recurring sources of gratitude, gentle mood patterns, and what seems to bring them joy. Be kind and personal, never clinical. Do not give medical advice. Address the reader as 'you'.",
        prompt: `Here are my recent gratitude journal entries (newest first):\n\n${lines}\n\nPlease share a gentle reflection.`,
      });
      return { summary: text };
    } catch (err) {
      console.error(err);
      const cause = RetryError.isInstance(err) ? err.lastError : err;
      const status = (cause as { statusCode?: number } | null)?.statusCode;
      if (status === 429)
        throw new Error("Too many requests right now — please try again in a moment.");
      if (status === 402)
        throw new Error("AI credits are exhausted. Please add credits to continue.");
      throw new Error("Couldn't generate a reflection right now. Please try again.");
    }
  });
