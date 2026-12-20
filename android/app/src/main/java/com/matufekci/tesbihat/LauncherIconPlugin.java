package com.matufekci.tesbihat;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.util.Log;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LauncherIcon")
public class LauncherIconPlugin extends Plugin {
    private static final String PREFERENCES = "ruhi_launcher_icon";
    private static final String PENDING = "pending";
    private static final String DESIRED = "desired";
    private boolean stopped = false;

    static String savedTheme(Context context) {
        return context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getString(DESIRED, "dark");
    }

    private ComponentName component(String icon) {
        return new ComponentName(getContext(), "com.matufekci.tesbihat.LauncherIcon_" + icon);
    }

    @PluginMethod
    public synchronized void setTheme(PluginCall call) {
        String selected = LauncherIconChoice.fromTheme(call.getString("theme"));
        if (selected == null) { call.reject("Unknown launcher theme"); return; }
        // Changing an active launcher component can restart an activity on some
        // devices, even with DONT_KILL_APP. Only queue here, never switch while visible.
        boolean saved = getContext().getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit().putString(DESIRED, selected).putString(PENDING, selected).commit();
        if (!saved) { call.reject("Could not save launcher selection"); return; }
        if (getActivity() instanceof MainActivity) ((MainActivity) getActivity()).finishThemeStartup();
        if (stopped) applyPending();
        call.resolve();
    }

    @Override
    protected synchronized void handleOnStart() { stopped = false; }

    @Override
    protected synchronized void handleOnStop() {
        stopped = true;
        applyPending();
    }

    private void applyPending() {
        SharedPreferences preferences = getContext().getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        String selected = preferences.getString(PENDING, null);
        if (selected == null) return;
        try {
            if (!apply(selected)) return;
            preferences.edit().remove(PENDING).apply();
        } catch (RuntimeException error) {
            // Keep the queued selection for another stop; never remove the last launcher.
            Log.w("RuhiTesbihat", "Could not update launcher icon", error);
        }
    }

    private boolean apply(String selected) {
        boolean valid = false;
        for (String name : LauncherIconChoice.NAMES) if (name.equals(selected)) valid = true;
        if (!valid) return false;
        PackageManager pm = getContext().getPackageManager();
        ComponentName target = component(selected);
        int state = pm.getComponentEnabledSetting(target);
        boolean alreadyEnabled = state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
            || (state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && selected.equals("dark"));
        // Enable first: a failure cannot leave the app without a launcher.
        if (!alreadyEnabled) pm.setComponentEnabledSetting(target, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        for (String name : LauncherIconChoice.NAMES) {
            if (name.equals(selected)) continue;
            ComponentName other = component(name);
            int current = pm.getComponentEnabledSetting(other);
            boolean enabled = current == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                || (current == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && name.equals("dark"));
            if (enabled) pm.setComponentEnabledSetting(other, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        }
        return true;
    }
}
