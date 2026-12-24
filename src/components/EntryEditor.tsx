import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Camera, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Mood } from "@/components/Mood";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { specialsByUse } from "@/lib/analytics";
import { MOOD_COLORS } from "@/lib/art";
import { daysAgo } from "@/lib/dates";
import { deletePhoto, savePhoto } from "@/lib/entries.functions";
import {
  MOODS,
  NO_MOOD_QUESTION,
  isEmptyEntry,
  moodByLevel,
  moodColor,
  photoUrl,
  type JournalEntry,
} from "@/lib/journal";
import { shrinkPhoto } from "@/lib/photo";
import {
  ensureSaved,
  flush,
  putDraft,
  removeEntry,
  setPhoto,
  undoRemove,
  useEntries,
  useSaveState,
} from "@/lib/sync";

const SAVE_LABEL = {
  saved: "Saved",
  saving: "Saving",
  waiting: "Kept on this device. Will save when you’re back online",
};

/**
 * Writes an entry. There's no save button to forget: every change is kept as it happens
 * (src/lib/sync.ts), and leaving is always safe.
 */
export function EntryEditor({ initial, isNew }: { initial: JournalEntry; isNew?: boolean }) {
  const router = useRouter();
  const { entries } = useEntries();
  const [entry, setEntry] = useState(initial);
  const [touched, setTouched] = useState(!isNew);
  const [dateOpen, setDateOpen] = useState(false);
  const state = useSaveState(entry.id);
  const latest = useRef(entry);
  const gone = useRef(false);

  // Fixed for this visit, so the buttons don't move while they're being tapped.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const specials = useMemo(() => specialsByUse(entries), []);

  function change(patch: Partial<JournalEntry>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setEntry(next);
    setTouched(true);
    putDraft(next);
  }

  // Opened from a mood, here or on a widget: that tap already is an entry.
  useEffect(() => {
    if (isNew && latest.current.mood != null) change({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leaving with everything cleared out means there's no entry to keep.
  useEffect(() => {
    gone.current = false;
    return () => {
      const last = latest.current;
      if (gone.current) return;
      if (isEmptyEntry(last)) void removeEntry(last.id).catch(() => {});
      else void flush();
    };
  }, []);

  // The phone's status bar takes the colour of the header under it.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    if (entry.mood != null) meta.content = MOOD_COLORS[entry.mood];
    return () => {
      meta.content = "#ffffff";
    };
  }, [entry.mood]);

  function leave() {
    if (window.history.length > 1) router.history.back();
    else void router.navigate({ to: "/", replace: true });
  }

  async function remove() {
    const removed = latest.current;
    gone.current = true;
    leave();
    try {
      await removeEntry(removed.id);
      toast("Entry deleted", {
        duration: 8000,
        action: { label: "Undo", onClick: () => undoRemove(removed) },
      });
    } catch {
      void router.options.context.queryClient.invalidateQueries({ queryKey: ["entries"] });
      toast("Couldn’t delete it. Check your connection.");
    }
  }

  function pickDate(day: Date | undefined) {
    if (!day) return;
    const date = new Date(entry.created_at);
    date.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
    change({ created_at: date.toISOString() });
    setDateOpen(false);
  }

  const mood = moodByLevel(entry.mood);
  const date = new Date(entry.created_at);

  return (
    <main className="min-h-dvh pb-16">
      <div
        className="relative pt-[max(env(safe-area-inset-top),1rem)] transition-colors duration-300"
        style={{ backgroundColor: moodColor(entry.mood) }}
      >
        <div className="mx-auto max-w-md px-4">
          <div className="flex items-center justify-between">
            <button
              onClick={leave}
              aria-label="Back"
              className="grid h-12 w-12 place-items-center rounded-full bg-card"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger className="flex h-12 items-center gap-2 rounded-full bg-card px-5 text-[0.9375rem] font-semibold">
                <CalendarDays className="h-[1.125rem] w-[1.125rem]" aria-hidden />
                <span className="sr-only">Change the date: </span>
                {daysAgo(date) === 0
                  ? "Today"
                  : date.toLocaleDateString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "long",
                    })}
              </PopoverTrigger>
              <PopoverContent className="w-auto rounded-3xl p-2" align="center">
                <Calendar
                  mode="single"
                  weekStartsOn={1}
                  selected={date}
                  onSelect={pickDate}
                  disabled={{ after: new Date() }}
                  defaultMonth={date}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
            {touched ? (
              <button
                onClick={() => void remove()}
                aria-label="Delete this entry"
                className="grid h-12 w-12 place-items-center rounded-full bg-card"
              >
                <Trash2 className="h-5 w-5" aria-hidden />
              </button>
            ) : (
              <span className="w-12" />
            )}
          </div>

          <div className="mt-4 flex h-[13.5rem] flex-col items-center justify-end">
            {mood ? (
              <>
                <Mood
                  key={mood.level}
                  level={mood.level}
                  full
                  size={156}
                  body={`var(--mood-${mood.token}-soft)`}
                  className="motion-safe:animate-hop"
                />
                <h1 className="mt-1 text-[2.5rem] leading-12">{mood.label}</h1>
              </>
            ) : (
              <h1 className="pb-10 text-[2.125rem] leading-10">How are you?</h1>
            )}
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {MOODS.map((m) => (
              <button
                key={m.level}
                onClick={() => change({ mood: entry.mood === m.level ? null : m.level })}
                aria-label={m.label}
                aria-pressed={entry.mood === m.level}
                className="grid h-16 place-items-center rounded-[1.4rem] border-3 border-transparent bg-card transition-colors aria-pressed:border-foreground"
              >
                <Mood level={m.level} size={44} />
              </button>
            ))}
          </div>
        </div>
        <svg
          viewBox="0 0 390 56"
          preserveAspectRatio="none"
          className="block h-14 w-full"
          aria-hidden
        >
          <path d="M0 57C90 0 300 0 390 57Z" fill="var(--background)" />
        </svg>
      </div>

      <div className="mx-auto max-w-md px-5">
        <p className="h-6 text-center text-sm font-medium text-muted-foreground" role="status">
          {touched && !isEmptyEntry(entry) ? SAVE_LABEL[state] : ""}
        </p>

        <label htmlFor="gratitude" className="mt-1 block font-display text-[1.4375rem] leading-7">
          {mood?.question ?? NO_MOOD_QUESTION}
        </label>
        <textarea
          id="gratitude"
          value={entry.gratitude ?? ""}
          onChange={(e) => change({ gratitude: e.target.value || null })}
          className="mt-3 field-sizing-content min-h-24 w-full resize-none rounded-3xl border-2 border-foreground px-4 py-3.5 text-lg leading-7 outline-none focus-visible:ring-3 focus-visible:ring-mood-good"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {specials.map(({ key, label, icon: Icon }) => {
            const on = entry.specials.includes(key);
            return (
              <button
                key={key}
                aria-pressed={on}
                onClick={() =>
                  change({
                    specials: on
                      ? entry.specials.filter((s) => s !== key)
                      : [...entry.specials, key],
                  })
                }
                className="flex h-11 items-center gap-1.5 rounded-full bg-secondary pr-4 pl-3.5 text-[0.9375rem] font-semibold transition-colors aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        <Photo
          entry={entry}
          onChange={(photo_at) => {
            const next = { ...latest.current, photo_at };
            latest.current = next;
            setEntry(next);
          }}
          beforeUpload={() => change({})}
        />

        <label htmlFor="note" className="mt-7 block font-display text-xl">
          Anything else on your mind?
        </label>
        <textarea
          id="note"
          value={entry.note ?? ""}
          onChange={(e) => change({ note: e.target.value || null })}
          className="mt-3 field-sizing-content min-h-24 w-full resize-none rounded-3xl border-2 border-input px-4 py-3.5 text-[1.0625rem] leading-7 outline-none focus:border-foreground"
        />

        <button
          onClick={leave}
          className="mt-6 h-15 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground transition-transform active:scale-[0.98]"
        >
          Done
        </button>
      </div>
    </main>
  );
}

function Photo({
  entry,
  onChange,
  beforeUpload,
}: {
  entry: JournalEntry;
  onChange: (photo_at: string | null) => void;
  beforeUpload: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = preview ?? photoUrl(entry);

  async function upload(file: File) {
    setError(null);
    let jpeg: string;
    try {
      jpeg = await shrinkPhoto(file);
    } catch {
      setError("This photo can’t be opened here. Try a JPEG or PNG.");
      return;
    }
    setPreview(`data:image/jpeg;base64,${jpeg}`);
    try {
      // The photo hangs on its entry, so the entry has to be there first.
      beforeUpload();
      await ensureSaved(entry.id);
      const { photo_at } = await savePhoto({ data: { id: entry.id, jpeg } });
      setPhoto(entry.id, photo_at);
      onChange(photo_at);
    } catch {
      setError("The photo didn’t upload. Check your connection and add it again.");
    }
    setPreview(null);
  }

  async function remove() {
    setError(null);
    try {
      await deletePhoto({ data: { id: entry.id } });
      setPhoto(entry.id, null);
      onChange(null);
    } catch {
      setError("The photo couldn’t be removed. Check your connection.");
    }
  }

  return (
    <div className="mt-5">
      {url ? (
        <div className="relative overflow-hidden rounded-3xl">
          <img
            src={url}
            alt="Your photo for this entry"
            className={`max-h-96 w-full object-cover ${preview ? "opacity-60" : ""}`}
          />
          {preview ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-card px-4 py-2 text-sm font-semibold">
              Uploading
            </span>
          ) : (
            <button
              onClick={() => void remove()}
              aria-label="Remove the photo"
              className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-card"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
      ) : (
        <button
          onClick={() => input.current?.click()}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full border-2 border-foreground text-base font-semibold"
        >
          <Camera className="h-5 w-5" aria-hidden /> Add a photo
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[0.9375rem] font-medium text-destructive">
          {error}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
