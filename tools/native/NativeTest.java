package com.adhkar.app;

import java.nio.file.*;
import com.adhkar.app.wear.Atlas;
import com.adhkar.app.wear.RoundFit;
import com.adhkar.app.wear.WearMigration;

/** The parts of the Android app that need no phone: the widgets' moon against the app's own, and when the adhkār may
 *  begin to recite by themselves. Run: bash tools/native-test.sh */
public final class NativeTest {
    static int bad, done;
    static void ok(boolean v, String what) { done++; if (!v) { bad++; System.out.println("FAIL " + what); } }

    static final long T = 1_800_000_000_000L, M = 60000L;
    /** a plain moment at which it may begin */
    static ReciteGuard.Now fine() {
        ReciteGuard.Now n = new ReciteGuard.Now();
        n.due = T; n.now = T + 2000; n.end = T + 180 * M; n.awake = true;
        return n;
    }
    static void is(int want, ReciteGuard.Now n, String what) { ok(ReciteGuard.decide(n) == want, what); }

    static final class Alarms implements AlarmPlan.Clock {
        long tick, face, rescue;
        boolean wake, denied, exactTick, exactFace;
        public void tick(long at, boolean exact) {
            if (denied && exact && at != Long.MAX_VALUE) throw new SecurityException();
            tick = at; exactTick = exact;
        }
        public void face(long at, boolean exact) {
            if (denied && exact && at != Long.MAX_VALUE) throw new SecurityException();
            face = at; exactFace = exact;
        }
        public void rescue(long at, boolean wake) { rescue = at; this.wake = wake; }
    }

