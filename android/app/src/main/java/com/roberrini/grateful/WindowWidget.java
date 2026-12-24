package com.roberrini.grateful;

import android.content.Context;
import android.widget.RemoteViews;

/** The last two weeks through the logo's window. */
public class WindowWidget extends MoodWidget {
    @Override
    RemoteViews render(Context context, int width, int height) {
        int[] counts = MoodData.counts(context);
        return picture(context, R.layout.widget_picture,
                Picture.window(new Picture.Outline(Art.WINDOW, width, height), counts), counts);
    }
}
