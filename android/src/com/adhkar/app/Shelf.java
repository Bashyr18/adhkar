package com.adhkar.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** What the page keeps beside the widgets: the words of the sessions, the days of the calendar and the Qurʾān still to be
 *  read. What is counted, read or
 *  planned here waits as events until the app takes them; until then it is laid over what the app last reported. */
final class Shelf {
    private Shelf() {}
    static final String[] SESSIONS = {"morning", "evening", "salah", "sleep"};
    private static final java.util.Map<String, JSONObject> held = new java.util.concurrent.ConcurrentHashMap<>();

    static void put(Context c, String name, String json) {
        if (!"book".equals(name) && !"days".equals(name) && !"quran".equals(name) || json == null) return;
        android.util.AtomicFile f = new android.util.AtomicFile(new File(c.getFilesDir(), "shelf-" + name + ".json"));
        FileOutputStream out = null;
        try {
            JSONObject o = new JSONObject(json);
            out = f.startWrite();
            out.write(json.getBytes(StandardCharsets.UTF_8));
            f.finishWrite(out);
            held.put(name, o);
        } catch (Exception e) {
            if (out != null) f.failWrite(out);
            android.util.Log.w("Adhkar", "shelf " + name, e);
        }
    }
    private static JSONObject read(Context c, String name) {
        JSONObject o = held.get(name);
        if (o != null) return o;
        File f = new File(c.getFilesDir(), "shelf-" + name + ".json");
        o = new JSONObject();
        if (f.exists()) try (FileInputStream in = new android.util.AtomicFile(f).openRead()) {
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream((int) f.length());
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
            o = new JSONObject(b.toString("UTF-8"));
        } catch (Exception e) { android.util.Log.w("Adhkar", "shelf " + name, e); }
        held.put(name, o);
        return o;
    }

    /* ---- events ---- */
    static synchronized void event(Context c, JSONObject e) {
        SharedPreferences sp = Store.prefs(c);
        try {
            e.put("at", System.currentTimeMillis());
            JSONArray ev = new JSONArray(sp.getString("shelfEvents", "[]"));
            JSONObject last = ev.length() > 0 ? ev.optJSONObject(ev.length() - 1) : null;
            if (last != null && "cnt".equals(e.optString("k")) && "cnt".equals(last.optString("k")) && e.optString("id").equals(last.optString("id"))
                    && e.optString("ck").equals(last.optString("ck")) && e.optString("d").equals(last.optString("d")))
                last.put("n", last.optInt("n") + e.optInt("n"));
            else if (last != null && "qs".equals(e.optString("k")) && "qs".equals(last.optString("k")) && e.optString("x").equals(last.optString("x")))
                ev.put(ev.length() - 1, e);
            else if (ev.length() < 800) ev.put(e);
            sp.edit().putString("shelfEvents", ev.toString()).commit();
        } catch (Exception ignored) { }
    }
    static JSONArray events(Context c) {
        try { return new JSONArray(Store.prefs(c).getString("shelfEvents", "[]")); } catch (Exception e) { return new JSONArray(); }
    }
    static synchronized String take(Context c) {
        SharedPreferences sp = Store.prefs(c);
        String ev = sp.getString("shelfEvents", "[]");
        return Store.hold(sp, "shelfEvents", ev, sp.edit());
    }

