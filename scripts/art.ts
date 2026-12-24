/**
 * Draws everything made from src/lib/art.ts: the logo files in public/, and the Android app's
 * drawings, icon, font and widget previews. Run `bun scripts/art.ts` after changing art.ts.
 * Uses the Chrome installed on this Mac to turn SVG into PNG.
 */
import { $ } from "bun";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { inflateSync } from "node:zlib";
import { join } from "node:path";
import {
  FULL_BOX,
  INK,
  LOGO_LAYERS,
  LOGO_MONO,
  LOGO_WINDOW,
  MOOD_COLORS,
  PLUS,
  PLUS_PATH,
  WIDGET_SHAPES,
  character,
  type Paint,
} from "../src/lib/art";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const pub = join(import.meta.dir, "../public");
const main = join(import.meta.dir, "../android/app/src/main");
const res = join(main, "res");

const logo = (id: string) =>
  `<clipPath id="${id}"><path d="${LOGO_WINDOW}"/></clipPath><g clip-path="url(#${id})">${LOGO_LAYERS.map((l) => `<path d="${l.d}" fill="${l.color}"/>`).join("")}</g>`;

/** The logo on navy, its height as a share of the icon's. */
const icon = (share: number, radius = 0) => {
  const h = 512 * share;
  const k = h / 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${INK}"/><g transform="translate(${256 - 50 * k} ${256 - 60 * k}) scale(${k})">${logo("w")}</g></svg>`;
};

const friend = (level: number, x: number, bottom: number, size: number, body = "#fff") =>
  `<g transform="translate(${x} ${bottom - size}) scale(${size / 120})">${character(level)
    .map((s) => {
      const paint = { body, ink: INK, white: "#fff", tongue: MOOD_COLORS[0] };
      return `<path d="${s.d}" fill="${s.fill ? paint[s.fill] : "none"}" ${s.stroke ? `stroke="${paint[s.stroke]}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"` : ""}/>`;
    })
    .join("")}</g>`;

const font = Buffer.from(
  await Bun.file(
    join(
      import.meta.dir,
      "../node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2",
    ),
  ).arrayBuffer(),
).toString("base64");

const mix = await Bun.build({
  entrypoints: [join(import.meta.dir, "../src/lib/mood-mix.ts")],
  plugins: [
    {
      name: "alias",
      setup(build) {
        build.onResolve({ filter: /^@\// }, (a) => ({
          path: join(import.meta.dir, "../src", `${a.path.slice(2)}.ts`),
        }));
      },
    },
  ],
});

const mixCode = await mix.outputs[0].text();

/** Mood colours under an SVG, both filling a w × h page. */
const scene = (w: number, h: number, counts: number[], svg: string, clip = "") => {
  const cw = Math.round((w / h) * 126);
  return `<style>@font-face{font-family:Y;src:url(data:font/woff2;base64,${font})}canvas,svg{position:absolute;inset:0;width:${w}px;height:${h}px}</style>
<div style="position:absolute;inset:0;${clip}"><canvas id="c" width="${cw}" height="126"></canvas><svg viewBox="0 0 ${w} ${h}">${svg}</svg></div>
<script type="module">${mixCode}
const x=document.getElementById("c").getContext("2d"),d=x.createImageData(${cw},126);paintMoodMix(d.data,${cw},126,${JSON.stringify(counts)},${w / h});x.putImageData(d,0,0)</script>`;
};

const social = scene(
  1200,
  630,
  [1, 2, 3, 6, 4],
  `<g transform="translate(84 84) scale(1.35)">${logo("o")}</g><text x="250" y="196" font-family="Y" font-size="108" fill="${INK}">Grateful</text>${[
    [60, 200],
    [268, 215],
    [486, 225],
    [700, 270],
    [938, 235],
  ]
    .map(([x, size], level) => friend(level, x, 640, size))
    .join("")}`,
);

