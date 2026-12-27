package com.adhkar.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Alarm ticks, reboot/time changes, and the "In 15 min" snooze action. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction();
        if (Scheduler.ACTION_PRAYED_N.equals(a)) {
            String d = i.getStringExtra("d"), p = i.getStringExtra("p");
            if (Widgets.canLogPrayer(c, d, p) && !Widgets.isPrayed(c, d, p)) Store.togglePrayed(c, d, p, false);
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(i.getIntExtra("nid", 0));
            Widgets.updateAllAsync(c, goAsync());
            return;
        }
        if (Scheduler.ACTION_SNOOZE.equals(a)) {
            String id = i.getStringExtra("id");
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            long at = System.currentTimeMillis() + 15 * 60000L;
            if (id == null || at >= i.getLongExtra("expires", Long.MAX_VALUE)) return;
            Intent s = new Intent(i).setClass(c, AlarmReceiver.class).setAction(Scheduler.ACTION_SNOOZED);
            int rc = 7000 + (id.hashCode() & 0x0fffffff);
            PendingIntent pi = PendingIntent.getBroadcast(c, rc, s, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager am = c.getSystemService(AlarmManager.class);
            if (am != null) try {
                try { Scheduler.wake(am, at, pi, Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()); }
                catch (SecurityException denied) { Scheduler.wake(am, at, pi, false); }
                if (nm != null) nm.cancel(Scheduler.noticeId(id));
            } catch (RuntimeException ex) { android.util.Log.w("Adhkar", "snooze", ex); }
            return;
        }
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
