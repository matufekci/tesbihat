package com.matufekci.tesbihat;

import android.os.Bundle;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private View themeStartup;

    private int startupIcon(String theme) {
        // On upgrade from older versions, wait for the web layer to persist the
        // existing choice instead of briefly showing the wrong theme's icon.
        if (theme == null) return 0;
        switch (theme) {
            case "system": return R.drawable.startup_icon_system;
            case "light": return R.drawable.startup_icon_light;
            case "amoled": return R.drawable.startup_icon_amoled;
            case "rose": return R.drawable.startup_icon_rose;
            case "rose_dark": return R.drawable.startup_icon_rose_dark;
            default: return R.drawable.startup_icon_dark;
        }
    }

    private int startupBackground(String theme) {
        if (theme == null) return R.color.theme_start_amoled;
        switch (theme) {
            case "system": return R.color.theme_start_system;
            case "light": return R.color.theme_start_light;
            case "amoled": return R.color.theme_start_amoled;
            case "rose": return R.color.theme_start_rose;
            case "rose_dark": return R.color.theme_start_rose_dark;
            default: return R.color.theme_start_dark;
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        try { ReminderScheduler.disable(this); }
        catch (RuntimeException error) { android.util.Log.w("RuhiTesbihat", "Legacy alarm cancellation failed", error); }
        registerPlugin(LauncherIconPlugin.class);
        registerPlugin(SettingsLauncherPlugin.class);
        registerPlugin(NextReminderPlannerPlugin.class);
        registerPlugin(DeviceVibrationPlugin.class);
        super.onCreate(savedInstanceState);
        String selected = LauncherIconPlugin.savedTheme(this);
        int background = ContextCompat.getColor(this, startupBackground(selected));
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setBackgroundColor(background);
            FrameLayout root = findViewById(android.R.id.content);
            FrameLayout loading = new FrameLayout(this);
            loading.setBackgroundColor(background);
            int icon = startupIcon(selected);
            if (icon != 0) {
                ImageView mark = new ImageView(this);
                mark.setImageResource(icon);
                mark.setScaleType(ImageView.ScaleType.FIT_CENTER);
                int size = Math.round(120 * getResources().getDisplayMetrics().density);
                FrameLayout.LayoutParams imageParams = new FrameLayout.LayoutParams(size, size, Gravity.CENTER);
                loading.addView(mark, imageParams);
            }
            root.addView(loading, new FrameLayout.LayoutParams(-1, -1));
            themeStartup = loading;
            // Never trap the user behind a loading view if the web layer fails.
            loading.postDelayed(this::removeThemeStartup, 4000);
        }
    }

    public void finishThemeStartup() {
        runOnUiThread(() -> {
            if (themeStartup == null || getBridge() == null || getBridge().getWebView() == null) return;
            WebView webView = getBridge().getWebView();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                webView.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                    @Override public void onComplete(long requestId) { removeThemeStartup(); }
                });
            } else {
                // Android 5.1 has no visual-state callback.
                webView.postDelayed(this::removeThemeStartup, 100);
            }
        });
    }

    private void removeThemeStartup() {
        if (themeStartup == null) return;
        View loading = themeStartup;
        themeStartup = null;
        if (loading.getParent() instanceof FrameLayout) ((FrameLayout) loading.getParent()).removeView(loading);
    }
}
