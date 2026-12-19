package com.adhkar.app;

/**
 * Whether the adhkār may start reciting by themselves at this moment. Nothing of Android in here, so every rule is
 * tested on its own (tools/native-test.sh). The rule behind the rules: sound never takes anyone by surprise; when in
 * doubt the ordinary reminder comes instead.
 */
final class ReciteGuard {
    private ReciteGuard() {}
    /** start now; ask again in a few minutes; give the ordinary reminder instead */
    static final int GO = 0, WAIT = 1, NOTICE = 2;
    static final long MIN = 60000L, RETRY = 3 * MIN, PATIENCE = 35 * MIN, LATE = 2 * MIN;

    static final class Now {
        /** the reminder's own time, the moment it was put off to (0: never), the end of its window, and the clock */
        long due, hold, end, now;
        /** rung by its own exact alarm, or with the app open in front of you; anything else may not start sound */
        boolean awake;
        boolean call, otherSound, prayerQuiet, reading;
        boolean doNotDisturb, ringerSilent, silentAllowed, volumeZero;
        boolean headphonesOnly, headphones;
    }

    static int decide(Now n) {
        long from = Math.max(n.due, n.hold);
        if (n.now < from) return WAIT;
        if (!n.awake || n.now - from > LATE || n.now >= n.end) return NOTICE;
        if (n.doNotDisturb || n.volumeZero) return NOTICE;
        if (n.ringerSilent && !n.silentAllowed) return NOTICE;
        if (n.headphonesOnly && !n.headphones) return NOTICE;
        if (n.call || n.otherSound || n.prayerQuiet || n.reading)
            return n.now + RETRY - n.due <= PATIENCE && n.now + RETRY < n.end ? WAIT : NOTICE;
        return GO;
    }
}
