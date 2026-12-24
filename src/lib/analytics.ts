import { MOODS, SPECIALS, gratitudeText, type JournalEntry } from "@/lib/journal";
import { dayKey, daysAgo } from "@/lib/dates";

/** The mood card and the widgets look at this many days, today included. */
export const MIX_DAYS = 14;

/** How often each mood was logged, by level. */
export function moodCounts(entries: JournalEntry[]): number[] {
  const counts = MOODS.map(() => 0);
  for (const e of entries) if (e.mood != null) counts[e.mood]++;
  return counts;
}

export function recentEntries(entries: JournalEntry[], days = MIX_DAYS): JournalEntry[] {
  return entries.filter((e) => {
    const n = daysAgo(e.created_at);
    return n >= 0 && n < days;
  });
}

/** The most frequent mood; on a tie, the brighter one. */
export function topMood(counts: number[]): number | null {
  const max = Math.max(...counts);
  return max > 0 ? counts.lastIndexOf(max) : null;
}

/** Puts a mood mix into words: "Mostly good, with some low days". */
export function describeMix(counts: number[]): string {
  const total = counts.reduce((a, b) => a + b, 0);
  const top = topMood(counts);
  if (top == null) return "Your colours will show here";
  const name = (level: number) => MOODS[level].label.toLowerCase();
  if (counts[top] === total) return `All ${name(top)}`;
  // Same threshold as MoodData.java, so the card and the widget agree.
  if (counts[top] / total < 0.35) return "A bit of everything";
  const rest = counts.map((c, i) => (i === top ? 0 : c));
  const second = topMood(rest)!;
  return `Mostly ${name(top)}, with ${rest[second] === 1 ? `a ${name(second)} day` : `some ${name(second)} days`}`;
}

/** The mood that stands for each day: its brightest entry. */
export function moodByDay(entries: JournalEntry[]): Map<string, number> {
  const days = new Map<string, number>();
  for (const e of entries) {
    if (e.mood == null) continue;
    const key = dayKey(e.created_at);
    days.set(key, Math.max(days.get(key) ?? 0, e.mood));
  }
  return days;
}

export interface MonthMix {
  key: string;
  date: Date;
  counts: number[];
}

/** Every month from the first mood to now, newest first, leaving out empty ones. */
export function monthMixes(entries: JournalEntry[]): MonthMix[] {
  const months = new Map<string, MonthMix>();
  for (const e of entries) {
    if (e.mood == null) continue;
    const d = new Date(e.created_at);
    const key = dayKey(d).slice(0, 7);
    if (!months.has(key))
      months.set(key, {
        key,
        date: new Date(d.getFullYear(), d.getMonth(), 1),
        counts: MOODS.map(() => 0),
      });
    months.get(key)!.counts[e.mood]++;
  }
  return [...months.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export interface SpecialCount {
  key: string;
  days: number;
}

/** What shows up on good and great days, most often first. */
export function goodDaySpecials(entries: JournalEntry[]): SpecialCount[] {
  const good = entries.filter((e) => e.mood != null && e.mood >= 3);
  return SPECIALS.map((s) => ({
    key: s.key,
    days: new Set(good.filter((e) => e.specials.includes(s.key)).map((e) => dayKey(e.created_at)))
      .size,
  }))
    .filter((s) => s.days > 0)
    .sort((a, b) => b.days - a.days);
}

/** Special keys by how often this person uses them, so theirs come first. */
export function specialsByUse(entries: JournalEntry[]) {
  const uses = new Map<string, number>();
  for (const e of entries) for (const s of e.specials) uses.set(s, (uses.get(s) ?? 0) + 1);
  return [...SPECIALS].sort((a, b) => (uses.get(b.key) ?? 0) - (uses.get(a.key) ?? 0));
}

/** A good moment from at least a month ago. The same one all day, another one tomorrow. */
export function lookBack(entries: JournalEntry[], now = new Date()): JournalEntry | null {
  const old = entries.filter(
    (e) =>
      e.mood != null &&
      e.mood >= 3 &&
      gratitudeText(e).length > 12 &&
      daysAgo(e.created_at, now) >= 30,
  );
  if (old.length === 0) return null;
  const day = Math.floor(now.getTime() / 86_400_000);
  return old[(day * 7) % old.length];
}
