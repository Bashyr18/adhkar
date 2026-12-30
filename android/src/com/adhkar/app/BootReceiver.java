package com.adhkar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The phone has restarted: its alarms are gone, so the reminders are set again. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) return;
        final PendingResult pr = goAsync();
        new Thread(() -> { try { Scheduler.refresh(c); } finally { pr.finish(); } }).start();
    }
}
