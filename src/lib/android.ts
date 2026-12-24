// Talks to the Android app (a Trusted Web Activity) over Chrome's postMessage channel, to keep
// its home-screen widgets up to date. The other end is MoodData.java, in android/.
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

if (typeof window !== "undefined") {
  window.addEventListener("androidport", () => {
    if (moodsMessage) window.androidPort?.postMessage(moodsMessage);
  });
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
