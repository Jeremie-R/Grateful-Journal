import { useEffect, useRef } from "react";
import { paintMoodMix } from "@/lib/mood-mix";
import { cn } from "@/lib/utils";

/** A coloured area blended from how often each mood came up. Fills its parent. */
export function MoodMix({
  counts,
  aspect = 1.6,
  className,
}: {
  counts: number[];
  /** Width over height of the area it fills. */
  aspect?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = counts.join(",");
  // Small on purpose: it's all soft gradients, so the browser's scaling does the smoothing.
  const height = 90;
  const width = Math.round(height * aspect);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    const levels = key.split(",").map(Number);
    if (!ctx || levels.every((n) => n === 0)) return;
    const image = ctx.createImageData(width, height);
    paintMoodMix(image.data, width, height, levels, aspect);
    ctx.putImageData(image, 0, 0);
  }, [key, width, aspect]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden
      className={cn("absolute inset-0 h-full w-full", className)}
    />
  );
}
