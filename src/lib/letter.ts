/**
 * The letter about your days, in Patterns. It's written by, in this order:
 * 1. Claude, when there's an Anthropic key in Settings (claude.ts);
 * 2. Gemini Nano on the device: through the Android app (android.ts), or built into Chrome on a
 *    computer (the Prompt API). Nothing leaves the device then;
 * 3. nobody: Patterns says what would make it possible.
 */
import { androidWriterStatus, writeOnAndroid } from "@/lib/android";
import { askClaude, claudeKey } from "@/lib/claude";
import { dayKey } from "@/lib/dates";
import { gratitudeText, MOODS, specialByKey, type JournalEntry } from "@/lib/journal";

export interface Writer {
  by: "claude" | "phone" | "browser";
  /** The model isn't on the device yet: the first letter downloads it. */
  download: boolean;
}

// Chrome's Prompt API, which TypeScript doesn't know yet.
interface ChromeModel {
  availability(
    options: object,
  ): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create(options: object): Promise<{ prompt(text: string): Promise<string>; destroy(): void }>;
}
const chromeModel = () => (globalThis as { LanguageModel?: ChromeModel }).LanguageModel;
const LANGUAGES = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

/** The model on this device, whether or not there's a key. */
export async function deviceWriter(): Promise<Writer | null> {
  const phone = await androidWriterStatus();
  if (phone !== "none") return { by: "phone", download: phone === "download" };
  const browser = await chromeModel()
    ?.availability(LANGUAGES)
    .catch(() => "unavailable" as const);
  if (!browser || browser === "unavailable") return null;
  return { by: "browser", download: browser !== "available" };
}

export async function findWriter(): Promise<Writer | null> {
  return claudeKey() ? { by: "claude", download: false } : deviceWriter();
}

// Plain rules and no sample sentences: a small model copies whatever it's shown.
const INSTRUCTIONS = `Below is someone's gratitude journal, newest day first. Write them a short letter about it, like a kind friend who has read it.
- Write to them as "you", in 4 to 6 plain sentences. No greeting, signature, title, list or emoji.
- Say what keeps coming back in what they are grateful for, and what their better days have in common. Mention the people, places and small things they wrote about.
- If there were hard days, acknowledge them gently. Don't explain them and don't give advice.
- Only mention what is in the journal.`;

/** Gemini Nano takes about 4,000 tokens, letter included; Claude takes far more than a journal. */
const ROOM = { claude: 60_000, phone: 7_000, browser: 7_000 };
const MAX_ENTRIES = 120;

export function journalText(entries: JournalEntry[], room: number): string {
  const lines: string[] = [];
  let length = 0;
  for (const e of entries.slice(0, MAX_ENTRIES)) {
    const line = [
      dayKey(e.created_at),
      e.mood != null && `felt ${MOODS[e.mood].label.toLowerCase()}`,
      e.specials.length > 0 &&
        `about ${e.specials.map((key) => specialByKey(key)?.label.toLowerCase() ?? key).join(", ")}`,
      gratitudeText(e) && `grateful for: ${gratitudeText(e)}`,
      e.note?.trim() && `note: ${e.note.trim()}`,
    ]
      .filter(Boolean)
      .join("; ")
      .replace(/\s+/g, " ")
      // One very long day shouldn't push out all the others.
      .slice(0, room / 8);
    length += line.length + 1;
    if (length > room) break;
    lines.push(line);
  }
  return `<journal>\n${lines.join("\n")}\n</journal>`;
}

/** Null if the person stopped it. Call from a tap: Chrome only downloads its model after one. */
export async function writeLetter(
  writer: Writer,
  entries: JournalEntry[],
  onProgress: (share: number) => void,
): Promise<string | null> {
  const journal = journalText(entries, ROOM[writer.by]);
  let letter: string | null;
  if (writer.by === "claude") {
    letter = await askClaude(
      claudeKey()!,
      `${INSTRUCTIONS}\n- Write in the language the journal is mostly written in.`,
      journal,
    );
  } else if (writer.by === "phone") {
    letter = await writeOnAndroid(`${INSTRUCTIONS}\n\n${journal}`, onProgress);
  } else {
    const session = await chromeModel()!.create({
      ...LANGUAGES,
      initialPrompts: [{ role: "system", content: INSTRUCTIONS }],
      monitor: (m: EventTarget) =>
        m.addEventListener("downloadprogress", (e) =>
          onProgress((e as Event & { loaded: number }).loaded),
        ),
    });
    try {
      letter = await session.prompt(journal);
    } finally {
      session.destroy();
    }
  }
  return letter && letter.replace(/\*\*/g, "").trim();
}
