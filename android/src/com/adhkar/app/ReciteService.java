package com.adhkar.app;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/** Keeps a hands-free session reciting with the screen off or another app in front. It runs only during the session. */
public class ReciteService extends Service {
    private static volatile boolean running;

    static void start(Context c) {
        try { c.startForegroundService(new Intent(c, ReciteService.class)); } catch (Throwable ignored) { }
    }

    static void stop(Context c) {
        /* a service still on its way up must reach startForeground first; it then sees the session is over and ends */
        if (running) c.stopService(new Intent(c, ReciteService.class));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent in, int flags, int id) {
        try {
            Notification n = Audio.sessionNote(this);
            if (Build.VERSION.SDK_INT >= 29) startForeground(Audio.MEDIA_NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(Audio.MEDIA_NID, n);
            running = true;
        } catch (Throwable ignored) { stopSelf(); return START_NOT_STICKY; }
        if (!Audio.sessionOn()) stopSelf();
        return START_NOT_STICKY;
    }

    /** the app was swiped away from the recent apps: the page that leads the session is gone, so it ends */
    @Override public void onTaskRemoved(Intent i) { Audio.endSession(); stopSelf(); }

    @Override public void onDestroy() { running = false; stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy(); }
}
