package com.adhkar.app;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/** Keeps a hands-free session, or the adhkār recited by themselves at their time (Recital), going with the screen off
 *  or another app in front. It runs only during the session. */
public class ReciteService extends Service {
    static final String RECITE = "com.adhkar.app.RECITE";
    private static volatile boolean running;

    static void start(Context c) {
        if (running) return; /* already in the foreground: a recital that came by itself started it first */
        try { c.startForegroundService(new Intent(c, ReciteService.class)); } catch (Throwable ignored) { }
    }

    static void stop(Context c) {
        /* a service still on its way up must reach startForeground first; it then sees the session is over and ends */
        if (running) { running = false; c.stopService(new Intent(c, ReciteService.class)); }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent in, int flags, int id) {
        try {
            Notification n = Audio.sessionNote(this);
            if (Build.VERSION.SDK_INT >= 29) startForeground(Audio.MEDIA_NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(Audio.MEDIA_NID, n);
            running = true;
        } catch (Throwable ignored) {
            if (in != null && RECITE.equals(in.getAction())) Recital.giveNotice(this, in.getStringExtra("ev"));
            stopSelf(); return START_NOT_STICKY;
        }
        if (in != null && RECITE.equals(in.getAction())) Recital.begin(this, in.getStringExtra("id"), in.getStringExtra("ev"), in.getBooleanExtra("aloud", false));
        if (!Audio.sessionOn()) { running = false; stopSelf(); }
        return START_NOT_STICKY;
    }

    /** the app was swiped away from the recent apps: the page that leads the session is gone, so it ends */
    @Override public void onTaskRemoved(Intent i) { if (Recital.on()) return; Audio.endSession(); stopSelf(); }

    @Override public void onDestroy() { running = false; stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy(); }
}
