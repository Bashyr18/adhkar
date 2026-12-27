package com.adhkar.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** A passage for each rakʿah of the next prayer read aloud, and the portion of tarāwīḥ. */
public class LeadWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.updateAllAsync(c, goAsync()); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle size) { Widgets.updateAllAsync(c, goAsync()); }
}
