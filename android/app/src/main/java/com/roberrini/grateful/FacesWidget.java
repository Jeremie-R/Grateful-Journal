package com.roberrini.grateful;

import android.content.Context;
import android.widget.RemoteViews;

/** The five moods. Tapping one starts today's entry with it, already saved. */
public class FacesWidget extends MoodWidget {
    private static final int[] FACES = {R.id.face_0, R.id.face_1, R.id.face_2, R.id.face_3, R.id.face_4};

    @Override
    RemoteViews render(Context context, int width, int height) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_faces);
        String[] names = context.getResources().getStringArray(R.array.moods);
        int size = Math.max(1, Math.min(width / FACES.length, height));
        for (int level = 0; level < FACES.length; level++) {
            views.setImageViewBitmap(FACES[level], Picture.face(level, size));
            views.setContentDescription(FACES[level], context.getString(R.string.face_spoken, names[level]));
            views.setOnClickPendingIntent(FACES[level], open(context, "/entry?mood=" + level));
        }
        return views;
    }
}
