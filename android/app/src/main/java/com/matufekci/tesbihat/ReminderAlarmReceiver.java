package com.matufekci.tesbihat;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Cancel any outstanding legacy alarm rather than delivering a duplicate. */
public class ReminderAlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        ReminderScheduler.disable(context);
    }
}