    /* ---- the sessions ---- */
    static final class Item {
        String uid, id, title, ar, en, src;
        int target, n;
        boolean quran, flag;
        boolean done() { return n >= target; }
    }
    /** One session as it stands today: every remembrance with what has been said of it. */
    static final class Session {
        String key, title = "";
        final List<Item> items = new ArrayList<>();
        boolean complete() { for (Item i : items) if (!i.done()) return false; return !items.isEmpty(); }
        int done() { int n = 0; for (Item i : items) if (i.done()) n++; return n; }
        float frac() {
            int all = 0, said = 0;
            for (Item i : items) { all += i.target; said += Math.min(i.n, i.target); }
            return all == 0 ? 0 : said / (float) all;
        }
        int open() { for (int i = 0; i < items.size(); i++) if (!items.get(i).done()) return i; return 0; }
    }
    static Session session(Context c, JSONObject cfg, String day, String key) {
        Session s = new Session();
        s.key = key;
        JSONObject book = read(c, "book"), sets = book.optJSONObject("sets"), all = book.optJSONObject("items");
        JSONObject set = sets == null ? null : sets.optJSONObject(key);
        if (set == null || all == null) return s;
        s.title = set.optString("t");
        JSONObject cnt = cfg.optJSONObject("cnt"), today = cfg.optJSONObject("today");
        cnt = cnt == null || today == null || !day.equals(today.optString("key")) ? null : cnt.optJSONObject(key);
        JSONArray list = set.optJSONArray("i"), ev = events(c);
        for (int i = 0; list != null && i < list.length(); i++) {
            JSONArray r = list.optJSONArray(i);
            JSONObject w = r == null ? null : all.optJSONObject(r.optString(0));
            if (w == null) continue;
            Item x = new Item();
            x.uid = r.optString(0); x.id = r.optString(1); x.target = Math.max(1, r.optInt(2, 1)); x.flag = r.optInt(3) == 1;
            x.title = w.optString("t"); x.ar = w.optString("ar"); x.en = w.optString("en"); x.src = w.optString("s"); x.quran = w.optInt("q") == 1;
            x.n = cnt == null ? 0 : cnt.optInt(x.id);
            for (int j = 0; j < ev.length(); j++) {
                JSONObject e = ev.optJSONObject(j);
                if (e != null && "cnt".equals(e.optString("k")) && day.equals(e.optString("d")) && key.equals(e.optString("ck")) && x.id.equals(e.optString("id")))
                    x.n += e.optInt("n");
            }
            x.n = Math.max(0, Math.min(x.target, x.n));
            s.items.add(x);
        }
        return s;
    }

    /** When a session may be counted, as A.adhkarGate has it: 0 while it is open, else the time it opens. */
    static long gate(JSONObject cfg, PrayerCalc.Opts o, long now, PrayerCalc.Day yesterday, PrayerCalc.Day d, PrayerCalc.Day tomorrow, String key) {
        if (o == null) return 0;
        if (key.startsWith("salah-")) return d.get(key.substring(6)) <= now ? 0 : d.get(key.substring(6));
        if ("morning".equals(key)) return now >= start(cfg, d, key) && now < d.dhuhr ? 0 : start(cfg, now < d.dhuhr ? d : tomorrow, key);
        if ("evening".equals(key)) {
            long late = 90 * 60000L;
            if (now < yesterday.isha + late || now >= start(cfg, d, key) && now < d.isha + late) return 0;
            return start(cfg, now < d.isha ? d : tomorrow, key);
        }
        return 0;
    }
    static long start(JSONObject cfg, PrayerCalc.Day d, String key) {
        JSONObject n = cfg.optJSONObject("notif");
        n = n == null ? null : n.optJSONObject(key);
        String from = n == null ? "" : n.optString("from");
        return "morning".equals(key) ? "sunrise".equals(from) ? d.sunrise : d.fajr : "maghrib".equals(from) ? d.maghrib : d.asr;
    }

