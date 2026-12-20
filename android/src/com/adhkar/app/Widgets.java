package com.adhkar.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** Builds RemoteViews for the prayer and tracker widgets. */
final class Widgets {
    private Widgets() {}
    static final String ACTION_TAP = "com.adhkar.app.TASBIH_TAP", ACTION_RESET = "com.adhkar.app.TASBIH_RESET", ACTION_PRAYED = "com.adhkar.app.PRAYED", ACTION_ROUND = "com.adhkar.app.TASBIH_ROUND";
    private static final int[] COL_C = {R.id.c0, R.id.c1, R.id.c2, R.id.c3, R.id.c4};
    private static final int DIM = 0x99F5F0E7, WHITE = 0xFFF5F0E7;
    /** the app's accent, so "done" and the current prayer follow the colour the user chose */
    static int accent(JSONObject cfg) {
        try { String h = cfg.optString("accent", ""); if (h.matches("#[0-9a-fA-F]{6}")) return 0xFF000000 | Integer.parseInt(h.substring(1), 16); } catch (Exception ignored) { }
        return 0xFFF1D59E;
    }
    private static final int[] COL_N = {R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4};
    private static final int[] COL_T = {R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4};

    private static final java.util.concurrent.ExecutorService EXEC = java.util.concurrent.Executors.newSingleThreadExecutor();

    /** The existing alarm can refresh the upper row even between prayer times.
     * Return no deadline when the pill is absent, paused or has no location. */
    static long updateAll(Context c) {
        try { return updateAllUnsafe(c); }
        catch (Throwable t) { android.util.Log.w("Adhkar", "widgets", t); return Long.MAX_VALUE; }
    }

