import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { checkClaudeKey, claudeKey, setClaudeKey } from "@/lib/claude";
import { useInstallKind } from "@/lib/install";
import type { JournalEntry } from "@/lib/journal";
import { deviceWriter, findWriter, writeLetter, type Writer } from "@/lib/letter";

const button =
  "inline-grid h-12 place-items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground disabled:opacity-70";

/** Who `find` comes up with, or undefined until that's known. */
function useWriter(find: () => Promise<Writer | null>) {
  const [writer, setWriter] = useState<Writer | null>();
  const look = useCallback(() => void find().then(setWriter), [find]);
  useEffect(() => {
    look();
    // The Android app connects a moment after the page has loaded.
    window.addEventListener("androidport", look);
    return () => window.removeEventListener("androidport", look);
  }, [look]);
  return [writer, look] as const;
}

const OFFER = {
  claude:
    "Claude reads your latest entries and writes back what it noticed. They’re only sent when you ask.",
  phone:
    "The AI on your phone reads your latest entries and writes back what it noticed. Nothing leaves the phone.",
  browser:
    "The AI in your browser reads your latest entries and writes back what it noticed. Nothing leaves this computer.",
};

export function Letter({ entries }: { entries: JournalEntry[] }) {
  const [writer, look] = useWriter(findWriter);
  const [progress, setProgress] = useState<number | null>(null);
  const [letter, setLetter] = useState<string | null>(null);
  const isAndroid = useInstallKind() === "android";
  const write = useMutation({
    mutationFn: (by: Writer) => writeLetter(by, entries, setProgress),
    onSuccess: (text) => {
      if (text) setLetter(text);
    },
    onSettled: () => {
      setProgress(null);
      look();
    },
  });
  if (writer === undefined) return null;

  return (
    <section className="mt-9 rounded-[2rem] bg-mood-low-soft p-5" aria-busy={write.isPending}>
      <h2 className="text-2xl">A letter about your days</h2>
      {letter ? (
        <p className="mt-3 text-[1.0625rem] leading-7 whitespace-pre-line">{letter}</p>
      ) : (
        <p className="mt-2 leading-6">
          {writer
            ? OFFER[writer.by]
            : isAndroid
              ? "On recent phones, the Android app can write you one. With your own Anthropic key, Claude can do it here."
              : "There’s no AI on this device that Grateful can use. With your own Anthropic key, Claude can write you one."}
          {writer?.download && " It has to download first, just once."}
        </p>
      )}
      {write.isError && (
        <p role="alert" className="mt-3 font-medium text-destructive">
          {write.error.message}
        </p>
      )}
      {writer ? (
        <button
          onClick={() => write.mutate(writer)}
          disabled={write.isPending}
          className={`${button} mt-4`}
        >
          {write.isPending
            ? progress != null && progress < 1
              ? `Downloading, ${Math.round(progress * 100)}%`
              : "Reading"
            : letter
              ? "Write another"
              : writer.download
                ? "Download and write"
                : "Write to me"}
        </button>
      ) : (
        <Link to="/settings" hash="letter" className={`${button} mt-4`}>
          Add a key
        </Link>
      )}
    </section>
  );
}

/** Who writes the letter, and the optional Anthropic key. */
export function LetterSettings() {
  const [device] = useWriter(deviceWriter);
  const [key, setKey] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  useEffect(() => setKey(claudeKey()), []);
  const add = useMutation({
    mutationFn: async () => {
      const next = draft.trim();
      await checkClaudeKey(next);
      setClaudeKey(next);
      setKey(next);
      setDraft("");
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) add.mutate();
  }

  return (
    <section id="letter" className="mt-7 scroll-mt-6 px-1">
      <h2 className="mb-1 text-xl">Your letter</h2>
      <p className="leading-6">
        {key
          ? "Claude writes the letter in Patterns, with your key."
          : device
            ? `The AI ${device.by === "phone" ? "on your phone" : "in your browser"} writes the letter in Patterns. If you’d rather have Claude do it, add an Anthropic key.`
            : "Claude can write the letter in Patterns, if you add an Anthropic key."}
      </p>
      {key ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="font-semibold">Key ending in {key.slice(-4)}</span>
          <button
            onClick={() => {
              setClaudeKey(null);
              setKey(null);
            }}
            className="h-12 rounded-full bg-secondary px-5 text-base font-semibold"
          >
            Remove
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Anthropic key"
            placeholder="sk-ant-…"
            autoComplete="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 rounded-full border-2 bg-card px-4 text-base"
          />
          <button type="submit" disabled={add.isPending || !draft.trim()} className={button}>
            {add.isPending ? "Checking" : "Add"}
          </button>
        </form>
      )}
      {add.isError && (
        <p role="alert" className="mt-2 font-medium text-destructive">
          {add.error.message}
        </p>
      )}
      <p className="mt-3 text-sm leading-5 text-muted-foreground">
        Make a key in the{" "}
        <a
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline"
        >
          Claude Console
        </a>
        . It uses Haiku, the smallest Claude, for well under a cent a letter. The key stays on this
        device until you sign out, and your entries go straight to Anthropic when you ask for a
        letter.
      </p>
    </section>
  );
}