    /* ---- the Qurʾān ---- */
    /** Where the reader is, as the app last had it, with every page marked here since laid over it. */
    static final class Reading {
        boolean on, soon, late, byPrayer, undo;
        int page = 1, sura = 1, left, read, now, share;
        String name = "", end = "";
        int togo() { return Math.max(0, share - now); }
    }
    static Reading reading(Context c, String today) {
        Reading r = new Reading();
        JSONObject o = read(c, "quran"), kh = o.optJSONObject("kh");
        JSONArray up = o.optJSONArray("up"), ev = events(c);
        java.util.Set<Integer> had = new java.util.HashSet<>();
        int since = 0;
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i);
            if (e == null || !"qp".equals(e.optString("k")) || !had.add(e.optInt("p"))) continue;
            if (today.equals(e.optString("d"))) since++;
        }
        r.undo = !had.isEmpty();
        for (int i = 0; up != null && i < up.length(); i++) {
            JSONArray p = up.optJSONArray(i);
            if (p == null || had.contains(p.optInt(0))) continue;
            r.page = p.optInt(0, 1); r.sura = p.optInt(1, 1); r.name = p.optString(2);
            break;
        }
        if (kh == null) return r;
        r.on = true;
        r.end = kh.optString("end");
        r.byPrayer = "prayer".equals(kh.optString("by"));
        r.left = Math.max(0, kh.optInt("left") - had.size());
        r.read = kh.optInt("read") + had.size();
        r.now = (today.equals(o.optString("d")) ? kh.optInt("now") : 0) + since;
        r.soon = today.compareTo(kh.optString("start")) < 0;
        r.late = today.compareTo(r.end) > 0 && r.left > 0;
        int days = Math.max(1, between(today, r.end) + 1);
        /* the day's share as the page has it: from what was left this morning */
        if (!r.soon && !r.late) r.share = (r.left + r.now + days - 1) / days;
        return r;
    }
    static int between(String a, String b) {
        try { return (int) (java.time.LocalDate.parse(b).toEpochDay() - java.time.LocalDate.parse(a).toEpochDay()); } catch (RuntimeException e) { return 0; }
    }
    /** "Done" on one of the Qurʾān's notices: the day's share of the khatm is read, the others are put away for the day. */
    static synchronized void ringMark(Context c, String id, String day) {
        if (id.startsWith("qkhatm-")) {
            /* only pages the app has handed over: never one made up when they run out */
            Reading r = reading(c, day);
            JSONArray up = read(c, "quran").optJSONArray("up"), ev = events(c);
            java.util.Set<Integer> had = new java.util.HashSet<>();
            for (int i = 0; i < ev.length(); i++) { JSONObject e = ev.optJSONObject(i); if (e != null && "qp".equals(e.optString("k"))) had.add(e.optInt("p")); }
            for (int i = 0, n = r.on ? Math.min(r.togo(), r.left) : 0; up != null && i < up.length() && n > 0; i++) {
                JSONArray p = up.optJSONArray(i);
                if (p == null || !had.add(p.optInt(0))) continue;
                try { event(c, new JSONObject().put("k", "qp").put("d", day).put("p", p.optInt(0))); n--; } catch (org.json.JSONException e) { break; }
            }
        }
        Store.prefs(c).edit().putString("ringDone-" + id.substring(0, id.length() - 11), id).commit();
    }
    static boolean ringDone(Context c, String id) {
        return id.length() > 11 && id.equals(Store.prefs(c).getString("ringDone-" + id.substring(0, id.length() - 11), ""));
    }
    /** The last page marked here is taken back, while the app has not yet been told of it. */
    static synchronized void unread(Context c) {
        SharedPreferences sp = Store.prefs(c);
        try {
            JSONArray ev = new JSONArray(sp.getString("shelfEvents", "[]"));
            for (int i = ev.length() - 1; i >= 0; i--)
                if ("qp".equals(ev.optJSONObject(i).optString("k"))) { ev.remove(i); sp.edit().putString("shelfEvents", ev.toString()).commit(); return; }
        } catch (Exception ignored) { }
    }
    /** One rakʿah's passage: sūrah, first and last verse, and the page it is on. */
    static final class Passage {
        int sura, from, to, page;
        String name;
        boolean whole;
        Object id;
        String verses() { return L.n(from + (from == to ? "" : "–" + to)); }
    }
    /** The passages for a prayer read aloud: those chosen here since, or the first the app put forward. */
    static List<Passage> passages(Context c, String prayer) {
        JSONArray sets = sets(c, prayer);
        List<Passage> out = new ArrayList<>();
        JSONArray set = sets == null ? null : sets.optJSONArray(chosen(c, prayer, sets));
        for (int i = 0; set != null && i < set.length(); i++) {
            JSONArray p = set.optJSONArray(i);
            if (p == null) continue;
            Passage x = new Passage();
            x.sura = p.optInt(0); x.name = p.optString(1); x.from = p.optInt(2); x.to = p.optInt(3); x.page = p.optInt(4); x.whole = p.optInt(5) == 1; x.id = p.opt(6);
            out.add(x);
        }
        return out;
    }
    private static JSONArray sets(Context c, String prayer) {
        JSONObject lead = read(c, "quran").optJSONObject("lead");
        return lead == null ? null : lead.optJSONArray(prayer);
    }
    static int choices(Context c, String prayer) { JSONArray s = sets(c, prayer); return s == null ? 0 : s.length(); }
    private static JSONArray ids(JSONArray set) {
        JSONArray out = new JSONArray();
        for (int i = 0; set != null && i < set.length(); i++) out.put(set.optJSONArray(i).opt(6));
        return out;
    }
    private static int chosen(Context c, String prayer, JSONArray sets) {
        JSONArray ev = events(c);
        for (int i = ev.length() - 1; i >= 0; i--) {
            JSONObject e = ev.optJSONObject(i);
            if (e == null || !"qs".equals(e.optString("k")) || !prayer.equals(e.optString("x"))) continue;
            for (int j = 0; j < sets.length(); j++) if (ids(sets.optJSONArray(j)).toString().equals(String.valueOf(e.optJSONArray("set")))) return j;
        }
        return 0;
    }
    /** Another set for a prayer ("qs"), or the one shown as recited in it ("ql"). */
    static void passagesEvent(Context c, String kind, String prayer, String day) {
        JSONArray sets = sets(c, prayer);
        if (sets == null || sets.length() == 0) return;
        int at = chosen(c, prayer, sets);
        if ("qs".equals(kind)) at = (at + 1) % sets.length();
        try { event(c, new JSONObject().put("k", kind).put("d", day).put("x", prayer).put("set", ids(sets.optJSONArray(at)))); } catch (org.json.JSONException ignored) { }
    }
    static boolean recited(Context c, String prayer, String day) {
        JSONArray ev = events(c);
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i);
            if (e != null && "ql".equals(e.optString("k")) && prayer.equals(e.optString("x")) && day.equals(e.optString("d"))) return true;
        }
        return false;
    }
    /** The tarāwīḥ of the night that follows a day: [night, sūrah, name, verse, sūrah, name, verse, page, pages, rakʿahs], or null. */
    static JSONArray tarawih(Context c, String day) {
        JSONObject t = read(c, "quran").optJSONObject("tw");
        return t == null ? null : t.optJSONArray(day);
    }
    static boolean leads(Context c) { return "lead".equals(read(c, "quran").optString("role")); }

    /* ---- the days ---- */
    static final class Date {
        String key, note, hue, fast, plan;
        int day, month, year;
        boolean never, sunnah, off;
        boolean set(String today) { return key.compareTo(today) > 0 ? !plan.isEmpty() : !fast.isEmpty(); }
    }
    static List<Date> days(Context c) {
        List<Date> out = new ArrayList<>();
        JSONArray all = read(c, "days").optJSONArray("days"), ev = events(c);
        String today = Store.todayKey(Store.opts(Store.config(c)));
        for (int i = 0; all != null && i < all.length(); i++) {
            JSONArray r = all.optJSONArray(i);
            if (r == null) continue;
            Date d = new Date();
            d.key = r.optString(0); d.day = r.optInt(1); d.month = r.optInt(2); d.year = r.optInt(3);
            d.note = r.optString(4); d.hue = r.optString(5);
            int f = r.optInt(6);
            d.never = (f & 1) != 0; d.sunnah = (f & 2) != 0; d.off = (f & 4) != 0;
            d.fast = r.optString(7); d.plan = r.optString(8);
            for (int j = 0; j < ev.length(); j++) {
                JSONObject e = ev.optJSONObject(j);
                if (e == null || !"fast".equals(e.optString("k")) || !d.key.equals(e.optString("d"))) continue;
                String v = e.optBoolean("on") ? "sunnah" : "";
                if (d.key.compareTo(today) > 0) d.plan = v;
                else { d.fast = v; if (!v.isEmpty()) d.plan = ""; }
            }
            out.add(d);
        }
        return out;
    }
}
