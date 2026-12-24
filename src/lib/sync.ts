/**
 * Saves entries as they're written. Every change goes to this device first and to the server a
 * moment later, so closing the page, losing the connection or a failed save never loses words:
 * what hasn't reached the server stays here and is sent again until it does.
 */
import { useMemo, useSyncExternalStore } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { deleteEntry, listEntries, saveEntry } from "@/lib/entries.functions";
import type { JournalEntry } from "@/lib/journal";

export type SaveState = "saved" | "saving" | "waiting";

const WAIT_MS = 700;
const RETRY_MS = 15_000;

let userId: string | null = null;
let queryClient: QueryClient | null = null;
let drafts: Record<string, JournalEntry> = {};
let failed = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
const listeners = new Set<() => void>();

const storageKey = () => `grateful:drafts:${userId}`;

function setDrafts(next: Record<string, JournalEntry>) {
  drafts = next;
  try {
    if (Object.keys(drafts).length) localStorage.setItem(storageKey(), JSON.stringify(drafts));
    else localStorage.removeItem(storageKey());
  } catch {
    // Storage is full or blocked: the draft still lives in memory and still gets sent.
  }
  emit();
}

function emit() {
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Call once the person is known. Picks up whatever an earlier visit couldn't send. */
export function startSync(user: string, client: QueryClient) {
  queryClient = client;
  if (userId === user) return;
  userId = user;
  failed = false;
  try {
    drafts = JSON.parse(localStorage.getItem(storageKey()) ?? "{}");
  } catch {
    drafts = {};
  }
  emit();
  void flush();
}

/** Forgets who is signed in. Their unsent entries stay on this device for their next visit. */
export function stopSync() {
  clearTimeout(timer);
  userId = null;
  drafts = {};
  emit();
}

/** Drops everything unsent, once the journal or the account is deleted. */
export function clearDrafts() {
  clearTimeout(timer);
  setDrafts({});
}

export const hasUnsent = () => Object.keys(drafts).length > 0;

function schedule(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), ms);
}

export function putDraft(entry: JournalEntry) {
  setDrafts({ ...drafts, [entry.id]: entry });
  schedule(WAIT_MS);
}

const byDate = (a: JournalEntry, b: JournalEntry) => b.created_at.localeCompare(a.created_at);

function updateCache(update: (entries: JournalEntry[]) => JournalEntry[]) {
  queryClient?.setQueryData<JournalEntry[]>(["entries"], (old) => update(old ?? []).sort(byDate));
}

/** Sends everything waiting. Resolves once each draft was tried. */
export function flush(): Promise<void> {
  clearTimeout(timer);
  running ??= send().finally(() => {
    running = null;
    // Written while the last round was on its way.
    if (Object.keys(drafts).length) schedule(failed ? RETRY_MS : WAIT_MS);
  });
  return running;
}

async function send() {
  const user = userId;
  let ok = true;
  for (const entry of Object.values(drafts)) {
    const { id, mood, specials, gratitude, note, created_at } = entry;
    try {
      const { updated_at } = await saveEntry({
        data: { id, mood, specials, gratitude, note, created_at },
      });
      if (userId !== user) return;
      updateCache((entries) => [
        {
          ...entry,
          updated_at,
          photo_at: entries.find((e) => e.id === id)?.photo_at ?? entry.photo_at,
        },
        ...entries.filter((e) => e.id !== id),
      ]);
      // Keep it if it changed again in the meantime.
      if (drafts[id] === entry) {
        const { [id]: _, ...rest } = drafts;
        setDrafts(rest);
      }
    } catch (error) {
      console.error(error);
      ok = false;
    }
  }
  if (userId !== user) return;
  failed = !ok;
  emit();
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && Object.keys(drafts).length) void flush();
  });
}

/** Resolves once the entry is on the server, or rejects if it couldn't get there. */
export async function ensureSaved(id: string) {
  // The first round may have started before the latest change.
  for (let i = 0; i < 3 && drafts[id]; i++) await flush();
  if (drafts[id]) throw new Error("Not saved yet");
}

export async function removeEntry(id: string) {
  const { [id]: _, ...rest } = drafts;
  setDrafts(rest);
  updateCache((entries) => entries.filter((e) => e.id !== id));
  // A save already on its way would bring it back into the list.
  if (running) await running;
  updateCache((entries) => entries.filter((e) => e.id !== id));
  await deleteEntry({ data: { id } });
}

/** Saving an entry again is all it takes to undo its delete. */
export function undoRemove(entry: JournalEntry) {
  putDraft(entry);
  void flush();
}

export function setPhoto(id: string, photo_at: string | null) {
  updateCache((entries) => entries.map((e) => (e.id === id ? { ...e, photo_at } : e)));
}

const NONE: Record<string, JournalEntry> = {};

export function useSaveState(id: string): SaveState {
  return useSyncExternalStore(
    subscribe,
    () => (!drafts[id] ? "saved" : failed ? "waiting" : "saving"),
    () => "saved",
  );
}

/** The whole journal, newest first, including what hasn't reached the server yet. */
export function useEntries() {
  const query = useQuery({ queryKey: ["entries"], queryFn: () => listEntries() });
  const unsent = useSyncExternalStore(
    subscribe,
    () => drafts,
    () => NONE,
  );
  const entries = useMemo(() => {
    const saved = query.data ?? [];
    const ids = Object.keys(unsent);
    if (ids.length === 0) return saved;
    return [
      ...ids.map((id) => ({
        ...unsent[id],
        photo_at: saved.find((e) => e.id === id)?.photo_at ?? unsent[id].photo_at,
      })),
      ...saved.filter((e) => !unsent[e.id]),
    ].sort(byDate);
  }, [query.data, unsent]);
  return { entries, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
