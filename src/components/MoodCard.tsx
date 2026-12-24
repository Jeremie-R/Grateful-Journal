import type { ReactNode } from "react";
import { Mood } from "@/components/Mood";
import { MoodMix } from "@/components/MoodMix";
import { describeMix } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/** The mood mix with its characters standing in it, each as tall as its share. */
export function MoodCard({
  counts,
  title,
  className,
  children,
}: {
  counts: number[];
  title: string;
  className?: string;
  children?: ReactNode;
}) {
  const max = Math.max(...counts, 1);
  const empty = counts.every((n) => n === 0);
  return (
    <div className={cn("relative h-56 overflow-hidden rounded-[2rem] bg-muted", className)}>
      {!empty && <MoodMix counts={counts} />}
      <div className="relative px-5 pt-4">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 max-w-[17rem] font-display text-2xl leading-7 text-balance">
          {describeMix(counts)}
        </p>
        {children}
      </div>
      <div className="absolute inset-x-3 -bottom-3.5 flex items-end justify-around">
        {counts.map((n, level) =>
          n > 0 || empty ? (
            <Mood
              key={level}
              level={level}
              full
              body="#ffffff"
              size={empty ? 60 : 50 + (n / max) * 48}
              className="-mx-1"
            />
          ) : null,
        )}
      </div>
    </div>
  );
}
