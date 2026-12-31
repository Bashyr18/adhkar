package com.adhkar.app;

/** One-shot alarms. Revoking exact access removes exact alarms and stops the process.
 *  Keep a different, inexact intent behind the next wake-up, or behind the face alone
 *  when there is nothing to ring. A normal tick replaces it before it can fire. */
final class AlarmPlan {
    interface Clock {
        void tick(long at, boolean exact);
        void face(long at, boolean exact);
        void rescue(long at, boolean wake);
    }

    static long snoozeAt(String id, String stored, long at, long start, long expires) {
        return id.equals(stored) && at >= start && at < expires ? at : 0;
    }

    /* Whether the evening's question is asked, `gap` days after a prayer was last written down: every evening at first,
       then on Fridays alone, and after five of them not at all (the same rule as A.logAsks in logging.js). */
    static boolean asks(int gap, boolean friday) {
        return gap <= 3 || friday && gap <= 35;
    }

    static void arm(Clock clock, long next, long seen, boolean exact) {
        boolean wake = next != Long.MAX_VALUE;
        try {
            clock.tick(next, exact);
        } catch (SecurityException denied) {
            if (!exact) throw denied;
            exact = false;
            clock.tick(next, false);
        }
        long first = wake ? next : seen;
        clock.rescue(exact && first != Long.MAX_VALUE ? first + 60000L : Long.MAX_VALUE, wake);
        long face = seen < next ? seen : Long.MAX_VALUE;
        try {
            clock.face(face, exact);
        } catch (SecurityException denied) {
            if (!exact) throw denied;
            clock.face(face, false);
        }
    }
}
