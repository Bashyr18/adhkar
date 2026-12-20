package com.adhkar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Private receiver for PackageInstaller session callbacks (direct-download APK only). */
public final class UpdateStatusReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (i != null && Updater.ACTION.equals(i.getAction())) Updater.deliver(c, i);
    }
}
