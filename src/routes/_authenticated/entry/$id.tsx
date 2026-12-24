import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { EntryEditor } from "@/components/EntryEditor";
import { LoadError } from "@/components/Page";
import { dayFromKey, daysAgo } from "@/lib/dates";
import type { JournalEntry } from "@/lib/journal";
import { useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated/entry/$id")({
  validateSearch: z.object({
    new: z.boolean().optional().catch(undefined),
    mood: z.number().int().min(0).max(4).optional().catch(undefined),
    day: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .catch(undefined),
  }),
  component: EntryPage,
});

function blankEntry(id: string, mood?: number, day?: string): JournalEntry {
  const now = new Date();
  const date = day ? dayFromKey(day) : now;
  // A past day added later sits at noon; today keeps the actual time.
  if (day && daysAgo(date) !== 0) date.setHours(12);
  else date.setTime(now.getTime());
  return {
    id,
    mood: mood ?? null,
    specials: [],
    gratitude: null,
    note: null,
    created_at: date.toISOString(),
    updated_at: now.toISOString(),
    photo_at: null,
  };
}

function EntryPage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const { entries, isLoading, isError, refetch } = useEntries();
  const entry = entries.find((e) => e.id === id);

  if (entry) return <EntryEditor key={id} initial={entry} />;
  // Reloading a new entry must wait for the list: it may have been saved already.
  if (isLoading) return <div className="h-[24rem] animate-pulse bg-muted" />;
  if (search.new)
    return <EntryEditor key={id} initial={blankEntry(id, search.mood, search.day)} isNew />;

  return (
    <main className="mx-auto max-w-md px-4 pt-20">
      {isError ? (
        <LoadError retry={() => void refetch()} />
      ) : (
        <div className="text-center">
          <h1 className="text-2xl">This entry isn’t here any more</h1>
          <Link
            to="/journal"
            className="mt-5 inline-grid h-13 place-items-center rounded-full bg-primary px-7 font-semibold text-primary-foreground"
          >
            Open the journal
          </Link>
        </div>
      )}
    </main>
  );
}
