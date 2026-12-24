import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Search, X } from "lucide-react";
import { EntryCard } from "@/components/EntryCard";
import { Mood } from "@/components/Mood";
import { LoadError, Page } from "@/components/Page";
import { dayKey } from "@/lib/dates";
import { MOODS, specialByKey, type JournalEntry } from "@/lib/journal";
import { useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated/journal")({
  component: JournalPage,
});

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric" });

function groupByMonth(entries: JournalEntry[]) {
  const months = new Map<string, JournalEntry[]>();
  for (const e of entries) {
    const key = dayKey(e.created_at).slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), e]);
  }
  return [...months].map(([key, list]) => {
    const date = new Date(list[0].created_at);
    const thisYear = date.getFullYear() === new Date().getFullYear();
    return {
      key,
      list,
      short: date.toLocaleDateString("en-GB", { month: "long" }),
      title: date.toLocaleDateString("en-GB", {
        month: "long",
        year: thisYear ? undefined : "numeric",
      }),
    };
  });
}

function matches(e: JournalEntry, query: string): boolean {
  const date = new Date(e.created_at).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return [
    date,
    e.gratitude,
    e.note,
    e.mood != null ? MOODS[e.mood].label : null,
    ...e.specials.map((s) => specialByKey(s)?.label),
  ].some((text) => text?.toLowerCase().includes(query));
}

function JournalPage() {
  const { entries, isLoading, isError, refetch } = useEntries();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const sections = useRef<Record<string, HTMLElement | null>>({});

  const months = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupByMonth(q ? entries.filter((e) => matches(e, q)) : entries);
  }, [entries, query]);

  return (
    <Page>
      <header className="flex items-center justify-between gap-2 px-1">
        <h1 className="text-[2.125rem] leading-10">Journal</h1>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSearching(!searching);
              setQuery("");
            }}
            aria-label={searching ? "Close search" : "Search"}
            className="grid h-12 w-12 place-items-center rounded-full bg-secondary"
          >
            {searching ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
          <Link
            to="/entry"
            aria-label="New entry"
            className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <Plus className="h-6 w-6" aria-hidden />
          </Link>
        </div>
      </header>

      {searching && (
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search your journal"
          placeholder="A word, a day, a mood"
          className="mt-4 h-13 w-full rounded-full border-2 border-input px-5 text-base outline-none placeholder:text-muted-foreground focus:border-ring"
        />
      )}

      {!searching && months.length > 1 && (
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {months.map((m) => (
            <button
              key={m.key}
              onClick={() =>
                sections.current[m.key]?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="h-11 shrink-0 rounded-full bg-secondary px-4 text-[0.9375rem] font-semibold"
            >
              {m.short}
            </button>
          ))}
        </div>
      )}

      {isError && entries.length === 0 ? (
        <LoadError retry={() => void refetch()} />
      ) : isLoading ? (
        <div className="mt-6 space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-20 flex flex-col items-center text-center">
          <Mood level={3} full size={120} />
          <h2 className="mt-4 text-2xl">Nothing here yet</h2>
          <p className="mt-2 max-w-xs text-muted-foreground">
            One mood is enough to start. The words can come later.
          </p>
          <Link
            to="/entry"
            className="mt-5 grid h-13 place-items-center rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground"
          >
            Write about today
          </Link>
        </div>
      ) : months.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">Nothing matches “{query}”.</p>
      ) : (
        months.map((m) => (
          <section
            key={m.key}
            ref={(el) => {
              sections.current[m.key] = el;
            }}
            className="scroll-mt-4 pt-7"
          >
            <h2 className="mb-3 px-1 text-2xl">{m.title}</h2>
            <div className="space-y-2.5">
              {m.list.map((entry) => (
                <EntryCard key={entry.id} entry={entry} when={dayLabel(entry.created_at)} />
              ))}
            </div>
          </section>
        ))
      )}
    </Page>
  );
}