const dir = await mkdtemp(join(tmpdir(), "grateful-art-"));
async function png(file: string, html: string, w: number, h: number) {
  const page = join(dir, "page.html");
  await Bun.write(page, `<body style="margin:0;overflow:hidden">${html}</body>`);
  await $`${CHROME} --headless --disable-gpu --hide-scrollbars --virtual-time-budget=2000 --window-size=${w},${h} --default-background-color=00000000 --screenshot=${file} ${`file://${page}`}`.quiet();
}
const sized = (svg: string, px: number) =>
  svg.replace("<svg ", `<svg width="${px}" height="${px}" style="display:block" `);

await Bun.write(join(pub, "icon.svg"), icon(0.72, 112) + "\n");
await png(join(pub, "icon-192.png"), sized(icon(0.66), 192), 192, 192);
await png(join(pub, "icon-512.png"), sized(icon(0.66), 512), 512, 512);
await png(join(pub, "icon-512-maskable.png"), sized(icon(0.54), 512), 512, 512);
await png(join(pub, "apple-touch-icon.png"), sized(icon(0.66), 180), 180, 180);
await png(join(pub, "og-image.png"), social, 1200, 630);

// The widgets as the widget picker shows them.
const preview = (name: string, html: string, w: number, h: number) =>
  png(join(res, `drawable-nodpi/preview_${name}.png`), html, w, h);
const shaped = (d: string, counts: number[], svg: string) =>
  scene(400, 400, counts, svg, `clip-path:path('${scalePath(d, 2)}')`);
/** Scales path data that only uses absolute commands. */
function scalePath(d: string, k: number) {
  return d.replace(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/g, (_, cmd: string, args: string) => {
    const n = args.match(/-?[\d.]+/g)?.map(Number) ?? [];
    // An arc's rotation and flags aren't lengths.
    return cmd + n.map((v, i) => (cmd === "A" && [2, 3, 4].includes(i % 7) ? v : v * k)).join(" ");
  });
}
await preview(
  "window",
  shaped(WIDGET_SHAPES.arch, [0, 1, 2, 5, 3], friend(3, 64, 392, 272)),
  400,
  400,
);
await preview(
  "triangle",
  shaped(
    WIDGET_SHAPES.triangle,
    [1, 3, 2, 2, 5],
    `<g transform="scale(2)"><circle cx="${PLUS.x}" cy="${PLUS.y}" r="${PLUS.r}" fill="#fff"/><path d="${PLUS_PATH}" stroke="${INK}" stroke-width="${PLUS.width}" stroke-linecap="round"/></g>`,
  ),
  400,
  400,
);
await preview(
  "card",
  scene(
    800,
    420,
    [1, 2, 3, 6, 4],
    `<text x="44" y="64" font-family="Helvetica" font-weight="500" font-size="28" fill="${INK}">Your last two weeks</text><text x="44" y="122" font-family="Y" font-size="50" fill="${INK}">Mostly good, with</text><text x="44" y="180" font-family="Y" font-size="50" fill="${INK}">some great days</text>${[
      [22, 116],
      [148, 132],
      [290, 146],
      [446, 188],
      [636, 160],
    ]
      .map(([x, size], level) => friend(level, Math.min(x, 790 - size), 440, size))
      .join("")}`,
    "border-radius:60px;overflow:hidden",
  ),
  800,
  420,
);
await preview(
  "faces",
  `<svg style="position:absolute" width="800" height="190" viewBox="0 0 800 190"><rect width="800" height="190" rx="60" fill="#fff"/>${MOOD_COLORS.map((color, level) => friend(level, 34 + level * 148, 166, 140, color)).join("")}</svg>`,
  800,
  190,
);
await rm(dir, { recursive: true });

