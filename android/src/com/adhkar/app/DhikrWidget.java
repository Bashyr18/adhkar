package com.adhkar.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class DhikrWidget extends AppWidgetProvider {
    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, android.os.Bundle options) {
        if (android.os.Build.VERSION.SDK_INT < 31) Widgets.updateAllAsync(c, goAsync());
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.updateAllAsync(c, goAsync()); }
}
