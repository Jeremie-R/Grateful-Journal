import { Link } from "@tanstack/react-router";
import { Mood } from "@/components/Mood";
import {
  MOODS,
  entryTitle,
  gratitudeText,
  moodSoftColor,
  photoUrl,
  specialByKey,
  type JournalEntry,
} from "@/lib/journal";

/** An entry in a list: its day, what it was about, its photo, and its mood peeking in. */
export function EntryCard({ entry, when }: { entry: JournalEntry; when: string }) {
  const photo = photoUrl(entry);
  const note = gratitudeText(entry) ? entry.note?.trim() : null;
  const specials = entry.specials.flatMap((key) => specialByKey(key) ?? []);
  return (
    <Link
      to="/entry/$id"
      params={{ id: entry.id }}
      className="relative block min-h-[6.25rem] overflow-hidden rounded-3xl transition-transform active:scale-[0.985]"
      style={{ backgroundColor: moodSoftColor(entry.mood) }}
    >
      {photo && (
        <img src={photo} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
      )}
      <div className={`py-3.5 pl-[1.125rem] ${entry.mood != null ? "pr-24" : "pr-[1.125rem]"}`}>
        <p className="flex items-center gap-2 text-sm font-medium">
          {when}
          {specials.map(({ key, label, icon: Icon }) => (
            <Icon key={key} className="h-4 w-4" aria-label={label} />
          ))}
        </p>
        <p className="mt-1 line-clamp-4 text-[1.0625rem] leading-6 font-semibold text-pretty">
          {entryTitle(entry)}
        </p>
        {note && <p className="mt-1 line-clamp-2 text-[0.9375rem] leading-snug">{note}</p>}
      </div>
      {entry.mood != null && (
        <>
          <span className="sr-only">{MOODS[entry.mood].label}</span>
          <Mood level={entry.mood} full size={84} className="absolute right-3 -bottom-5" />
        </>
      )}
    </Link>
  );
}
