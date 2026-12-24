package com.roberrini.grateful;

import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsService;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;

import java.util.ArrayList;
import java.util.List;

/**
 * The app's connection to the browser hosting the web app, kept for as long as the app's process
 * lives (not tied to the launch activity, which finishes as soon as the web app is open).
 *
 * Besides launching the Trusted Web Activity, it opens a postMessage channel to the page: the web
 * app sends the recent moods the widgets are drawn from. Chrome only allows the channel if the site's assetlinks.json lets this app
 * "use_as_origin" (see public/.well-known/assetlinks.json).
 */
final class TwaConnection extends CustomTabsServiceConnection {
    interface SessionCallback {
        /** Called on the main thread, with null if no browser could be connected. */
        void onSession(@Nullable CustomTabsSession session);
    }

    private static final String TAG = "GratefulTwa";
    private static TwaConnection instance;

    private final Context context;
    private final Uri origin;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<SessionCallback> waiting = new ArrayList<>();
    private String provider;
    private CustomTabsSession session;
    private boolean binding;
    private boolean originValidated;
    /** A page has loaded that doesn't have a channel yet (one request per page load). */
    private boolean pageWaiting;

    static synchronized TwaConnection get(Context context) {
        if (instance == null) instance = new TwaConnection(context.getApplicationContext());
        return instance;
    }

    private TwaConnection(Context context) {
        this.context = context;
        this.origin = Uri.parse(context.getString(R.string.web_origin));
    }

    /** Hands over a session with {@code provider} (the browser that will host the app), connecting first if needed. */
    void withSession(String provider, SessionCallback callback) {
        if (session != null && provider.equals(this.provider)) {
            callback.onSession(session);
            return;
        }
        waiting.add(callback);
        if (binding) return;
        if (this.provider != null) {
            context.unbindService(this);
            session = null;
        }
        this.provider = provider;
        binding = CustomTabsClient.bindCustomTabsService(context, provider, this);
        if (!binding) flush(null);
    }

    @Override
    public void onCustomTabsServiceConnected(@NonNull ComponentName name, @NonNull CustomTabsClient client) {
        main.post(() -> {
            binding = false;
            client.warmup(0L);
            session = client.newSession(callback);
            originValidated = false;
            pageWaiting = false;
            if (session != null) session.validateRelationship(CustomTabsService.RELATION_USE_AS_ORIGIN, origin, null);
            flush(session);
        });
    }

    @Override
    public void onServiceDisconnected(ComponentName name) {
        main.post(() -> {
            binding = false;
            session = null;
            provider = null;
        });
    }

    private void flush(@Nullable CustomTabsSession result) {
        List<SessionCallback> callbacks = new ArrayList<>(waiting);
        waiting.clear();
        for (SessionCallback callback : callbacks) callback.onSession(result);
    }

    /** Opens the channel once the page has loaded and Chrome agreed we may speak for its origin. */
    private void requestChannel() {
        if (session == null || !originValidated || !pageWaiting) return;
        // Requesting a channel makes Chrome confirm the origin again, so only once per page.
        pageWaiting = false;
        boolean requested = session.requestPostMessageChannel(origin, origin, new Bundle());
        Log.i(TAG, "postMessage channel requested: " + requested);
    }

    private final CustomTabsCallback callback = new CustomTabsCallback() {
        @Override
        public void onRelationshipValidationResult(int relation, @NonNull Uri requestedOrigin, boolean result, @Nullable Bundle extras) {
            Log.i(TAG, "use_as_origin for " + requestedOrigin + ": " + result);
            main.post(() -> {
                originValidated = result;
                requestChannel();
            });
        }

        @Override
        public void onNavigationEvent(int navigationEvent, @Nullable Bundle extras) {
            // Every full page load is a new document, which needs its own channel.
            if (navigationEvent != NAVIGATION_FINISHED) return;
            main.post(() -> {
                pageWaiting = true;
                requestChannel();
            });
        }

        @Override
        public void onMessageChannelReady(@Nullable Bundle extras) {
            Log.i(TAG, "postMessage channel ready");
        }

        @Override
        public void onPostMessage(@NonNull String message, @Nullable Bundle extras) {
            main.post(() -> MoodData.receive(context, message));
        }
    };
}
