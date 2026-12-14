package com.adhkar.app;

/** Run by tools/test.js, without an Android clock or launcher. */
public class PrayerPairTest {
    private static final long M = 60000L, DAY = 1440 * M;
    private static final long DATE = 10 * DAY;
    private static PrayerCalc.Day day(int offset) {
        long base = DATE + offset * DAY;
        PrayerCalc.Day d = new PrayerCalc.Day();
        d.fajr = base + 300*M;
        d.sunrise = base + 380*M;
        d.dhuhr = base + 760*M;
        d.asr = base + 960*M;
        d.maghrib = base + 1140*M;
        d.isha = base + 1215*M;
        d.nextFajr = d.fajr + DAY;
        d.midnight = (d.maghrib + d.nextFajr) / 2;
        return d;
    }

    private static void check(PrayerPair p, String current, long at, String next, long nextAt) {
        if (!current.equals(p.current) || p.at != at || !next.equals(p.next) || p.nextAt != nextAt
                || p.progress < 0 || p.progress >= 1000)
            throw new AssertionError(current + " -> " + next + " got " + p.current + " at " + p.at + " -> " + p.next + " at " + p.nextAt);
    }

    public static void main(String[] args) {
        PrayerCalc.Day y = day(-1), t = day(0), n = day(1);
        if (PrayerPair.at(y,t,n,y.midnight - 1).refreshAt != y.midnight
                || PrayerPair.at(y,t,n,t.fajr).refreshAt != t.sunrise
                || PrayerPair.at(y,t,n,t.sunrise).refreshAt != t.dhuhr)
            throw new AssertionError("upper row boundary");
        check(PrayerPair.at(y,t,n,y.midnight - 1), "isha", y.isha, "fajr", t.fajr);
        check(PrayerPair.at(y,t,n,y.midnight), "midnight", y.midnight, "fajr", t.fajr);
        check(PrayerPair.at(y,t,n,t.fajr-1), "midnight", y.midnight, "fajr", t.fajr);
        check(PrayerPair.at(y,t,n,t.fajr), "fajrEnd", t.sunrise, "dhuhr", t.dhuhr);
        check(PrayerPair.at(y,t,n,t.sunrise-1), "fajrEnd", t.sunrise, "dhuhr", t.dhuhr);
        check(PrayerPair.at(y,t,n,t.sunrise), "sunrise", t.sunrise, "dhuhr", t.dhuhr);
        check(PrayerPair.at(y,t,n,t.dhuhr), "dhuhr", t.dhuhr, "asr", t.asr);
        check(PrayerPair.at(y,t,n,t.asr), "asr", t.asr, "maghrib", t.maghrib);
        check(PrayerPair.at(y,t,n,t.maghrib), "maghrib", t.maghrib, "isha", t.isha);
        check(PrayerPair.at(y,t,n,t.isha), "isha", t.isha, "fajr", n.fajr);
        if (PrayerPair.at(y,t,n,(t.dhuhr+t.asr)/2).progress != 500) throw new AssertionError("orbit");
        y.isha = DATE + 10*M;
        y.midnight = DATE + 120*M;
        check(PrayerPair.at(y,t,n,DATE), "maghrib", y.maghrib, "isha", y.isha);
        check(PrayerPair.at(y,t,n,y.isha), "isha", y.isha, "fajr", t.fajr);
        check(PrayerPair.at(y,t,n,y.midnight), "midnight", y.midnight, "fajr", t.fajr);
        t.sunrise = Long.MIN_VALUE;
        check(PrayerPair.at(y,t,n,t.fajr), "fajr", t.fajr, "dhuhr", t.dhuhr);
        PrayerCalc.Day blank = new PrayerCalc.Day();
        if (PrayerPair.at(blank,blank,blank,DATE).next != null) throw new AssertionError("no times");
    }
}