    /** The dust in the island's glass: it stays inside, follows the hand, settles, and moves alike at any frame rate. */
    static void dust() {
        float w = 300, h = 52;
        StarDust d = new StarDust();
        d.step(.016f, w, h, true);
        float[] x0 = d.x.clone();
        d.flick(8, 0, 1);
        float most = 0, sum = 0;
        boolean in = true;
        for (int f = 0; f < 60; f++) {
            d.step(1 / 60f, w, h, false);
            for (int i = 0; i < StarDust.N; i++) {
                in &= d.y[i] > -4 && d.y[i] < h + 4 && d.x[i] > -9 && d.x[i] < w + 9 && !Float.isNaN(d.x[i]);
                most = Math.max(most, Math.abs(d.x[i] - x0[i]));
                if (f == 8) sum += d.x[i] - x0[i];
            }
        }
        ok(in, "the grains stay in the glass");
        ok(most > 25 && most < 120, "a flick throws them, but not away: " + most);
        ok(sum < 0, "on the whole against the hand");
        for (int f = 0; f < 240; f++) d.step(1 / 60f, w, h, false);
        ok(d.stir == 0, "and they come to rest");
        boolean home = true;
        for (int i = 0; i < StarDust.N; i++) home &= Math.abs(d.x[i] - x0[i]) < .01f;
        ok(home, "each in its own place");
        /* a gentle movement, three times a second and a third of what a shake used to need */
        float sway = 0;
        for (int f = 0; f < 90; f++) {
            d.sway(4 * (float) Math.sin(f / 60f * 6.283f * 3), 0);
            d.step(1 / 60f, w, h, false);
            for (int i = 0; i < StarDust.N; i++) sway = Math.max(sway, Math.abs(d.x[i] - x0[i]));
        }
        ok(sway > 3 && sway < 40, "a gentle hand sways them: " + sway);
        StarDust slow = new StarDust(), quick = new StarDust();
        slow.step(.001f, w, h, false); quick.step(.001f, w, h, false);
        slow.press(80, 26); quick.press(80, 26);
        for (int f = 0; f < 10; f++) slow.step(1 / 30f, w, h, false);
        for (int f = 0; f < 40; f++) quick.step(1 / 120f, w, h, false);
        float apart = 0;
        for (int i = 0; i < StarDust.N; i++) apart = Math.max(apart, Math.abs(slow.x[i] - quick.x[i]));
        ok(apart < 6, "30 and 120 frames a second agree: " + apart);
    }
    public static void main(String[] a) throws Exception {
        String today = "m-2026-11-05";
        dust();
        /* Umm al-Qurā's ʿIshāʾ: 120 minutes after Maghrib in Ramaḍān 1448 (from 8 February 2027), 90 before and after */
        for (Object[] w : new Object[][]{{2027, 2, 7, 90}, {2027, 2, 8, 120}, {2027, 3, 8, 120}, {2027, 3, 10, 90}}) {
            PrayerCalc.Opts o = new PrayerCalc.Opts(); o.lat = 21.4225; o.lng = 39.8262; o.tz = "Asia/Riyadh"; o.method = "makkah";
            PrayerCalc.Day d = PrayerCalc.day((Integer) w[0], (Integer) w[1], (Integer) w[2], o);
            ok(Math.abs((d.isha - d.maghrib) / 60000 - (Integer) w[3]) <= 1, "ʿIshāʾ in Makkah on " + PrayerCalc.key(d) + ": " + (d.isha - d.maghrib) / 60000);
            o.hijriAdj = -1;
            ok((Integer) w[2] != 8 || (Integer) w[1] != 2 || (PrayerCalc.day(2027, 2, 8, o).isha - PrayerCalc.day(2027, 2, 8, o).maghrib) / 60000 <= 91, "and by the corrected date");
        }
        /* the date line: noon falls on the date it is asked for */
        for (Object[] w : new Object[][]{{-13.83, -171.75, "Pacific/Apia"}, {-21.13, -175.2, "Pacific/Tongatapu"}, {1.87, -157.4, "Pacific/Kiritimati"}, {48.85, 2.35, "Europe/Paris"}, {21.3, -157.8, "Pacific/Honolulu"}, {-36.85, 174.76, "Pacific/Auckland"}}) {
            PrayerCalc.Opts o = new PrayerCalc.Opts(); o.lat = (Double) w[0]; o.lng = (Double) w[1]; o.tz = (String) w[2];
            for (String k : new String[]{"2026-12-31", "2027-01-01", "2027-02-28", "2026-06-15"}) {
                String[] q = k.split("-");
                java.util.Calendar c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone(o.tz)); c.clear();
                c.set(Integer.parseInt(q[0]), Integer.parseInt(q[1]) - 1, Integer.parseInt(q[2]), 9, 0);
                PrayerCalc.Day d = PrayerCalc.dayAt(c.getTimeInMillis(), 0, o);
                java.util.Calendar n = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone(o.tz)); n.setTimeInMillis(d.dhuhr);
                ok(PrayerCalc.key(d).equals(k) && n.get(java.util.Calendar.DAY_OF_MONTH) == Integer.parseInt(q[2]) && d.nextFajr > d.isha && d.nextFajr - d.fajr < 25 * 3600_000L, "noon on its own date: " + w[2] + " " + k);
            }
        }
        ok(AlarmPlan.asks(0, false) && AlarmPlan.asks(3, false), "the evening's question is asked while it is answered");
        ok(!AlarmPlan.asks(4, false) && AlarmPlan.asks(4, true) && AlarmPlan.asks(35, true), "unanswered for three days it is asked on Fridays alone");
        ok(!AlarmPlan.asks(36, true), "and after five of them not at all");
        ok(AlarmPlan.snoozeAt(today, today, T, T - M, T + M) == T, "a dated snooze survives a fresh plan");
        ok(AlarmPlan.snoozeAt(today, "m-2026-11-04", T, T - M, T + M) == 0, "a snooze never repeats tomorrow");
        ok(AlarmPlan.snoozeAt(today, today, T, T - M, T) == 0, "a changed window cannot snooze past its end");
        ok(AlarmPlan.snoozeAt(today, today, T, T + M, T + 2 * M) == 0, "a changed window cannot snooze before its start");
        Alarms alarms = new Alarms();
        AlarmPlan.arm(alarms, T, T - M, true);
        ok(alarms.tick == T && alarms.exactTick && alarms.face == T - M && alarms.exactFace
                && alarms.wake && alarms.rescue == T + M, "an inexact wake survives loss of exact alarms");
        AlarmPlan.arm(alarms, Long.MAX_VALUE, T, true);
        ok(alarms.tick == Long.MAX_VALUE && !alarms.wake && alarms.rescue == T + M, "a pill alone never wakes the phone");
        AlarmPlan.arm(alarms, T, T, false);
        ok(!alarms.exactTick && alarms.tick == T && alarms.face == Long.MAX_VALUE && alarms.rescue == Long.MAX_VALUE,
                "an inexact tick replaces both the equal face and the spare wake");
        alarms.denied = true;
        AlarmPlan.arm(alarms, T, T - M, true);
        ok(!alarms.exactTick && alarms.tick == T && !alarms.exactFace && alarms.face == T - M, "rejected exact timing falls back");
        AlarmPlan.arm(alarms, Long.MAX_VALUE, T, true);
        ok(!alarms.exactFace && alarms.face == T, "a rejected exact face falls back too");
        final int GO = ReciteGuard.GO, WAIT = ReciteGuard.WAIT, NOTICE = ReciteGuard.NOTICE;
        ReciteGuard.Now n;
        is(GO, fine(), "at its time, with nothing in the way, it begins");
        n = fine(); n.now = T - 1; is(WAIT, n, "never before its time");
        n = fine(); n.awake = false; is(NOTICE, n, "never without its exact alarm or the app open");
        n = fine(); n.now = T + 3 * M; is(NOTICE, n, "a late alarm gives the reminder, not sound");
        n = fine(); n.end = T + 1000; is(NOTICE, n, "never after its time has ended");
        n = fine(); n.doNotDisturb = true; is(NOTICE, n, "never in Do Not Disturb");
        n = fine(); n.volumeZero = true; is(NOTICE, n, "the volume at nothing means a reminder");
        n = fine(); n.ringerSilent = true; is(NOTICE, n, "never on silent");
        n = fine(); n.ringerSilent = true; n.silentAllowed = true; is(GO, n, "on silent only when its owner allowed it");
        n = fine(); n.headphonesOnly = true; is(NOTICE, n, "headphones only, and none are in");
        n = fine(); n.headphonesOnly = true; n.headphones = true; is(GO, n, "headphones only, and they are in");
        for (int k = 0; k < 4; k++) {
            n = fine(); n.call = k == 0; n.otherSound = k == 1; n.prayerQuiet = k == 2; n.reading = k == 3;
            is(WAIT, n, "a call, other sound, the prayer or reading is waited for: " + k);
            n.hold = T + 33 * M; n.now = n.hold + 1000;
            is(NOTICE, n, "but not for ever: " + k);
            n.hold = T + 6 * M; n.now = n.hold + 1000; n.call = n.otherSound = n.prayerQuiet = n.reading = false;
            is(GO, n, "and it begins once that is over: " + k);
        }
        /* each line: time, latitude, longitude, then what web/js/moon.js says */
        double worst = 0;
        for (String l : Files.readAllLines(Paths.get(a[0]))) {
            if (l.isEmpty()) continue;
            String[] f = l.split(",");
            double[] v = new double[f.length];
            for (int i = 0; i < f.length; i++) v[i] = Double.parseDouble(f[i]);
            MoonCalc c = new MoonCalc((long) v[0], v[1], v[2]);
            double d = Math.max(Math.abs(c.lit - v[3]) * 100, Math.max(turn(c.turn - v[4]), Math.abs(c.altitude - v[5])));
            d = Math.max(d, Math.max(turn(c.north - v[6]), turn(c.shade - v[7])));
            worst = Math.max(worst, d);
            ok(d < .02, "the widget's moon is the app's moon: " + l);
        }
        /* Wear OS legacy city-index migration, recent cities, and GPS freshness */
        String[] keys = {
            "Asia/Riyadh/Makkah", "Asia/Riyadh/Madīnah", "Asia/Riyadh/Riyadh", "Asia/Dubai/Dubai",
            "Asia/Qatar/Doha", "Africa/Cairo/Cairo", "Europe/Istanbul/Istanbul", "Europe/London/London",
            "Europe/Paris/Paris", "Europe/Berlin/Berlin", "Africa/Lagos/Lagos", "Africa/Lagos/Abuja"
        };
        ok(WearMigration.resolveSavedPlace("", true, 0, false, "com.adhkar.app.wear", keys) == 0, "legacy Makkah index 0 migrates safely");
        ok(WearMigration.resolveSavedPlace("", true, 1, false, "com.adhkar.app.wear", keys) == 1, "legacy Madinah index 1 migrates safely");
        for (int idx = 2; idx <= 7; idx++) {
            ok(WearMigration.resolveSavedPlace("", true, idx, false, "com.adhkar.app.wear", keys) == WearMigration.NEEDS_CONFIRM,
                    "ambiguous legacy direct-APK index " + idx + " requires confirmation (never silent Lagos->Dubai shift)");
        }
        ok(WearMigration.resolveSavedPlace("", true, 10, false, "com.adhkar.app.wear", keys) == 10, "unambiguous 24-city index >=8 migrates cleanly");
        ok(WearMigration.resolveSavedPlace("", true, 3, false, "com.b3labs.adhkar", keys) == 3, "Play Store package index 3 is unambiguous");
        ok(WearMigration.resolveSavedPlace("Africa/Lagos/Lagos", true, 3, false, "com.adhkar.app.wear", keys) == 10, "stable placeId overrides legacy integer index");
        ok(WearMigration.resolveSavedPlace("gps", false, 0, true, "com.adhkar.app.wear", keys) == -1, "gps placeId with coordinates stays on gps");
        ok(WearMigration.resolveSavedPlace("gps", false, 0, false, "com.adhkar.app.wear", keys) == 0, "gps placeId without coordinates falls back safely");
        ok(WearMigration.resolveSavedPlace("", false, 0, false, "com.adhkar.app.wear", keys) == WearMigration.NEEDS_CONFIRM, "fresh install prompts location choice");
        ok(WearMigration.isUsableFix(true, 150f, 60_000_000_000L), "fresh accurate GPS fix is usable");
        ok(!WearMigration.isUsableFix(true, 150f, 600_000_000_000L), "stale 10-minute GPS fix is rejected");
        ok(!WearMigration.isUsableFix(true, 25_000f, 5_000_000_000L), "inaccurate 25km GPS fix is rejected");
        ok(!WearMigration.isUsableFix(false, 50f, 5_000_000_000L), "fix without reported accuracy is rejected");
        String rec = WearMigration.recordRecent("", "Africa/Lagos/Lagos");
        rec = WearMigration.recordRecent(rec, "Europe/London/London");
        rec = WearMigration.recordRecent(rec, "Asia/Riyadh/Makkah");
        rec = WearMigration.recordRecent(rec, "Africa/Lagos/Lagos");
        int[] rIdx = WearMigration.parseRecentIndices(rec, keys);
        ok(rIdx.length == 3 && rIdx[0] == 10 && rIdx[1] == 0 && rIdx[2] == 7, "recent cities deduplicate and keep MRU order");

        // Round watch list: no row corner may leave the circle at any scroll position (Play WO-V16).
        for (float dia : new float[]{192, 204, 213, 225, 227, 240}) {
            float r = dia / 2f - RoundFit.EDGE;
            boolean inside = true;
            for (int head = 0; head < 2; head++) {
                float w = head == 1 ? RoundFit.HEAD_W : RoundFit.ROW_W, h = head == 1 ? RoundFit.HEAD_H : RoundFit.ROW_H;
                for (float inner = -h / 2f; inner < dia; inner += 0.5f) {
                    float k = RoundFit.scaleInCircle(w, h, inner, r);
                    if (k > 0 && Math.hypot(w * k / 2f, inner + h * k) > r + 0.01f) inside = false;
                }
            }
            ok(inside, "every row stays inside a " + dia + "dp round screen");
            ok(RoundFit.scaleInCircle(RoundFit.ROW_W, RoundFit.ROW_H, -RoundFit.ROW_H / 2f, r) == 1f, "the centred row is full size at " + dia + "dp");
            ok(RoundFit.scaleInCircle(RoundFit.HEAD_W, RoundFit.HEAD_H, RoundFit.ROW_H / 2f + RoundFit.GAP, r) == 1f, "the title is whole when the list opens at " + dia + "dp");
        }

        // The watch's cities (tools/watch-cities.js): the phone's own list, methods and search.
        Atlas atlas = new Atlas(() -> new java.io.BufferedReader(new java.io.InputStreamReader(
                new java.io.FileInputStream(System.getProperty("cities")), java.nio.charset.StandardCharsets.UTF_8)));
        java.util.List<Atlas.Place> hit = atlas.search("ibadan", 40);
        ok(!hit.isEmpty() && hit.get(0).en.equals("Ibadan") && hit.get(0).tz.equals("Africa/Lagos") && hit.get(0).land.method.equals("mwl"), "Ibadan is found with its clock and method");
        ok(atlas.search("مكه", 5).get(0).en.equals("Makkah"), "Arabic search forgives a final hāʾ");
        ok(atlas.search("  MADINAH ", 5).get(0).en.equals("Madinah"), "search ignores case and spaces");
        ok(atlas.search("sao paulo", 5).get(0).land.cc.equals("BR"), "search ignores accents");
        ok(atlas.search("", 5).isEmpty() && atlas.search("zzzzqq", 5).isEmpty(), "nothing asked or nothing found is an empty list");
        ok(atlas.search("a", 40).size() == 40, "a broad search stays short");
        ok(atlas.land("IQ").method.equals("mwl") && atlas.land("MX").method.equals("isna") && atlas.land("UZ").method.equals("russia"), "methods match the phone's");
        ok(atlas.land("PK").asr.equals("hanafi") && atlas.land("TR").asr.equals("std") && atlas.land("??") == null, "ʿAṣr defaults match the phone's");
        ok(atlas.lands(false).size() > 200 && atlas.lands(true).size() > 200, "every country is listed");
        String kept = "";
        for (String q : new String[]{"ibadan", "kano", "ibadan", "kaduna", "jos"}) kept = Atlas.recent(kept, atlas.search(q, 1).get(0));
        ok(kept.split("\n").length == 3 && Atlas.unpack(kept.split("\n")[0]).en.equals("Jos") && Atlas.unpack("broken") == null, "recent places keep the last three and survive bad data");
        java.util.List<Atlas.Place> ng = atlas.in(atlas.land("NG"), 150);
        ok(ng.size() == 150 && ng.get(0).en.equals("Lagos"), "a country's best known city leads");
        for (Atlas.Land l : atlas.lands(false)) ok(!atlas.in(l, 1).isEmpty() && !l.ar.isEmpty(), l.cc + " has a city and an Arabic name");

        // Marks made on the watch: only an early or an excused one is refused.
        String wed = "2026-12-23", thu = "2026-12-24", fri = "2026-12-25";
        ok(WatchMark.taken(true, thu, thu, T - M, T, false, false), "a prayer whose time has begun is taken");
        ok(WatchMark.taken(true, thu, thu, T + M, T, false, false), "a watch a minute ahead is not called early");
        ok(!WatchMark.taken(true, thu, thu, T + 3 * M, T, false, false), "a prayer still ahead is refused");
        ok(!WatchMark.taken(true, thu, thu, T - M, T, true, true), "an excused prayer is refused");
        ok(!WatchMark.taken(true, wed, thu, T - M, T, true, false), "and yesterday's, after the break has ended");
        ok(WatchMark.taken(true, thu, thu, T - M, T, false, true), "one prayed before the break began that day is taken");
        ok(WatchMark.taken(true, wed, thu, T - 1500 * M, T, false, true), "a late mark from before the break is genuine");
        ok(!WatchMark.taken(true, fri, thu, T - M, T, false, true), "a break still open covers the days since the app was opened");
        ok(WatchMark.taken(true, fri, thu, T - M, T, false, false), "with no break, those days are taken");
        ok(WatchMark.taken(true, thu, "", 0, T, false, false), "nothing known about the time: the app decides");
        ok(WatchMark.taken(false, thu, thu, T + 60 * M, T, true, true), "a mark can always be taken back");
        ok(WatchMark.newer(T - 5, T) == T && WatchMark.newer(T + 9 * M, T) == T + 9 * M + 1, "the answer is newer than the mark, even from a watch that runs ahead");

        // The next time on the watch, minute by minute, against the plain list of three days' times.
        Object[][] towns = {{21.4225, 39.8262, "Asia/Riyadh"}, {6.5244, 3.3792, "Africa/Lagos"}, {59.3293, 18.0686, "Europe/Stockholm"},
                {64.1466, -21.9426, "Atlantic/Reykjavik"}, {-33.8688, 151.2093, "Australia/Sydney"}};
        for (Object[] at : towns)
            for (long day0 : new long[]{T, T + 160 * 1440 * M}) {
                PrayerCalc.Opts o = new PrayerCalc.Opts();
                o.lat = (Double) at[0]; o.lng = (Double) at[1]; o.tz = (String) at[2];
                boolean same = true, sunrise = false;
                for (long t = day0; t < day0 + 1440 * M; t += M) {
                    PrayerCalc.Day y = PrayerCalc.dayAt(t, -1, o), d = PrayerCalc.dayAt(t, 0, o), m = PrayerCalc.dayAt(t, 1, o);
                    com.adhkar.app.wear.NextTime got = com.adhkar.app.wear.NextTime.of(t, y, d, m);
                    long want = Long.MAX_VALUE;
                    for (PrayerCalc.Day x : new PrayerCalc.Day[]{y, d, m}) for (String k : PrayerCalc.ORDER) if (x.get(k) > t) want = Math.min(want, x.get(k));
                    if (got.at != want || got.previous > t || got.previous < t - 1440 * M) same = false;
                    if (t >= d.fajr && t < d.sunrise) { sunrise = true; if (!got.key.equals("sunrise")) same = false; }
                }
                ok(same && sunrise, "the next time is right all day, sunrise after Fajr, in " + at[2]);
            }

        System.out.println("native: " + (done - bad) + " passed, " + bad + " failed; worst moon difference " + String.format("%.5f", worst));
        if (bad > 0) System.exit(1);
    }
    static double turn(double d) { d = Math.abs(d % 360); return Math.min(d, 360 - d); }
}