    /** Offload widget bitmap rendering and prayer calculations off BroadcastReceiver's main thread. */
    static void updateAllAsync(Context c, android.content.BroadcastReceiver.PendingResult pr) {
        final Context app = c.getApplicationContext();
        EXEC.execute(() -> {
            try { updateAll(app); }
            finally { if (pr != null) pr.finish(); }
        });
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

    private static long updateAllUnsafe(Context c) {
        Schedule schedule = new Schedule(c);
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName pill = new ComponentName(c, PrayerPillWidget.class);
        if (!schedule.cfg.optBoolean("widgets", true)) {
            if (m.getAppWidgetIds(pill).length > 0) m.updateAppWidget(pill, prayerPill(c, schedule, 110));
            RemoteViews v = paused(c);
            for (Class<?> widget : new Class<?>[]{SkyWidget.class, MoonWidget.class, PrayerWidget.class, AdhkarWidget.class, DhikrWidget.class, TasbihWidget.class})
                m.updateAppWidget(new ComponentName(c, widget), v);
            return Long.MAX_VALUE;
        }
        int[] pillIds = m.getAppWidgetIds(pill);
        if (pillIds.length > 0) {
            // Every width keeps both rows. Spend extra room on the full clock,
            // the orbit, then bilingual names. The launcher picks again on rotation.
            if (android.os.Build.VERSION.SDK_INT >= 31) {
                java.util.Map<android.util.SizeF, RemoteViews> sizes = new java.util.HashMap<>();
                for (int width : new int[]{110, 212, 268, 330})
                    sizes.put(new android.util.SizeF(width, 40), prayerPill(c, schedule, width));
                m.updateAppWidget(pill, new RemoteViews(sizes));
            } else for (int id : pillIds) {
                int width = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
                m.updateAppWidget(id, prayerPill(c, schedule, width));
            }
        }
        int[] p = m.getAppWidgetIds(new ComponentName(c, PrayerWidget.class));
        if (p.length > 0) {
            RemoteViews v;
            if (android.os.Build.VERSION.SDK_INT >= 31) {
                java.util.Map<android.util.SizeF, RemoteViews> sizes = new java.util.HashMap<>();
                sizes.put(new android.util.SizeF(110f, 110f), prayerSmall(c, schedule));
                sizes.put(new android.util.SizeF(250f, 110f), prayer(c, schedule));
                v = new RemoteViews(sizes);
            } else v = prayer(c, schedule);
            for (int id : p) m.updateAppWidget(id, v);
        }
        int[] a = m.getAppWidgetIds(new ComponentName(c, AdhkarWidget.class));
        if (a.length > 0) { RemoteViews v = adhkar(c); for (int id : a) m.updateAppWidget(id, v); }
        int[] dz = m.getAppWidgetIds(new ComponentName(c, DhikrWidget.class));
        if (dz.length > 0) {
            // Reserve room for Arabic and the reference before adding translation lines.
            float scale = Math.max(1f, c.getResources().getConfiguration().fontScale);
            int wide = Math.round(236 * scale), medium = Math.round(150 * scale), tall = Math.round(196 * scale);
            Window window = schedule.opts == null ? null : activeWindow(schedule.cfg, schedule.opts, schedule.now,
                    schedule.day(0), schedule.day(-1));
            RemoteViews compact = dhikr(c, schedule, window, 0), regular = dhikr(c, schedule, window, 2),
                    full = dhikr(c, schedule, window, 4);
            if (android.os.Build.VERSION.SDK_INT >= 31) {
                java.util.Map<android.util.SizeF, RemoteViews> sizes = new java.util.HashMap<>();
                sizes.put(new android.util.SizeF(110, 100), compact);
                sizes.put(new android.util.SizeF(wide, medium), regular);
                sizes.put(new android.util.SizeF(wide, tall), full);
                m.updateAppWidget(dz, new RemoteViews(sizes));
            } else for (int id : dz) {
                android.os.Bundle options = m.getAppWidgetOptions(id);
                int height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT);
                boolean small = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) < wide || height < medium;
                m.updateAppWidget(id, small ? compact : height < tall ? regular : full);
            }
        }
        int[] t = m.getAppWidgetIds(new ComponentName(c, TasbihWidget.class));
        if (t.length > 0) { RemoteViews v = tasbih(c); for (int id : t) m.updateAppWidget(id, v); }
        for (Class<?> type : new Class<?>[]{SkyWidget.class, MoonWidget.class}) {
            for (int id : m.getAppWidgetIds(new ComponentName(c,type))) {
                try { m.updateAppWidget(id, scene(c,schedule,m.getAppWidgetOptions(id),type==MoonWidget.class)); }
                catch (RuntimeException ex) { android.util.Log.w("Adhkar","Cannot draw widget "+id,ex); }
            }
        }
        return schedule.pair == null ? Long.MAX_VALUE : schedule.pair.refreshAt;
    }

    /** live state: a widget toggle not yet synced wins, otherwise what the app last reported */
    private static String phase(MoonCalc moon) {
        if (moon.lit < .015) return L.t("New moon","محاق");
        if (moon.lit > .985) return L.t("Full moon","بدر");
        if (Math.abs(moon.lit-.5) < .06) return moon.turn<180 ? L.t("First quarter","التربيع الأول") : L.t("Last quarter","التربيع الأخير");
        if (moon.turn<90) return L.t("Waxing crescent","هلال متزايد");
        if (moon.turn<180) return L.t("Waxing gibbous","أحدب متزايد");
        return moon.turn<270 ? L.t("Waning gibbous","أحدب متناقص") : L.t("Waning crescent","هلال متناقص");
    }
    private static final android.util.LruCache<String,android.graphics.Bitmap> artCache = new android.util.LruCache<>(4);
    private static RemoteViews scene(Context c,Schedule s,android.os.Bundle bounds,boolean lunar) {
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget_sky);
        int code=lunar?904:903;
        if(s.opts==null){
            v.setTextViewText(R.id.name,L.t("Set location","حدّد الموقع"));
            v.setViewVisibility(R.id.countdown,android.view.View.GONE);
            v.setOnClickPendingIntent(R.id.root,Scheduler.open(c,"#/location",code));
            return v;
        }
        boolean landscape=c.getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        int width=Math.max(180,bounds.getInt(landscape?AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,300));
        int height=Math.max(100,bounds.getInt(landscape?AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,140));
        PrayerCalc.Day d=s.day(0);
        MoonCalc moon=new MoonCalc(s.now,s.opts.lat,s.opts.lng);
        String key=lunar+"|"+width+"|"+height+"|"+s.opts.lat+"|"+s.opts.lng+"|"+s.now/300000+"|"+sky(d,s.now);
        android.graphics.Bitmap image=artCache.get(key);
        if(image==null){
            image=SkyArt.draw(c,width,height,d,s.now,moon,lunar);
            artCache.put(key,image);
        }
        v.setImageViewBitmap(R.id.sky_image,image);
        v.setTextViewText(R.id.place,Store.locName(s.cfg));
        v.setInt(R.id.place,"setMaxWidth",dp(c,(int)(width*.56)));
        v.setInt(R.id.name,"setMaxWidth",dp(c,(int)(width*.59)));
        v.setOnClickPendingIntent(R.id.root,Scheduler.open(c,lunar?"#/calendar":"#/",code));
        if(lunar) {
            v.setTextViewText(R.id.name,phase(moon));
            v.setTextViewText(R.id.at,Store.hijri(s.cfg,s.opts,s.now>=d.maghrib?1:0));
            v.setViewVisibility(R.id.countdown,android.view.View.GONE);
            v.setTextViewText(R.id.place,L.n(Math.round(moon.lit*100)+"%")+L.t(" lit"," إضاءة"));
        } else {
            NextPrayer n=nextPrayer(d,s.day(1),s.day(-1).isha,s.now);
            v.setTextViewText(R.id.name,Store.name(n.key));
            v.setTextViewText(R.id.at,Store.fmtTime(s.cfg,s.opts,n.at));
            v.setChronometerCountDown(R.id.countdown,true);
            v.setChronometer(R.id.countdown,s.elapsed+n.at-s.now,L.t("in %s","بعد %s"),true);
            v.setOnClickPendingIntent(R.id.countdown,Scheduler.open(c,"#/salah",905));
        }
        return v;
    }

    static boolean isPrayed(Context c, String day, String p) {
        Boolean w = Store.widgetPrayed(c, day, p);
        if (w != null) return w.booleanValue();
        JSONObject t = Store.config(c).optJSONObject("today");
        JSONObject pr = t != null && day.equals(t.optString("key")) ? t.optJSONObject("prayed") : null;
        return pr != null && pr.has(p);
    }

    private static RemoteViews prayer(Context c, Schedule schedule) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_prayer);
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/salah", 100));
        JSONObject cfg = schedule.cfg;
        int gold = accent(cfg);
        PrayerCalc.Opts o = schedule.opts;
        if (o == null) {
            v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/location", 100));
            v.setViewVisibility(R.id.prog, android.view.View.GONE);
            v.setTextViewText(R.id.label, L.t("ADHKĀR", "الأذكار"));
            v.setTextViewText(R.id.name, L.t("Set location", "حدّد الموقع"));
            v.setTextViewText(R.id.at, L.t("Open the app to see prayer times", "افتح التطبيق لعرض المواقيت"));
            v.setTextViewText(R.id.hijri, ""); v.setTextViewText(R.id.place, "");
            v.setViewVisibility(R.id.countdown, android.view.View.GONE);
            v.setViewVisibility(R.id.row, android.view.View.GONE);
            return v;
        }
        long now = schedule.now;
        PrayerCalc.Day d = schedule.day(0), tm = schedule.day(1);
        PrayerCalc.Day yesterday = schedule.day(-1);
        long yIsha = yesterday.isha;
        NextPrayer next = nextPrayer(d, tm, yIsha, now);
        String nk = next.key; long nat = next.at;
        String cur = null;
        for (String k : PrayerCalc.PRAYERS) if (d.get(k) <= now) cur = k;
        if (now >= d.sunrise && now < d.dhuhr) cur = null;
        boolean lateIsha = "isha".equals(nk) && nat == yIsha;
        if (lateIsha) cur = null;
        java.util.Calendar dw = java.util.Calendar.getInstance(PrayerCalc.zone(o)); dw.setTimeInMillis(d.dhuhr);
        boolean isFri = dw.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY;
        java.util.Calendar nDw = java.util.Calendar.getInstance(PrayerCalc.zone(o)); nDw.setTimeInMillis(nat);
        boolean nextFri = nDw.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY;
        boolean sis = "f".equals(cfg.optString("gender"));
        v.setInt(R.id.root, "setBackgroundResource", sky(d, now));
        v.setTextViewText(R.id.hijri, Store.hijri(cfg, o));
        v.setTextViewText(R.id.place, Store.locName(cfg));
        v.setTextViewText(R.id.label, nk.equals("sunrise") ? L.t("FAJR ENDS AT", "ينتهي الفجر") : L.t("NEXT PRAYER", "الصلاة القادمة"));
        v.setTextViewText(R.id.name, nextFri && "dhuhr".equals(nk) ? (sis ? L.t("Jumuʿah or Ẓuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة")) : Store.name(nk));
        v.setTextViewText(R.id.at, Store.fmtTime(cfg, o, nat));
        v.setViewVisibility(R.id.countdown, android.view.View.VISIBLE);
        v.setChronometerCountDown(R.id.countdown, true);
        v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + (nat - now), L.t("in %s", "بعد %s"), true);
        v.setViewVisibility(R.id.row, android.view.View.VISIBLE);
        JSONObject today = cfg.optJSONObject("today");
        String dayKey = PrayerCalc.key(d);
        boolean sameDay = today != null && dayKey.equals(today.optString("key")), excused = cfg.optBoolean("excused", false);
        boolean trackPrayers = cfg.optBoolean("trackPrayers", true);
        JSONObject prayed = sameDay ? today.optJSONObject("prayed") : null;
        for (int i = 0; i < 5; i++) {
            String k = PrayerCalc.PRAYERS[i];
            boolean on = k.equals(cur);
            Boolean w = Store.widgetPrayed(c, dayKey, k);
            boolean done = w != null ? w.booleanValue() : prayed != null && prayed.has(k);
            boolean due = d.get(k) <= now;
            JSONObject excP = sameDay ? today.optJSONObject("excused") : null;
            boolean pExc = excused || (excP != null && excP.optBoolean(k, false));
            String pNm = isFri && "dhuhr".equals(k) ? L.t("Jumuʿah", "الجمعة") : Store.name(k);
            v.setTextViewText(COL_N[i], (done && trackPrayers ? "\u2713 " : "") + pNm);
            v.setTextViewText(COL_T[i], Store.fmtTime(cfg, o, d.get(k)).replace(" am", "").replace(" pm", "").replace(" ص", "").replace(" م", ""));
            v.setTextColor(COL_N[i], (done && trackPrayers) ? gold : on ? gold : DIM);
            v.setTextColor(COL_T[i], on ? gold : WHITE);
            v.setInt(COL_C[i], "setBackgroundResource", on ? R.drawable.widget_cell_on : R.drawable.widget_cell);
            if (trackPrayers && due && !pExc) {
                Intent t = new Intent(c, PrayerWidget.class).setAction(ACTION_PRAYED).putExtra("p", k).putExtra("d", dayKey);
                v.setOnClickPendingIntent(COL_C[i], PendingIntent.getBroadcast(c, 300 + i, t, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            } else v.setOnClickPendingIntent(COL_C[i], Scheduler.open(c, "#/salah", 310 + i));
        }
        v.setViewVisibility(R.id.prog, android.view.View.VISIBLE);
        v.setProgressBar(R.id.prog, 1000, intervalProgress(yesterday, d, now, nat), false);
        String st = "";
        if (sameDay) {
            st = L.t("Morning", "الصباح") + (today.optBoolean("morning") ? " ✓" : " ○") + "   " + L.t("Evening", "المساء") + (today.optBoolean("evening") ? " ✓" : " ○");
            JSONObject s = today.optJSONObject("salah");
            if (s != null) { int n = 0; for (String k : PrayerCalc.PRAYERS) if (s.optBoolean(k)) n++; st += "   " + L.t("After ṣalāh ", "بعد الصلاة ") + L.n(n + "/5"); }
        }
        v.setTextViewText(R.id.status, st);
        return v;
    }

    static boolean canLogPrayer(Context c, String dayKey, String p) {
        if (dayKey == null || p == null) return false;
        JSONObject cfg = Store.config(c);
        if (!cfg.optBoolean("trackPrayers", true)) return false;
        if (cfg.optBoolean("excused", false)) return false;
        PrayerCalc.Opts o = Store.opts(cfg);
        if (o == null) return false;
        long now = System.currentTimeMillis();
        PrayerCalc.Day d = PrayerCalc.dayAt(now, 0, o);
        String todayKey = PrayerCalc.key(d);
        if (!dayKey.equals(todayKey)) return false;
        if (d.get(p) > now) return false;
        JSONObject today = cfg.optJSONObject("today");
        if (today != null && dayKey.equals(today.optString("key"))) {
            JSONObject excP = today.optJSONObject("excused");
            if (excP != null && excP.optBoolean(p, false)) return false;
        }
        return true;
    }

    /** the sky behind the prayer widget follows the day: dawn, day, the golden hour of ʿaṣr, dusk, night */
    static int sky(PrayerCalc.Day d, long now) {
        if (now >= d.fajr && now < d.sunrise) return R.drawable.widget_bg_dawn;
        if (now >= d.sunrise && now < d.asr) return R.drawable.widget_bg_day;
        if (now >= d.asr && now < d.maghrib) return R.drawable.widget_bg_asr;
        if (now >= d.maghrib && now < d.isha) return R.drawable.widget_bg_dusk;
        return R.drawable.widget_bg_night;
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

    // Timetable progress includes sunrise as a boundary. The pill spans prayer to prayer.
    private static int intervalProgress(PrayerCalc.Day yesterday, PrayerCalc.Day today, long now, long target) {
        long start = yesterday.isha > now ? yesterday.maghrib : yesterday.isha;
        for (String key : PrayerCalc.ORDER) {
            long at = today.get(key);
            if (at <= now && at > start) start = at;
        }
        if (start <= 0 || start > now || target <= start) return 0;
        return (int) Math.min(1000, (now - start) * 1000 / (target - start));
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
                    return wide ? L.t("Jumuʿah or Ẓuhr", "الجمعة أو الظهر") : Store.name(key);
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
        JSONObject cfg = schedule.cfg;
        boolean on = cfg.optBoolean("widgets", true);
        PrayerCalc.Opts o = schedule.opts;
        boolean small = width < 212, wide = width >= 330;
        PrayerPair pair = on && o != null ? schedule.pair() : null;
        boolean ready = pair != null && pair.current != null && pair.next != null;
        final int show = android.view.View.VISIBLE, hide = android.view.View.GONE;
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, !on ? "#/settings/device" : o == null ? "#/location" : "#/salah", 102));
        v.setViewVisibility(R.id.pill_badge, ready && width >= 268 ? show : hide);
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

    private static int dp(Context c, int value) {
        return Math.round(c.getResources().getDisplayMetrics().density * value);
    }

    private static final int[] DOTS = {R.id.d0, R.id.d1, R.id.d2, R.id.d3, R.id.d4};

    private static RemoteViews prayerSmall(Context c, Schedule schedule) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_prayer_small);
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/salah", 101));
        JSONObject cfg = schedule.cfg;
        int gold = accent(cfg);
        PrayerCalc.Opts o = schedule.opts;
        if (o == null) {
            v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/location", 101));
            v.setTextViewText(R.id.name, L.t("Set location", "حدّد الموقع"));
            v.setTextViewText(R.id.at, L.t("Open Adhkār", "افتح التطبيق"));
            v.setViewVisibility(R.id.countdown, android.view.View.GONE);
            for (int dot : DOTS) v.setTextViewText(dot, "");
            return v;
        }
        v.setViewVisibility(R.id.countdown, android.view.View.VISIBLE);
        long now = schedule.now;
        PrayerCalc.Day d = schedule.day(0), tm = schedule.day(1);
        long yIsha = schedule.day(-1).isha;
        NextPrayer next = nextPrayer(d, tm, yIsha, now);
        String nk = next.key; long nat = next.at;
        java.util.Calendar nDw = java.util.Calendar.getInstance(PrayerCalc.zone(o)); nDw.setTimeInMillis(nat);
        boolean nextFri = nDw.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY;
        boolean sis = "f".equals(cfg.optString("gender"));
        v.setInt(R.id.root, "setBackgroundResource", sky(d, now));
        v.setTextViewText(R.id.label, nk.equals("sunrise") ? L.t("FAJR ENDS", "ينتهي الفجر") : L.t("NEXT PRAYER", "الصلاة القادمة"));
        v.setTextViewText(R.id.name, nextFri && "dhuhr".equals(nk) ? (sis ? L.t("Jumuʿah or Ẓuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة")) : Store.name(nk));
        v.setTextViewText(R.id.at, Store.fmtTime(cfg, o, nat));
        v.setChronometerCountDown(R.id.countdown, true);
        v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + (nat - now), L.t("in %s", "بعد %s"), true);
        String dayKey = PrayerCalc.key(d);
        boolean excused = cfg.optBoolean("excused", false);
        for (int i = 0; i < 5; i++) {
            String k = PrayerCalc.PRAYERS[i];
            boolean done = isPrayed(c, dayKey, k), due = d.get(k) <= now;
            v.setTextViewText(DOTS[i], done ? "\u2713" : "\u25cf");
            v.setTextColor(DOTS[i], excused ? 0x33F5F0E7 : done ? gold : due ? (gold & 0x00FFFFFF) | 0xCC000000 : 0x40F5F0E7);
        }
        return v;
    }

    private static final int[] CHIP = {R.id.k0, R.id.k1, R.id.k2}, CHIP_V = {R.id.kv0, R.id.kv1, R.id.kv2};
    private static final String[] SESS = {"morning", "evening", "sleep"};

    /** whichever adhkār are due now, with progress; the three sessions of the day below */
    static RemoteViews adhkar(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_adhkar);
        JSONObject cfg = Store.config(c), prog = cfg.optJSONObject("prog"), n = cfg.optJSONObject("notif");
        int gold = accent(cfg);
        PrayerCalc.Opts o = Store.opts(cfg);
        long now = System.currentTimeMillis();
        String sess = "morning"; String when = L.t("THIS MORNING", "هذا الصباح"); int bg = R.drawable.widget_bg_day;
        if (o != null) {
            PrayerCalc.Day d = PrayerCalc.dayAt(now, 0, o);
            boolean eveFromMaghrib = n != null && n.optJSONObject("evening") != null && "maghrib".equals(n.optJSONObject("evening").optString("from"));
            boolean morningFromSunrise = n != null && n.optJSONObject("morning") != null && "sunrise".equals(n.optJSONObject("morning").optString("from"));
            long eve = eveFromMaghrib ? d.maghrib : d.asr;
            if (now >= d.fajr && now < d.dhuhr) {
                when = now >= d.sunrise ? L.t("THIS MORNING", "هذا الصباح") : morningFromSunrise
                        ? L.t("FROM SUNRISE", "من الشروق") : L.t("BEFORE SUNRISE", "قبل الشروق");
                bg = now < d.sunrise ? R.drawable.widget_bg_dawn : R.drawable.widget_bg_day;
            } else if (now >= d.dhuhr && now < eve) {
                sess = "evening";
                when = eveFromMaghrib ? L.t("FROM MAGHRIB", "من المغرب") : L.t("FROM ʿAṢR", "من العصر");
                bg = R.drawable.widget_bg_day;
            }
            else if (now >= eve && now < d.isha) { sess = "evening"; when = L.t("THIS EVENING", "هذا المساء"); bg = now < d.maghrib ? R.drawable.widget_bg_asr : R.drawable.widget_bg_dusk; }
            else { sess = "sleep"; when = L.t("BEFORE YOU SLEEP", "قبل النوم"); bg = R.drawable.widget_bg_night; }
        }
        /* progress belongs to the day it was synced; after midnight it starts at zero until the app syncs again */
        JSONObject td = cfg.optJSONObject("today");
        String todayKey = o != null ? Store.todayKey(o) : new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date(now));
        if (td == null || !todayKey.equals(td.optString("key"))) prog = null;
        double f = prog == null ? 0 : prog.optDouble(sess, 0);
        boolean done = f >= 0.999;
        v.setInt(R.id.root, "setBackgroundResource", bg);
        v.setTextViewText(R.id.when, when);
        v.setTextViewText(R.id.title, sess.equals("morning") ? L.t("Morning adhkār", "أذكار الصباح") : sess.equals("evening") ? L.t("Evening adhkār", "أذكار المساء") : L.t("Adhkār of sleep", "أذكار النوم"));
        v.setTextViewText(R.id.sub, done ? L.t("Complete · mā shāʾ Allāh", "اكتملت · ما شاء الله") : f > 0 ? L.t("Tap to continue where you left off", "اضغط للمتابعة من حيث توقفت") : sess.equals("sleep") ? L.t("Āyat al-Kursī, the three Quls and more", "آية الكرسي والمعوذات وغيرها") : L.t("Tap to begin", "اضغط للبدء"));
        v.setTextViewText(R.id.kl0, L.t("MORNING", "الصباح")); v.setTextViewText(R.id.kl1, L.t("EVENING", "المساء")); v.setTextViewText(R.id.kl2, L.t("SLEEP", "النوم"));
        v.setProgressBar(R.id.ring, 100, (int) Math.round(f * 100), false);
        if (android.os.Build.VERSION.SDK_INT >= 31) v.setColorStateList(R.id.ring, "setProgressTintList", android.content.res.ColorStateList.valueOf(gold));
        v.setTextViewText(R.id.pct, done ? "\u2713" : L.n(Math.round(f * 100) + "%"));
        for (int i = 0; i < 3; i++) {
            double g = prog == null ? 0 : prog.optDouble(SESS[i], 0);
            v.setTextViewText(CHIP_V[i], g >= 0.999 ? "\u2713" : L.n(Math.round(g * 100) + "%"));
            v.setInt(CHIP[i], "setBackgroundResource", g >= 0.999 ? R.drawable.widget_chip_on : R.drawable.widget_chip);
            v.setTextColor(CHIP_V[i], g >= 0.999 ? gold : WHITE);
            if (android.os.Build.VERSION.SDK_INT >= 31) v.setColorStateList(CHIP[i], "setBackgroundTintList", g >= 0.999 ? android.content.res.ColorStateList.valueOf((gold & 0x00FFFFFF) | 0x33000000) : null);
            v.setOnClickPendingIntent(CHIP[i], Scheduler.open(c, "#/c/" + SESS[i], 120 + i));
        }
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/c/" + sess, 119));
        return v;
    }

    /** A time label has its own destination. The verse and source still open the reading. */
    private static RemoteViews dhikr(Context c, Schedule schedule, Window window, int translationLines) {
        boolean compact = translationLines == 0;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_dhikr);
        JSONObject cfg = schedule.cfg, dd = cfg.optJSONObject("dod");
        PrayerCalc.Opts o = schedule.opts;
        String reading = dd == null ? "#/" : dd.optString("route", "#/");
        v.setInt(R.id.root, "setBackgroundResource", window == null ? R.drawable.widget_bg_dhikr : R.drawable.widget_bg_answer);
        v.setTextViewText(R.id.label, window == null ? L.t("Dhikr of the day", "ذكر اليوم") : window.label);
        v.setViewVisibility(R.id.ends, window == null || compact ? android.view.View.GONE : android.view.View.VISIBLE);
        if (window != null) {
            String end = Store.fmtTime(cfg, o, window.end);
            v.setTextViewText(R.id.ends, L.t("Until ", "حتى ") + end);
        }
        v.setViewVisibility(R.id.starlight, window == null && !compact ? android.view.View.VISIBLE : android.view.View.GONE);
        if (compact) v.setTextViewTextSize(R.id.label, android.util.TypedValue.COMPLEX_UNIT_SP, 11);
        v.setOnClickPendingIntent(R.id.window, Scheduler.open(c, window == null ? reading : window.route, 131));
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, reading, 130));
        v.setTextViewText(R.id.ar, dd == null ? "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ" : dd.optString("ar"));
        String translation = dd == null ? "Unquestionably, by the remembrance of Allah hearts are assured." : dd.optString("en");
        v.setTextViewText(R.id.en, L.ar ? "" : translation);
        if (!compact) v.setInt(R.id.en, "setMaxLines", translationLines);
        v.setViewVisibility(R.id.en, L.ar || compact ? android.view.View.GONE : android.view.View.VISIBLE);
        v.setTextViewText(R.id.src, dd == null ? L.t("Ar-Raʿd 13:28", "الرعد ١٣:٢٨") : dd.optString("src"));
        return v;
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

    /** the tracker sizes itself to the widget: compact at 2x2, a larger ring when enlarged, the day's Sunnah numbers when wide */
    static RemoteViews tasbih(Context c) {
        if (!enabled(c)) return paused(c);
        if (android.os.Build.VERSION.SDK_INT < 31) return tasbih(c, R.layout.widget_tasbih);
        java.util.Map<android.util.SizeF, RemoteViews> sizes = new java.util.HashMap<>();
        sizes.put(new android.util.SizeF(100f, 100f), tasbih(c, R.layout.widget_tasbih));
        sizes.put(new android.util.SizeF(170f, 230f), tasbih(c, R.layout.widget_tasbih_large));
        sizes.put(new android.util.SizeF(250f, 150f), tasbih(c, R.layout.widget_tasbih_wide));
        return new RemoteViews(sizes);
    }

    /** the tracker as the app last reported it, with what the widget did since applied on top */
    static final class Trk {
        String id = "subhanallah", ar = "سُبْحَانَ اللَّهِ", tr = "Subḥānallāh", day;
        int target = 33, round = 100, live, today, goal = 100, after; boolean fingers = true;
        String[] gid = {}, gname = {}; int[] gn = {}, gg = {};
    }

    static Trk trk(Context c, JSONObject cfg) {
        Trk k = new Trk(); JSONObject t = cfg.optJSONObject("tasbih");
        k.day = Store.todayKey(Store.opts(cfg));
        boolean same = false;
        if (t != null) {
            k.id = t.optString("id", k.id); k.ar = t.optString("ar", ""); k.tr = t.optString("tr", "");
            k.target = t.optInt("target", 0); k.round = Math.max(1, t.optInt("round", 33)); k.live = t.optInt("live", 0);
            k.goal = t.optInt("goal", 0); k.after = t.optInt("after", 0); k.fingers = t.optBoolean("fingers", true);
            same = k.day.equals(t.optString("day"));
            k.today = same ? t.optInt("today", 0) : 0;   /* yesterday's count does not carry past midnight */
            org.json.JSONArray g = t.optJSONArray("goals");
            int n = g == null ? 0 : Math.min(3, g.length());
            k.gid = new String[n]; k.gname = new String[n]; k.gn = new int[n]; k.gg = new int[n];
            for (int i = 0; i < n; i++) {
                JSONObject x = g.optJSONObject(i); if (x == null) x = new JSONObject();
                k.gid[i] = x.optString("id"); k.gname[i] = L.ar && !x.optString("ar").isEmpty() ? x.optString("ar") : x.optString("tr");
                k.gn[i] = same ? x.optInt("n", 0) : 0; k.gg[i] = Math.max(1, x.optInt("g", 100));
            }
        }
        org.json.JSONArray ev = Store.trackerEvents(c);
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i); if (e == null) continue;
            String kind = e.optString("k"), id = e.optString("id"); int n = e.optInt("n", 0);
            if ("reset".equals(kind)) { k.live = 0; continue; }
            if ("tap".equals(kind) && id.equals(k.id)) k.live += n;
            if (!k.day.equals(e.optString("d"))) continue;
            if (id.equals(k.id)) k.today += n;
            for (int j = 0; j < k.gid.length; j++) if (id.equals(k.gid[j])) k.gn[j] += n;
        }
        return k;
    }

    /** a round finished on the fingers is logged with a second tap, so a stray touch never adds a hundred */
    static boolean armed(Context c) { long a = Store.prefs(c).getLong("tArm", 0), d = SystemClock.elapsedRealtime() - a; return a > 0 && d >= 0 && d < ARM_LIVE; }
    /* the button settles back after ARM_MS; an alarm can run late, so a second tap stays valid while it still says so */
    static final long ARM_MS = 5000, ARM_LIVE = 60000;

    private static final int[] G = {R.id.g0, R.id.g1, R.id.g2}, GN = {R.id.gn0, R.id.gn1, R.id.gn2}, GV = {R.id.gv0, R.id.gv1, R.id.gv2}, GB = {R.id.gb0, R.id.gb1, R.id.gb2};

    static RemoteViews tasbih(Context c, int layout) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        JSONObject cfg = Store.config(c);
        int gold = accent(cfg);
        Trk k = trk(c, cfg);
        boolean wide = layout == R.layout.widget_tasbih_wide, large = layout == R.layout.widget_tasbih_large;
        android.content.res.ColorStateList tint = android.content.res.ColorStateList.valueOf(gold);
        boolean tint31 = android.os.Build.VERSION.SDK_INT >= 31;
        v.setTextViewText(R.id.ar, k.ar.isEmpty() ? k.tr : k.ar);
        v.setTextColor(R.id.ar, gold);
        if (large) v.setTextViewText(R.id.tr, k.ar.isEmpty() || L.ar ? "" : k.tr);
        String goalLine = k.goal > 0 ? (k.today >= k.goal ? "✓ " : "") + L.t("Today ", "اليوم ") + L.n(Math.min(k.today, k.goal)) + " / " + L.n(k.goal) + (k.today > k.goal ? "  +" + L.n(k.today - k.goal) : "")
            : k.after > 0 ? L.t("Today ", "اليوم ") + L.n(k.today) + L.t("  ·  33 after each prayer", "  ·  ٣٣ بعد كل صلاة")
            : L.t("Today ", "اليوم ") + L.n(k.today);
        if (k.fingers) {
            /* as in the app: you count on your fingers; the ring is the day against the Sunnah's number */
            int f = k.goal > 0 ? (int) Math.min(1000, (long) k.today * 1000 / k.goal) : 0;
            v.setTextViewText(R.id.count, L.n(k.today));
            v.setTextViewText(R.id.of, k.goal > 0 ? L.t("of ", "من ") + L.n(k.goal) : L.t("today", "اليوم"));
            v.setProgressBar(R.id.tprog, 1000, f, false);
            v.setTextViewText(R.id.today, wide ? goalLine : k.goal > 0 && k.today >= k.goal ? L.t("✓ Done for today", "✓ اكتمل اليوم") : L.t("On your fingers · ", "على الأصابع · ") + L.t("rounds of ", "جولات من ") + L.n(k.round));
            v.setTextColor(R.id.today, k.goal > 0 && k.today >= k.goal ? gold : DIM);
            boolean arm = armed(c);
            v.setViewVisibility(R.id.round, android.view.View.VISIBLE);
            v.setTextViewText(R.id.round, arm ? L.t("Tap again to log ", "اضغط مجددًا لتسجيل ") + L.n(k.round) : L.t("✓  Finished ", "✓  أتممت ") + L.n(k.round));
            v.setInt(R.id.round, "setBackgroundResource", arm ? R.drawable.widget_chip_arm : R.drawable.widget_chip);
            v.setTextColor(R.id.round, arm ? gold : WHITE);
            v.setOnClickPendingIntent(R.id.round, PendingIntent.getBroadcast(c, 203, new Intent(c, TasbihWidget.class).setAction(ACTION_ROUND), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            v.setViewVisibility(R.id.reset, wide ? android.view.View.GONE : android.view.View.INVISIBLE);
            /* the ring opens the tracker, where the circle keeps the pace */
            v.setOnClickPendingIntent(R.id.face, Scheduler.open(c, "#/tracker", 204));
            if (!wide) v.setViewVisibility(R.id.today, android.view.View.VISIBLE);
        } else {
            int t = k.target, shown = t > 0 && k.live > 0 ? ((k.live - 1) % t) + 1 : k.live, laps = t > 0 ? k.live / t : 0;
            v.setTextViewText(R.id.count, L.n(shown));
            v.setTextViewText(R.id.of, (t > 0 ? L.t("of ", "من ") + L.n(t) : L.t("tap to count", "اضغط للعد")) + (laps > 0 ? "  ·  ×" + L.n(laps) : ""));
            v.setProgressBar(R.id.tprog, 1000, t > 0 ? shown * 1000 / t : 0, false);
            v.setTextViewText(R.id.today, goalLine);
            v.setTextColor(R.id.today, k.goal > 0 && k.today >= k.goal ? gold : DIM);
            v.setViewVisibility(R.id.round, android.view.View.GONE);
            v.setViewVisibility(R.id.reset, k.live > 0 ? android.view.View.VISIBLE : android.view.View.INVISIBLE);
            v.setOnClickPendingIntent(R.id.face, PendingIntent.getBroadcast(c, 200, new Intent(c, TasbihWidget.class).setAction(ACTION_TAP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            v.setOnClickPendingIntent(R.id.reset, PendingIntent.getBroadcast(c, 201, new Intent(c, TasbihWidget.class).setAction(ACTION_RESET), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        if (tint31) v.setColorStateList(R.id.tprog, "setProgressTintList", tint);
        v.setOnClickPendingIntent(R.id.open, Scheduler.open(c, "#/tracker", 202));
        v.setOnClickPendingIntent(R.id.root, Scheduler.open(c, "#/tracker", 205));
        if (wide) {
            /* the numbers the Sunnah sets for the day, each opening the tracker on its phrase */
            v.setTextViewText(R.id.gh, L.t("THE SUNNAH, TODAY", "سنة اليوم"));
            for (int i = 0; i < 3; i++) {
                if (i >= k.gid.length) { v.setViewVisibility(G[i], android.view.View.GONE); continue; }
                boolean met = k.gn[i] >= k.gg[i], cur = k.gid[i].equals(k.id);
                v.setViewVisibility(G[i], android.view.View.VISIBLE);
                v.setTextViewText(GN[i], (met ? "✓ " : "") + k.gname[i]);
                v.setTextColor(GN[i], met || cur ? gold : 0xE6F5F0E7);
                v.setTextViewText(GV[i], L.n(Math.min(k.gn[i], k.gg[i])) + "/" + L.n(k.gg[i]));
                v.setTextColor(GV[i], met ? gold : DIM);
                v.setProgressBar(GB[i], 1000, (int) Math.min(1000, (long) k.gn[i] * 1000 / k.gg[i]), false);
                if (tint31) v.setColorStateList(GB[i], "setProgressTintList", tint);
                v.setOnClickPendingIntent(G[i], Scheduler.open(c, "#/tracker/" + k.gid[i], 210 + i));
            }
        }
        return v;
    }
}
