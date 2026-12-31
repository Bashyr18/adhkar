package com.adhkar.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Native-side state: the config mirrored from the web app (via sync) plus widget counters. */
final class Store {
    private Store() {}
    private static final String PREFS = "adhkar";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static void saveConfig(Context c, String json) { prefs(c).edit().putString("config", json).apply(); }

    static JSONObject config(Context c) {
        JSONObject j; try { j = new JSONObject(prefs(c).getString("config", "{}")); } catch (Exception e) { j = new JSONObject(); }
        L.ar = "ar".equals(j.optString("lang"));
        return j;
    }

    /** Prayer options, or null when no location is set. */
    static PrayerCalc.Opts opts(JSONObject cfg) {
        JSONObject loc = cfg.optJSONObject("loc");
        if (loc == null || !loc.has("lat")) return null;
        PrayerCalc.Opts o = new PrayerCalc.Opts();
        o.lat = loc.optDouble("lat"); o.lng = loc.optDouble("lng"); o.tz = loc.optString("tz", "");
        JSONObject calc = cfg.optJSONObject("calc");
        if (calc != null) {
            o.method = calc.optString("method", "mwl"); o.asr = calc.optString("asr", "std"); o.highLat = calc.optString("highLat", "angle");
            JSONObject a = calc.optJSONObject("adj");
            if (a != null) for (int i = 0; i < 6; i++) o.adj[i] = a.optInt(PrayerCalc.ORDER[i], 0);
        }
        o.hijriAdj = cfg.optInt("hijriAdj", 0);
        JSONObject off = cfg.optJSONObject("offsets");
        if (off != null) { o.ds = off.optInt("ds", 20); o.de = off.optInt("de", 15); }
        return o;
    }

    static String locName(JSONObject cfg) { JSONObject l = cfg.optJSONObject("loc"); return l == null ? "" : l.optString("name", ""); }

    static String fmtTime(JSONObject cfg, PrayerCalc.Opts o, long ms) {
        boolean h24 = cfg.optBoolean("h24", false);
        SimpleDateFormat f = new SimpleDateFormat(h24 ? "HH:mm" : "h:mm a", Locale.US);
        f.setTimeZone(PrayerCalc.zone(o));
        String s = f.format(new Date(ms));
        if (L.ar) return L.n(h24 ? s : s.replace(" AM", " ص").replace(" PM", " م"));
        return h24 ? s : s.replace("AM", "am").replace("PM", "pm");
    }

    static String name(String k) { return L.prayer(k); }

