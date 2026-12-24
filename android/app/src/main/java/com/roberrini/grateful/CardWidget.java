package com.roberrini.grateful;

import android.content.Context;
import android.widget.RemoteViews;

/** The Today page's mood card: the last two weeks in colour and in words. */
public class CardWidget extends MoodWidget {
    @Override
    RemoteViews render(Context context, int width, int height) {
        int[] counts = MoodData.counts(context);
        return picture(context, R.layout.widget_picture, Picture.card(context, counts, width, height), counts);
    }
}
