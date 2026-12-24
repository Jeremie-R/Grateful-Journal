package com.roberrini.grateful;

import android.content.Context;
import android.graphics.RectF;
import android.widget.RemoteViews;

/** The last two weeks in a tilted triangle, with a bubble that starts today's entry. */
public class TriangleWidget extends MoodWidget {
    /** The smallest comfortable size for something to tap, in dp. */
    private static final int TOUCH = 48;

    @Override
    RemoteViews render(Context context, int width, int height) {
        int[] counts = MoodData.counts(context);
        Picture.Outline outline = new Picture.Outline(Art.TRIANGLE, width, height);
        RemoteViews views = picture(context, R.layout.widget_triangle, Picture.triangle(outline, counts), counts);

        // The bubble is part of the picture; this puts an invisible button over it.
        RectF bubble = outline.plus();
        bubble.offset((width - outline.width) / 2f, (height - outline.height) / 2f);
        float touch = TOUCH * context.getResources().getDisplayMetrics().density;
        float grow = Math.max(0, (touch - bubble.width()) / 2);
        views.setViewPadding(R.id.plus_area,
                Math.max(0, Math.round(bubble.left - grow)),
                Math.max(0, Math.round(bubble.top - grow)),
                Math.max(0, Math.round(width - bubble.right - grow)),
                Math.max(0, Math.round(height - bubble.bottom - grow)));
        views.setOnClickPendingIntent(R.id.plus, open(context, "/entry"));
        return views;
    }
}
