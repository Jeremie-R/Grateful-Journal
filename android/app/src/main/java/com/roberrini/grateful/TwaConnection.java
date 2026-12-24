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

import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/**
 * The app's connection to the browser hosting the web app, kept for as long as the app's process
 * lives (not tied to the launch activity, which finishes as soon as the web app is open).
 *
 * Besides launching the Trusted Web Activity, it opens a postMessage channel to the page
 * (src/lib/android.ts): the web app sends the recent moods the widgets are drawn from, and asks for
 * the letter that LetterActivity has Gemini Nano write. Chrome only allows the channel if the site's
 * assetlinks.json lets this app "use_as_origin" (see public/.well-known/assetlinks.json).
 */
final class TwaConnection extends CustomTabsServiceConnection {
    interface SessionCallback {
        /** Called on the main thread, with null if no browser could be connected. */
        void onSession(@Nullable CustomTabsSession session);
    }

    private static final String TAG = "GratefulTwa";
    /** How long the page's text and the window that writes the letter wait for each other. */
    private static final long LETTER_WAIT_MS = 6000;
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
    /** What the page wants a letter from, until LetterActivity takes it. */
    private String letterPrompt;
    private Consumer<String> letterTaker;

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
            main.post(() -> receive(message));
        }
    };

    private void receive(String message) {
        try {
            JSONObject json = new JSONObject(message);
            switch (json.optString("type")) {
                case "moods":
                    MoodData.receive(context, json.getJSONArray("moods"));
                    break;
                case "letter-status":
                    Nano.WORKER.execute(() -> send("letter-status", "status", Nano.status()));
                    break;
                case "letter":
                    letterPrompt = json.getString("prompt");
                    main.removeCallbacks(giveUpOnLetter);
                    if (letterTaker != null) handOverLetter();
                    else main.postDelayed(giveUpOnLetter, LETTER_WAIT_MS);
                    break;
                default:
                    break;
            }
        } catch (JSONException e) {
            Log.w(TAG, "Unreadable message from the page");
        }
    }

    /** Gives {@code taker} the text to write from once it's here, or null if none comes. Null stops waiting. */
    void takeLetter(@Nullable Consumer<String> taker) {
        letterTaker = taker;
        main.removeCallbacks(giveUpOnLetter);
        if (taker == null) return;
        if (letterPrompt != null) handOverLetter();
        else main.postDelayed(giveUpOnLetter, LETTER_WAIT_MS);
    }

    private void handOverLetter() {
        main.removeCallbacks(giveUpOnLetter);
        Consumer<String> taker = letterTaker;
        String prompt = letterPrompt;
        letterTaker = null;
        letterPrompt = null;
        taker.accept(prompt);
    }

    private final Runnable giveUpOnLetter = () -> {
        if (letterPrompt != null) sendLetter(null, false);
        letterPrompt = null;
        Consumer<String> taker = letterTaker;
        letterTaker = null;
        if (taker != null) taker.accept(null);
    };

    /** The letter, or null when there is none; {@code stopped} if that's because the person went back. */
    void sendLetter(@Nullable String text, boolean stopped) {
        if (text != null) send("letter", "text", text);
        else send("letter", "stopped", stopped);
    }

    void sendLetterProgress(double share) {
        send("letter-progress", "share", share);
    }

    private void send(String type, String key, Object value) {
        try {
            String message = new JSONObject().put("type", type).put(key, value).toString();
            main.post(() -> {
                if (session != null) session.postMessage(message, null);
            });
        } catch (JSONException e) {
            throw new IllegalArgumentException(e);
        }
    }
}
