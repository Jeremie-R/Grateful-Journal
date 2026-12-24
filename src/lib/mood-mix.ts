/**
 * Blends a set of moods into one coloured area.
 *
 * Two things keep it from going muddy. Moods sit in colour-wheel order around the edge, so
 * neighbours mix cleanly (yellow never lands next to blue). And where opposite hues do meet, the
 * blend gets lighter instead of greyer. Android draws the same thing in MoodMix.java.
 */
import { MOOD_COLORS } from "@/lib/art";

/** Where each mood sits: Rough, Low, So-so, Good, Great. */
const SPOTS = [
  [0.1, 0.16],
  [0.62, 0.02],
  [1, 0.42],
  [0.14, 0.92],
  [0.8, 1],
];

const toLinear = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const toSrgb = (v: number) =>
  255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

function hexToOklab(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = toLinear(n >> 16);
  const g = toLinear((n >> 8) & 255);
  const b = toLinear(n & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const LABS = MOOD_COLORS.map(hexToOklab);

/** Fills `out` (RGBA, w × h) with the blend of `counts`, one count per mood level. */
export function paintMoodMix(
  out: Uint8ClampedArray,
  w: number,
  h: number,
  counts: number[],
  aspect = w / h,
) {
  const total = counts.reduce((a, b) => a + b, 0);
  const top = counts.lastIndexOf(Math.max(...counts));
  const points = counts.flatMap((count, i) => {
    if (!count) return [];
    const share = count / total;
    // The biggest mood moves towards the middle.
    const pull = i === top ? 0.42 : 0.16 * Math.min(1, share * 4);
    const [L, a, b] = LABS[i];
    return [
      {
        x: SPOTS[i][0] + (0.5 - SPOTS[i][0]) * pull,
        y: SPOTS[i][1] + (0.5 - SPOTS[i][1]) * pull,
        weight: Math.pow(share, 0.9) + 0.03,
        L,
        a,
        b,
        chroma: Math.hypot(a, b),
      },
    ];
  });
  const stretch = Math.min(1.5, Math.max(0.75, Math.sqrt(aspect)));

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = i / w;
      const y = j / h;
      // A slow ripple, so the edges between colours aren't straight.
      const u = x + 0.055 * Math.sin(y * 5.1 + 1.3) + 0.03 * Math.sin(y * 11 + x * 4);
      const v = y + 0.07 * Math.sin(x * 4.3 + 0.6) + 0.03 * Math.sin(x * 9.7 + 2);
      let sum = 0;
      let L = 0;
      let a = 0;
      let b = 0;
      let chroma = 0;
      for (const p of points) {
        const dx = (u - p.x) * stretch;
        const dy = v - p.y;
        const k = p.weight / Math.pow(dx * dx + dy * dy + 0.07, 1.55);
        sum += k;
        L += k * p.L;
        a += k * p.a;
        b += k * p.b;
        chroma += k * p.chroma;
      }
      L /= sum;
      a /= sum;
      b /= sum;
      const faded = 1 - Math.min(1, Math.hypot(a, b) / (chroma / sum));
      const boost = 1 + Math.min(0.55, faded * 0.9);
      L += faded * 0.13;
      a *= boost;
      b *= boost;

      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
      const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
      const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const o = (j * w + i) * 4;
      out[o] = toSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
      out[o + 1] = toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
      out[o + 2] = toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
      out[o + 3] = 255;
    }
  }
}
