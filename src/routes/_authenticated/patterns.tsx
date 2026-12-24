import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Mood } from "@/components/Mood";
import { MoodMix } from "@/components/MoodMix";
import { LoadError, Page } from "@/components/Page";
import { generateReflection } from "@/lib/ai.functions";
import {
  describeMix,
  goodDaySpecials,
  monthMixes,
  moodByDay,
  moodCounts,
  topMood,
} from "@/lib/analytics";
import { dayKey } from "@/lib/dates";
import { MOODS, moodColor, specialByKey, type JournalEntry } from "@/lib/journal";
import { useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated/patterns")({
  component: PatternsPage,
});

function PatternsPage() {
  const { entries, isLoading, isError, refetch } = useEntries();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  return (
    <Page>
      {isError && entries.length === 0 ? (
        <LoadError retry={() => void refetch()} />
      ) : isLoading ? (
        <div className="h-96 animate-pulse rounded-3xl bg-muted" />
      ) : (
        <>
          <Month month={month} onChange={setMonth} entries={entries} />
          <Months entries={entries} current={month} onPick={setMonth} />
          <GoodDays entries={entries} />
          {entries.length > 0 && <Reflection />}
        </>
      )}
    </Page>
  );
}

function Month({
  month,
  onChange,
  entries,
}: {
  month: Date;
  onChange: (month: Date) => void;
  entries: JournalEntry[];
}) {
  const byDay = useMemo(() => moodByDay(entries), [entries]);
  const latestOfDay = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of entries) {
      const key = dayKey(e.created_at);
      if (!map.has(key)) map.set(key, e.id);
    }
    return map;
  }, [entries]);

  const now = new Date();
  const today = dayKey(now);
  const move = (by: number) => new Date(month.getFullYear(), month.getMonth() + by, 1);
  const isCurrent = dayKey(month).slice(0, 7) === today.slice(0, 7);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  const monthKey = dayKey(month).slice(0, 7);
  const counts = moodCounts(entries.filter((e) => dayKey(e.created_at).startsWith(monthKey)));
  const max = Math.max(...counts);

  return (
    <section>
      <header className="flex items-center justify-between px-1">
        <h1 className="text-[2.125rem] leading-10">
          {month.toLocaleDateString("en-GB", {
            month: "long",
            year: month.getFullYear() === now.getFullYear() ? undefined : "numeric",
          })}
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => onChange(move(-1))}
            aria-label="Previous month"
            className="grid h-12 w-12 place-items-center rounded-full bg-secondary"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </button>
          <button
            onClick={() => onChange(move(1))}
            disabled={isCurrent}
            aria-label="Next month"
            className="grid h-12 w-12 place-items-center rounded-full bg-secondary disabled:opacity-35"
          >
            <ChevronRight className="h-6 w-6" aria-hidden />
          </button>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-7 gap-y-1.5 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="pb-1 text-[0.8125rem] font-medium text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const key = dayKey(day);
          const id = latestOfDay.get(key);
          const mood = byDay.get(key);
          const label = day.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
          const style = i === 0 ? { gridColumnStart: offset + 1 } : undefined;
          const number = (
            <span
              className={`grid h-9 w-9 place-items-center rounded-full text-sm font-semibold ${
                key === today
                  ? "border-2 border-foreground"
                  : id
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
          );
          const cell = "grid h-12 place-items-center";
          if (id)
            return (
              <Link
                key={key}
                to="/entry/$id"
                params={{ id }}
                aria-label={mood != null ? `${label}, ${MOODS[mood].label}` : label}
                className={cell}
                style={style}
              >
                {mood != null ? <Mood level={mood} size={43} /> : number}
              </Link>
            );
          if (key > today)
            return (
              <span key={key} className={`${cell} opacity-60`} style={style}>
                {number}
              </span>
            );
          return (
            <Link
              key={key}
              to="/entry"
              search={{ day: key }}
              aria-label={`${label}, add an entry`}
              className={cell}
              style={style}
            >
              {number}
            </Link>
          );
        })}
      </div>

      {max > 0 && (
        <>
          <h2 className="mt-7 px-1 text-2xl text-balance">{describeMix(counts)}</h2>
          <div className="mt-4 grid grid-cols-5 items-end gap-2">
            {MOODS.map((m) => (
              <div
                key={m.level}
                className="flex flex-col items-center justify-between rounded-t-[2.5rem] rounded-b-2xl pt-5 pb-2.5"
                style={{
                  height: 128 + (counts[m.level] / max) * 104,
                  backgroundColor: moodColor(m.level),
                }}
              >
                <span className="text-center">
                  <span className="block text-2xl leading-7 font-bold">{counts[m.level]}</span>
                  <span className="text-sm font-semibold">{m.label}</span>
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card">
                  <Mood level={m.level} size={34} />
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** Each month as its own blend of colours. */
function Months({
  entries,
  current,
  onPick,
}: {
  entries: JournalEntry[];
  current: Date;
  onPick: (month: Date) => void;
}) {
  const months = useMemo(() => monthMixes(entries), [entries]);
  if (months.length < 2) return null;
  const currentKey = dayKey(current).slice(0, 7);
  return (
    <section className="mt-9">
      <h2 className="px-1 text-2xl">Your months in colour</h2>
      <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4">
        {months.map((m) => (
          <button
            key={m.key}
            onClick={() => {
              onPick(m.date);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-pressed={m.key === currentKey}
            className="group text-center text-[0.9375rem] font-semibold"
          >
            {/* The logo's window, one a month. */}
            <span className="relative block aspect-[5/6] overflow-hidden rounded-[50%_50%_14%_14%/42%_42%_12%_12%] group-aria-pressed:ring-3 group-aria-pressed:ring-foreground group-aria-pressed:ring-offset-2">
              <MoodMix counts={m.counts} aspect={5 / 6} />
              <span className="absolute inset-x-0 bottom-0 flex translate-y-2 justify-center">
                <Mood level={topMood(m.counts)!} full body="#ffffff" size={66} />
              </span>
            </span>
            <span className="mt-1.5 block">
              {m.date.toLocaleDateString("en-GB", { month: "long" })}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function GoodDays({ entries }: { entries: JournalEntry[] }) {
  const specials = useMemo(() => goodDaySpecials(entries).slice(0, 5), [entries]);
  if (specials.length < 2) return null;
  const max = specials[0].days;
  return (
    <section className="mt-9">
      <h2 className="px-1 text-2xl text-balance">
        {specials[0].days > specials[1].days
          ? `${specialByKey(specials[0].key)!.label} came up most on your good days`
          : "What comes up on your good days"}
      </h2>
      <ul className="mt-4 space-y-2">
        {specials.map(({ key, days }, i) => {
          const { label, icon: Icon } = specialByKey(key)!;
          return (
            <li key={key} className="flex items-center gap-3">
              <span className="w-[4.75rem] shrink-0 text-base font-semibold">{label}</span>
              <span className="flex flex-1 items-center gap-2.5">
                <span
                  className="flex h-12 items-center rounded-full pl-3.5"
                  style={{
                    width: `max(3rem, ${(days / max) * 78}%)`,
                    backgroundColor: moodColor(i === 0 ? 3 : 4),
                  }}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-[0.9375rem] whitespace-nowrap">
                  {days} {days === 1 ? "day" : "days"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Reflection() {
  const reflect = useMutation({ mutationFn: () => generateReflection() });
  return (
    <section className="mt-9 rounded-[2rem] bg-mood-low-soft p-5">
      <h2 className="text-2xl">A letter about your days</h2>
      {reflect.data ? (
        <p className="mt-3 text-[1.0625rem] leading-7 whitespace-pre-line">
          {reflect.data.summary}
        </p>
      ) : (
        <p className="mt-2 leading-6">
          An AI reads your latest entries and writes back what it noticed. They’re only sent when
          you ask.
        </p>
      )}
      {reflect.isError && (
        <p role="alert" className="mt-3 font-medium text-destructive">
          {reflect.error.message}
        </p>
      )}
      <button
        onClick={() => reflect.mutate()}
        disabled={reflect.isPending}
        className="mt-4 h-12 rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground disabled:opacity-70"
      >
        {reflect.isPending ? "Reading" : reflect.data ? "Write another" : "Write to me"}
      </button>
    </section>
  );
}
