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

/** What the page keeps beside the widgets: the words of the sessions and the days of the calendar. What is counted or
 *  planned here waits as events until the app takes them; until then it is laid over what the app last reported. */
final class Shelf {
    private Shelf() {}
    static final String[] SESSIONS = {"morning", "evening", "salah", "sleep"};
    private static final java.util.Map<String, JSONObject> held = new java.util.concurrent.ConcurrentHashMap<>();

    static void put(Context c, String name, String json) {
        if (!"book".equals(name) && !"days".equals(name) || json == null) return;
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
            JSONArray ev = new JSONArray(sp.getString("shelfEvents", "[]"));
            JSONObject last = ev.length() > 0 ? ev.optJSONObject(ev.length() - 1) : null;
            if (last != null && "cnt".equals(e.optString("k")) && "cnt".equals(last.optString("k")) && e.optString("id").equals(last.optString("id"))
                    && e.optString("ck").equals(last.optString("ck")) && e.optString("d").equals(last.optString("d")))
                last.put("n", last.optInt("n") + e.optInt("n"));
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
        if (!"[]".equals(ev)) sp.edit().putString("shelfEvents", "[]").commit();
        return ev;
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
