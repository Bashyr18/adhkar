package com.adhkar.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** The six widgets: the prayers, the adhkār of the hour, tasbīḥ, the Hijri calendar, the Qurʾān to be read and what to
 *  recite in prayer. Each does its work where it
 *  stands; the app is told afterwards. Every one is laid out for the exact sizes the launcher gives it, so that a phone
 *  turned on its side, a foldable opened out and a tablet each have their own. */
final class Widgets {
    private Widgets() {}
    static final int PRAYER = 1, ADHKAR = 2, TASBIH = 4, DAYS = 8, QURAN = 16, LEAD = 32, ALL = 63;
    /** The first of each kind is the one the launcher lists; the others are those placed before there were four. */
    private static final Class<?>[][] KINDS = {{PrayerWidget.class, SkyWidget.class, PrayerPillWidget.class}, {AdhkarWidget.class, DhikrWidget.class}, {TasbihWidget.class}, {MoonWidget.class}, {QuranWidget.class}, {LeadWidget.class}};
    /* colours by their part; each theme has its own (Skin) */
    private static final int WHITE = -1, SOFT = -2, DIM = -3, GOLD = -4, WORDS = -5;
    private static final int SHOW = View.VISIBLE, HIDE = View.GONE;
    /** How long a choice made on a widget stands before it goes back to the present, in ms. */
    private static final long LIVE = 180000L;

    /** the app's accent, so "done" and the current prayer follow the colour the user chose */
    static int accent(JSONObject cfg) { return Ink.color(cfg.optString("accent", ""), 0xFFF1D59E); }

    private static final java.util.concurrent.ExecutorService EXEC = java.util.concurrent.Executors.newSingleThreadExecutor();
    private static final java.util.concurrent.atomic.AtomicInteger waiting = new java.util.concurrent.atomic.AtomicInteger();

