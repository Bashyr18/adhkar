package com.adhkar.app;

import java.nio.file.*;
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

    public static void main(String[] a) throws Exception {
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

        System.out.println("native: " + (done - bad) + " passed, " + bad + " failed; worst moon difference " + String.format("%.5f", worst));
        if (bad > 0) System.exit(1);
    }
    static double turn(double d) { d = Math.abs(d % 360); return Math.min(d, 360 - d); }
}
