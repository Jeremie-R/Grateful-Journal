package com.roberrini.grateful;

import android.util.Log;

import com.google.mlkit.genai.common.DownloadCallback;
import com.google.mlkit.genai.common.FeatureStatus;
import com.google.mlkit.genai.common.GenAiException;
import com.google.mlkit.genai.prompt.GenerateContentRequest;
import com.google.mlkit.genai.prompt.Generation;
import com.google.mlkit.genai.prompt.TextPart;
import com.google.mlkit.genai.prompt.java.GenerativeModelFutures;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.DoubleConsumer;

/**
 * Gemini Nano, the AI model on recent phones, through ML Kit. What it reads and writes stays on the
 * phone. It only answers while this app is the one on screen, which is what LetterActivity is for.
 * Everything here waits for the model, so call it on {@link #WORKER}.
 */
final class Nano {
    static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final String TAG = "GratefulNano";
    private static GenerativeModelFutures model;

    private Nano() {}

    private static GenerativeModelFutures model() {
        if (model == null) model = GenerativeModelFutures.from(Generation.INSTANCE.getClient());
        return model;
    }

    /** In the words of LetterStatus in src/lib/android.ts. */
    static String status() {
        try {
            int status = model().checkStatus().get();
            if (status == FeatureStatus.AVAILABLE) return "ready";
            if (status == FeatureStatus.DOWNLOADABLE || status == FeatureStatus.DOWNLOADING) return "download";
        } catch (Exception | LinkageError e) {
            Log.i(TAG, "No Gemini Nano here", e);
        }
        return "none";
    }

    /** Downloads the model if it isn't on the phone yet, then writes. */
    static String write(String prompt, DoubleConsumer onProgress) throws Exception {
        if (model().checkStatus().get() != FeatureStatus.AVAILABLE) model().download(new Progress(onProgress)).get();
        GenerateContentRequest.Builder request = new GenerateContentRequest.Builder(new TextPart(prompt));
        request.setTemperature(0.4f);
        request.setTopK(16);
        String text = model().generateContent(request.build()).get().getCandidates().get(0).getText();
        if (text == null || text.trim().isEmpty()) throw new IllegalStateException("Empty answer");
        return text;
    }

    private static final class Progress implements DownloadCallback {
        private final DoubleConsumer listener;
        private long total;

        Progress(DoubleConsumer listener) {
            this.listener = listener;
        }

        @Override
        public void onDownloadStarted(long bytesToDownload) {
            total = bytesToDownload;
        }

        @Override
        public void onDownloadProgress(long totalBytesDownloaded) {
            if (total > 0) listener.accept(Math.min(1, (double) totalBytesDownloaded / total));
        }

        @Override
        public void onDownloadCompleted() {}

        @Override
        public void onDownloadFailed(GenAiException e) {
            Log.w(TAG, "Download failed", e);
        }
    }
}
