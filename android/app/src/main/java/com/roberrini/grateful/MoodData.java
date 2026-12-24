package com.roberrini.grateful;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

/**
 * The recent moods the widgets are drawn from. The web app sends them whenever it's open and the
 * journal changes (src/lib/android.ts); they're kept with their dates, so old days drop out on
 * their own in between. Nothing that was written in an entry ever gets here.
 *
 * The message: {"type":"moods","moods":[["2026-12-24",3], …]}  (day, mood level 0–4)
 */
final class MoodData {
    static final int LEVELS = 5;

    /** Same as MIX_DAYS in src/lib/analytics.ts. */
    private static final int DAYS = 14;
    private static final String KEY = "moods";

    private MoodData() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    static void receive(Context context, String message) {
        try {
            JSONObject json = new JSONObject(message);
            if (!"moods".equals(json.optString("type"))) return;
            prefs(context).edit().putString(KEY, json.getJSONArray("moods").toString()).apply();
        } catch (JSONException e) {
            return;
        }
        MoodWidget.updateAll(context);
    }

    /** How often each mood came up in the last two weeks, by level. */
    static int[] counts(Context context) {
        int[] counts = new int[LEVELS];
        LocalDate today = LocalDate.now();
        try {
            JSONArray moods = new JSONArray(prefs(context).getString(KEY, "[]"));
            for (int i = 0; i < moods.length(); i++) {
                JSONArray mood = moods.getJSONArray(i);
                long age = ChronoUnit.DAYS.between(LocalDate.parse(mood.getString(0)), today);
                int level = mood.getInt(1);
                if (age >= 0 && age < DAYS && level >= 0 && level < LEVELS) counts[level]++;
            }
        } catch (JSONException | RuntimeException e) {
            return new int[LEVELS];
        }
        return counts;
    }

    static int total(int[] counts) {
        int total = 0;
        for (int count : counts) total += count;
        return total;
    }

    /** The most frequent mood; on a tie, the brighter one. -1 without any. */
    static int top(int[] counts) {
        int top = -1;
        int max = 0;
        for (int i = 0; i < counts.length; i++) {
            if (counts[i] > 0 && counts[i] >= max) {
                max = counts[i];
                top = i;
            }
        }
        return top;
    }

    /** describeMix in src/lib/analytics.ts: "Mostly good, with some low days". */
    static String describe(Context context, int[] counts) {
        int top = top(counts);
        if (top < 0) return context.getString(R.string.mix_empty);
        String[] names = context.getResources().getStringArray(R.array.moods);
        int total = total(counts);
        String name = names[top].toLowerCase(Locale.ENGLISH);
        if (counts[top] == total) return context.getString(R.string.mix_all, name);
        if ((float) counts[top] / total < 0.35f) return context.getString(R.string.mix_mixed);
        int[] rest = counts.clone();
        rest[top] = 0;
        int second = top(rest);
        return context.getString(rest[second] == 1 ? R.string.mix_with_one : R.string.mix_with_some,
                name, names[second].toLowerCase(Locale.ENGLISH));
    }
}
