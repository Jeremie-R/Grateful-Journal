package com.roberrini.grateful;

import android.content.Context;
import android.widget.RemoteViews;

/** The last two weeks in a tilted triangle. */
public class TriangleWidget extends MoodWidget {
    @Override
    RemoteViews render(Context context, int width, int height) {
        int[] counts = MoodData.counts(context);
        return picture(context, Picture.shape(Art.TRIANGLE, counts, width, height), counts);
    }
}
