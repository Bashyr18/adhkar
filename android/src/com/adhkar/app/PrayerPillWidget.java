package com.adhkar.app;

/** The two-row prayer pill shares the timetable's widget refresh. */
public final class PrayerPillWidget extends PrayerWidget {
    @Override public void onAppWidgetOptionsChanged(android.content.Context c, android.appwidget.AppWidgetManager m,
                                                    int id, android.os.Bundle options) {
        if (android.os.Build.VERSION.SDK_INT < 31) Widgets.updateAllAsync(c, goAsync());
    }
}
