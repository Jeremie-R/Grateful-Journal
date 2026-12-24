package com.roberrini.grateful;

import android.graphics.Bitmap;
import android.graphics.Color;

/** Blends moods into one coloured area. The same maths as src/lib/mood-mix.ts, explained there. */
final class MoodMix {
    private static final double[][] SPOTS = {{.1, .16}, {.62, .02}, {1, .42}, {.14, .92}, {.8, 1}};
    /** The blend is all soft gradients, so it's drawn small and scaled up. */
    private static final int HEIGHT = 120;

    private MoodMix() {}

    static Bitmap draw(int[] counts, float aspect) {
        int h = HEIGHT;
        int w = Math.max(1, Math.round(h * aspect));
        int total = MoodData.total(counts);
        int top = MoodData.top(counts);

        // One row per mood that came up: x, y, weight, L, a, b, chroma.
        double[][] points = new double[counts.length][];
        int n = 0;
        for (int i = 0; i < counts.length; i++) {
            if (counts[i] == 0) continue;
            double share = (double) counts[i] / total;
            double pull = i == top ? .42 : .16 * Math.min(1, share * 4);
            double[] lab = oklab(Art.MOOD_COLORS[i]);
            points[n++] = new double[] {
                    SPOTS[i][0] + (.5 - SPOTS[i][0]) * pull,
                    SPOTS[i][1] + (.5 - SPOTS[i][1]) * pull,
                    Math.pow(share, .9) + .03,
                    lab[0], lab[1], lab[2], Math.hypot(lab[1], lab[2]),
            };
        }

        double stretch = Math.min(1.5, Math.max(.75, Math.sqrt(aspect)));
        int[] pixels = new int[w * h];
        for (int j = 0; j < h; j++) {
            for (int i = 0; i < w; i++) {
                double x = (double) i / w;
                double y = (double) j / h;
                double u = x + .055 * Math.sin(y * 5.1 + 1.3) + .03 * Math.sin(y * 11 + x * 4);
                double v = y + .07 * Math.sin(x * 4.3 + .6) + .03 * Math.sin(x * 9.7 + 2);
                double sum = 0, L = 0, a = 0, b = 0, chroma = 0;
                for (int p = 0; p < n; p++) {
                    double[] q = points[p];
                    double dx = (u - q[0]) * stretch;
                    double dy = v - q[1];
                    double k = q[2] / Math.pow(dx * dx + dy * dy + .07, 1.55);
                    sum += k;
                    L += k * q[3];
                    a += k * q[4];
                    b += k * q[5];
                    chroma += k * q[6];
                }
                L /= sum;
                a /= sum;
                b /= sum;
                double faded = 1 - Math.min(1, Math.hypot(a, b) / (chroma / sum));
                double boost = 1 + Math.min(.55, faded * .9);
                pixels[j * w + i] = rgb(L + faded * .13, a * boost, b * boost);
            }
        }
        return Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888);
    }

    private static double linear(int channel) {
        double v = channel / 255.0;
        return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    }

    private static int srgb(double v) {
        double s = v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055;
        return (int) Math.round(255 * Math.min(1, Math.max(0, s)));
    }

    private static double[] oklab(int color) {
        double r = linear(Color.red(color));
        double g = linear(Color.green(color));
        double b = linear(Color.blue(color));
        double l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
        double m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
        double s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
        return new double[] {
                .2104542553 * l + .793617785 * m - .0040720468 * s,
                1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
                .0259040371 * l + .7827717662 * m - .808675766 * s,
        };
    }

    private static int rgb(double L, double a, double b) {
        double l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3);
        double m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3);
        double s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
        return Color.rgb(
                srgb(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s),
                srgb(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s),
                srgb(-.0041960863 * l - .7034186147 * m + 1.707614701 * s));
    }
}
