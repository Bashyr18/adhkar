package com.adhkar.app;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarm ticks, updates and time changes (a restart is BootReceiver's), and the "In 15 min" snooze action. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction();
        if (Scheduler.ACTION_PRAYED_N.equals(a)) {
            String d = i.getStringExtra("d"), p = i.getStringExtra("p");
            if (p != null && p.startsWith("ring:")) Shelf.ringMark(c, p.substring(5), d);
            else if ("fast".equals(p)) { if (d != null && !Store.config(c).optBoolean("excused", false)) Store.togglePrayed(c, d, p, false); }
            else for (String k : "*".equals(p) ? PrayerCalc.PRAYERS : new String[]{p})
                if (Widgets.canLogPrayer(c, d, k) && !Widgets.isPrayed(c, d, k)) Store.togglePrayed(c, d, k, false);
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(i.getIntExtra("nid", 0));
            /* from the evening's question: the fast may still be asked for, or the prayers */
            if (i.getIntExtra("nid", 0) == Scheduler.noticeId("lg-0000-00-00")) Scheduler.asked(c);
            Widgets.updateAllAsync(c, goAsync());
            return;
        }
        if (Scheduler.ACTION_SNOOZE.equals(a)) {
            String id = i.getStringExtra("id");
            long at = System.currentTimeMillis() + 15 * 60000L;
            if (id == null || at >= i.getLongExtra("expires", Long.MAX_VALUE)) return;
            final PendingResult pr = goAsync();
            new Thread(() -> {
                try { Scheduler.snooze(c, id, at); }
                finally { pr.finish(); }
            }).start();
            return;
        }
        /* A snooze set by the previous version can still ring after an update. */
        if (Scheduler.ACTION_SNOOZED.equals(a)) {
            final PendingResult pr = goAsync();
            new Thread(() -> {
                try { Scheduler.postSnooze(c, i.getStringExtra("id")); }
                finally { pr.finish(); }
            }).start();
            return;
        }
        final PendingResult pr = goAsync();
        final boolean alarm = Scheduler.ACTION_TICK.equals(a);
        new Thread(() -> { try { Scheduler.run(c, alarm); } finally { pr.finish(); } }).start();
    }
}
