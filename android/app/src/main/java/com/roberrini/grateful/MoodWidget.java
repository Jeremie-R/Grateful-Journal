package com.roberrini.grateful;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.widget.RemoteViews;

/** What the home-screen widgets share: when they're redrawn, and at what size. */
abstract class MoodWidget extends AppWidgetProvider {
    private static final Class<?>[] ALL = {WindowWidget.class, TriangleWidget.class, CardWidget.class, FacesWidget.class};
    /** Keeps a widget's picture well below what Android lets an app hand to the home screen. */
    private static final int MAX_PIXELS = 1_600_000;

    /** Draws the widget for a space of this many pixels. */
    abstract RemoteViews render(Context context, int width, int height);

    /** Asks every widget on the home screen to redraw. */
    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (Class<?> widget : ALL) {
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, widget));
            if (ids.length == 0) continue;
            context.sendBroadcast(new Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                    .setClass(context, widget)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids));
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        update(context, manager, id);
    }

    private void update(Context context, AppWidgetManager manager, int id) {
        Bundle options = manager.getAppWidgetOptions(id);
        // With the phone upright, a widget is as narrow and as tall as it gets.
        float width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        float height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        if (width <= 0 || height <= 0) {
            width = manager.getAppWidgetInfo(id).minWidth;
            height = manager.getAppWidgetInfo(id).minHeight;
        } else {
            float density = context.getResources().getDisplayMetrics().density;
            width *= density;
            height *= density;
        }
        double shrink = Math.min(1, Math.sqrt(MAX_PIXELS / (double) (width * height)));
        manager.updateAppWidget(id, render(context, (int) (width * shrink), (int) (height * shrink)));
    }

    /** A widget that is one picture of the last two weeks. Tapping it opens the app. */
    static RemoteViews picture(Context context, Bitmap bitmap, int[] counts) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_picture);
        views.setImageViewBitmap(android.R.id.background, bitmap);
        views.setContentDescription(android.R.id.background,
                context.getString(R.string.mix_spoken, MoodData.describe(context, counts)));
        views.setOnClickPendingIntent(android.R.id.background, open(context, "/"));
        return views;
    }

    static PendingIntent open(Context context, String path) {
        // CLEAR_TASK: if the app is already open, Android would otherwise just bring it back
        // where it was instead of opening this page.
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(context.getString(R.string.web_origin) + path))
                .setClass(context, LaunchActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
