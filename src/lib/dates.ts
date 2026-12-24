/** Calendar days in the person's own time zone, as "2026-12-24". */
export function dayKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dayFromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Whole calendar days between a date and today. */
export function daysAgo(date: Date | string, now = new Date()): number {
  const then = dayFromKey(dayKey(date)).getTime();
  return Math.round((dayFromKey(dayKey(now)).getTime() - then) / 86_400_000);
}

export const longDay = (d: Date) =>
  d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** "Today", "Yesterday", "Tuesday", then "12 November" (with the year once it's another one). */
export function relativeDay(date: Date | string, now = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const n = daysAgo(d, now);
  if (n === 0) return "Today";
  if (n === 1) return "Yesterday";
  if (n > 1 && n < 7) return d.toLocaleDateString("en-GB", { weekday: "long" });
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}
