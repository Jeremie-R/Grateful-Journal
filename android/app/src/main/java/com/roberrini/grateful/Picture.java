package com.roberrini.grateful;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.text.LineBreaker;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.TextUtils;
import android.util.TypedValue;

import androidx.core.graphics.PathParser;

/** Draws the widgets. Home screens only take pictures and plain views, so shapes are pictures. */
final class Picture {
    /** Shown until the web app has sent any moods. */
    private static final int[] EVERY_MOOD = {1, 1, 1, 1, 1};
    private static final int WELCOME = 3;

    private Picture() {}

    /** An odd shape, as large as fits a widget. The home screen centres it. */
    static final class Outline {
        final Path path;
        final int width;
        final int height;
        private final Matrix fit = new Matrix();

        Outline(String pathData, int width, int height) {
            path = PathParser.createPathFromPathData(pathData);
            RectF bounds = new RectF();
            path.computeBounds(bounds, true);
            float scale = Math.min(width / bounds.width(), height / bounds.height());
            fit.setTranslate(-bounds.left, -bounds.top);
            fit.postScale(scale, scale);
            path.transform(fit);
            this.width = Math.max(1, Math.round(bounds.width() * scale));
            this.height = Math.max(1, Math.round(bounds.height() * scale));
        }

        /** The triangle's bubble, in this picture's pixels. */
        RectF plus() {
            RectF circle = new RectF(Art.PLUS_X - Art.PLUS_RADIUS, Art.PLUS_Y - Art.PLUS_RADIUS,
                    Art.PLUS_X + Art.PLUS_RADIUS, Art.PLUS_Y + Art.PLUS_RADIUS);
            fit.mapRect(circle);
            return circle;
        }
    }

