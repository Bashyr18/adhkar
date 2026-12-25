package com.adhkar.app;

/** Whether a prayer marked on the watch is taken. The app checks it once more when it opens (A.canLog). */
final class WatchMark {
    private WatchMark() {}
    /** The two clocks may differ a little: a mark made as the adhān begins is not called early. */
    static final long GRACE = 120_000L;

    /**
     * @param on       marked, or the mark taken back
     * @param day      the day marked, and {@code today}, the last day the app reported ("" when it has not)
     * @param at       when that prayer begins, or 0 when it is not known
     * @param excused  the app reported this very prayer as excused
     * @param onBreak  a break is open now
     */
    static boolean taken(boolean on, String day, String today, long at, long now, boolean excused, boolean onBreak) {
        if (!on) return true;
        if (at > now + GRACE) return false;
        /* an open break also covers the days since the app was last opened; a late mark from before it is genuine */
        return !excused && !(onBreak && day.compareTo(today) > 0);
    }

    /** A stamp the watch will accept over the one it sent, even when its clock is ahead. */
    static long newer(long sent, long now) { return Math.max(now, sent + 1); }
}
