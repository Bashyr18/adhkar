package com.adhkar.app;

import java.nio.file.*;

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
        System.out.println("native: " + (done - bad) + " passed, " + bad + " failed; worst moon difference " + String.format("%.5f", worst));
        if (bad > 0) System.exit(1);
    }
    static double turn(double d) { d = Math.abs(d % 360); return Math.min(d, 360 - d); }
}