    /** The colours in the logo's window, with the most frequent mood standing in it. */
    static Bitmap window(Outline outline, int[] counts) {
        int top = MoodData.top(counts);
        Bitmap bitmap = Bitmap.createBitmap(outline.width, outline.height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        canvas.drawPath(outline.path, mix(top < 0 ? EVERY_MOOD : counts, outline.width, outline.height));
        float size = outline.width * .64f;
        canvas.clipPath(outline.path);
        character(canvas, top < 0 ? WELCOME : top, (outline.width - size) / 2f, outline.height - size * .98f, size, Color.WHITE);
        return bitmap;
    }

    /** The colours in the triangle, with a white bubble that starts an entry. */
    static Bitmap triangle(Outline outline, int[] counts) {
        Bitmap bitmap = Bitmap.createBitmap(outline.width, outline.height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        canvas.drawPath(outline.path, mix(MoodData.top(counts) < 0 ? EVERY_MOOD : counts, outline.width, outline.height));

        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.WHITE);
        canvas.drawOval(outline.plus(), paint);
        Path plus = PathParser.createPathFromPathData(Art.PLUS);
        plus.transform(outline.fit);
        paint.setColor(Art.INK);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(outline.fit.mapRadius(Art.PLUS_WIDTH));
        canvas.drawPath(plus, paint);
        return bitmap;
    }

    /** The wide card: the colours, what they say, and each mood as tall as its share. */
    static Bitmap card(Context context, int[] counts, int width, int height) {
        float dp = context.getResources().getDisplayMetrics().density;
        int top = MoodData.top(counts);
        boolean low = height < 130 * dp;
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Path card = new Path();
        float radius = Math.min(28 * dp, height / 2f);
        card.addRoundRect(new RectF(0, 0, width, height), radius, radius, Path.Direction.CW);
        canvas.drawPath(card, mix(top < 0 ? EVERY_MOOD : counts, width, height));
        canvas.clipPath(card);

        float pad = 20 * dp;
        float y = low ? 0 : 16 * dp;
        if (!low) {
            TextPaint small = text(context, 13, Typeface.create("sans-serif-medium", Typeface.NORMAL));
            StaticLayout title = lines(context.getString(R.string.mix_title), small, width - 2 * pad, 1);
            draw(canvas, title, pad, y);
            y += title.getHeight() + 1 * dp;
        }

        // On a short card the words sit beside the one main mood.
        float side = low ? height * .95f : 0;
        TextPaint big = text(context, low ? 18 : 22, context.getResources().getFont(R.font.young_serif));
        StaticLayout words = lines(MoodData.describe(context, counts), big, width - 2 * pad - side, 2);
        if (low) y = (height - words.getHeight()) / 2f;
        draw(canvas, words, pad, y);
        y += words.getHeight();

        if (low) {
            character(canvas, top < 0 ? WELCOME : top, width - pad / 2 - side, height - side * .92f, side, Color.WHITE);
            return bitmap;
        }

        int max = 1;
        int kinds = 0;
        for (int count : counts) {
            max = Math.max(max, count);
            if (count > 0) kinds++;
        }
        boolean empty = kinds == 0;
        if (empty) kinds = MoodData.LEVELS;
        float room = (width - pad) / kinds;
        float tallest = Math.min(Math.min(height - y + 6 * dp, 110 * dp), room * 1.05f);
        float x = pad / 2;
        for (int level = 0; level < MoodData.LEVELS; level++) {
            if (counts[level] == 0 && !empty) continue;
            float size = tallest * (empty ? .8f : .58f + .42f * counts[level] / max);
            character(canvas, level, x + (room - size) / 2, height - size * .9f, size, Color.WHITE);
            x += room;
        }
        return bitmap;
    }

    static Bitmap face(int level, int size) {
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        character(new Canvas(bitmap), level, 0, 0, size, Art.MOOD_COLORS[level]);
        return bitmap;
    }

    private static Paint mix(int[] counts, int width, int height) {
        Bitmap colours = MoodMix.draw(counts, (float) width / height);
        BitmapShader shader = new BitmapShader(colours, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
        Matrix stretch = new Matrix();
        stretch.setScale((float) width / colours.getWidth(), (float) height / colours.getHeight());
        shader.setLocalMatrix(stretch);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
        paint.setShader(shader);
        return paint;
    }

    /** Fits a character's 120 × 126 box into a square of {@code size}. */
    private static void character(Canvas canvas, int level, float x, float y, float size, int body) {
        float scale = size / Art.CHARACTER_HEIGHT;
        canvas.save();
        canvas.translate(x + (size - Art.CHARACTER_WIDTH * scale) / 2, y);
        canvas.scale(scale, scale);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeJoin(Paint.Join.ROUND);
        for (Art.Shape shape : Art.CHARACTERS[level]) {
            Path path = PathParser.createPathFromPathData(shape.path);
            if (shape.fill != 0) {
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(shape.fill == Art.BODY ? body : shape.fill);
                canvas.drawPath(path, paint);
            }
            if (shape.stroke != 0) {
                paint.setStyle(Paint.Style.STROKE);
                paint.setStrokeWidth(shape.width);
                paint.setColor(shape.stroke == Art.BODY ? body : shape.stroke);
                canvas.drawPath(path, paint);
            }
        }
        canvas.restore();
    }

    private static TextPaint text(Context context, float sp, Typeface typeface) {
        TextPaint paint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Art.INK);
        paint.setTypeface(typeface);
        paint.setTextSize(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, context.getResources().getDisplayMetrics()));
        return paint;
    }

    private static StaticLayout lines(String text, TextPaint paint, float width, int max) {
        return StaticLayout.Builder.obtain(text, 0, text.length(), paint, Math.max(1, (int) width))
                .setMaxLines(max)
                .setEllipsize(TextUtils.TruncateAt.END)
                .setBreakStrategy(LineBreaker.BREAK_STRATEGY_BALANCED)
                .setIncludePad(false)
                .build();
    }

    private static void draw(Canvas canvas, StaticLayout layout, float x, float y) {
        canvas.save();
        canvas.translate(x, y);
        layout.draw(canvas);
        canvas.restore();
    }
}
