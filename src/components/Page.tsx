import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";

export function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-[max(env(safe-area-inset-top),1.5rem)] pb-32">
        {children}
      </main>
      <BottomNav />
    </>
  );
}

/** Shown in place of a page's content when the journal can't be fetched. */
export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="mt-10 rounded-3xl bg-mood-rough-soft p-5">
      <p className="font-semibold">Your journal didn’t load.</p>
      <p className="mt-1">Check your connection and try again. Nothing is lost.</p>
      <button
        onClick={retry}
        className="mt-4 h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
