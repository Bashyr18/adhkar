package com.adhkar.app;

/** Two timetable rows for the compact widget. Sunrise and the night midpoint
 * change the first row only. The countdown always targets a prayer. */
final class PrayerPair {
    final String current, next;
    final long at, nextAt, refreshAt;
    final int progress;

    private PrayerPair(String current, long start, long at, String next, long nextAt, long refreshAt, long now) {
        this.current = current;
        this.refreshAt = refreshAt;
        this.at = at;
        this.next = next;
        this.nextAt = nextAt;
        progress = start > 0 && nextAt > now && now >= start
                ? (int) ((now - start) * 1000 / (nextAt - start)) : 0;
    }

    private static long nightBoundary(PrayerCalc.Day d) {
        return d.isha > 0 && d.isha < d.midnight && d.midnight < d.nextFajr ? d.midnight : 0;
    }

    static PrayerPair at(PrayerCalc.Day yesterday, PrayerCalc.Day today, PrayerCalc.Day tomorrow, long now) {
        String current = null, next = null;
        long start = 0, nextAt = Long.MAX_VALUE;
        PrayerCalc.Day active = null;
        // Look on both sides of civil midnight. An adjusted time may belong
        // to an adjacent date, or be unavailable at high latitudes.
        for (PrayerCalc.Day day : new PrayerCalc.Day[]{yesterday, today, tomorrow}) {
            for (String key : PrayerCalc.PRAYERS) {
                long time = day.get(key);
                if (time <= 0) continue;
                if (time <= now && time >= start) {
                    current = key;
                    start = time;
                    active = day;
                } else if (time > now && time < nextAt) {
                    next = key;
                    nextAt = time;
                }
            }
        }
        long at = start, refreshAt = nextAt;
        if ("fajr".equals(current) && active.sunrise > start && active.sunrise < nextAt) {
            at = active.sunrise;
            current = now < at ? "fajrEnd" : "sunrise";
            if (now < at) refreshAt = at;
        } else if ("isha".equals(current)) {
            long middle = nightBoundary(active);
            if (middle > now) refreshAt = Math.min(refreshAt, middle);
            else if (middle > 0) {
                current = "midnight";
                at = middle;
            }
        }
        return new PrayerPair(current, start, at, next, next == null ? 0 : nextAt, refreshAt, now);
    }
}