// The same drawings for the widgets, as Java.
const paints: Record<Paint, string> = {
  body: "BODY",
  ink: "INK",
  white: "0xFFFFFFFF",
  tongue: `0xFF${MOOD_COLORS[0].slice(1)}`,
};
await Bun.write(
  join(main, "java/com/roberrini/grateful/Art.java"),
  `package com.roberrini.grateful;

/** The drawings from src/lib/art.ts. Written by scripts/art.ts: change them there. */
final class Art {
    static final int INK = 0xFF${INK.slice(1)};
    /** Stands for whatever colour a character is drawn in. */
    static final int BODY = 1;
    static final int[] MOOD_COLORS = {${MOOD_COLORS.map((c) => `0xFF${c.slice(1)}`).join(", ")}};

    static final String WINDOW = "${LOGO_WINDOW}";
    static final String TRIANGLE = "${WIDGET_SHAPES.triangle}";
    /** The triangle's "new entry" bubble. */
    static final float PLUS_X = ${PLUS.x}f;
    static final float PLUS_Y = ${PLUS.y}f;
    static final float PLUS_RADIUS = ${PLUS.r}f;
    static final String PLUS = "${PLUS_PATH}";
    static final float PLUS_WIDTH = ${PLUS.width}f;

    static final float CHARACTER_WIDTH = ${FULL_BOX[2]};
    static final float CHARACTER_HEIGHT = ${FULL_BOX[3]};
    static final Shape[][] CHARACTERS = {
${MOOD_COLORS.map(
  (_, level) =>
    `            {\n${character(level)
      .map(
        (s) =>
          `                    new Shape("${s.d}", ${s.fill ? paints[s.fill] : 0}, ${s.stroke ? paints[s.stroke] : 0}, ${s.width ?? 0}f),\n`,
      )
      .join("")}            },\n`,
).join("")}    };

    static final class Shape {
        final String path;
        /** 0 for none. */
        final int fill;
        final int stroke;
        final float width;

        Shape(String path, int fill, int stroke, float width) {
            this.path = path;
            this.fill = fill;
            this.stroke = stroke;
            this.width = width;
        }
    }
}
`,
);

// The launcher icon: 108dp, of which the middle 66dp always shows.
const vector = (inner: string) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by scripts/art.ts. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:scaleX="0.46"
        android:scaleY="0.46"
        android:translateX="31"
        android:translateY="26.4">
${inner}    </group>
</vector>
`;
const path = (d: string, color: string) =>
  `        <path\n            android:fillColor="${color}"\n            android:pathData="${d}" />\n`;
await Bun.write(
  join(res, "drawable/ic_launcher_foreground.xml"),
  vector(
    `        <clip-path android:pathData="${LOGO_WINDOW}" />\n${LOGO_LAYERS.map((l) => path(l.d, l.color)).join("")}`,
  ),
);
await Bun.write(
  join(res, "drawable/ic_launcher_monochrome.xml"),
  vector(
    path(LOGO_MONO, "#FFFFFF").replace(
      "<path\n",
      '<path\n            android:fillType="evenOdd"\n',
    ),
  ),
);

// Android wants the heading font as TTF. A WOFF is one with each table compressed.
const woff = Buffer.from(
  await Bun.file(
    join(
      import.meta.dir,
      "../node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff",
    ),
  ).arrayBuffer(),
);
const count = woff.readUInt16BE(12);
const header = Buffer.alloc(12 + count * 16);
const power = Math.floor(Math.log2(count));
header.writeUInt32BE(woff.readUInt32BE(4), 0);
header.writeUInt16BE(count, 4);
header.writeUInt16BE(2 ** power * 16, 6);
header.writeUInt16BE(power, 8);
header.writeUInt16BE((count - 2 ** power) * 16, 10);
const tables: Buffer[] = [];
let offset = header.length;
for (let i = 0; i < count; i++) {
  const at = 44 + i * 20;
  const [start, packed, size, checksum] = [4, 8, 12, 16].map((o) => woff.readUInt32BE(at + o));
  const data = woff.subarray(start, start + packed);
  const table = Buffer.alloc(Math.ceil(size / 4) * 4);
  (packed < size ? inflateSync(data) : data).copy(table);
  woff.copy(header, 12 + i * 16, at, at + 4);
  header.writeUInt32BE(checksum, 16 + i * 16);
  header.writeUInt32BE(offset, 20 + i * 16);
  header.writeUInt32BE(size, 24 + i * 16);
  tables.push(table);
  offset += table.length;
}
await Bun.write(join(res, "font/young_serif.ttf"), Buffer.concat([header, ...tables]));
