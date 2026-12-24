package com.roberrini.grateful;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;

import java.util.concurrent.Future;

/**
 * Has Gemini Nano write the letter in Patterns. The web app runs in Chrome's window, and the model
 * only answers the app on screen, so this opens a see-through window over the page for as long as it
 * writes. The page sends the text through TwaConnection and opens this with a grateful://letter
 * link; the letter goes back the same way. Pressing Back stops it.
 */
public class LetterActivity extends Activity {
    private TwaConnection connection;
    private Future<?> writing;
    private boolean answered;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        connection = TwaConnection.get(this);
        connection.takeLetter(prompt -> {
            if (prompt == null) {
                // Opened by something other than the page.
                answered = true;
                finish();
            } else {
                write(prompt);
            }
        });
    }

    private void write(String prompt) {
        writing = Nano.WORKER.submit(() -> {
            String text = null;
            try {
                text = Nano.write(prompt, share -> connection.sendLetterProgress(share));
            } catch (InterruptedException e) {
                return;
            } catch (Exception | LinkageError e) {
                Log.w("GratefulNano", "No letter", e);
            }
            String letter = text;
            runOnUiThread(() -> {
                if (answered) return;
                answered = true;
                connection.sendLetter(letter, false);
                finish();
            });
        });
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        connection.takeLetter(null);
        if (writing != null) writing.cancel(true);
        if (!answered) {
            answered = true;
            connection.sendLetter(null, true);
        }
    }
}
