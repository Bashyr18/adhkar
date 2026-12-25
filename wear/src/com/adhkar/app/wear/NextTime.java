package com.adhkar.app.wear;

import com.adhkar.app.PrayerCalc;

/** The next time of the day, sunrise among them: the one answer for the app, its tile and every watch face. */
public final class NextTime {
    public final String key;
    public final long at, previous;
    private NextTime(String key, long at, long previous) { this.key = key; this.at = at; this.previous = previous; }

    public static NextTime of(long now, PrayerCalc.Day yesterday, PrayerCalc.Day today, PrayerCalc.Day tomorrow) {
        /* yesterday first: at high latitudes its Maghrib and ʿIshāʾ can still be ahead after midnight */
        long before = 0;
        for (PrayerCalc.Day d : new PrayerCalc.Day[]{yesterday, today, tomorrow})
            for (String k : PrayerCalc.ORDER) {
                long t = d.get(k);
                if (t > now) return new NextTime(k, t, before);
                before = t;
            }
        return new NextTime("fajr", tomorrow.fajr, before);
    }
}
