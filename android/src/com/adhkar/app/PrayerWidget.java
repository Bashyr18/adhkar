package com.adhkar.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.VibrationEffect;
import android.os.Vibrator;

public class PrayerWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        // Scheduler.run refreshes all widgets before arming the next alarm.
        final PendingResult pr = goAsync();
        new Thread(() -> { try { Scheduler.run(c); } finally { pr.finish(); } }).start();
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (Widgets.ACTION_PRAYED.equals(i.getAction())) {
            final PendingResult pr = goAsync();
            final Context app = c.getApplicationContext();
            final String d = i.getStringExtra("d"), p = i.getStringExtra("p");
            new Thread(() -> {
                try {
                    if (Widgets.enabled(app) && Widgets.canLogPrayer(app, d, p)) {
                        boolean on = Store.togglePrayed(app, d, p, Widgets.isPrayed(app, d, p));
                        Vibrator vb = app.getSystemService(Vibrator.class);
                        if (vb != null && vb.hasVibrator()) {
                            try { vb.vibrate(android.os.Build.VERSION.SDK_INT >= 29 ? VibrationEffect.createPredefined(on ? VibrationEffect.EFFECT_DOUBLE_CLICK : VibrationEffect.EFFECT_TICK) : VibrationEffect.createOneShot(on ? 20 : 8, VibrationEffect.DEFAULT_AMPLITUDE)); } catch (Exception ignored) { }
                        }
                    }
                    Widgets.updateAll(app);
                } finally { pr.finish(); }
            }).start();
            return;
        }
        super.onReceive(c, i);
    }
}
