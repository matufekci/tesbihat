package com.matufekci.tesbihat;

import android.content.Context;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;

@CapacitorPlugin(name = "DeviceVibration")
public class DeviceVibrationPlugin extends Plugin {
    @SuppressWarnings("deprecation")
    @PluginMethod
    public void vibrate(PluginCall call) {
        try {
            JSONArray pattern = call.getArray("pattern");
            if (pattern == null || pattern.length() == 0 || pattern.length() > 20) {
                call.reject("Invalid vibration pattern");
                return;
            }
            long[] timings = new long[pattern.length() + 1]; // first entry is the initial delay
            for (int i = 0; i < pattern.length(); i++) {
                long duration = pattern.getLong(i);
                if (duration < 0 || duration > 1000) {
                    call.reject("Invalid vibration duration");
                    return;
                }
                timings[i + 1] = duration;
            }
            Vibrator vibrator;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager manager = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                vibrator = manager == null ? null : manager.getDefaultVibrator();
            } else {
                vibrator = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibrator != null && vibrator.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Integer requested = call.getInt("amplitude");
                    int amplitude = requested == null ? VibrationEffect.DEFAULT_AMPLITUDE : Math.max(1, Math.min(255, requested));
                    if (pattern.length() == 1 && timings[1] > 0) {
                        vibrator.vibrate(VibrationEffect.createOneShot(timings[1], amplitude));
                    } else {
                        vibrator.vibrate(VibrationEffect.createWaveform(timings, -1));
                    }
                } else {
                    vibrator.vibrate(timings, -1);
                }
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not vibrate", error);
        }
    }
}
