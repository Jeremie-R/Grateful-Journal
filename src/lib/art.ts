/**
 * The drawings, as plain path data, so the website and the Android widgets share one source.
 * After changing anything here, run `bun scripts/art.ts` to redraw the icons and the Android copies.
 */

export const INK = "#1B2540";
/** Rough, Low, So-so, Good, Great. */
export const MOOD_COLORS = ["#F4688A", "#9B7DF0", "#58A6F5", "#FFBC38", "#45C48A"] as const;

export type Paint = "body" | "ink" | "white" | "tongue";
export interface Shape {
  d: string;
  fill?: Paint;
  stroke?: Paint;
  width?: number;
}

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const round = (n: number) => Math.round(n * 10) / 10;

const flower = [...Array(8)]
  .map((_, i) => {
    const a = (i * Math.PI) / 4;
    return circle(round(60 + 31 * Math.cos(a)), round(66 + 31 * Math.sin(a)), 18);
  })
  .concat(circle(60, 66, 36))
  .join("");

const star =
  "M" +
  [...Array(10)]
    .map((_, i) => {
      const r = i % 2 ? 26 : 44;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      return `${round(60 + r * Math.cos(a))} ${round(68 + r * Math.sin(a))}`;
    })
    .join("L") +
  "Z";

/** Silhouettes, in a 120 × 126 box. */
const BODIES: Shape[][] = [
  [
    {
      d: "M16 100C8 70 28 62 34 46C42 24 78 22 86 46C92 62 112 70 104 100C101 116 19 116 16 100Z",
      fill: "body",
    },
  ],
  [
    {
      d: "M66 14C72 42 101 54 101 82C101 104 83 114 60 114C37 114 19 104 19 82C19 54 52 46 66 14Z",
      fill: "body",
    },
  ],
  [
    {
      d: "M53 32H67A36 36 0 0 1 103 68V78A36 36 0 0 1 67 114H53A36 36 0 0 1 17 78V68A36 36 0 0 1 53 32Z",
      fill: "body",
    },
  ],
  [{ d: flower, fill: "body" }],
  [{ d: star, fill: "body", stroke: "body", width: 20 }],
];

const line = (d: string, width = 4.5): Shape => ({ d, stroke: "ink", width });

export const FACES: Shape[][] = [
  [
    line(
      "M38 70C41 74 47 74 50 70M70 70C73 74 79 74 82 70M37 58L47 53M83 58L73 53M49 90C55 83 65 83 71 90",
    ),
    { d: "M84 78C88 84 89 87 85 89C81 91 78 85 84 78Z", fill: "white" },
  ],
  [
    line("M37 79L50 75M70 75L83 79M52 94C57 89 63 89 68 94"),
    { d: "M41 80A4 4 0 0 0 49 78ZM71 78A4 4 0 0 0 79 80Z", fill: "ink" },
  ],
  [{ d: circle(44, 68, 4.5) + circle(76, 68, 4.5), fill: "ink" }, line("M50 86H70")],
  [{ d: circle(46, 62, 4.5) + circle(74, 62, 4.5), fill: "ink" }, line("M48 75C54 84 66 84 72 75")],
  [
    line("M41 64C43 58 50 58 52 64M68 64C70 58 77 58 79 64"),
    { d: "M47 73H73C73 93 47 93 47 73Z", fill: "ink" },
    { d: "M53 84C57 81 63 81 67 84C63 89 57 89 53 84Z", fill: "tongue" },
  ],
];

const LIMBS = [
  "M46 112V122H39M74 112V122H81M17 88C8 90 7 97 9 103M103 88C112 90 113 97 111 103",
  "M48 112V122H41M72 112V122H79M19 84C11 88 10 94 12 101M101 84C109 88 110 94 108 101",
  "M48 112V122H41M72 112V122H79M17 80C9 83 8 89 9 95M103 80C111 83 112 89 111 95",
  "M49 108V122H42M71 108V122H78M20 78C10 76 8 69 8 62M100 78C110 76 112 69 112 62",
  "M46 108L42 122H35M74 108L78 122H85",
];

/** A whole character: arms and legs, body, face. */
export const character = (level: number): Shape[] => [
  line(LIMBS[level]),
  ...BODIES[level],
  ...FACES[level],
];
/** Without arms and legs, for small sizes. */
export const head = (level: number): Shape[] => [...BODIES[level], ...FACES[level]];
export const FULL_BOX = [0, 0, 120, 126] as const;
export const HEAD_BOX = [5, 8, 110, 110] as const;

/** The logo: a window with the sun coming up. Drawn in a 100 × 120 box. */
export const LOGO_BOX = [0, 0, 100, 120] as const;
export const LOGO_WINDOW = "M0 50A50 50 0 0 1 100 50V106A14 14 0 0 1 86 120H14A14 14 0 0 1 0 106Z";
export const LOGO_LAYERS = [
  { d: "M0 0H100V120H0Z", color: "#7F5CC9" },
  { d: circle(50, 78, 62), color: "#EB5C7A" },
  { d: circle(50, 78, 45), color: "#FF8F4A" },
  { d: circle(50, 78, 28), color: "#FFE09A" },
  { d: "M0 92C26 68 60 74 100 90V120H0Z", color: "#17554B" },
];
/** One-colour version, for Android's themed icons. */
export const LOGO_MONO =
  "M0 50A50 50 0 0 1 100 50V106A14 14 0 0 1 86 120H14A14 14 0 0 1 0 106ZM12 84C34 66 62 68 88 78V50A38 38 0 0 0 12 50ZM50 32A20 20 0 0 1 69 58C55 56 43 57 32 61A20 20 0 0 1 50 32Z";

/** Home-screen widget outlines, in a 200 × 200 box. */
export const WIDGET_SHAPES = {
  arch: "M22 88A78 78 0 0 1 178 88V170A26 26 0 0 1 152 196H48A26 26 0 0 1 22 170Z",
  triangle:
    "M5.2 47A34.1 34.1 0 0 1 47 5.2L170.7 38.3A34.1 34.1 0 0 1 186 95.4L95.4 186A34.1 34.1 0 0 1 38.3 170.7Z",
};
/** The triangle's "new entry" bubble: a white circle with a plus, in its lower corner. */
export const PLUS = { x: 71.3, y: 161.9, r: 21, arm: 9, width: 4.6 };
export const PLUS_PATH = `M${PLUS.x - PLUS.arm} ${PLUS.y}H${PLUS.x + PLUS.arm}M${PLUS.x} ${PLUS.y - PLUS.arm}V${PLUS.y + PLUS.arm}`;
