package com.adhkar.app;

/** The app's language on the native side (notifications, widgets, the floating dhikr, toasts). The web app syncs
 *  "lang" with its config; every read of the config refreshes it, so text built after a read is in that language. */
final class L {
    private L() { }
    static volatile boolean ar;

    static String t(String en, String arabic) { return ar ? arabic : en; }

    /** Eastern Arabic digits in Arabic, unchanged in English */
    static String n(String s) {
        if (!ar || s == null) return s;
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) { char ch = s.charAt(i); b.append(ch >= '0' && ch <= '9' ? (char) ('٠' + (ch - '0')) : ch); }
        return b.toString();
    }
    static String n(long v) { return n(String.valueOf(v)); }

    static String prayer(String k) { return prayer(k, ar); }

    static String prayer(String k, boolean arabic) {
        switch (k) {
            case "fajr": return arabic ? "الفجر" : "Fajr"; case "sunrise": return arabic ? "الشروق" : "Sunrise"; case "dhuhr": return arabic ? "الظهر" : "Dhuhr";
            case "asr": return arabic ? "العصر" : "ʿAṣr"; case "maghrib": return arabic ? "المغرب" : "Maghrib"; default: return arabic ? "العشاء" : "ʿIshāʾ";
        }
    }
}
