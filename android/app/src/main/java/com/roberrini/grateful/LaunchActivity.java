package com.roberrini.grateful;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.trusted.ScreenOrientation;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

import com.google.androidbrowserhelper.trusted.TwaProviderPicker;

/**
 * Opens the web app full screen in the browser (a Trusted Web Activity), then gets out of the way.
 * It replaces android-browser-helper's LauncherActivity so the browser session lives in
 * {@link TwaConnection} instead of this short-lived activity: that session is what lets the web
 * app keep the home-screen widgets up to date.
 *
 * Opens the URL it was started with when it's on the app's site (links, the "New entry"
 * shortcut, the widgets), else the home page.
 */
public class LaunchActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) {
            // Recreated after the web app was already opened (e.g. a configuration change).
            finish();
            return;
        }
        Uri url = launchUrl(getIntent());
        TwaProviderPicker.Action action = TwaProviderPicker.pickProvider(getPackageManager());
        if (action.launchMode != TwaProviderPicker.LaunchMode.TRUSTED_WEB_ACTIVITY || action.provider == null) {
            openFallback(url, action);
            return;
        }
        TwaConnection.get(this).withSession(action.provider, session -> {
            if (isDestroyed()) return;
            if (session == null) {
                openFallback(url, action);
                return;
            }
            int white = getColor(R.color.background);
            new TrustedWebActivityIntentBuilder(url)
                    .setDefaultColorSchemeParams(new CustomTabColorSchemeParams.Builder()
                            .setToolbarColor(white)
                            .setNavigationBarColor(white)
                            .build())
                    .setScreenOrientation(ScreenOrientation.PORTRAIT)
                    .build(session)
                    .launchTrustedWebActivity(this);
            finish();
        });
    }

    private Uri launchUrl(Intent intent) {
        Uri home = Uri.parse(getString(R.string.web_origin) + "/");
        Uri data = intent.getData();
        if (data == null || !home.getScheme().equals(data.getScheme()) || !home.getHost().equals(data.getHost())) return home;
        return data;
    }

    /** No browser that can host a Trusted Web Activity: a Custom Tab, else any browser. */
    private void openFallback(Uri url, TwaProviderPicker.Action action) {
        try {
            if (action.launchMode == TwaProviderPicker.LaunchMode.CUSTOM_TAB && action.provider != null) {
                CustomTabsIntent tab = new CustomTabsIntent.Builder().build();
                tab.intent.setPackage(action.provider);
                tab.launchUrl(this, url);
            } else {
                startActivity(new Intent(Intent.ACTION_VIEW, url));
            }
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
        }
        finish();
    }
}
