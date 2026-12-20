package com.matufekci.tesbihat;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LauncherIcon")
public class LauncherIconPlugin extends Plugin {
    private ComponentName component(String icon) {
        // Class names are based on the namespace, not a possible applicationId suffix.
        return new ComponentName(getContext(), "com.matufekci.tesbihat.LauncherIcon_" + icon);
    }

    @PluginMethod
    public synchronized void setTheme(PluginCall call) {
        String selected = LauncherIconChoice.fromTheme(call.getString("theme"));
        if (selected == null) { call.reject("Unknown launcher theme"); return; }
        PackageManager pm = getContext().getPackageManager();
        try {
            ComponentName target = component(selected);
            int state = pm.getComponentEnabledSetting(target);
            boolean alreadyEnabled = state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                || (state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && selected.equals("dark"));
            // Always enable the new launcher before disabling another, so an error
            // cannot leave the app without a launchable entry point.
            if (!alreadyEnabled) pm.setComponentEnabledSetting(target, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String name : LauncherIconChoice.NAMES) {
                if (name.equals(selected)) continue;
                ComponentName other = component(name);
                int current = pm.getComponentEnabledSetting(other);
                boolean enabled = current == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                    || (current == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && name.equals("dark"));
                if (enabled) pm.setComponentEnabledSetting(other, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not update the launcher icon", error);
        }
    }
}
