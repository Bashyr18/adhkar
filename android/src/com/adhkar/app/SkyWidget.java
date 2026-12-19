package com.adhkar.app;

public final class SkyWidget extends PrayerWidget {
    @Override public void onAppWidgetOptionsChanged(android.content.Context c, android.appwidget.AppWidgetManager manager,
                                                  int id, android.os.Bundle options) {
        onUpdate(c,manager,new int[]{id});
    }
}