    /** Resolved iqāmah timestamp (ms): DST-safe civil wall-clock HH:MM (fall-fold canonical), else adhān + offset min. */
    private static boolean matchesCivil(TimeZone tz, long ms, int y, int m, int d, int hh, int mm) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(ms);
        return c.get(Calendar.YEAR) == y && c.get(Calendar.MONTH) == m - 1 && c.get(Calendar.DAY_OF_MONTH) == d
                && c.get(Calendar.HOUR_OF_DAY) == hh && c.get(Calendar.MINUTE) == mm;
    }

    private static long civilMs(TimeZone tz, int y, int m, int d, int hh, int mm, long minMs) {
        try {
            Calendar cal = Calendar.getInstance(tz);
            cal.setLenient(false);
            cal.clear();
            cal.set(y, m - 1, d, hh, mm, 0);
            long ms = cal.getTimeInMillis();
            if (!matchesCivil(tz, ms, y, m, d, hh, mm)) return Long.MIN_VALUE;
            /* Fall-back DST fold: collect matching wall-clock occurrences chronologically, pick earliest >= minMs */
            long[] cands = {ms - 3600000L, ms, ms + 3600000L};
            long first = Long.MIN_VALUE;
            for (long cand : cands) {
                if (!matchesCivil(tz, cand, y, m, d, hh, mm)) continue;
                if (first == Long.MIN_VALUE) first = cand;
                if (cand >= minMs) return cand;
            }
            return first;
        } catch (Exception ignored) { }
        return Long.MIN_VALUE;
    }

    private static long iqamaUpper(PrayerCalc.Day d, String k) {
        switch (k) {
            case "fajr": return d.sunrise;
            case "dhuhr": return d.asr;
            case "asr": return d.maghrib;
            case "maghrib": return d.isha;
            default: return d.nextFajr;
        }
    }

    static long iqamaTime(JSONObject cfg, PrayerCalc.Opts o, PrayerCalc.Day d, String k) {
        long at = d.get(k);
        long ub = iqamaUpper(d, k);
        JSONObject iq = cfg == null ? null : cfg.optJSONObject("iqama");
        boolean on = iq != null && iq.optBoolean("on");
        int off = on ? iq.optInt(k, 15) : 20;
        if (on && "fixed".equals(iq.optString("mode"))) {
            JSONObject fx = iq.optJSONObject("fixed");
            String hm = fx == null ? "" : fx.optString(k, "");
            if (hm.matches("(?:[01]\\d|2[0-3]):[0-5]\\d")) {
                int hh = Integer.parseInt(hm.substring(0, 2)), mm = Integer.parseInt(hm.substring(3, 5));
                TimeZone tz = PrayerCalc.zone(o);
                long fxMs = civilMs(tz, d.y, d.m, d.d, hh, mm, at);
                if ("isha".equals(k) && (fxMs == Long.MIN_VALUE || fxMs < at)) {
                    Calendar nxt = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
                    nxt.clear(); nxt.set(d.y, d.m - 1, d.d); nxt.add(Calendar.DATE, 1);
                    fxMs = civilMs(tz, nxt.get(Calendar.YEAR), nxt.get(Calendar.MONTH) + 1, nxt.get(Calendar.DAY_OF_MONTH), hh, mm, at);
                }
                if (fxMs != Long.MIN_VALUE && fxMs >= at && (ub <= 0 || fxMs < ub)) return fxMs;
            }
        }
        long res = at + off * 60000L;
        if (ub > at && res >= ub) res = Math.max(at, ub - 60000L);
        return res;
    }

    private static final String[] HM_AR = {"محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"};
    private static final String[] HM = {"Muḥarram", "Ṣafar", "Rabīʿ al-Awwal", "Rabīʿ al-Ākhir", "Jumādā al-Ūlā", "Jumādā al-Ākhirah", "Rajab", "Shaʿbān", "Ramaḍān", "Shawwāl", "Dhū al-Qaʿdah", "Dhū al-Ḥijjah"};

    static String hijriName(int month) { return month < 1 || month > 12 ? "" : (L.ar ? HM_AR : HM)[month - 1]; }
    static String hijri(JSONObject cfg, PrayerCalc.Opts o) { return hijri(cfg, o, 0); }
    static String hijri(JSONObject cfg, PrayerCalc.Opts o, int dayOffset) {
        try {
            Calendar now = Calendar.getInstance(o == null ? TimeZone.getDefault() : PrayerCalc.zone(o));
            now.add(Calendar.DATE, dayOffset);
            android.icu.util.IslamicCalendar ic = new android.icu.util.IslamicCalendar();
            ic.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
            android.icu.util.Calendar g = android.icu.util.Calendar.getInstance(android.icu.util.TimeZone.getTimeZone("UTC"));
            g.clear(); g.set(now.get(Calendar.YEAR), now.get(Calendar.MONTH), now.get(Calendar.DAY_OF_MONTH), 12, 0, 0);
            g.add(android.icu.util.Calendar.DATE, cfg.optInt("hijriAdj", 0));
            ic.setTimeZone(android.icu.util.TimeZone.getTimeZone("UTC"));
            ic.setTimeInMillis(g.getTimeInMillis());
            int m = ic.get(android.icu.util.Calendar.MONTH);
            int dn = ic.get(android.icu.util.Calendar.DAY_OF_MONTH) + held(cfg, now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH));
            if (L.ar) return L.n(dn + " " + HM_AR[m] + " " + ic.get(android.icu.util.Calendar.YEAR) + " هـ");
            return dn + " " + HM[m] + " " + ic.get(android.icu.util.Calendar.YEAR);
        } catch (Throwable t) { return ""; }
    }

    /** 1 on the day a month of 29 was corrected to have 30 (hijriHold, from the app), else 0 */
    private static int held(JSONObject cfg, int y, int m, int d) {
        return String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", y, m, d).equals(cfg.optString("hijriHold", "")) ? 1 : 0;
    }

    /** Day of the Hijri month of a civil date, with the user's adjustment */
    static int hijriDay(JSONObject cfg, int y, int m, int d) {
        try {
            return hijriDate(cfg, y, m, d).get(android.icu.util.Calendar.DAY_OF_MONTH) + held(cfg, y, m, d);
        } catch (Throwable t) { return 0; }
    }

    private static android.icu.util.IslamicCalendar hijriDate(JSONObject cfg, int y, int m, int d) {
            android.icu.util.IslamicCalendar ic = new android.icu.util.IslamicCalendar();
            ic.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
            ic.setTimeZone(android.icu.util.TimeZone.getTimeZone("UTC"));
            android.icu.util.Calendar g = android.icu.util.Calendar.getInstance(android.icu.util.TimeZone.getTimeZone("UTC"));
            g.clear(); g.set(y, m - 1, d, 12, 0, 0); g.add(android.icu.util.Calendar.DATE, cfg.optInt("hijriAdj", 0));
            ic.setTimeInMillis(g.getTimeInMillis());
            return ic;
    }

    /** Hijri month (1–12) of a civil date, with the user's adjustment */
    static int hijriMonth(JSONObject cfg, int y, int m, int d) {
        try {
            return hijriDate(cfg, y, m, d).get(android.icu.util.Calendar.MONTH) + 1;
        } catch (Throwable t) { return 0; }
    }

    /** A fast kept today or planned for that day, outside Ramaḍān. */
    static boolean fastPlanned(JSONObject cfg, PrayerCalc.Day d) {
        String key = PrayerCalc.key(d);
        if (key.equals(cfg.optString("fastToday"))) return true;
        org.json.JSONArray plan = cfg.optJSONArray("fastPlan");
        for (int i = 0; plan != null && i < plan.length(); i++) if (key.equals(plan.optString(i))) return !noFastDay(cfg, d.y, d.m, d.d);
        return false;
    }

    static boolean noFastDay(JSONObject cfg, int y, int m, int d) {
        try {
            android.icu.util.IslamicCalendar h = hijriDate(cfg, y, m, d);
            int month = h.get(android.icu.util.Calendar.MONTH) + 1, day = h.get(android.icu.util.Calendar.DAY_OF_MONTH);
            return (month == 10 && day == 1) || (month == 12 && day >= 10 && day <= 13);
        } catch (Throwable t) { return false; }
    }

    static String todayKey(PrayerCalc.Opts o) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(o == null ? TimeZone.getDefault() : PrayerCalc.zone(o));
        return f.format(new Date());
    }

    /* ---- tracker widget: taps, resets and rounds finished on the fingers, kept in order (each with its phrase and
       day) until the app takes them. The widget shows the app's last state with these applied on top. ---- */
    static synchronized void trackerEvent(Context c, String kind, String id, int n, String day) {
        SharedPreferences sp = prefs(c);
        try {
            org.json.JSONArray ev = new org.json.JSONArray(sp.getString("tEvents", "[]"));
            JSONObject last = ev.length() > 0 ? ev.optJSONObject(ev.length() - 1) : null;
            /* consecutive taps of one phrase on one day fold into one event */
            if ("tap".equals(kind) && last != null && "tap".equals(last.optString("k")) && id.equals(last.optString("id")) && day.equals(last.optString("d")))
                last.put("n", last.optInt("n") + n);
            else if (ev.length() < 500) ev.put(new JSONObject().put("k", kind).put("id", id).put("n", n).put("d", day).put("t", System.currentTimeMillis()));
            sp.edit().putString("tEvents", ev.toString()).apply();
        } catch (Exception ignored) { }
    }
    /** The last count is taken back, one tap or a whole round, if the app has not filed it yet. */
    static synchronized void trackerUndo(Context c) {
        SharedPreferences sp = prefs(c);
        try {
            org.json.JSONArray ev = new org.json.JSONArray(sp.getString("tEvents", "[]"));
            JSONObject last = ev.length() > 0 ? ev.optJSONObject(ev.length() - 1) : null;
            if (last == null) return;
            if ("tap".equals(last.optString("k")) && last.optInt("n") > 1) last.put("n", last.optInt("n") - 1);
            else if ("tap".equals(last.optString("k")) || "round".equals(last.optString("k"))) ev.remove(ev.length() - 1);
            else return;
            sp.edit().putString("tEvents", ev.toString()).apply();
        } catch (Exception ignored) { }
    }
    static org.json.JSONArray trackerEvents(Context c) {
        try { return new org.json.JSONArray(prefs(c).getString("tEvents", "[]")); } catch (Exception e) { return new org.json.JSONArray(); }
    }
    // A single held batch per channel survives process death. New arrivals go
    // into the live queue and are drained after the state mirror acknowledges it.
    static synchronized String hold(SharedPreferences sp, String key, String rows, SharedPreferences.Editor edit) {
        String held = sp.getString(key + ".held", "");
        if (!held.isEmpty()) return held;
        if ("[]".equals(rows)) return rows;
        try {
            String batch = new JSONObject().put("id", java.util.UUID.randomUUID().toString())
                    .put("items", new org.json.JSONArray(rows)).toString();
            edit.putString(key, "[]").putString(key + ".held", batch).commit();
            return batch;
        } catch (Exception invalid) { return "[]"; }
    }
    static synchronized boolean ackEvents(Context c, String json) {
        SharedPreferences sp = prefs(c);
        boolean again = false;
        try {
            JSONObject receipts = new JSONObject(json).optJSONObject("receipts");
            if (receipts == null) return false;
            for (String key : new String[]{"wEvents", "shelfEvents", "tEvents"}) {
                String held = sp.getString(key + ".held", "");
                if (held.isEmpty() || !new JSONObject(held).getString("id").equals(receipts.optString(key))) continue;
                sp.edit().remove(key + ".held").commit();
                again |= !"[]".equals(sp.getString(key, "[]"));
            }
        } catch (Exception ignored) { }
        return again;
    }
    static synchronized String takeTracker(Context c, String curId) {
        SharedPreferences sp = prefs(c); String ev = sp.getString("tEvents", "[]");
        int legacy = sp.getInt("wTally", 0);   /* taps from the previous widget, which counted one phrase */
        if (legacy > 0 && curId != null) {
            try { org.json.JSONArray a = new org.json.JSONArray(ev); a.put(new JSONObject().put("k", "tap").put("id", curId).put("n", legacy).put("d", todayKey(null))); ev = a.toString(); } catch (Exception ignored) { }
        }
        return hold(sp, "tEvents", ev, sp.edit().remove("wTally").remove("wCount").remove("tArm"));
    }
    /* ---- prayers logged from the widget: shown immediately, handed to the app as events ---- */
    static synchronized boolean togglePrayed(Context c, String day, String p, boolean current) {
        SharedPreferences sp = prefs(c);
        try {
            JSONObject w = new JSONObject(sp.getString("wPrayed", "{}"));
            /* today and yesterday can both be marked: only days older than these two are let go */
            JSONObject d = w.optJSONObject(day);
            if (d == null) {
                java.util.TreeSet<String> days = new java.util.TreeSet<>();
                for (java.util.Iterator<String> it = w.keys(); it.hasNext(); ) days.add(it.next());
                days.add(day);
                while (days.size() > 2) w.remove(days.pollFirst());
                d = new JSONObject();
                /* a late mark from the watch, for an older day, goes to the app alone */
                if (days.contains(day)) w.put(day, d);
            }
            boolean on = !current; d.put(p, on);
            org.json.JSONArray ev = new org.json.JSONArray(sp.getString("wEvents", "[]"));
            ev.put(new JSONObject().put("d", day).put("p", p).put("on", on));
            sp.edit().putString("wPrayed", w.toString()).putString("wEvents", ev.toString()).apply();
            return on;
        } catch (Exception e) { return current; }
    }
    /** The last day with a prayer written down, counting what the widgets and notices hold for the app. */
    static String lastLogged(Context c, String known) {
        try {
            JSONObject w = new JSONObject(prefs(c).getString("wPrayed", "{}"));
            for (java.util.Iterator<String> it = w.keys(); it.hasNext(); ) {
                String day = it.next();
                if (day.compareTo(known) > 0 && w.optJSONObject(day).toString().contains("true")) known = day;
            }
        } catch (Exception ignored) { }
        return known;
    }
    static int daysApart(String from, String to) {
        try { return (int) java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.parse(from), java.time.LocalDate.parse(to)); }
        catch (RuntimeException e) { return 0; }
    }
    /** null = no widget override for that prayer */
    static Boolean widgetPrayed(Context c, String day, String p) {
        try { JSONObject d = new JSONObject(prefs(c).getString("wPrayed", "{}")).optJSONObject(day); return d != null && d.has(p) ? Boolean.valueOf(d.optBoolean(p)) : null; } catch (Exception e) { return null; }
    }
    static synchronized String takeEvents(Context c) {
        SharedPreferences sp = prefs(c); String ev = sp.getString("wEvents", "[]");
        return hold(sp, "wEvents", ev, sp.edit().putString("wPrayed", "{}"));
    }
    /* dhikr counted from the floating reminder, per phrase, the minute and the day it was counted on where the person
       was ("id|ms|day"), so the app files each count under its own day even after a journey; kept until the app takes them */
    static synchronized void bumpNudge(Context c, String id, int amount) {
        try {
            String day; try { day = todayKey(opts(config(c))); } catch (Exception e) { day = todayKey(null); }
            String k = id + "|" + (System.currentTimeMillis() / 60000L * 60000L) + "|" + day;
            JSONObject o = new JSONObject(prefs(c).getString("nTally", "{}"));
            o.put(k, o.optInt(k, 0) + amount);
            prefs(c).edit().putString("nTally", o.toString()).apply();
        } catch (Exception ignored) { }
    }
    /* the tally is handed over in numbered batches. A batch stays here until the app says it has saved it (ack), so a
       count is never lost if the app is closed between taking and saving; the app skips a batch it already holds */
    /** The app's state was written to disk: if it holds the id of the batch kept here, that batch is safe and goes. */
    static synchronized void ackNudge(Context c, String state) {
        try {
            SharedPreferences sp = prefs(c);
            String id = new JSONObject(sp.getString("nHeld", "{}")).optString("@batch", "");
            if (!id.isEmpty() && state != null && state.contains("\"" + id + "\"")) sp.edit().putString("nHeld", "{}").commit();
        } catch (Exception ignored) { }
    }
    static synchronized String takeNudge(Context c, String ack) {
        SharedPreferences sp = prefs(c);
        String oldHeld = sp.getString("nHeld", "{}"), oldTally = sp.getString("nTally", "{}");
        try {
            JSONObject held = new JSONObject(oldHeld);
            String hid = held.optString("@batch", "");
            if (!hid.isEmpty() && hid.equals(ack)) { held = new JSONObject(); hid = ""; }
            JSONObject fresh = new JSONObject(oldTally);
            if (hid.isEmpty() && fresh.length() > 0) {
                held = fresh; held.put("@batch", java.util.UUID.randomUUID().toString());
                fresh = new JSONObject();
            }
            String nh = held.toString(), nt = fresh.toString();
            if (!nh.equals(oldHeld) || !nt.equals(oldTally)) {
                if (!sp.edit().putString("nHeld", nh).putString("nTally", nt).commit()) {
                    /* not on disk: put the old pair back and hand out nothing, so the same taps can never come twice */
                    sp.edit().putString("nHeld", oldHeld).putString("nTally", oldTally).commit();
                    held = new JSONObject();
                }
            }
            JSONObject o = new JSONObject(held.toString());
            o.put("@last", sp.getLong("nudgeLast", 0));
            o.put("@turn", sp.getInt("nudgeTurn", 0));
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
}
