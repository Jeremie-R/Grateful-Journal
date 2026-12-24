import {
  FULL_BOX,
  HEAD_BOX,
  INK,
  MOOD_COLORS,
  character,
  head,
  type Paint,
  type Shape,
} from "@/lib/art";
import { MOODS } from "@/lib/journal";
import { cn } from "@/lib/utils";

interface MoodProps {
  level: number;
  size: number;
  /** With arms and legs. */
  full?: boolean;
  /** Body colour, if not the mood's own. */
  body?: string;
  /** Leave out when a visible label names the mood. */
  label?: boolean;
  className?: string;
}

/** One of the five mood characters. */
export function Mood({ level, size, full, body, label, className }: MoodProps) {
  const paints: Record<Paint, string> = {
    body: body ?? MOOD_COLORS[level],
    ink: INK,
    white: "#ffffff",
    tongue: MOOD_COLORS[0],
  };
  const box = full ? FULL_BOX : HEAD_BOX;
  return (
    <svg
      width={size}
      height={size}
      viewBox={box.join(" ")}
      className={cn("shrink-0 overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label ? MOODS[level].label : undefined}
      aria-hidden={label ? undefined : true}
    >
      {(full ? character(level) : head(level)).map((s: Shape, i) => (
        <path
          key={i}
          d={s.d}
          fill={s.fill ? paints[s.fill] : "none"}
          stroke={s.stroke ? paints[s.stroke] : undefined}
          strokeWidth={s.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
