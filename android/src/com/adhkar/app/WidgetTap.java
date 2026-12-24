package com.adhkar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Every tap on a widget comes here, and the widget answers where it stands. */
public final class WidgetTap extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Widgets.act(c.getApplicationContext(), i.getData(), goAsync()); }
}
