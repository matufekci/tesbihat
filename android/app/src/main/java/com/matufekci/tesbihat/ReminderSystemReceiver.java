package com.matufekci.tesbihat;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Retire alarms created by older versions after an update or system change. */
public class ReminderSystemReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        ReminderScheduler.disable(context);
    }
}
