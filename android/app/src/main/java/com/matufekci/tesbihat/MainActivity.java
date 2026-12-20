package com.matufekci.tesbihat;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Cancel alarms left by the retired scheduler on upgrade.
        try { ReminderScheduler.disable(this); }
        catch (RuntimeException error) { android.util.Log.w("RuhiTesbihat", "Legacy alarm cancellation failed", error); }
        registerPlugin(LauncherIconPlugin.class);
        registerPlugin(SettingsLauncherPlugin.class);
        registerPlugin(NextReminderPlannerPlugin.class);
        registerPlugin(DeviceVibrationPlugin.class);
        super.onCreate(savedInstanceState);
        // The WebView defaults to white while its first page loads. Match the
        // launch background so the first painted frame is not a white flash.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(
                androidx.core.content.ContextCompat.getColor(this, R.color.tesbihat_splash_background));
        }
    }
}
