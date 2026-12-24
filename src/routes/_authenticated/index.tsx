import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings2 } from "lucide-react";
import { EntryCard } from "@/components/EntryCard";
import { InstallBanner } from "@/components/Install";
import { Mood } from "@/components/Mood";
import { MoodCard } from "@/components/MoodCard";
import { LoadError, Page } from "@/components/Page";
import { lookBack, moodCounts, recentEntries } from "@/lib/analytics";
import { daysAgo, longDay, relativeDay } from "@/lib/dates";
import { MOODS } from "@/lib/journal";
import { getProfile } from "@/lib/profile.functions";
import { useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated/")({
  component: TodayPage,
});

function TodayPage() {
  const { entries, isLoading, isError, refetch } = useEntries();
  const today = entries.filter((e) => daysAgo(e.created_at) <= 0);
  const lately = entries.filter((e) => daysAgo(e.created_at) > 0).slice(0, 3);
  const memory = lookBack(entries);
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: () => getProfile() });
  const name = profile?.nickname ? `, ${profile.nickname}` : "";

  return (
    <Page>
      <header className="flex items-start justify-between gap-3 px-1">
        <div>
          <p className="text-[0.9375rem] font-medium text-muted-foreground">
            {longDay(new Date())}
          </p>
          <h1 className="mt-1 text-[2.125rem] leading-10 text-balance">
            {today.length ? "Anything else today?" : `How are you${name || " today"}?`}
          </h1>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-secondary"
        >
          <Settings2 className="h-[1.375rem] w-[1.375rem]" aria-hidden />
        </Link>
      </header>

      <div className="mt-5 grid grid-cols-5">
        {MOODS.map((mood) => (
          <Link
            key={mood.level}
            to="/entry"
            search={{ mood: mood.level }}
            className="flex flex-col items-center gap-1.5 rounded-2xl py-1 text-sm font-semibold transition-transform active:-translate-y-1"
          >
            <Mood level={mood.level} full size={62} />
            {mood.label}
          </Link>
        ))}
      </div>

      {isError && entries.length === 0 ? (
        <LoadError retry={() => void refetch()} />
      ) : isLoading ? (
        <div className="mt-5 h-56 animate-pulse rounded-[2rem] bg-muted" />
      ) : (
        <>
          {today.length > 0 && (
            <section className="mt-5 space-y-2.5">
              {today.map((entry) => (
                <EntryCard key={entry.id} entry={entry} when="Today" />
              ))}
            </section>
          )}

          <Link to="/patterns" className="mt-5 block transition-transform active:scale-[0.985]">
            <MoodCard counts={moodCounts(recentEntries(entries))} title="Your last two weeks" />
          </Link>

          <InstallBanner />

          {memory && (
            <section className="mt-7">
              <h2 className="mb-3 px-1 text-xl">A day to go back to</h2>
              <EntryCard entry={memory} when={relativeDay(memory.created_at)} />
            </section>
          )}

          {lately.length > 0 && (
            <section className="mt-7">
              <h2 className="mb-3 px-1 text-xl">Lately</h2>
              <div className="space-y-2.5">
                {lately.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} when={relativeDay(entry.created_at)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </Page>
  );
}