    /** The existing alarm can refresh the upper row even between prayer times.
     * Return no deadline when the pill is absent, paused or has no location. */
    static long updateAll(Context c) { return update(c, ALL); }
    static synchronized long update(Context c, int kinds) {
        try {
            Schedule s = new Schedule(c);
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int k = 0; k < KINDS.length; k++) {
                if ((kinds >> k & 1) == 0) continue;
                for (Class<?> type : KINDS[k]) for (int id : m.getAppWidgetIds(new ComponentName(c, type)))
                    try { m.updateAppWidget(id, fitted(c, s, m.getAppWidgetOptions(id), 1 << k)); }
                    catch (RuntimeException e) { android.util.Log.w("Adhkar", "Cannot draw widget " + id, e); }
            }
            if (kinds == ALL) previews(c, m, s);
            return s.pair == null ? Long.MAX_VALUE : s.pair.refreshAt;
        } catch (Throwable t) { android.util.Log.w("Adhkar", "widgets", t); return Long.MAX_VALUE; }
    }

    /** After an update or a restart Android tells each widget in turn, and each call draws them all: the rest join in. */
    static void updateAllAsync(Context c, android.content.BroadcastReceiver.PendingResult pr) { refresh(c.getApplicationContext(), ALL, pr); }
    /** Drawn off the main thread, and only once for a run of calls or quick taps. */
    private static void refresh(Context app, int kinds, android.content.BroadcastReceiver.PendingResult pr) {
        waiting.accumulateAndGet(kinds, (a, b) -> a | b);
        EXEC.execute(() -> {
            try { int k = waiting.getAndSet(0); if (k != 0) update(app, k); }
            finally { if (pr != null) pr.finish(); }
        });
    }

    /** Laid out in the app's own direction, whatever language the phone itself is in. */
    private static RemoteViews face(Context c, int layout) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setInt(R.id.root, "setLayoutDirection", L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        return v;
    }
    private static RemoteViews turned(RemoteViews v, int id) {
        v.setInt(id, "setLayoutDirection", L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        return v;
    }

    static boolean enabled(Context c) { return Store.config(c).optBoolean("widgets", true); }

    private static RemoteViews paused(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_paused);
        v.setTextViewText(R.id.title, L.t("Widgets paused", "الأدوات متوقفة"));
        v.setTextViewText(R.id.sub, L.t("Open widget settings", "افتح إعدادات الأدوات"));
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/settings/device", 214));
        return v;
    }

    // One timestamp and at most three day calculations across all responsive sizes.
    // Never cache across refreshes, which may follow a location, clock or settings change.
    private static final class Schedule {
        final JSONObject cfg;
        final PrayerCalc.Opts opts;
        final long now = System.currentTimeMillis();
        final long elapsed = SystemClock.elapsedRealtime();
        private PrayerPair pair;
        PrayerPair pair() {
            if (pair == null) pair = PrayerPair.at(day(-1), day(0), day(1), now);
            return pair;
        }

        private final PrayerCalc.Day[] days = new PrayerCalc.Day[3];

        Schedule(Context c) {
            cfg = Store.config(c);
            opts = Store.opts(cfg);
        }

        PrayerCalc.Day day(int offset) {
            int i = offset + 1;
            if (days[i] == null) days[i] = PrayerCalc.dayAt(now, offset, opts);
            return days[i];
        }
    }


    /* ---- sizes ---- */
    private static RemoteViews fitted(Context c, Schedule s, Bundle b, int kind) {
        int wide0 = b.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), wide1 = b.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0);
        int high0 = b.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0), high1 = b.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (wide0 <= 0) wide0 = kind == TASBIH ? 160 : 320;
        if (high1 <= 0) high1 = kind == DAYS ? 320 : kind == ADHKAR ? 280 : 170;
        if (wide1 <= 0) wide1 = wide0;
        if (high0 <= 0) high0 = high1;
        if (Build.VERSION.SDK_INT >= 31) {
            @SuppressWarnings("deprecation") ArrayList<android.util.SizeF> given = b.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (given == null || given.isEmpty()) {
                given = new ArrayList<>();
                given.add(new android.util.SizeF(wide0, high1));
                given.add(new android.util.SizeF(wide1, high0));
            }
            Map<android.util.SizeF, RemoteViews> all = new LinkedHashMap<>();
            for (android.util.SizeF z : given)
                if (all.size() < 5 && !all.containsKey(z)) all.put(z, one(c, s, kind, (int) z.getWidth(), (int) z.getHeight()));
            return new RemoteViews(all);
        }
        RemoteViews tall = one(c, s, kind, wide0, high1);
        return wide1 == wide0 && high0 == high1 ? tall : new RemoteViews(one(c, s, kind, wide1, high0), tall);
    }
    static RemoteViews one(Context c, Schedule s, int kind, int w, int h) {
        w = Math.max(w, 90); h = Math.max(h, 40);
        if (!s.cfg.optBoolean("widgets", true)) return paused(c);
        switch (kind) {
            case PRAYER: return prayer(c, s, w, h);
            case ADHKAR: return adhkar(c, s, w, h);
            case TASBIH: return tasbih(c, s, w, h);
            case QURAN: return quran(c, s, w, h);
            case LEAD: return lead(c, s, w, h);
            default: return days(c, s, w, h);
        }
    }

    /** The colours of a face in the app's own theme. Where the app follows the phone, both are handed over and the
     *  launcher turns from one to the other by itself (Android 12), without waking the app. */
    static final class Skin {
        final boolean both, light;
        private final int gold, deep;
        Skin(boolean both, boolean light, String accent) {
            this.both = both; this.light = light;
            gold = Ink.color(accent, 0xFFF1D59E);
            deep = gold == 0xFF9EE6C6 ? 0xFF125F42 : gold == 0xFFB5C9FA ? 0xFF2A4EA8 : gold == 0xFFF6C1D1 ? 0xFF8C3356 : gold == 0xFFECE8DF ? 0xFF4C4840 : 0xFF8A6420;
        }
        static Skin of(Context c, JSONObject cfg) {
            /* the widgets' own choice first: a dark app may keep light ones, and the other way round */
            String t = cfg.optString("wTheme", "app");
            if ("app".equals(t)) t = cfg.optString("theme", "auto");
            boolean auto = !"light".equals(t) && !"dark".equals(t);
            boolean day = auto ? (c.getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK) != android.content.res.Configuration.UI_MODE_NIGHT_YES : "light".equals(t);
            return new Skin(auto && Build.VERSION.SDK_INT >= 31, day, cfg.optString("accent", ""));
        }
        /** over a picture of the sky, which is always dark behind its words */
        static Skin dark(JSONObject cfg) { return new Skin(false, false, cfg.optString("accent", "")); }
        int color(int part, boolean light) {
            switch (part) {
                case WHITE: return light ? 0xFF1C1914 : 0xFFF5F0E7;
                case SOFT: return light ? 0xFF5A5245 : 0xCCF5F0E7;
                case DIM: return light ? 0xFF71695C : 0x99F5F0E7;
                case GOLD: return light ? deep : gold;
                case WORDS: return light ? 0xFF1C1710 : 0xFFFDF6E6;
                default: return part;
            }
        }
        void ink(RemoteViews v, int id, String how, int part) { pair(v, id, how, color(part, true), color(part, false)); }
        void pair(RemoteViews v, int id, String how, int day, int night) {
            if (both) v.setColorInt(id, how, day, night); else v.setInt(id, how, light ? day : night);
        }
        void text(RemoteViews v, int id, int part) { ink(v, id, "setTextColor", part); }
        void icon(RemoteViews v, int id, int part) { ink(v, id, "setColorFilter", part); }
        void tint(RemoteViews v, int id, String how, int part, int alpha) {
            if (Build.VERSION.SDK_INT < 31) return;
            android.content.res.ColorStateList day = android.content.res.ColorStateList.valueOf(color(part, true) & 0xffffff | alpha << 24), night = android.content.res.ColorStateList.valueOf(color(part, false) & 0xffffff | alpha << 24);
            if (both) v.setColorStateList(id, how, day, night); else v.setColorStateList(id, how, light ? day : night);
        }
        void back(RemoteViews v, int id, int[] d) { v.setInt(id, "setBackgroundResource", d[both ? 0 : light ? 2 : 1]); }
        interface Art { android.graphics.Bitmap draw(boolean light); }
        void art(RemoteViews v, int id, Art a) {
            if (both) v.setIcon(id, "setImageIcon", android.graphics.drawable.Icon.createWithBitmap(a.draw(true)), android.graphics.drawable.Icon.createWithBitmap(a.draw(false)));
            else v.setImageViewBitmap(id, a.draw(light));
        }
    }
    private static final int[] BTN = {R.drawable.widget_btn, R.drawable.widget_btn_d, R.drawable.widget_btn_l}, GO = {R.drawable.widget_go, R.drawable.widget_go_d, R.drawable.widget_go_l},
            PILL = {R.drawable.widget_pill, R.drawable.widget_pill_d, R.drawable.widget_pill_l}, PILL_ICON = {R.drawable.widget_pill_icon, R.drawable.widget_pill_icon_d, R.drawable.widget_pill_icon_l},
            TILES = {R.drawable.widget_tile, R.drawable.widget_tile_d, R.drawable.widget_tile_l},
            DAWN = {R.drawable.widget_sky_dawn, R.drawable.widget_sky_dawn_d, R.drawable.widget_sky_dawn_l}, NOON = {R.drawable.widget_sky_day, R.drawable.widget_sky_day_d, R.drawable.widget_sky_day_l},
            ASR = {R.drawable.widget_sky_asr, R.drawable.widget_sky_asr_d, R.drawable.widget_sky_asr_l}, DUSK = {R.drawable.widget_sky_dusk, R.drawable.widget_sky_dusk_d, R.drawable.widget_sky_dusk_l},
            NIGHT = {R.drawable.widget_sky_night, R.drawable.widget_sky_night_d, R.drawable.widget_sky_night_l}, ANSWER = {R.drawable.widget_sky_answer, R.drawable.widget_sky_answer_d, R.drawable.widget_sky_answer_l},
            RAMADAN = {R.drawable.widget_sky_ramadan, R.drawable.widget_sky_ramadan_d, R.drawable.widget_sky_ramadan_l}, FRIDAY = {R.drawable.widget_sky_friday, R.drawable.widget_sky_friday_d, R.drawable.widget_sky_friday_l};
    /** The hour outside: dawn, day, the gold of ʿaṣr, dusk and night, with Friday's day and the nights of Ramaḍān their own. */
    private static int[] air(Schedule s) {
        if (s.opts == null) return NIGHT;
        PrayerCalc.Day d = s.day(0);
        boolean day = s.now >= d.sunrise && s.now < d.maghrib;
        if (!day) {
            PrayerCalc.Day of = s.now >= d.maghrib ? s.day(1) : d;
            if (Store.hijriMonth(s.cfg, of.y, of.m, of.d) == 9 && !(s.now >= d.fajr && s.now < d.sunrise)) return RAMADAN;
        } else if (s.now < d.asr && friday(d, s.opts)) return FRIDAY;
        return s.now >= d.fajr && s.now < d.sunrise ? DAWN : !day ? s.now >= d.maghrib && s.now < d.isha ? DUSK : NIGHT : s.now < d.asr ? NOON : ASR;
    }

    /** What the widget will show, for the dialog that adds it and the launcher's own list. */
    static RemoteViews preview(Context c, Class<?> type) {
        Schedule s = new Schedule(c);
        for (int k = 0; k < KINDS.length; k++) for (Class<?> t : KINDS[k])
            if (t == type) return one(c, s, 1 << k, k == 2 ? 180 : 340, k == 0 ? 200 : k == 1 ? 280 : k == 2 ? 190 : k == 3 ? 340 : 230);
        return one(c, s, PRAYER, 340, 200);
    }

    /** Android 15 and later list a widget by its real face. The system takes few of these an hour, so once a day. */
    private static void previews(Context c, AppWidgetManager m, Schedule s) {
        if (Build.VERSION.SDK_INT < 35 || s.opts == null) return;
        String key = PrayerCalc.key(s.day(0)) + L.ar + s.cfg.optString("accent") + BuildInfo.code(c);
        android.content.SharedPreferences p = Store.prefs(c);
        if (key.equals(p.getString("wPreview", ""))) return;
        p.edit().putString("wPreview", key).apply();
        for (Class<?>[] kind : KINDS)
            try { m.setWidgetPreview(new ComponentName(c, kind[0]), android.appwidget.AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN, preview(c, kind[0])); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "Widget preview", e); }
    }
    private static final class BuildInfo {
        static long code(Context c) {
            try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).lastUpdateTime; } catch (Exception e) { return 0; }
        }
    }

    /** Whether a picture of the sky is on the home screen: only then is it drawn again as the sun moves. */
    static boolean skyShown(Context c) { return enabled(c) && shown(c, PRAYER); }
    static boolean shown(Context c, int kind) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int k = 0; k < KINDS.length; k++) if ((kind >> k & 1) == 1)
            for (Class<?> t : KINDS[k]) if (m.getAppWidgetIds(new ComponentName(c, t)).length > 0) return true;
        return false;
    }

    /* ---- what a tap does ---- */
    static PendingIntent tap(Context c, String what, String arg) {
        Intent i = new Intent(c, WidgetTap.class).setAction("com.adhkar.app.WIDGET").addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
                .setData(android.net.Uri.parse("adhkar://widget/" + what + "/" + arg));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    /** Where a widget has been left: a day, a prayer, a page. After a while it goes back to the present by itself. */
    private static String left(Context c, String name) {
        android.content.SharedPreferences p = Store.prefs(c);
        long at = p.getLong("w@" + name, 0), age = System.currentTimeMillis() - at;
        return age >= 0 && age < LIVE ? p.getString("w=" + name, "") : "";
    }
    private static void leave(Context c, String name, String value) {
        Store.prefs(c).edit().putString("w=" + name, value).putLong("w@" + name, System.currentTimeMillis()).apply();
        android.app.AlarmManager am = c.getSystemService(android.app.AlarmManager.class);
        if (am != null) am.set(android.app.AlarmManager.ELAPSED_REALTIME, SystemClock.elapsedRealtime() + LIVE + 1000, tap(c, "settle", ""));
    }

    static void act(Context c, android.net.Uri uri, android.content.BroadcastReceiver.PendingResult pr) {
        List<String> at = uri == null ? new ArrayList<>() : uri.getPathSegments();
        String what = at.isEmpty() ? "" : at.get(0), arg = at.size() > 1 ? at.get(1) : "", more = at.size() > 2 ? at.get(2) : "";
        if (!enabled(c) || "settle".equals(what)) { refresh(c, ALL, pr); return; }
        int kinds = 0, touch = android.os.VibrationEffect.EFFECT_TICK, full = android.os.VibrationEffect.EFFECT_HEAVY_CLICK;
        JSONObject cfg = Store.config(c);
        switch (what) {
            case "pray":
                if (canLogPrayer(c, arg, more)) {
                    boolean on = Store.togglePrayed(c, arg, more, isPrayed(c, arg, more));
                    if (on) touch = full;
                }
                kinds = PRAYER | ADHKAR;
                break;
            case "pick": leave(c, "pick", arg.equals(left(c, "pick")) ? "" : arg); kinds = PRAYER; break;
            case "day": leave(c, "day", arg); leave(c, "pick", ""); kinds = PRAYER; break;
            case "menu": leave(c, "menu", "1".equals(left(c, "menu")) ? "" : "1"); kinds = ADHKAR; break;
            case "session": leave(c, "menu", ""); leave(c, "session", arg); leave(c, "at", ""); leave(c, "whole", ""); kinds = ADHKAR; break;
            case "at": leave(c, "session", arg); leave(c, "at", more); kinds = ADHKAR; break;
            case "said": if (said(c, cfg, arg, more)) touch = full; kinds = ADHKAR; break;
            case "count": {
                Trk k = trk(c, cfg);
                Store.trackerEvent(c, "tap", k.id, 1, k.day);
                int whole = k.target > 0 ? k.target : 33;
                if ((k.live + 1) % whole == 0) touch = full;
                kinds = TASBIH;
                break;
            }
            case "round": { Trk k = trk(c, cfg); Store.trackerEvent(c, "round", k.id, k.round, k.day); touch = full; kinds = TASBIH; break; }
            case "undo": Store.trackerUndo(c); kinds = TASBIH; break;
            case "reset": { Trk k = trk(c, cfg); if (k.live > 0) Store.trackerEvent(c, "reset", k.id, 0, k.day); kinds = TASBIH; break; }
            case "phrase": {
                Trk k = trk(c, cfg);
                if (k.all.length() > 1) {
                    int n = k.all.length(), i = ((k.index + ("prev".equals(arg) ? -1 : 1)) % n + n) % n;
                    Store.trackerEvent(c, "pick", k.all.optJSONObject(i).optString("id"), 0, k.day);
                }
                kinds = TASBIH;
                break;
            }
            case "target": {
                Trk k = trk(c, cfg);
                int i = 0;
                while (i < k.targets.length && k.targets[i] != k.target) i++;
                if (k.targets.length > 0) Store.trackerEvent(c, "target", k.id, k.targets[(i + 1) % k.targets.length], k.day);
                kinds = TASBIH;
                break;
            }
            case "page":
                Shelf.event(c, json("qp", Store.todayKey(Store.opts(cfg)), "p", Integer.parseInt(arg)));
                if (Shelf.reading(c, Store.todayKey(Store.opts(cfg))).togo() == 0) touch = full;
                kinds = QURAN;
                break;
            case "unpage": Shelf.unread(c); kinds = QURAN; break;
            case "swap": Shelf.passagesEvent(c, "qs", arg, more); kinds = LEAD; break;
            case "recited": Shelf.passagesEvent(c, "ql", arg, more); touch = full; kinds = LEAD; break;
            case "tonight": leave(c, "tonight", arg); kinds = LEAD; break;
            case "month": leave(c, "month", arg); leave(c, "date", ""); kinds = DAYS; break;
            case "date": leave(c, "date", arg); kinds = DAYS; break;
            case "fast": if (fast(c, arg)) touch = full; kinds = DAYS; break;
            default: break;
        }
        buzz(c, cfg, touch);
        refresh(c, kinds, pr);
    }
    private static JSONObject json(String kind, String day, String k, Object v) {
        try { return new JSONObject().put("k", kind).put("d", day).put(k, v); } catch (org.json.JSONException e) { return new JSONObject(); }
    }
    private static void buzz(Context c, JSONObject cfg, int fx) {
        JSONObject n = cfg.optJSONObject("nudge");
        if (n != null && !n.optBoolean("haptics", true)) return;
        android.os.Vibrator vb = c.getSystemService(android.os.Vibrator.class);
        if (vb == null || !vb.hasVibrator()) return;
        try { vb.vibrate(Build.VERSION.SDK_INT >= 29 ? android.os.VibrationEffect.createPredefined(fx) : android.os.VibrationEffect.createOneShot(fx == android.os.VibrationEffect.EFFECT_HEAVY_CLICK ? 30 : 10, 80)); } catch (Exception ignored) { }
    }

    /** The one large button of each widget: a sign, a few words, and how far along they are. */
    private static void go(Skin k, RemoteViews v, int icon, String text, int part, boolean strong, PendingIntent to) {
        v.setViewVisibility(R.id.go, SHOW);
        v.setViewVisibility(R.id.go_i, icon == 0 ? HIDE : SHOW);
        if (icon != 0) {
            v.setImageViewResource(R.id.go_i, icon);
            k.icon(v, R.id.go_i, strong ? GOLD : WHITE);
        }
        v.setTextViewText(R.id.go_t, text);
        v.setTextViewText(R.id.go_t2, text);
        k.text(v, R.id.go_t, strong ? GOLD : WHITE);
        k.text(v, R.id.go_t2, strong ? GOLD : WHITE);
        v.setProgressBar(R.id.go_fill, 1000, part, false);
        k.back(v, R.id.go, strong ? GO : BTN);
        /* by night the button itself takes the accent; by day it is paper, and its words do */
        if (Build.VERSION.SDK_INT >= 31) {
            android.content.res.ColorStateList lit = strong ? android.content.res.ColorStateList.valueOf(k.color(GOLD, false)) : null;
            if (k.both) v.setColorStateList(R.id.go, "setBackgroundTintList", null, lit); else v.setColorStateList(R.id.go, "setBackgroundTintList", k.light ? null : lit);
        }
        k.tint(v, R.id.go_fill, "setProgressTintList", GOLD, 0x40);
        v.setContentDescription(R.id.go, text);
        v.setOnClickPendingIntent(R.id.go, to);
    }

    /* ================= the prayers ================= */
    private static final int[] COL_C = {R.id.c0, R.id.c1, R.id.c2, R.id.c3, R.id.c4}, COL_N = {R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4},
            COL_T = {R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4}, COL_M = {R.id.m0, R.id.m1, R.id.m2, R.id.m3, R.id.m4};
    private static final android.util.LruCache<String, android.graphics.Bitmap> artCache = new android.util.LruCache<>(5);

    /** The prayer whose time has last come in, if it is one that can be marked. */
    private static final class Due {
        String day, key;
        boolean done;
        String label() { return done ? L.t(Store.name(key) + " prayed", "صُلّيت " + Store.name(key)) : L.t("Prayed " + Store.name(key), "صلّيت " + Store.name(key)); }
    }
    private static Due due(Context c, Schedule s) {
        if (s.opts == null || !s.cfg.optBoolean("trackPrayers", true)) return null;
        for (int offset = 0; offset >= -1; offset--) {
            PrayerCalc.Day d = s.day(offset);
            for (int i = 4; i >= 0; i--) {
                String k = PrayerCalc.PRAYERS[i];
                if (d.get(k) <= 0 || d.get(k) > s.now) continue;
                Due x = new Due();
                x.day = PrayerCalc.key(d); x.key = k;
                if (!canLogPrayer(c, x.day, k)) return null;
                x.done = isPrayed(c, x.day, k);
                return x;
            }
        }
        return null;
    }
    private static boolean friday(PrayerCalc.Day d, PrayerCalc.Opts o) {
        java.util.Calendar g = java.util.Calendar.getInstance(PrayerCalc.zone(o));
        g.setTimeInMillis(d.dhuhr);
        return g.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY;
    }
    private static String prayerName(Schedule s, String k, PrayerCalc.Day d, boolean both) {
        if (!"dhuhr".equals(k) || !friday(d, s.opts)) return Store.name(k);
        return both && "f".equals(s.cfg.optString("gender")) ? L.t("Jumuʿah or Dhuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة");
    }

    private static RemoteViews prayer(Context c, Schedule s, int w, int h) {
        if (h < 96) return prayerPill(c, s, w);
        Skin k = Skin.dark(s.cfg);
        float big = Math.max(1f, Math.min(1.3f, c.getResources().getConfiguration().fontScale));
        boolean full = w >= 236 && h >= 150 * big, small = !full && w < 236;
        RemoteViews v = face(c, full ? R.layout.w_prayer_full : small ? R.layout.w_prayer_small : R.layout.w_prayer_wide);
        if (s.opts == null) {
            if (full) v = face(c, R.layout.w_prayer_wide);
            v.setImageViewResource(R.id.sky_image, R.drawable.widget_sky_night_d);
            v.setTextViewText(R.id.place, "");
            v.setTextViewText(R.id.name, L.t("Prayer times", "مواقيت الصلاة"));
            v.setTextViewText(R.id.at, "");
            v.setViewVisibility(R.id.countdown, HIDE);
            go(k, v, 0, L.t("Set location", "حدّد الموقع"), 0, true, Scheduler.open(c, "#/location", 903));
            return v;
        }
        JSONObject cfg = s.cfg;
        PrayerCalc.Opts o = s.opts;
        int offset = 0;
        if (full) try { offset = Math.max(-1, Math.min(1, Integer.parseInt(left(c, "day")))); } catch (NumberFormatException ignored) { }
        PrayerCalc.Day d = s.day(offset);
        boolean extra = full && h >= 218 * big;
        int foot = full ? extra ? 98 : 76 : small ? 50 : 0;
        /* a low card keeps to the name and its hour, clear of the button */
        boolean low = small && h < 148 * big, brief = small && h < 172 * big;
        if (brief) v.setViewVisibility(R.id.place, HIDE);
        if (low) {
            v.setViewPadding(R.id.words, dp(c, 14), dp(c, 4), dp(c, 14), 0);
            v.setTextViewTextSize(R.id.name, android.util.TypedValue.COMPLEX_UNIT_SP, 19);
        }
        v.setImageViewBitmap(R.id.sky_image, scene(c, s, w, h, foot));
        v.setOnClickPendingIntent(R.id.sky_image, Scheduler.open(c, "#/salah", 903));

        NextPrayer next = nextPrayer(s.day(0), s.day(1), s.day(-1).isha, s.now);
        String pick = offset == 0 ? left(c, "pick") : "";
        boolean chosen = false;
        for (String p : PrayerCalc.PRAYERS) if (p.equals(pick) && s.day(0).get(p) > s.now) { next = new NextPrayer(p, s.day(0).get(p)); chosen = true; }
        PrayerCalc.Day of = next.at >= s.day(1).fajr ? s.day(1) : s.day(0);
        boolean fasting = (Store.hijriMonth(cfg, of.y, of.m, of.d) == 9 || Store.fastPlanned(cfg, of)) && !cfg.optBoolean("excused", false);
        String when = Store.fmtTime(cfg, o, next.at);
        if (offset == 0) {
            v.setTextViewText(R.id.place, Store.locName(cfg));
            v.setTextViewText(R.id.name, fasting && !chosen && "fajr".equals(next.key) ? L.t("Suḥūr ends", "نهاية السحور") : fasting && !chosen && "maghrib".equals(next.key) ? L.t("Ifṭār", "الإفطار")
                    : "sunrise".equals(next.key) ? L.t("Fajr ends", "ينتهي الفجر") : prayerName(s, next.key, of, !small));
            v.setTextViewText(R.id.at, when);
            v.setViewVisibility(R.id.countdown, low ? HIDE : SHOW);
            v.setChronometerCountDown(R.id.countdown, true);
            v.setChronometer(R.id.countdown, s.elapsed + next.at - s.now, L.t("in %s", "بعد %s"), true);
        } else {
            v.setTextViewText(R.id.place, hijri(cfg, d));
            v.setTextViewText(R.id.name, offset > 0 ? L.t("Tomorrow", "غدًا") : L.t("Yesterday", "أمس"));
            v.setTextViewText(R.id.at, date(PrayerCalc.key(d), true));
            v.setViewVisibility(R.id.countdown, HIDE);
        }
        if (!full) {
            Due due = due(c, s);
            if (due == null) v.setViewVisibility(R.id.go, HIDE);
            else go(k, v, due.done ? R.drawable.widget_mark_on : R.drawable.widget_mark, due.label(), 0, due.done, tap(c, "pray", due.day + "/" + due.key));
            return v;
        }
        /* a prayer chosen, or the one coming, with its iqāmah where the masjid's is known */
        JSONObject iq = cfg.optJSONObject("iqama");
        boolean iqamah = offset == 0 && iq != null && iq.optBoolean("on") && !"sunrise".equals(next.key) && h >= 190 * big;
        v.setViewVisibility(R.id.sub, iqamah ? SHOW : HIDE);
        if (iqamah) v.setTextViewText(R.id.sub, L.t("Iqāmah ", "الإقامة ") + Store.fmtTime(cfg, o, Store.iqamaTime(cfg, o, of, next.key)));
        v.setTextViewText(R.id.day, offset == 0 ? L.t("Today", "اليوم") : offset > 0 ? L.t("Tomorrow", "غدًا") : L.t("Yesterday", "أمس"));
        v.setOnClickPendingIntent(R.id.day, tap(c, "day", offset == 0 ? "1" : offset > 0 ? "-1" : "0"));
        v.setViewVisibility(R.id.extra, extra ? SHOW : HIDE);
        if (extra) v.setTextViewText(R.id.extra, Store.name("sunrise") + " " + Store.fmtTime(cfg, o, d.sunrise)
                + (d.midnight > 0 ? "   ·   " + L.t("Midnight ", "منتصف الليل ") + Store.fmtTime(cfg, o, d.midnight) : "")
                + (d.lastThird > 0 && w >= 330 ? "   ·   " + L.t("Last third ", "الثلث الأخير ") + Store.fmtTime(cfg, o, d.lastThird) : ""));

        String dayKey = PrayerCalc.key(d), cur = null;
        if (offset == 0) {
            for (String p : PrayerCalc.PRAYERS) if (d.get(p) <= s.now) cur = p;
            if (s.now >= d.sunrise && s.now < d.dhuhr || s.day(-1).isha > s.now) cur = null;
        }
        boolean track = cfg.optBoolean("trackPrayers", true) && !cfg.optBoolean("excused", false) && offset < 1;
        turned(v, R.id.row);
        for (int i = 0; i < 5; i++) {
            String p = PrayerCalc.PRAYERS[i], name = prayerName(s, p, d, false), time = Store.fmtTime(cfg, o, d.get(p));
            boolean here = p.equals(cur), due = d.get(p) <= s.now, open = track && canLogPrayer(c, dayKey, p), done = track && isPrayed(c, dayKey, p), told = chosen && p.equals(next.key);
            v.setTextViewText(COL_N[i], name);
            v.setTextViewText(COL_T[i], pillClock(time, true));
            k.text(v, COL_N[i], done || here || told ? GOLD : SOFT);
            k.text(v, COL_T[i], here || told ? GOLD : WHITE);
            v.setInt(COL_C[i], "setBackgroundResource", here || told ? R.drawable.widget_cell_on : R.drawable.widget_cell);
            v.setContentDescription(COL_C[i], name + " · " + time + (done ? " · " + L.t("Prayed", "صُلّيت") : ""));
            v.setViewVisibility(COL_M[i], track ? SHOW : HIDE);
            v.setImageViewResource(COL_M[i], done ? R.drawable.widget_mark_on : due ? R.drawable.widget_mark : R.drawable.widget_mark_off);
            k.icon(v, COL_M[i], done || here ? GOLD : SOFT);
            v.setOnClickPendingIntent(COL_C[i], open ? tap(c, "pray", dayKey + "/" + p) : offset == 0 && !due ? tap(c, "pick", p) : Scheduler.open(c, "#/salah", 310 + i));
        }
        return v;
    }
    private static android.graphics.Bitmap scene(Context c, Schedule s, int w, int h, int foot) {
        PrayerCalc.Day d = s.day(0);
        JSONObject land = s.cfg.optJSONObject("land");
        String key = (land == null ? "" : land.optString("dir")) + Store.hijri(s.cfg, s.opts) + "|" + w + "|" + h + "|" + foot + "|" + L.ar + "|" + s.opts.lat + "|" + s.opts.lng + "|" + s.now / 600000;
        android.graphics.Bitmap image = artCache.get(key);
        if (image == null) {
            image = SkyArt.draw(c, w, h, d, s.now, new MoonCalc(s.now, s.opts.lat, s.opts.lng), false, foot, foot == 0 ? .57f : Math.max(.55f, .875f - 76f / w));
            artCache.put(key, image);
        }
        return image;
    }

    /** the mark on a prayer: one made on a widget wins until the app has taken it, then what the app last reported */
    static boolean isPrayed(Context c, String day, String p) {
        Boolean w = Store.widgetPrayed(c, day, p);
        if (w != null) return w.booleanValue();
        JSONObject cfg = Store.config(c);
        for (String at : new String[]{"today", "yesterday"}) {
            JSONObject t = cfg.optJSONObject(at), pr = t != null && day.equals(t.optString("key")) ? t.optJSONObject("prayed") : null;
            if (pr != null) return pr.has(p);
        }
        return false;
    }
    static boolean canLogPrayer(Context c, String dayKey, String p) {
        if (dayKey == null || p == null || !java.util.Arrays.asList(PrayerCalc.PRAYERS).contains(p)) return false;
        JSONObject cfg = Store.config(c);
        if (!cfg.optBoolean("trackPrayers", true) || cfg.optBoolean("excused", false)) return false;
        PrayerCalc.Opts o = Store.opts(cfg);
        if (o == null) return false;
        long now = System.currentTimeMillis();
        PrayerCalc.Day d = PrayerCalc.dayAt(now, 0, o);
        if (!dayKey.equals(PrayerCalc.key(d))) {
            /* the night's ʿIshāʾ, and anything forgotten, can still be marked the next day */
            d = PrayerCalc.dayAt(now, -1, o);
            if (!dayKey.equals(PrayerCalc.key(d))) return false;
        }
        if (d.get(p) > now) return false;
        for (String at : new String[]{"today", "yesterday"}) {
            JSONObject t = cfg.optJSONObject(at), ex = t != null && dayKey.equals(t.optString("key")) ? t.optJSONObject("excused") : null;
            if (ex != null && ex.optBoolean(p, false)) return false;
        }
        return true;
    }

    private static final class NextPrayer {
        final String key;
        final long at;

        NextPrayer(String key, long at) {
            this.key = key;
            this.at = at;
        }
    }

    private static NextPrayer nextPrayer(PrayerCalc.Day today, PrayerCalc.Day tomorrow, long previousIsha, long now) {
        // At high latitudes last night's ʿIshāʾ can still be ahead after midnight.
        if (previousIsha > now) return new NextPrayer("isha", previousIsha);
        for (String key : PrayerCalc.ORDER) {
            long time = today.get(key);
            if (time > now) return new NextPrayer(key, time);
        }
        return new NextPrayer("fajr", tomorrow.fajr);
    }

    private static String pillName(String key, long at, Schedule schedule, boolean wide) {
        if ("fajrEnd".equals(key)) return L.t("Fajr ends", "ينتهي الفجر");
        if ("midnight".equals(key)) return L.t("Midnight", "منتصف الليل");
        if ("sunrise".equals(key)) return Store.name(key);
        if ("dhuhr".equals(key)) {
            java.util.Calendar day = java.util.Calendar.getInstance(PrayerCalc.zone(schedule.opts));
            day.setTimeInMillis(at);
            if (day.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY) {
                if ("f".equals(schedule.cfg.optString("gender")))
                    return wide ? L.t("Jumuʿah or Dhuhr", "الجمعة أو الظهر") : Store.name(key);
                return L.t("Jumuʿah", "الجمعة");
            }
        }
        return wide && !L.ar ? Store.name(key) + "  " + L.prayer(key, true) : Store.name(key);
    }

    private static String pillClock(String clock, boolean small) {
        int space = clock.indexOf(' ');
        return small && space > 0 ? clock.substring(0, space) : clock;
    }

    private static RemoteViews prayerPill(Context c, Schedule schedule, int width) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_prayer_pill);
        turned(v, R.id.root);
        JSONObject cfg = schedule.cfg;
        boolean on = cfg.optBoolean("widgets", true);
        Skin k = Skin.of(c, cfg);
        k.back(v, R.id.root, PILL);
        k.back(v, R.id.pill_mark, PILL_ICON);
        k.text(v, R.id.pill_now, WHITE);
        for (int id : new int[]{R.id.pill_now_at, R.id.pill_caption}) k.text(v, id, DIM);
        for (int id : new int[]{R.id.name, R.id.at, R.id.countdown}) k.text(v, id, GOLD);
        k.pair(v, R.id.pill_divider, "setBackgroundColor", 0xFFD9CAA7, 0xFF746345);
        k.tint(v, R.id.pill_arc, "setProgressTintList", GOLD, 255);
        PrayerCalc.Opts o = schedule.opts;
        boolean small = width < 212, wide = width >= 330;
        PrayerPair pair = on && o != null ? schedule.pair() : null;
        boolean ready = pair != null && pair.current != null && pair.next != null;
        final int show = android.view.View.VISIBLE, hide = android.view.View.GONE;
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, !on ? "#/settings/device" : o == null ? "#/location" : "#/salah", 102));
        Due due = ready ? due(c, schedule) : null;
        v.setViewVisibility(R.id.pill_badge, ready && (due != null || width >= 268) ? show : hide);
        v.setImageViewResource(R.id.pill_mark, due == null ? R.drawable.ic_prayer_mosque : due.done ? R.drawable.widget_mark_on : R.drawable.widget_mark);
        int in = dp(c, due == null ? 5 : 4);
        v.setViewPadding(R.id.pill_mark, in, in, in, in);
        if (due != null) {
            k.icon(v, R.id.pill_mark, GOLD);
            v.setOnClickPendingIntent(R.id.pill_badge, tap(c, "pray", due.day + "/" + due.key));
            v.setContentDescription(R.id.pill_badge, due.label());
        } else k.icon(v, R.id.pill_mark, GOLD);
        v.setViewVisibility(R.id.pill_divider, ready && !small ? show : hide);
        v.setViewVisibility(R.id.pill_times, ready ? show : hide);
        v.setViewVisibility(R.id.pill_timer, ready ? show : hide);
        v.setViewVisibility(R.id.name, ready ? show : hide);
        if (!ready) {
            String prompt = !on ? L.t("Widgets paused", "الأدوات متوقفة")
                    : o == null ? L.t("Set location", "حدّد الموقع") : L.t("Prayer times", "مواقيت الصلاة");
            v.setTextViewText(R.id.pill_now, prompt);
            v.setContentDescription(R.id.root, prompt);
            v.setChronometer(R.id.countdown, 0, null, false);
            return v;
        }
        String current = pillName(pair.current, pair.at, schedule, wide);
        String next = pillName(pair.next, pair.nextAt, schedule, wide);
        String start = Store.fmtTime(cfg, o, pair.at), end = Store.fmtTime(cfg, o, pair.nextAt);
        v.setTextViewText(R.id.pill_now, current);
        v.setTextViewText(R.id.name, next);
        v.setTextViewText(R.id.pill_now_at, pillClock(start, small));
        v.setTextViewText(R.id.at, pillClock(end, small));
        v.setTextViewText(R.id.pill_caption, L.t("NEXT IN", "المتبقي"));
        // Provide room inside the curved ends when there is no mosque badge.
        int pad = dp(c, small ? 11 : width < 268 ? 14 : 12);
        v.setViewPadding(R.id.root, pad, 0, pad, 0);
        int gap = small ? dp(c, 4) : 0;
        v.setViewPadding(R.id.pill_timer, gap, 0, gap, 0);
        int clockSize = L.ar || small ? 11 : 12;
        v.setTextViewTextSize(R.id.pill_now_at, android.util.TypedValue.COMPLEX_UNIT_DIP, clockSize);
        v.setTextViewTextSize(R.id.at, android.util.TypedValue.COMPLEX_UNIT_DIP, clockSize);
        v.setTextViewTextSize(R.id.countdown, android.util.TypedValue.COMPLEX_UNIT_DIP, small ? 12 : wide ? 17 : 15);
        v.setProgressBar(R.id.pill_arc, 1000, pair.progress, false);
        v.setContentDescription(R.id.root, current + " · " + start + L.t(". Next: ", ". التالية: ") + next + " · " + end);
        v.setChronometerCountDown(R.id.countdown, true);
        v.setChronometer(R.id.countdown, schedule.elapsed + (pair.nextAt - schedule.now), null, true);
        return v;
    }


    private static int dp(Context c, int value) { return Math.round(c.getResources().getDisplayMetrics().density * value); }

    /* ================= the adhkār of the hour ================= */
    /** The session that belongs to this hour and is not yet finished, or none. */
    private static String hour(Context c, Schedule s, String day) {
        if (s.opts == null) return "";
        PrayerCalc.Day d = s.day(0);
        /* a prayer just marked is followed by what is said after it */
        String last = null;
        for (String k : PrayerCalc.PRAYERS) if (d.get(k) <= s.now) last = k;
        if (last != null && s.now < d.get(last) + 90 * 60000L && isPrayed(c, day, last) && !Shelf.session(c, s.cfg, day, "salah-" + last).complete()) return "salah-" + last;
        for (String k : new String[]{"morning", "evening"})
            if (gate(s, k) == 0 && !Shelf.session(c, s.cfg, day, k).complete()) return k;
        long late = 45 * 60000L;
        if ((s.now >= d.isha + late || s.now < d.fajr && s.now >= s.day(-1).isha + late) && !Shelf.session(c, s.cfg, day, "sleep").complete()) return "sleep";
        return "";
    }
    private static long gate(Schedule s, String key) { return s.opts == null ? 0 : Shelf.gate(s.cfg, s.opts, s.now, s.day(-1), s.day(0), s.day(1), key); }
    private static String after(Schedule s) {
        String last = "isha";
        if (s.opts != null) for (String k : PrayerCalc.PRAYERS) if (s.day(0).get(k) <= s.now) last = k;
        return "salah-" + last;
    }
    /** One more said, or the whole number of it where it is counted on the fingers; then on to the next. True when it is complete. */
    private static boolean said(Context c, JSONObject cfg, String key, String id) {
        Schedule s = new Schedule(c);
        String day = Store.todayKey(s.opts);
        Shelf.Session x = Shelf.session(c, cfg, day, key);
        if (gate(s, key) != 0) return false;
        for (int i = 0; i < x.items.size(); i++) {
            Shelf.Item it = x.items.get(i);
            if (!it.id.equals(id) || it.done()) continue;
            int n = it.flag || cfg.optBoolean("fingers", true) ? it.target - it.n : 1;
            try { Shelf.event(c, new JSONObject().put("k", "cnt").put("d", day).put("ck", key).put("id", id).put("n", n)); } catch (org.json.JSONException e) { return false; }
            it.n += n;
            leave(c, "session", key);
            if (!it.done()) { leave(c, "at", String.valueOf(i)); return false; }
            int next = -1;
            for (int j = 1; j < x.items.size() && next < 0; j++) if (!x.items.get((i + j) % x.items.size()).done()) next = (i + j) % x.items.size();
            leave(c, "at", next < 0 ? "" : String.valueOf(next));
            leave(c, "whole", next < 0 ? key : "");
            return true;
        }
        return false;
    }

    private static final int[] TILE = {R.id.k0, R.id.k1, R.id.k2, R.id.k3}, TILE_L = {R.id.kl0, R.id.kl1, R.id.kl2, R.id.kl3}, TILE_V = {R.id.kv0, R.id.kv1, R.id.kv2, R.id.kv3};
    private static RemoteViews adhkar(Context c, Schedule s, int w, int h) {
        JSONObject cfg = s.cfg;
        Skin k = Skin.of(c, cfg);
        String day = Store.todayKey(s.opts);
        int[] bg = air(s);
        if ("1".equals(left(c, "menu"))) {
            RemoteViews v = face(c, R.layout.w_adhkar_menu);
            k.back(v, R.id.root, bg);
            String now = hour(c, s, day);
            for (int i = 0; i < 4; i++) {
                String key = "salah".equals(Shelf.SESSIONS[i]) ? after(s) : Shelf.SESSIONS[i];
                Shelf.Session x = Shelf.session(c, cfg, day, key);
                long opens = gate(s, key);
                boolean whole = x.complete();
                v.setTextViewText(TILE_L[i], w < 236 ? brief(key) : x.title);
                k.text(v, TILE_L[i], key.equals(now) ? GOLD : WHITE);
                v.setTextViewText(TILE_V[i], whole ? L.t("Complete", "اكتملت") : opens != 0 ? Store.fmtTime(cfg, s.opts, opens) : L.n(x.done() + " / " + x.items.size()));
                k.text(v, TILE_V[i], whole ? GOLD : SOFT);
                k.back(v, TILE[i], TILES);
                v.setOnClickPendingIntent(TILE[i], tap(c, "session", key));
            }
            return v;
        }
        String key = left(c, "session"), whole = left(c, "whole");
        Shelf.Session x = key.isEmpty() ? null : Shelf.session(c, cfg, day, key);
        if (x == null || x.items.isEmpty()) { key = hour(c, s, day); x = key.isEmpty() ? null : Shelf.session(c, cfg, day, key); whole = ""; }
        boolean finished = x != null && !whole.isEmpty() && whole.equals(key) && x.complete();
        boolean small = w < 236, wide = !small && h < 176, low = small && h < 150;
        RemoteViews v = face(c, small ? R.layout.w_adhkar_small : wide ? R.layout.w_adhkar_wide : R.layout.w_adhkar_tall);
        k.back(v, R.id.root, bg);
        int room = w - (small ? 26 : wide ? 28 + 114 : 28), high = h - (small ? 26 + (low ? 0 : 22) + 8 + 38 : wide ? 28 + 22 + 3 : 28 + 30 + 3 + 12 + 40);
        v.setViewVisibility(R.id.top, low ? HIDE : SHOW);
        v.setOnClickPendingIntent(R.id.title, tap(c, "menu", ""));
        k.icon(v, R.id.list, GOLD);
        k.text(v, R.id.of, SOFT);
        for (int id : small ? new int[]{R.id.next} : new int[]{R.id.prev, R.id.next}) { k.icon(v, id, WHITE); k.back(v, id, BTN); }
        k.text(v, R.id.title, GOLD);
        v.setContentDescription(R.id.title, (x == null ? "" : x.title + " · ") + L.t("Choose the adhkār", "اختر الأذكار"));

        if (x == null || x.items.isEmpty() || finished) {
            /* nothing due: a remembrance for the day, or for an hour in which duʿāʾ is answered */
            if (!small && !wide) { List<Shelf.Item> parts = finished ? x.items : new ArrayList<>(); k.art(v, R.id.stories, l -> Ink.stories(c, parts, -1, room, k.color(GOLD, l), l)); }
            v.setViewVisibility(R.id.prev, HIDE);
            v.setViewVisibility(R.id.next, HIDE);
            Window win = s.opts == null || finished ? null : activeWindow(cfg, s.opts, s.now, s.day(0), s.day(-1));
            JSONObject dd = cfg.optJSONObject("dod");
            v.setTextViewText(R.id.title, finished ? small ? brief(key) : x.title : win != null ? win.label : L.t("Dhikr of the day", "ذكر اليوم"));
            v.setTextViewText(R.id.of, win == null || small ? "" : L.t("Until ", "حتى ") + Store.fmtTime(cfg, s.opts, win.end));
            if (win != null) k.back(v, R.id.root, ANSWER);
            if (finished) {
                RemoteViews page = new RemoteViews(c.getPackageName(), R.layout.w_adhkar_page);
                int size = Math.max(40, Math.min(84, high - 26));
                k.art(page, R.id.ar, l -> Ink.beads(c, size, 1, k.color(GOLD, l), true));
                k.text(page, R.id.en, SOFT);
                page.setTextViewText(R.id.en, L.t("Complete · mā shāʾ Allāh", "اكتملت · ما شاء الله"));
                page.setViewVisibility(R.id.src, HIDE);
                v.removeAllViews(R.id.page);
                v.addView(R.id.page, page);
            } else if (dd != null) leaf(c, k, v, dd.optString("ar"), L.ar ? "" : dd.optString("en"), dd.optString("src"), room, high, small, wide, Scheduler.open(c, win != null ? win.route : dd.optString("route", "#/"), 131), "dod", 0);
            /* the next session, by its hour */
            String next = null;
            long at = Long.MAX_VALUE;
            for (String n : new String[]{"morning", "evening"}) { long g = gate(s, n); if (g > 0 && g < at) { at = g; next = n; } }
            String text = next == null || finished && small ? L.t("Choose", "اختر") : brief(next) + " · " + Store.fmtTime(cfg, s.opts, at);
            go(k, v, next == null ? R.drawable.ic_w_list : R.drawable.ic_w_clock, small || wide ? next == null ? text : brief(next) : text, 0, false, tap(c, "menu", ""));
            return v;
        }
        int n = x.items.size(), at = x.open();
        try { at = Math.max(0, Math.min(n - 1, Integer.parseInt(left(c, "at")))); } catch (NumberFormatException ignored) { }
        Shelf.Item it = x.items.get(at);
        v.setTextViewText(R.id.title, small || wide ? brief(key) : x.title);
        v.setTextViewText(R.id.of, L.n((at + 1) + " / " + n));
        if (!small && !wide) { List<Shelf.Item> parts = x.items; int on = at; k.art(v, R.id.stories, l -> Ink.stories(c, parts, on, room, k.color(GOLD, l), l)); }
        long opens = gate(s, key);
        boolean fingers = cfg.optBoolean("fingers", true), once = it.target == 1 || it.flag;
        String route = "#/r/" + (key.startsWith("salah-") ? "salah/" + at + "/" + key.substring(6) : key + "/" + at);
        PendingIntent said = tap(c, "said", key + "/" + it.id);
        leaf(c, k, v, it.ar, it.en, (it.title.isEmpty() || opening(it) ? "" : it.title + (it.src.isEmpty() ? "" : " · ")) + it.src, room, high, small, wide,
                opens == 0 && !fingers && !it.done() ? said : Scheduler.open(c, route, 1300 + (key.hashCode() * 31 + at & 0x3fff)), key + it.id, at);
        if (opens != 0) go(k, v, R.drawable.ic_w_clock, Store.fmtTime(cfg, s.opts, opens), 0, false, null);
        else if (it.done()) go(k, v, R.drawable.widget_mark_on, L.t("Said", "قيلت"), 0, true, tap(c, "at", key + "/" + (at + 1) % n));
        else if (once) go(k, v, R.drawable.ic_w_check, it.flag ? L.t("Done", "تمّ") : L.t("Said", "قلتُها"), 0, true, said);
        else if (fingers) go(k, v, R.drawable.ic_w_check, small || wide ? L.n(it.target + "×") : L.t("Said ", "قلتُها ") + L.n(it.target + "×"), 0, true, said);
        else {
            go(k, v, 0, L.n(it.n + " / " + it.target), it.n * 1000 / it.target, true, said);
            v.setDisplayedChild(R.id.go_roll, it.n % 2);
        }
        v.setViewVisibility(R.id.next, SHOW);
        v.setOnClickPendingIntent(R.id.next, tap(c, "at", key + "/" + (at + 1) % n));
        if (!small) {
            v.setViewVisibility(R.id.prev, SHOW);
            v.setOnClickPendingIntent(R.id.prev, tap(c, "at", key + "/" + (at + n - 1) % n));
        }
        return v;
    }
    /** Some are named by their own first words, which stand above already. */
    private static boolean opening(Shelf.Item it) {
        String a = it.ar.replaceAll("[^\\u0621-\\u064A]", "").replaceAll("[أإآ]", "ا"), b = it.title.replaceAll("[^\\u0621-\\u064A]", "").replaceAll("[أإآ]", "ا");
        return b.length() > 3 && a.startsWith(b);
    }
    private static String brief(String key) {
        return "morning".equals(key) ? L.t("Morning", "الصباح") : "evening".equals(key) ? L.t("Evening", "المساء") : "sleep".equals(key) ? L.t("Sleep", "النوم")
                : L.t("After " + Store.name(key.substring(6)), "بعد " + Store.name(key.substring(6)));
    }
    /** The words of one remembrance: whole where there is room, and scrolling where there is not. */
    private static void leaf(Context c, Skin k, RemoteViews v, String ar, String en, String src, int room, int high, boolean small, boolean wide, PendingIntent to, String id, int turn) {
        if (small) { en = ""; src = ""; }
        float scale = Math.max(1f, c.getResources().getConfiguration().fontScale), most = (small ? 19 : wide ? 20 : 23) * Math.min(1.25f, scale), least = small ? 14 : 17;
        int under = 0;
        if (!en.isEmpty()) {
            android.text.TextPaint p = new android.text.TextPaint();
            p.setTextSize(13.5f * scale);
            p.setTypeface(android.graphics.Typeface.DEFAULT);
            under += 7 + (int) Math.ceil(android.text.StaticLayout.Builder.obtain(en, 0, en.length(), p, Math.max(40, room - 4)).setLineSpacing(0, 1.14f).build().getHeight());
        }
        if (!src.isEmpty()) under += 6 + (int) Math.ceil(14 * scale);
        android.graphics.Bitmap ink = Ink.words(c, ar, most, least, room, Math.max(24, high - under));
        boolean fits = Ink.high(c, ink) + under <= high, scrolls = !fits && Build.VERSION.SDK_INT >= 31;
        if (scrolls) ink = Ink.words(c, ar, most - 2, most - 2, room, 0);
        else if (!fits) {
            /* before Android 12 a page cannot scroll here: the words are kept whole, and what is under them gives way */
            en = ""; src = "";
            ink = Ink.words(c, ar, most, 9, room, high);
        }
        RemoteViews page = new RemoteViews(c.getPackageName(), R.layout.w_adhkar_page);
        page.setImageViewBitmap(R.id.ar, ink);
        k.icon(page, R.id.ar, WORDS);
        k.text(page, R.id.en, SOFT);
        k.text(page, R.id.src, DIM);
        page.setContentDescription(R.id.ar, ar);
        page.setTextViewText(R.id.en, en);
        page.setViewVisibility(R.id.en, en.isEmpty() ? HIDE : SHOW);
        page.setTextViewText(R.id.src, src);
        page.setViewVisibility(R.id.src, src.isEmpty() ? HIDE : SHOW);
        v.removeAllViews(R.id.page);
        /* two lists by turns: each remembrance opens at its beginning, and keeps its place while it is counted */
        int list = turn % 2 == 0 ? R.id.scroll : R.id.scroll2, rest = turn % 2 == 0 ? R.id.scroll2 : R.id.scroll;
        v.setViewVisibility(list, scrolls ? SHOW : HIDE);
        v.setViewVisibility(rest, View.INVISIBLE);
        if (Build.VERSION.SDK_INT >= 31) for (int l : scrolls ? new int[]{rest} : new int[]{list, rest}) v.setRemoteAdapter(l, new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1).build());
        if (!scrolls) {
            page.setOnClickPendingIntent(R.id.leaf, to);
            v.addView(R.id.page, page);
        } else {
            page.setOnClickFillInIntent(R.id.leaf, new Intent());
            v.setPendingIntentTemplate(list, to);
            v.setRemoteAdapter(list, new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1).addItem(id.hashCode(), page).build());
        }
    }

    static final class Window {
        final String label, route;
        final long end;
        Window(String label, String key, long start, long end) {
            this.label = label;
            this.route = "#/answered/" + key + ":" + start;
            this.end = end;
        }
    }

    static Window activeWindow(JSONObject cfg, PrayerCalc.Opts o, long now) {
        return activeWindow(cfg, o, now, PrayerCalc.dayAt(now, 0, o), PrayerCalc.dayAt(now, -1, o));
    }

    private static Window activeWindow(JSONObject cfg, PrayerCalc.Opts o, long now, PrayerCalc.Day today, PrayerCalc.Day yesterday) {
        for (PrayerCalc.Day d : new PrayerCalc.Day[]{today, yesterday}) {
            if (d.lastThird > 0 && now >= d.lastThird && now < d.nextFajr)
                return new Window(L.t("Last third of night", "ثلث الليل الآخر"), "third", d.lastThird, d.nextFajr);
        }
        java.util.Calendar cal = java.util.Calendar.getInstance(PrayerCalc.zone(o));
        cal.setTimeInMillis(now);
        if (cal.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY
                && today.fridayStart > 0 && now >= today.fridayStart && now < today.sunset)
            return new Window(L.t("Friday duʿāʾ", "دعاء الجمعة"), "friday", today.fridayStart, today.sunset);
        JSONObject iq = cfg.optJSONObject("iqama");
        if (iq != null && iq.optBoolean("on")) {
            for (PrayerCalc.Day d : new PrayerCalc.Day[]{today, yesterday}) {
                for (String key : PrayerCalc.PRAYERS) {
                    long at = d.get(key);
                    if (at <= 0 || at > now) continue;
                    long end = Store.iqamaTime(cfg, o, d, key);
                    if (now < end) return new Window(L.t("Before iqāmah", "قبل الإقامة"), "iqamah", at, end);
                }
            }
        }
        return null;
    }


    /* ================= tasbīḥ ================= */
    /** the tracker as the app last reported it, with what the widget did since applied on top */
    static final class Trk {
        String id = "subhanallah", ar = "سُبْحَانَ اللَّهِ", tr = "Subḥānallāh", day;
        int target = 33, round = 100, live, today, goal = 100, after, index;
        boolean undo;
        JSONArray all = new JSONArray();
        int[] targets = {33, 99, 100, 1000, 0};
        private void take(JSONObject x) {
            id = x.optString("id"); ar = x.optString("ar"); tr = x.optString("tr"); goal = x.optInt("goal"); after = x.optInt("after"); round = Math.max(1, x.optInt("round", 33));
        }
    }
    static Trk trk(Context c, JSONObject cfg) {
        Trk k = new Trk();
        JSONObject t = cfg.optJSONObject("tasbih");
        k.day = Store.todayKey(Store.opts(cfg));
        boolean same = false;
        if (t != null) {
            k.take(t);
            k.target = t.optInt("target", 0); k.live = t.optInt("live", 0);
            same = k.day.equals(t.optString("day"));
            JSONArray all = t.optJSONArray("all"), tg = t.optJSONArray("targets");
            if (all != null) k.all = all;
            if (tg != null && tg.length() > 0) { k.targets = new int[tg.length()]; for (int i = 0; i < tg.length(); i++) k.targets[i] = tg.optInt(i); }
        }
        JSONArray ev = Store.trackerEvents(c);
        java.util.HashMap<String, Integer> more = new java.util.HashMap<>();
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i);
            if (e == null) continue;
            String kind = e.optString("k"), id = e.optString("id");
            int n = e.optInt("n", 0);
            if ("reset".equals(kind)) { k.live = 0; continue; }
            if ("target".equals(kind)) { k.target = n; continue; }
            if ("pick".equals(kind)) {
                for (int j = 0; j < k.all.length(); j++) {
                    JSONObject x = k.all.optJSONObject(j);
                    if (x != null && id.equals(x.optString("id")) && !id.equals(k.id)) { k.take(x); k.target = x.optInt("target"); k.live = 0; }
                }
                continue;
            }
            if ("tap".equals(kind) && id.equals(k.id)) k.live += n;
            if (k.day.equals(e.optString("d"))) more.put(id, (more.containsKey(id) ? more.get(id) : 0) + n);
        }
        JSONObject last = ev.length() > 0 ? ev.optJSONObject(ev.length() - 1) : null;
        k.undo = last != null && ("tap".equals(last.optString("k")) || "round".equals(last.optString("k")));
        for (int j = 0; j < k.all.length(); j++) if (k.all.optJSONObject(j) != null && k.id.equals(k.all.optJSONObject(j).optString("id"))) k.index = j;
        JSONObject me = k.all.optJSONObject(k.index);
        k.today = (same ? me != null ? me.optInt("n") : t.optInt("today", 0) : 0) + (more.containsKey(k.id) ? more.get(k.id) : 0);
        return k;
    }

    private static RemoteViews tasbih(Context c, Schedule s, int w, int h) {
        boolean wide = w >= 236 && (h < 236 || w > h * 1.4f), tall = !wide && w >= 200 && h >= 236, low = !wide && h < 156, slim = wide && h < 160;
        RemoteViews v = face(c, tall ? R.layout.w_tasbih_tall : wide ? R.layout.w_tasbih_wide : low ? R.layout.w_tasbih_short : R.layout.w_tasbih_small);
        Skin k = Skin.of(c, s.cfg);
        k.back(v, R.id.root, air(s));
        for (int id : wide || tall ? new int[]{R.id.undo, R.id.reset, R.id.prev, R.id.next} : new int[]{R.id.undo, R.id.reset}) { k.icon(v, id, WHITE); k.back(v, id, BTN); }
        for (int id : new int[]{R.id.count, R.id.count2}) k.text(v, id, WHITE);
        k.text(v, R.id.of, SOFT);
        if (wide || tall) {
            for (int id : new int[]{R.id.target, R.id.round}) { k.text(v, id, WHITE); k.back(v, id, BTN); }
            k.text(v, R.id.today, SOFT);
        }
        Trk t = trk(c, s.cfg);
        int full = t.target > 0 ? t.target : 33, shown = t.target > 0 && t.live > 0 ? (t.live - 1) % t.target + 1 : t.live, laps = t.target > 0 ? t.live / t.target : 0;
        int size = tall ? Math.min(w - 28, h - 28 - 38 - 18 - 16 - 36 - 36) : wide ? Math.min(h - 24, (int) ((w - 36) * .42f)) : low ? Math.min(h - 18, (int) ((w - 18) * .46f)) : Math.min(w - 20, h - 20 - 30 - 4 - 36);
        int ring = Math.max(56, size);
        float part = t.live == 0 ? 0 : ((t.live - 1) % full + 1) / (float) full;
        k.art(v, R.id.beads, l -> Ink.beads(c, ring, part, k.color(GOLD, l), false));
        for (int id : new int[]{R.id.count, R.id.count2}) {
            v.setTextViewText(id, L.n(shown));
            v.setTextViewTextSize(id, android.util.TypedValue.COMPLEX_UNIT_DIP, Math.max(18, Math.min(46, size * (shown > 999 ? .2f : .27f))));
        }
        v.setDisplayedChild(R.id.roll, t.live % 2);
        v.setTextViewText(R.id.of, t.target > 0 ? L.t("of ", "من ") + L.n(t.target) + (laps > 0 ? "  ×" + L.n(laps) : "") : "∞");
        String name = t.ar.isEmpty() ? t.tr : t.ar;
        v.setImageViewBitmap(R.id.ar, Ink.words(c, name, wide || tall ? 21 : 18, 11, Math.max(60, tall ? w - 28 - 80 : wide ? (int) ((w - 36) * .58f) - 80 : low ? (int) ((w - 18) * .54f) : w - 20), wide || tall ? 38 : low ? 27 : 30));
        k.icon(v, R.id.ar, GOLD);
        v.setContentDescription(R.id.ar, name);
        v.setContentDescription(R.id.face, L.t("Count. ", "عدّ. ") + L.n(shown));
        v.setOnClickPendingIntent(R.id.face, tap(c, "count", ""));
        v.setInt(R.id.undo, "setImageAlpha", t.undo ? 255 : 90);
        v.setOnClickPendingIntent(R.id.undo, tap(c, "undo", ""));
        v.setInt(R.id.reset, "setImageAlpha", t.live > 0 ? 255 : 90);
        v.setOnClickPendingIntent(R.id.reset, tap(c, "reset", ""));
        boolean met = t.goal > 0 && t.today >= t.goal;
        if (!wide && !tall) {
            v.setTextViewText(R.id.today, t.goal > 0 ? L.n(t.today + " / " + t.goal) : L.t("Today ", "اليوم ") + L.n(t.today));
            k.text(v, R.id.today, met ? GOLD : SOFT);
            v.setOnClickPendingIntent(R.id.ar, tap(c, "phrase", "next"));
            return v;
        }
        /* without the height for its line, the day's count stands under the words */
        String under = slim ? L.t("Today ", "اليوم ") + L.n(t.today) + (t.goal > 0 ? " / " + L.n(t.goal) : "") : L.ar || t.ar.isEmpty() ? "" : t.tr;
        v.setTextViewText(R.id.tr, under);
        k.text(v, R.id.tr, slim && met ? GOLD : SOFT);
        v.setViewVisibility(R.id.tr, under.isEmpty() ? HIDE : SHOW);
        if (wide) v.setViewVisibility(R.id.dayl, slim ? HIDE : SHOW);
        v.setTextViewText(R.id.today, L.t("Today", "اليوم"));
        v.setTextViewText(R.id.today_n, L.n(t.today) + (t.goal > 0 ? " / " + L.n(t.goal) : ""));
        k.text(v, R.id.today_n, met ? GOLD : WHITE);
        v.setViewVisibility(R.id.tprog, t.goal > 0 ? SHOW : HIDE);
        v.setProgressBar(R.id.tprog, 1000, t.goal > 0 ? (int) Math.min(1000, t.today * 1000L / t.goal) : 0, false);
        k.tint(v, R.id.tprog, "setProgressTintList", GOLD, 255);
        v.setOnClickPendingIntent(R.id.prev, tap(c, "phrase", "prev"));
        v.setOnClickPendingIntent(R.id.next, tap(c, "phrase", "next"));
        v.setOnClickPendingIntent(R.id.ar, Scheduler.open(c, "#/tracker", 202));
        v.setTextViewText(R.id.target, L.t("Target", "الهدف"));
        v.setContentDescription(R.id.target, L.t("Target ", "الهدف ") + (t.target > 0 ? L.n(t.target) : ""));
        v.setOnClickPendingIntent(R.id.target, tap(c, "target", ""));
        v.setTextViewText(R.id.round, "+" + L.n(t.round));
        v.setContentDescription(R.id.round, L.t("Finished ", "أتممت ") + L.n(t.round));
        v.setOnClickPendingIntent(R.id.round, tap(c, "round", ""));
        return v;
    }

    /* ================= the Qurʾān ================= */
    /** The page to read next under its sūrah's name, and the day's share of the khatm. The large button is for a page
     *  read in any muṣḥaf; everything above it opens the page here. */
    private static RemoteViews quran(Context c, Schedule s, int w, int h) {
        Skin k = Skin.of(c, s.cfg);
        Shelf.Reading r = Shelf.reading(c, Store.todayKey(s.opts));
        float big = Math.max(1f, c.getResources().getConfiguration().fontScale);
        boolean small = w < 236, wide = !small && h < 190 * big, low = small && h < 150;
        RemoteViews v = face(c, small ? R.layout.w_quran_small : wide ? R.layout.w_quran_wide : R.layout.w_quran_tall);
        k.back(v, R.id.root, air(s));
        boolean share = r.on && !r.late && !r.soon && r.share > 0, done = share && r.togo() == 0;
        String page = L.t("Page ", "صفحة ") + L.n(r.page);
        v.setTextViewText(R.id.title, !r.on ? L.t("Qurʾān", "القرآن") : r.left == 0 ? L.t("Khatm complete", "اكتملت الختمة") : r.soon ? L.t("Begins soon", "تبدأ قريبًا")
                : done ? L.t("Read for today", "تم ورد اليوم") : L.n(r.late ? r.left : r.togo()) + (small || wide || r.late ? L.t(" left", " متبقية") : L.t(r.togo() == 1 ? " page left today" : " pages left today", " متبقية اليوم")));
        k.text(v, R.id.title, GOLD);
        String of = r.on ? L.n(r.read * 100 / 604) + (L.ar ? "٪" : "%") : "";
        v.setTextViewText(R.id.of, small || wide || of.isEmpty() ? of : of + " · " + date(r.end, true));
        k.text(v, R.id.of, SOFT);
        v.setViewVisibility(R.id.top, low ? HIDE : SHOW);
        int across = w - (small ? 24 : wide ? 28 + 12 + 124 : 28);
        int room = small ? h - 24 - 38 - (int) ((low ? 0 : 15 * big) + 16 * big) - 7 - 6 : wide ? h - 28 - (int) (15 * big) - 8 - (share ? 12 : 0)
                : h - 28 - 40 - 12 - (int) (15 * big + 20 * big) - 12 - (share ? 9 + (r.byPrayer ? 29 : 12) : 0);
        v.setImageViewBitmap(R.id.sura, Ink.sura(c, r.sura, across - 8, Math.min(wide ? 74 : small ? 66 : 96, room)));
        k.icon(v, R.id.sura, GOLD);
        v.setTextViewText(R.id.name, small ? r.name.isEmpty() ? page : r.name + " · " + L.n(r.page) : r.name.isEmpty() ? page : r.name);
        k.text(v, R.id.name, WHITE);
        if (!small) {
            v.setTextViewText(R.id.page, r.name.isEmpty() ? "" : page);
            k.text(v, R.id.page, SOFT);
            v.setViewVisibility(R.id.shares, share ? SHOW : HIDE);
            if (share) k.art(v, R.id.shares, l -> Ink.shares(c, r.share, r.now, r.byPrayer, !wide && r.byPrayer, across, k.color(GOLD, l), l));
        }
        PendingIntent open = Scheduler.open(c, "#/q/" + r.page, 1700 + r.page);
        v.setOnClickPendingIntent(R.id.face, open);
        v.setContentDescription(R.id.face, (r.name.isEmpty() ? "" : r.name + " · ") + page);
        if (!small && !wide) {
            v.setTextViewText(R.id.open, L.t("Open", "افتح"));
            k.text(v, R.id.open, WHITE);
            k.back(v, R.id.open, BTN);
            v.setOnClickPendingIntent(R.id.open, open);
        }
        v.setViewVisibility(R.id.undo, r.undo ? SHOW : HIDE);
        k.icon(v, R.id.undo, WHITE);
        k.back(v, R.id.undo, BTN);
        v.setOnClickPendingIntent(R.id.undo, tap(c, "unpage", ""));
        if (r.on && r.left == 0) go(k, v, R.drawable.ic_w_check, L.t("Complete", "اكتملت"), 1000, true, Scheduler.open(c, "#/quran", 1699));
        else go(k, v, R.drawable.ic_w_check, small || wide ? L.t("Page read", "قرأتُها") : L.t("Page " + r.page + " read", "قرأتُ صفحة " + L.n(r.page)), share ? Math.min(1000, r.now * 1000 / r.share) : 0, true, tap(c, "page", String.valueOf(r.page)));
        return v;
    }

    /* ================= for prayer ================= */
    private static final int[][] RAK = {{R.id.r0, R.id.r0n, R.id.r0a, R.id.r0v, R.id.r0s}, {R.id.r1, R.id.r1n, R.id.r1a, R.id.r1v, R.id.r1s}};
    /** A passage for each rakʿah of the next prayer read aloud. In Ramaḍān, from Dhuhr until the night has been prayed,
     *  the portion of tarāwīḥ; its title goes over to the other of the two. */
    private static RemoteViews lead(Context c, Schedule s, int w, int h) {
        Skin k = Skin.of(c, s.cfg);
        float big = Math.max(1f, c.getResources().getConfiguration().fontScale);
        boolean small = w < 236, wide = !small && h < 180 * big, slim = small && h < 160 * big;
        RemoteViews v = face(c, small ? R.layout.w_lead_small : wide ? R.layout.w_lead_wide : R.layout.w_lead_tall);
        k.back(v, R.id.root, air(s));
        k.text(v, R.id.title, GOLD);
        k.text(v, R.id.of, SOFT);
        k.icon(v, R.id.swap, WHITE);
        k.back(v, R.id.swap, BTN);
        for (int[] r : RAK) { k.back(v, r[0], TILES); k.text(v, r[1], GOLD); k.back(v, r[1], BTN); k.text(v, r[2], WHITE); k.text(v, r[3], SOFT); if (!small && !wide) k.icon(v, r[4], GOLD); }
        String prayer = null, day = "", night = "";
        long at = 0;
        JSONArray tw = null;
        if (s.opts != null) {
            for (int off = 0; off < 2 && prayer == null; off++) for (String p : new String[]{"fajr", "maghrib", "isha"}) {
                PrayerCalc.Day d = s.day(off);
                String key = PrayerCalc.key(d);
                if (d.get(p) + 60 * 60000L <= s.now || Shelf.recited(c, p, key)) continue;
                prayer = p; day = key; at = d.get(p);
                break;
            }
            /* the night belongs to the day before it, until Fajr */
            night = PrayerCalc.key(s.now < s.day(0).fajr ? s.day(-1) : s.day(0));
            tw = Shelf.tarawih(c, night);
        } else prayer = "isha";
        List<Shelf.Passage> set = prayer == null ? new ArrayList<>() : Shelf.passages(c, prayer);
        String see = left(c, "tonight");
        boolean hour = s.opts != null && (s.now >= s.day(0).dhuhr || s.now < s.day(0).fajr);
        boolean tonight = tw != null && (set.isEmpty() || (see.isEmpty() ? hour && tw.optInt(9) == 0 : "1".equals(see)));
        if (tw != null && !set.isEmpty()) v.setOnClickPendingIntent(R.id.top, tap(c, "tonight", tonight ? "0" : "1"));
        if (tonight) {
            v.setTextViewText(R.id.title, small ? L.t("Tarāwīḥ · ", "التراويح · ") + L.n(tw.optInt(0)) : L.t("Tarāwīḥ · night ", "التراويح · ليلة ") + L.n(tw.optInt(0)));
            v.setTextViewText(R.id.of, small ? "" : L.n(tw.optInt(8)) + L.t(" pages", " صفحة"));
            int page = tw.optInt(7);
            for (int i = 0; i < 2; i++) {
                int[] r = RAK[i];
                v.setTextViewText(r[1], i == 0 ? L.ar ? "من" : "→" : L.ar ? "إلى" : "⇥");
                v.setTextViewText(r[2], tw.optString(2 + i * 3));
                v.setTextViewText(r[3], (i == 0 ? L.t("From verse ", "من الآية ") : L.t("To verse ", "إلى الآية ")) + L.n(tw.optInt(3 + i * 3)));
                v.setViewVisibility(r[3], slim ? HIDE : SHOW);
                if (!small && !wide) v.setImageViewBitmap(r[4], Ink.sura(c, tw.optInt(1 + i * 3), 108, Math.min(44, (h - 28 - 15 - 17 - 50) / 2 - 12)));
                v.setOnClickPendingIntent(r[0], Scheduler.open(c, "#/q/tw", 1698));
            }
            v.setViewVisibility(R.id.none, HIDE);
            v.setViewVisibility(R.id.swap, HIDE);
            go(k, v, 0, L.t(Shelf.leads(c) ? "Revise" : "Read ahead", Shelf.leads(c) ? "راجع" : "اقرأ قبلها"), 0, true, Scheduler.open(c, "#/q/tw", 1698));
            return v;
        }
        boolean none = set.isEmpty();
        v.setTextViewText(R.id.title, prayer == null || none ? L.t("For prayer", "للصلاة") : Store.name(prayer));
        v.setTextViewText(R.id.of, none || at == 0 ? "" : Store.fmtTime(s.cfg, s.opts, at));
        v.setViewVisibility(R.id.none, none ? SHOW : HIDE);
        k.text(v, R.id.none, SOFT);
        for (int i = 0; i < 2; i++) {
            int[] r = RAK[i];
            v.setViewVisibility(r[0], i < set.size() ? SHOW : HIDE);
            if (i >= set.size()) continue;
            Shelf.Passage p = set.get(i);
            v.setTextViewText(r[1], L.n(i + 1));
            v.setTextViewText(r[2], slim && !p.whole ? p.name + " " + p.verses() : p.name);
            v.setTextViewText(r[3], L.t("Verses ", "الآيات ") + p.verses());
            v.setViewVisibility(r[3], slim ? HIDE : SHOW);
            if (!small && !wide) v.setImageViewBitmap(r[4], Ink.sura(c, p.sura, 108, Math.min(44, (h - 28 - 15 - 17 - 50) / 2 - 12)));
            v.setOnClickPendingIntent(r[0], Scheduler.open(c, "#/q/" + p.page, 1700 + p.page));
        }
        if (none) {
            v.setTextViewText(R.id.none, L.t("Mark what you have memorised", "علّم ما تحفظه"));
            v.setViewVisibility(R.id.swap, HIDE);
            go(k, v, 0, L.t("Memorised", "الحفظ"), 0, true, Scheduler.open(c, "#/quran/known", 1697));
            return v;
        }
        v.setViewVisibility(R.id.swap, Shelf.choices(c, prayer) > 1 ? SHOW : HIDE);
        v.setOnClickPendingIntent(R.id.swap, tap(c, "swap", prayer + "/" + (day.isEmpty() ? Store.todayKey(s.opts) : day)));
        /* until its time has come in there is nothing to record: the first passage opens to be gone over */
        if (at == 0 || s.now < at) go(k, v, 0, L.t("Revise", "راجع"), 0, true, Scheduler.open(c, "#/q/" + set.get(0).page, 1700 + set.get(0).page));
        else go(k, v, R.drawable.ic_w_check, L.t("Recited", "قرأتُ بها"), 0, true, tap(c, "recited", prayer + "/" + day));
        return v;
    }

    /* ================= the Hijri calendar ================= */
    private static final int[] DAY = {R.id.d0, R.id.d1, R.id.d2, R.id.d3, R.id.d4, R.id.d5, R.id.d6}, DOW = {R.id.w0, R.id.w1, R.id.w2, R.id.w3, R.id.w4, R.id.w5, R.id.w6};
    private static final String[] D_EN = {"S", "M", "T", "W", "T", "F", "S"}, D_AR = {"ح", "ن", "ث", "ر", "خ", "ج", "س"};
    private static java.util.Calendar civil(String key) {
        java.util.Calendar g = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"));
        g.clear();
        g.set(Integer.parseInt(key.substring(0, 4)), Integer.parseInt(key.substring(5, 7)) - 1, Integer.parseInt(key.substring(8, 10)), 12, 0);
        return g;
    }
    private static String date(String key, boolean brief) {
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat(brief ? "EEE d MMM" : "EEEE d MMMM", L.ar ? Locale.forLanguageTag("ar-u-nu-latn") : Locale.ENGLISH);
        f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        return L.n(f.format(civil(key).getTime()));
    }
    private static String hijri(JSONObject cfg, PrayerCalc.Day d) {
        int day = Store.hijriDay(cfg, d.y, d.m, d.d), month = Store.hijriMonth(cfg, d.y, d.m, d.d);
        return day == 0 || month == 0 ? "" : L.n(day) + " " + Store.hijriName(month);
    }
    /** A fast planned for a day to come, or kept on one that has. True when it is set, false when it is taken away. */
    private static boolean fast(Context c, String key) {
        String today = Store.todayKey(Store.opts(Store.config(c)));
        for (Shelf.Date d : Shelf.days(c)) {
            if (!d.key.equals(key)) continue;
            boolean on = !d.set(today);
            if (on && (d.never || d.off)) return false;
            try { Shelf.event(c, new JSONObject().put("k", "fast").put("d", key).put("on", on)); } catch (org.json.JSONException e) { return false; }
            leave(c, "date", key);
            return on;
        }
        return false;
    }

    private static RemoteViews days(Context c, Schedule s, int w, int h) {
        JSONObject cfg = s.cfg;
        Skin k = Skin.of(c, cfg);
        String today = Store.todayKey(s.opts);
        List<Shelf.Date> all = Shelf.days(c);
        int now = -1;
        for (int i = 0; i < all.size(); i++) if (all.get(i).key.equals(today)) now = i;
        double lat = s.opts == null ? 21.42 : s.opts.lat, lng = s.opts == null ? 39.83 : s.opts.lng;
        java.util.TimeZone tz = s.opts == null ? java.util.TimeZone.getDefault() : PrayerCalc.zone(s.opts);
        MoonCalc moon = new MoonCalc(s.now, lat, lng);
        boolean grid = now >= 0 && w >= 220 && h >= 230, week = now >= 0 && !grid && w >= 260 && h >= 118, low = !grid && !week && h < 156;
        RemoteViews v = face(c, grid ? R.layout.w_day_month : week ? R.layout.w_day_week : low ? R.layout.w_day_short : R.layout.w_day_small);
        v.setImageViewBitmap(R.id.moon, SkyArt.moon(c, moon, grid ? 36 : week ? 38 : low ? 44 : 46));
        k.back(v, R.id.root, air(s));
        k.text(v, R.id.month, WHITE);
        if (!week) k.text(v, R.id.greg, SOFT);
        if (grid) { k.text(v, R.id.sel, WHITE); k.text(v, R.id.note, SOFT); for (int id : new int[]{R.id.prev, R.id.next}) { k.icon(v, id, WHITE); k.back(v, id, BTN); } }
        else if (!week && !low) k.text(v, R.id.num, WHITE);
        else if (low) k.back(v, R.id.fast, BTN);
        v.setContentDescription(R.id.moon, phase(moon));
        String note = "";
        if (now >= 0) {
            note = all.get(now).note;
            if (all.get(now).hue.isEmpty()) for (int i = 1; i <= 21 && now + i < all.size(); i++) {
                Shelf.Date d = all.get(now + i);
                if (d.hue.isEmpty()) continue;
                note = d.note + " · " + (i == 1 ? L.t("tomorrow", "غدًا") : L.t("in " + i + " days", "بعد " + L.n(i) + (i <= 10 ? " أيام" : " يومًا")));
                break;
            }
        }
        if (week) return week(c, k, v, all, now, w, h, note, lat, lng, tz);
        if (!grid) {
            /* the Islamic day begins at sunset */
            boolean night = s.opts != null && s.now >= s.day(0).maghrib;
            Shelf.Date d = now >= 0 ? all.get(Math.min(all.size() - 1, now + (night ? 1 : 0))) : null;
            String when = night ? L.t("Tonight", "الليلة") : date(today, w < 200);
            if (low) {
                boolean slim = w < 260 && d != null;
                v.setTextViewText(R.id.month, d == null ? Store.hijri(cfg, s.opts, night ? 1 : 0) : slim ? L.n(d.day) : L.n(d.day) + " " + Store.hijriName(d.month) + (w >= 300 ? " " + L.n(d.year) : ""));
                v.setTextViewTextSize(R.id.month, android.util.TypedValue.COMPLEX_UNIT_SP, slim ? 24 : 16);
                v.setTextViewText(R.id.greg, slim ? Store.hijriName(d.month) : when);
                v.setTextViewText(R.id.note, note);
                k.text(v, R.id.note, GOLD);
                v.setViewVisibility(R.id.note, note.isEmpty() || h < 84 || w < 260 ? HIDE : SHOW);
                v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/calendar", 904));
                Shelf.Date t = now >= 0 ? all.get(now) : null;
                fastButton(c, k, v, t, today);
                boolean can = t != null && (t.set(today) || !t.never && !t.off);
                if (w < 260) v.setViewVisibility(R.id.go, HIDE);
                v.setViewVisibility(R.id.fast, can && w < 260 && w >= 150 ? SHOW : HIDE);
                if (can) {
                    v.setImageViewResource(R.id.fast, t.set(today) ? R.drawable.widget_mark_on : R.drawable.widget_mark);
                    k.icon(v, R.id.fast, t.set(today) ? GOLD : WHITE);
                    v.setContentDescription(R.id.fast, L.t("Fasting", "صائم"));
                    v.setOnClickPendingIntent(R.id.fast, tap(c, "fast", today));
                }
                return v;
            }
            v.setTextViewText(R.id.num, d == null ? L.n(Store.hijri(cfg, s.opts, night ? 1 : 0).replaceAll("^(\\d+).*", "$1")) : L.n(d.day));
            v.setTextViewText(R.id.month, d == null ? "" : Store.hijriName(d.month) + (w >= 150 ? " " + L.n(d.year) : ""));
            v.setTextViewText(R.id.greg, when);
            v.setTextViewText(R.id.note, note);
            k.text(v, R.id.note, GOLD);
            v.setViewVisibility(R.id.note, note.isEmpty() || h < 176 ? HIDE : SHOW);
            v.setViewVisibility(R.id.greg, h < 140 ? HIDE : SHOW);
            v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/calendar", 904));
            fastButton(c, k, v, now >= 0 ? all.get(now) : null, today);
            return v;
        }
        /* the month holding today, or one leafed to: only those known whole */
        List<int[]> months = new ArrayList<>();
        int here = 0;
        for (int i = 0; i < all.size(); i++) if (all.get(i).day == 1) {
            int end = i + 1;
            while (end < all.size() && all.get(end).day != 1) end++;
            if (end == all.size() && end - i < 29) break;
            if (i <= now && now < end) here = months.size();
            months.add(new int[]{i, end});
        }
        int step = 0;
        try { step = Integer.parseInt(left(c, "month")); } catch (NumberFormatException ignored) { }
        int show = Math.max(0, Math.min(months.size() - 1, here + step));
        int[] m = months.get(show);
        Shelf.Date first = all.get(m[0]);
        int lead = civil(first.key).get(java.util.Calendar.DAY_OF_WEEK) - 1, count = m[1] - m[0], rows = (lead + count + 6) / 7;
        String chosen = left(c, "date");
        Shelf.Date sel = show == here ? all.get(now) : null;
        Shelf.Date[] cells = new Shelf.Date[rows * 7];
        for (int i = 0; i < count; i++) { cells[lead + i] = all.get(m[0] + i); if (all.get(m[0] + i).key.equals(chosen)) sel = all.get(m[0] + i); }
        v.setTextViewText(R.id.month, Store.hijriName(first.month) + " " + L.n(first.year));
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("MMM", L.ar ? Locale.forLanguageTag("ar") : Locale.ENGLISH), y = new java.text.SimpleDateFormat("yyyy", Locale.US);
        String g0 = f.format(civil(first.key).getTime()), g1 = f.format(civil(all.get(m[1] - 1).key).getTime());
        v.setTextViewText(R.id.greg, (g0.equals(g1) ? g0 : g0 + " – " + g1) + " " + L.n(y.format(civil(all.get(m[1] - 1).key).getTime())));
        v.setOnClickPendingIntent(R.id.head, step != 0 ? tap(c, "month", "0") : Scheduler.open(c, "#/calendar", 904));
        v.setViewVisibility(R.id.prev, show > 0 ? SHOW : View.INVISIBLE);
        v.setViewVisibility(R.id.next, show < months.size() - 1 ? SHOW : View.INVISIBLE);
        v.setOnClickPendingIntent(R.id.prev, tap(c, "month", String.valueOf(show - 1 - here)));
        v.setOnClickPendingIntent(R.id.next, tap(c, "month", String.valueOf(show + 1 - here)));
        cells(c, k, v, cells, rows, w - 28, h - 28 - 38 - 24 - 45, today, sel == null || sel.key.equals(today) && chosen.isEmpty() ? "" : sel.key, lat, lng, tz);
        v.setTextViewText(R.id.sel, sel == null ? "" : date(sel.key, w < 300));
        String about = sel == null ? "" : sel.key.equals(today) ? note : sel.note;
        v.setTextViewText(R.id.note, about);
        v.setViewVisibility(R.id.note, about.isEmpty() ? HIDE : SHOW);
        fastButton(c, k, v, sel, today);
        return v;
    }
    /** The week about today, on a card too low for the month: a day tapped is named above, with its own fast. */
    private static RemoteViews week(Context c, Skin k, RemoteViews v, List<Shelf.Date> all, int now, int w, int h, String note, double lat, double lng, java.util.TimeZone tz) {
        String today = all.get(now).key, chosen = left(c, "date");
        int start = now - (civil(today).get(java.util.Calendar.DAY_OF_WEEK) - 1);
        Shelf.Date[] cells = new Shelf.Date[7];
        Shelf.Date sel = all.get(now);
        for (int i = 0; i < 7; i++) if (start + i >= 0 && start + i < all.size()) { cells[i] = all.get(start + i); if (cells[i].key.equals(chosen)) sel = cells[i]; }
        cells(c, k, v, cells, 1, w - 24, h - 24 - 38 - 21, today, sel.key.equals(today) && chosen.isEmpty() ? "" : sel.key, lat, lng, tz);
        String about = sel.key.equals(today) ? note : sel.note;
        v.setTextViewText(R.id.month, L.n(sel.day) + " " + Store.hijriName(sel.month) + (w >= 330 ? " " + L.n(sel.year) : ""));
        v.setTextViewText(R.id.note, about.isEmpty() ? date(sel.key, false) : about);
        k.text(v, R.id.note, about.isEmpty() ? SOFT : GOLD);
        v.setOnClickPendingIntent(R.id.head, Scheduler.open(c, "#/calendar", 904));
        fastButton(c, k, v, sel, today);
        return v;
    }
    private static void cells(Context c, Skin k, RemoteViews v, Shelf.Date[] cells, int rows, int w, int h, String today, String chosen, double lat, double lng, java.util.TimeZone tz) {
        for (int i = 0; i < 7; i++) { v.setTextViewText(DOW[i], L.ar ? D_AR[i] : D_EN[i]); k.text(v, DOW[i], DIM); }
        float[] set = Ink.cell(Math.max(30, h) / (float) rows);
        k.art(v, R.id.marks, l -> Ink.month(c, cells, rows, w, Math.max(30, h), today, chosen, k.color(GOLD, l), l, lat, lng, tz));
        v.removeAllViews(R.id.weeks);
        for (int r = 0; r < rows; r++) {
            RemoteViews week = new RemoteViews(c.getPackageName(), R.layout.w_day_row);
            for (int i = 0; i < 7; i++) {
                Shelf.Date d = cells[r * 7 + i];
                week.setTextViewText(DAY[i], d == null ? "" : L.n(d.day));
                if (d == null) continue;
                week.setTextViewTextSize(DAY[i], android.util.TypedValue.COMPLEX_UNIT_DIP, set[0]);
                week.setViewPadding(DAY[i], 0, Math.round(set[1] * Ink.density(c)), 0, 0);
                if (d.key.equals(today) || d.hue.isEmpty()) k.text(week, DAY[i], d.key.equals(today) ? GOLD : WHITE);
                else k.pair(week, DAY[i], "setTextColor", Ink.hue(d.hue, true), Ink.hue(d.hue, false));
                week.setContentDescription(DAY[i], L.n(d.day) + " " + Store.hijriName(d.month) + ", " + date(d.key, false) + (d.note.isEmpty() ? "" : ", " + d.note));
                week.setOnClickPendingIntent(DAY[i], tap(c, "date", d.key));
            }
            v.addView(R.id.weeks, week);
        }
    }
    private static void fastButton(Context c, Skin k, RemoteViews v, Shelf.Date d, String today) {
        boolean set = d != null && d.set(today);
        if (d == null || !set && (d.never || d.off)) { v.setViewVisibility(R.id.go, HIDE); return; }
        int side = d.key.compareTo(today);
        String text = side > 0 ? set ? L.t("Planned", "صيام مخطط") : L.t("Plan a fast", "خطّط لصيامه") : side == 0 ? L.t("Fasting", "صائم") : L.t("Fasted", "صمته");
        go(k, v, set ? R.drawable.widget_mark_on : side > 0 ? R.drawable.ic_w_plus : R.drawable.widget_mark, text, 0, set, tap(c, "fast", d.key));
    }
    private static String phase(MoonCalc moon) {
        if (moon.lit < .015) return L.t("New moon","محاق");
        if (moon.lit > .985) return L.t("Full moon","بدر");
        if (Math.abs(moon.lit-.5) < .06) return moon.turn<180 ? L.t("First quarter","التربيع الأول") : L.t("Last quarter","التربيع الأخير");
        if (moon.turn<90) return L.t("Waxing crescent","هلال متزايد");
        if (moon.turn<180) return L.t("Waxing gibbous","أحدب متزايد");
        return moon.turn<270 ? L.t("Waning gibbous","أحدب متناقص") : L.t("Waning crescent","هلال متناقص");
    }
}
