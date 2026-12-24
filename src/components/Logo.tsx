import { useId } from "react";
import { LOGO_BOX, LOGO_LAYERS, LOGO_WINDOW } from "@/lib/art";

/** A window with the sun coming up. */
export function Logo({ width, className }: { width: number; className?: string }) {
  const id = useId();
  return (
    <svg
      width={width}
      height={width * 1.2}
      viewBox={LOGO_BOX.join(" ")}
      className={className}
      aria-hidden
    >
      <clipPath id={id}>
        <path d={LOGO_WINDOW} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {LOGO_LAYERS.map((layer) => (
          <path key={layer.color} d={layer.d} fill={layer.color} />
        ))}
      </g>
    </svg>
  );
}
