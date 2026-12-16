package com.matufekci.tesbihat;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.CapConfig;

/** Separate debug entry: the original activity and its state remain untouched. */
public class PreviewActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        config = new CapConfig.Builder(this).setStartPath("/yeni-tasarim/index.html").create();
        registerPlugin(NextReminderPlannerPlugin.class);
        registerPlugin(DeviceVibrationPlugin.class);
        registerPlugin(SettingsLauncherPlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(
                androidx.core.content.ContextCompat.getColor(this, R.color.tesbihat_splash_background));
        }
    }
}
