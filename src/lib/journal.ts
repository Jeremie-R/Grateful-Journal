import {
  Cloud,
  Moon,
  Gamepad2,
  Leaf,
  Bike,
  Zap,
  Utensils,
  Users,
  Music,
  Briefcase,
  type LucideIcon,
} from "lucide-react";

export type MoodLevel = 0 | 1 | 2 | 3 | 4;

export interface MoodDef {
  level: MoodLevel;
  label: string;
  /** Tailwind token suffix: `mood-good`, `mood-good-soft`. */
  token: "rough" | "low" | "soso" | "good" | "great";
  /** What the entry page asks. A hard day shouldn't be asked what was great about it. */
  question: string;
}

export const MOODS: MoodDef[] = [
  { level: 0, label: "Rough", token: "rough", question: "Did anything help, even a little?" },
  { level: 1, label: "Low", token: "low", question: "What was one small kind thing?" },
  { level: 2, label: "So-so", token: "soso", question: "What made it a bit lighter?" },
  { level: 3, label: "Good", token: "good", question: "What made it good?" },
  { level: 4, label: "Great", token: "great", question: "What do you want to remember?" },
];
export const NO_MOOD_QUESTION = "What are you grateful for?";

export function moodByLevel(level: number | null | undefined): MoodDef | null {
  return level == null ? null : (MOODS[level] ?? null);
}

export function moodColor(level: number | null | undefined): string {
  const mood = moodByLevel(level);
  return mood ? `var(--mood-${mood.token})` : "var(--muted)";
}

/** A tint of the mood, for cards with text on them. */
export function moodSoftColor(level: number | null | undefined): string {
  const mood = moodByLevel(level);
  return mood ? `var(--mood-${mood.token}-soft)` : "var(--muted)";
}

export interface SpecialDef {
  key: string;
  label: string;
  icon: LucideIcon;
}

export const SPECIALS: SpecialDef[] = [
  { key: "friends", label: "Friends", icon: Users },
  { key: "work", label: "Work", icon: Briefcase },
  { key: "nature", label: "Nature", icon: Leaf },
  { key: "music", label: "Music", icon: Music },
  { key: "food", label: "Food", icon: Utensils },
  { key: "sport", label: "Sport", icon: Bike },
  { key: "energy", label: "Energy", icon: Zap },
  { key: "night", label: "Night", icon: Moon },
  { key: "weather", label: "Weather", icon: Cloud },
  { key: "game", label: "Games", icon: Gamepad2 },
];

export function specialByKey(key: string): SpecialDef | undefined {
  return SPECIALS.find((s) => s.key === key);
}

export interface JournalEntry {
  id: string;
  mood: number | null;
  specials: string[];
  gratitude: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
  /** When its photo was added, or null without one. Also the photo's version in its URL. */
  photo_at: string | null;
}

export const photoUrl = (entry: Pick<JournalEntry, "id" | "photo_at">) =>
  entry.photo_at
    ? `/api/photo/${entry.id}?v=${encodeURIComponent(new Date(entry.photo_at).getTime())}`
    : null;

/**
 * The entry editor used to start every text with "I am grateful for". Entries keep what was
 * written; lists show the part that says something.
 */
export function gratitudeText(entry: Pick<JournalEntry, "gratitude">): string {
  const text = entry.gratitude?.trim() ?? "";
  const rest = text.replace(/^i am grateful for\s*/i, "");
  return rest ? rest[0].toUpperCase() + rest.slice(1) : "";
}

/** The line that stands for an entry in a list: what it's about, or how it felt. */
export function entryTitle(entry: JournalEntry): string {
  return (
    gratitudeText(entry) ||
    entry.note?.trim() ||
    (entry.mood != null ? `A ${MOODS[entry.mood].label.toLowerCase()} day` : "A moment")
  );
}

export function isEmptyEntry(e: JournalEntry): boolean {
  return (
    e.mood == null &&
    e.specials.length === 0 &&
    !e.gratitude?.trim() &&
    !e.note?.trim() &&
    !e.photo_at
  );
}
