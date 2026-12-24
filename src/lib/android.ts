// Talks to the Android app (a Trusted Web Activity) over Chrome's postMessage channel: to keep its
// home-screen widgets up to date, and to have Gemini Nano write the letter in Patterns, which a page
// in Chrome for Android can't do itself. The other end is TwaConnection.java, in android/.
//
// Chrome hands the page a MessagePort as soon as it has loaded, and only once. A script in the page
// itself catches it, since this file may load later, such as after signing in. Anywhere else (a
// browser tab, a site added to the home screen) nothing ever arrives, so none of this does anything.
import { MIX_DAYS, recentEntries } from "@/lib/analytics";
import { dayKey } from "@/lib/dates";
import type { JournalEntry } from "@/lib/journal";

declare global {
  interface Window {
    androidPort?: MessagePort;
  }
}

/** Goes inline in every page (src/routes/__root.tsx). */
export const CATCH_ANDROID_PORT = `addEventListener("message",function(e){if(e.origin.indexOf("android-app://")===0&&e.ports[0]){window.androidPort=e.ports[0];dispatchEvent(new Event("androidport"))}})`;

/** The latest moods, kept so they can be sent as soon as the app connects. */
let moodsMessage: string | null = null;

type AppMessage =
  | { type: "letter-status"; status: "ready" | "download" | "none" }
  | { type: "letter-progress"; share: number }
  | { type: "letter"; text?: string; stopped?: boolean };
const listeners = new Set<(message: AppMessage) => void>();

function connect() {
  if (!window.androidPort) return;
  window.androidPort.onmessage = (event) => {
    const message = JSON.parse(event.data) as AppMessage;
    listeners.forEach((listener) => listener(message));
  };
  if (moodsMessage) window.androidPort.postMessage(moodsMessage);
}

if (typeof window !== "undefined") {
  window.addEventListener("androidport", connect);
  connect();
}

/**
 * Sends the moods behind the mood card, each with its day, so the widgets can drop days on their
 * own as time passes. Only moods and dates leave the page, never what was written.
 */
export function syncWidgets(entries: JournalEntry[]) {
  const moods = recentEntries(entries, MIX_DAYS)
    .filter((e) => e.mood != null)
    .map((e) => [dayKey(e.created_at), e.mood]);
  const message = JSON.stringify({ type: "moods", moods });
  if (message === moodsMessage) return;
  moodsMessage = message;
  window.androidPort?.postMessage(message);
}

/**
 * Sends the app a message and waits for its answer. Every message from the app goes to `read`, which
 * returns true once it has what it wanted. Fails after `quietMs` without hearing anything.
 */
function ask(message: object, quietMs: number, read: (message: AppMessage) => boolean) {
  return new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const stop = () => {
      clearTimeout(timer);
      listeners.delete(listener);
    };
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        stop();
        reject(new Error("The app didn’t answer."));
      }, quietMs);
    };
    const listener = (answer: AppMessage) => {
      wait();
      if (!read(answer)) return;
      stop();
      resolve();
    };
    listeners.add(listener);
    wait();
    window.androidPort!.postMessage(JSON.stringify(message));
  });
}

/** Whether the app around this page can have Gemini Nano write. "none" outside the app. */
export async function androidWriterStatus() {
  let status: "ready" | "download" | "none" = "none";
  if (window.androidPort)
    // Version 1.0 of the app doesn't know the question, so it never answers.
    await ask({ type: "letter-status" }, 4000, (m) => {
      if (m.type !== "letter-status") return false;
      status = m.status;
      return true;
    }).catch(() => {});
  return status;
}

/** Has Gemini Nano write. Null if the person stopped it. Call from a tap: it opens a link. */
export async function writeOnAndroid(prompt: string, onProgress: (share: number) => void) {
  let answer: { text?: string; stopped?: boolean } = {};
  const written = ask({ type: "letter", prompt }, 90_000, (m) => {
    if (m.type === "letter-progress") onProgress(m.share);
    if (m.type !== "letter") return false;
    answer = m;
    return true;
  });
  // The model only answers the app on screen: this opens LetterActivity, see-through, over the page.
  window.location.href =
    "intent://letter#Intent;scheme=grateful;package=com.roberrini.grateful;end";
  await written;
  if (answer.stopped) return null;
  if (!answer.text) throw new Error("Gemini Nano couldn’t write one just now. Try again in a bit.");
  return answer.text;
}
