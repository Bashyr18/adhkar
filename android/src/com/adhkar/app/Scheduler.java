package com.adhkar.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.HashSet;
import java.util.Set;

/**
 * Computes upcoming reminders from the mirrored config and keeps exactly one exact alarm armed
 * for the soonest of: the next reminder, the next prayer boundary (widget refresh), or local midnight.
 */
final class Scheduler {
    private Scheduler() {}

    static final String CH_PRAYER = "prayer_tap", CH_ADHAN = "prayer_adhan", CH_ADHKAR = "adhkar", CH_SUNNAH = "sunnah", CH_DAYS = "days", CH_LOG = "log";
    static boolean prayerCh(String ch) { return CH_PRAYER.equals(ch) || CH_ADHAN.equals(ch); }
    static final String ACTION_TICK = "com.adhkar.app.TICK", ACTION_SUN = "com.adhkar.app.SUN", ACTION_SEEN = "com.adhkar.app.SEEN", ACTION_SNOOZE = "com.adhkar.app.SNOOZE", ACTION_SNOOZED = "com.adhkar.app.SNOOZED";
    private static final long MIN = 60000L;

    static final String ACTION_PRAYED_N = "com.adhkar.app.PRAYED_FROM_NOTIFICATION";
    static final class Ev {
        final String id, ch, title, text, route, action, actionRoute; final long at; final boolean snooze;
        long expires, gone;
        boolean countdown;
        /* the notice leaves by itself once what it says is no longer true: a prayer's with the next, a window's as it closes */
        Ev until(long end) { gone = end; return this; }
        String clockTitle;
        /* a card to share: the name of its picture, and the words sent with it */
        String card, words;
        /* the evening's question: whether prayers, and the day's fast, are still to be written down, and whether a break may be */
        int prayers; boolean fast, rest;
        /* the reader's own ring for the Qurʾān; kept: it waits among the notices until its share is done */
        boolean ring, stay, quiet;
        /* Jumuʿah has a picture of its own too */
        Ev friday(JSONObject cfg) {
            words = cfg.optString("friday", "");
            if (!words.isEmpty()) card = "g-jumuah" + ("ar".equals(cfg.optString("lang")) ? "-ar" : "-en");
            return this;
        }
        Ev advance(String prayer) { clockTitle = prayer; return this; }
        Ev(String id, long at, String ch, String title, String text, String route, String action, String actionRoute, boolean snooze) {
            this.id = id; this.at = at; this.ch = ch; this.title = title; this.text = text; this.route = route; this.action = action; this.actionRoute = actionRoute; this.snooze = snooze;
            this.expires = at + 15 * MIN;
        }
        /* a reminder belongs to its window: one that would only come after the window has closed (a morning reminder
           set later than Dhuhr) never fires, rather than calling you to something whose time has gone */
        Ev through(long end) { expires = end > at ? end : at; gone = expires; return this; }
        Ev countdown(long end) { countdown = true; return through(end); }
    }

    static void channels(Context c) {
        try { ensureChannels(c); }
        catch (RuntimeException ex) { android.util.Log.w("Adhkar", "channels", ex); }
    }

    private static void ensureChannels(Context c) {
        Store.config(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        if (nm.getNotificationChannel("prayer") != null) nm.deleteNotificationChannel("prayer"); // retired: bell chime
        AudioAttributes att = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        if (nm.getNotificationChannel(CH_ADHAN) == null) {
            /* the opening takbīr of the Madinah adhān, at the moment each prayer begins */
            NotificationChannel q = new NotificationChannel(CH_ADHAN, L.t("Adhān at prayer time", "الأذان عند دخول الوقت"), NotificationManager.IMPORTANCE_HIGH);
            q.setDescription(L.t("Allāhu akbar, Allāhu akbar, from Masjid an-Nabawi", "الله أكبر، الله أكبر، من المسجد النبوي"));
            q.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.adhan_takbir), att);
            q.enableVibration(true); q.setVibrationPattern(new long[]{0, 60, 120, 60});
            nm.createNotificationChannel(q);
        }
        if (nm.getNotificationChannel(CH_DAYS) == null) {
            /* the great days: it shows itself at the top of the screen, with the soft tap */
            NotificationChannel g = new NotificationChannel(CH_DAYS, L.t("Great days", "الأيام العظيمة"), NotificationManager.IMPORTANCE_HIGH);
            g.setDescription(L.t("ʿĪd, the first of Ramaḍān and ʿArafah", "العيدان وأول رمضان ويوم عرفة"));
            g.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.tap), att);
            g.enableVibration(true); g.setVibrationPattern(new long[]{0, 60, 120, 60});
            nm.createNotificationChannel(g);
        }
        if (nm.getNotificationChannel(CH_LOG) == null) {
            /* it only lies among the notices: no sound, nothing over the screen */
            NotificationChannel l = new NotificationChannel(CH_LOG, L.t("Evening question", "سؤال المساء"), NotificationManager.IMPORTANCE_LOW);
            l.setDescription(L.t("One silent notice when a prayer is not logged", "إشعار صامت واحد إن بقيت صلاة لم تُسجَّل"));
            nm.createNotificationChannel(l);
        }
        if (nm.getNotificationChannel(CH_PRAYER) != null && nm.getNotificationChannel(CH_ADHKAR) != null
                && nm.getNotificationChannel(CH_SUNNAH) != null) { renameChannels(nm); return; }
        NotificationChannel p = new NotificationChannel(CH_PRAYER, L.t("Prayer times", "مواقيت الصلاة"), NotificationManager.IMPORTANCE_HIGH);
        p.setDescription(L.t("A soft tap when each prayer begins", "نقرة هادئة عند دخول كل صلاة"));
        p.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.tap), att);
        p.enableVibration(true); p.setVibrationPattern(new long[]{0, 60, 120, 60});
        NotificationChannel a = new NotificationChannel(CH_ADHKAR, L.t("Adhkār reminders", "تذكير الأذكار"), NotificationManager.IMPORTANCE_DEFAULT);
        a.setDescription(L.t("Morning, evening and sleep remembrance", "أذكار الصباح والمساء والنوم"));
        NotificationChannel s = new NotificationChannel(CH_SUNNAH, L.t("Sunnah & night", "السنن والليل"), NotificationManager.IMPORTANCE_DEFAULT);
        s.setDescription(L.t("Ḍuḥā, the last third of the night and Jumuʿah", "الضحى، وثلث الليل الآخر، والجمعة"));
        if (nm.getNotificationChannel(CH_PRAYER) == null) nm.createNotificationChannel(p);
        if (nm.getNotificationChannel(CH_ADHKAR) == null) nm.createNotificationChannel(a);
        if (nm.getNotificationChannel(CH_SUNNAH) == null) nm.createNotificationChannel(s);
    }

    /** The channel a reminder speaks through. With "a voice tells me" chosen, the morning, evening and sleep reminders
     *  have channels of their own whose sound is a few spoken words. A channel's sound can never be changed, so there
     *  is one for each language, made when first needed; the other language's leaves. */
    private static String voice(Context c, NotificationManager nm, Ev e) {
        String k = Recital.kind(e.id);
        JSONObject r = k == null ? null : Store.config(c).optJSONObject("recite"), p = r == null ? null : r.optJSONObject(k);
        String mode = p == null ? "" : p.optString("mode");
        if (!"voice".equals(mode)) return e.ch;
        boolean ar = L.ar;
        String id = "say_" + k + (ar ? "_ar" : "_en"), other = "say_" + k + (ar ? "_en" : "_ar");
        if (nm.getNotificationChannel(other) != null) nm.deleteNotificationChannel(other);
        if (nm.getNotificationChannel(id) == null) {
            int raw = "morning".equals(k) ? (ar ? R.raw.say_morning_ar : R.raw.say_morning_en) : "evening".equals(k) ? (ar ? R.raw.say_evening_ar : R.raw.say_evening_en)
                    : (ar ? R.raw.say_sleep_ar : R.raw.say_sleep_en);
            NotificationChannel ch = new NotificationChannel(id, e.title + L.t(" · spoken", " · بصوت"), NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription(L.t("A voice says that it is time", "صوت يخبرك بدخول الوقت"));
            ch.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + raw),
                    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            ch.enableVibration(true); ch.setVibrationPattern(new long[]{0, 60, 120, 60});
            nm.createNotificationChannel(ch);
            return id;
        }
        return nm.getNotificationChannel(id).getImportance() == NotificationManager.IMPORTANCE_NONE ? e.ch : id;
    }

    static void renameChannels(NotificationManager nm) {
        String[][] names = {{CH_ADHAN, L.t("Adhān at prayer time", "الأذان عند دخول الوقت"), L.t("Allāhu akbar, Allāhu akbar, from Masjid an-Nabawi", "الله أكبر، الله أكبر، من المسجد النبوي")},
            {CH_PRAYER, L.t("Prayer times", "مواقيت الصلاة"), L.t("A soft tap when each prayer begins", "نقرة هادئة عند دخول كل صلاة")},
            {CH_ADHKAR, L.t("Adhkār reminders", "تذكير الأذكار"), L.t("Morning, evening and sleep remembrance", "أذكار الصباح والمساء والنوم")},
            {CH_DAYS, L.t("Great days", "الأيام العظيمة"), L.t("ʿĪd, the first of Ramaḍān and ʿArafah", "العيدان وأول رمضان ويوم عرفة")},
            {CH_LOG, L.t("Evening question", "سؤال المساء"), L.t("One silent notice when a prayer is not logged", "إشعار صامت واحد إن بقيت صلاة لم تُسجَّل")},
            {CH_SUNNAH, L.t("Sunnah & night", "السنن والليل"), L.t("Ḍuḥā, the last third of the night and Jumuʿah", "الضحى، وثلث الليل الآخر، والجمعة")}};
        for (String[] n : names) {
            NotificationChannel ch = nm.getNotificationChannel(n[0]);
            if (ch != null && !n[1].contentEquals(ch.getName())) { ch.setName(n[1]); ch.setDescription(n[2]); nm.createNotificationChannel(ch); }
        }
    }

    /** The evening's question, an hour after ʿIshāʾ: the prayers of the day not written down, and its fast. Nothing when all
     *  is logged, during a break, or when it has gone unanswered (AlarmPlan.asks). It never says that a prayer was missed. */
    private static Ev question(Context c, JSONObject cfg, JSONObject n, PrayerCalc.Opts o, PrayerCalc.Day d, String key, int wd, boolean sis, boolean fasting) {
        JSONObject log = n.optJSONObject("log"), today = cfg.optJSONObject("today");
        if (log != null && !log.optBoolean("on", true) || !cfg.optBoolean("trackPrayers", true) || cfg.optBoolean("excused", false)) return null;
        String last = Store.lastLogged(c, cfg.optString("logged", ""));
        if (!AlarmPlan.asks(last.isEmpty() ? 0 : Store.daysApart(last, key), wd == Calendar.FRIDAY)) return null;
        boolean same = today != null && key.equals(today.optString("key"));
        JSONObject free = same ? today.optJSONObject("excused") : null;
        List<String> left = new ArrayList<>();
        for (String k : PrayerCalc.PRAYERS)
            if (!(free != null && free.optBoolean(k)) && !Widgets.isPrayed(c, key, k))
                left.add(wd == Calendar.FRIDAY && k.equals("dhuhr") ? (sis ? L.t("Jumuʿah or Dhuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة")) : Store.name(k));
        boolean fast = fasting && !(same && cfg.optBoolean("fastOff")) && !(same && today.optBoolean("fast")) && !Boolean.TRUE.equals(Store.widgetPrayed(c, key, "fast"));
        if (left.isEmpty() && !fast) return null;
        String who = cfg.optString("name", "").trim().split("\\s+")[0], to = who.isEmpty() ? "" : L.t(", ", "، ") + who, title;
        StringBuilder list = new StringBuilder();
        for (int i = 0; i < left.size(); i++)
            list.append(i == 0 ? "" : i == left.size() - 1 ? L.t(" and ", " و") : L.t(", ", " و")).append(left.get(i));
        if (left.isEmpty()) title = L.t("Did you fast today", "هل صمت اليوم") + to + L.t("?", "؟");
        else title = (left.size() == 1 ? L.t("Prayed ", "هل صلّيت ") + left.get(0) : L.t("Prayed them all", "هل صلّيتها كلها")) + to + L.t("?", "؟");
        Calendar late = Calendar.getInstance(PrayerCalc.zone(o)); late.clear(); late.set(d.y, d.m - 1, d.d, 23, 15, 0);
        long at = Math.min(d.isha + 60 * MIN, Math.max(d.isha + 15 * MIN, late.getTimeInMillis()));
        String text = left.isEmpty() ? L.t("One tap logs the fast.", "لمسة واحدة تسجّل الصيام.")
                : L.t("Not logged yet: ", "لم تُسجَّل بعد: ") + list + L.t(". One tap is enough.", ". لمسة واحدة تكفي.");
        Ev e = new Ev("lg-" + key, at, CH_LOG, title, text, "#/", null, null, false);
        e.prayers = left.size(); e.fast = fast; e.rest = sis;
        return e.through(d.nextFajr);
    }
    /** The Qurʾān's own notices after they have rung: one whose share is done leaves, one kept says how much is left, and
     *  one kept but swiped away comes back, without a sound, when the phone next wakes for a prayer or a reminder. */
    private static void keep(Context c, List<Ev> evs, Set<String> fired, long now, boolean alarm) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        try {
            java.util.Map<Integer, CharSequence> up = new java.util.HashMap<>();
            int ask = noticeId("lg-0000-00-00"), offered = 0;
            for (android.service.notification.StatusBarNotification s : nm.getActiveNotifications()) {
                Notification shown = s.getNotification();
                up.put(s.getId(), shown.extras.getCharSequence(Notification.EXTRA_TEXT, ""));
                if (s.getId() == ask && shown.actions != null) offered = shown.actions.length;
            }
            for (String kind : new String[]{"qkhatm", "qhifz", "qtw"}) {
                int id = noticeId(kind + "-0000-00-00");
                Ev is = null;
                for (Ev e : evs) if (e.id.startsWith(kind + "-") && e.at <= now && now < e.expires) is = e;
                if (is == null) { if (up.containsKey(id)) nm.cancel(id); continue; }
                if (!is.stay || !fired.contains(is.id)) continue;
                if (up.containsKey(id) ? !is.text.contentEquals(up.get(id)) : alarm) { is.quiet = !up.containsKey(id); post(c, is); }
            }
            /* the evening's question names what is still open: written down since, in the app or on a widget, it says less
               or leaves */
            if (up.containsKey(ask)) {
                Ev is = null;
                for (Ev e : evs) if (e.id.startsWith("lg-") && e.at <= now && now < e.expires) is = e;
                if (is == null) nm.cancel(ask);
                else if (!is.text.contentEquals(up.get(ask)) || offered != (is.prayers > 0 ? 1 : 0) + (is.fast ? 1 : 0) + (is.rest ? 1 : 0)) post(c, is);
            }
        } catch (RuntimeException ex) { android.util.Log.w("Adhkar", "kept notices", ex); }
    }
    /** Something was logged from the question: what is left of it stays, silently, and otherwise it goes. */
    static synchronized void asked(Context c) {
        JSONObject cfg = Store.config(c); PrayerCalc.Opts o = Store.opts(cfg);
        long now = System.currentTimeMillis();
        if (o != null) for (int off = -1; off <= 0; off++) for (Ev e : events(c, cfg, o, off))
            if (e.id.startsWith("lg-") && e.at <= now && now < e.expires) { post(c, e); return; }
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(noticeId("lg-0000-00-00"));
    }
    private static Notification.Action log(Context c, String label, String day, String what, int nid, int req) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION_PRAYED_N).putExtra("d", day).putExtra("p", what).putExtra("nid", nid);
        return new Notification.Action.Builder(null, label, PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
    }

    /** All reminder events for the civil day containing `ref` shifted by `off` days. */
    static List<Ev> events(Context c, JSONObject cfg, PrayerCalc.Opts o, int off) {
        List<Ev> out = new ArrayList<>();
        JSONObject n = cfg.optJSONObject("notif");
        if (n == null || !n.optBoolean("enabled", false)) return out;
        long now = System.currentTimeMillis();
        PrayerCalc.Day d = PrayerCalc.dayAt(now, off, o);
        String key = PrayerCalc.key(d), place = Store.locName(cfg);
        org.json.JSONArray plan = cfg.optJSONArray("fastPlan");
        if (plan != null && !cfg.optBoolean("excused", false)) {
            PrayerCalc.Day tm = PrayerCalc.dayAt(now, off + 1, o);
            String tk = PrayerCalc.key(tm);
            for (int i = 0; i < plan.length(); i++)
                if (tk.equals(plan.optString(i)) && !Store.noFastDay(cfg, tm.y, tm.m, tm.d))
                    out.add(new Ev("fp-" + key, d.maghrib, CH_SUNNAH, L.t("Tomorrow you plan to fast", "غدًا تنوي الصيام"),
                            L.t("Make your intention tonight, and eat suḥūr before Fajr at " + Store.fmtTime(cfg, o, tm.fajr) + ".", "انوِ الليلة، وتسحّر قبل الفجر " + Store.fmtTime(cfg, o, tm.fajr) + "."), "#/calendar", null, null, false));
        }
        org.json.JSONArray white = cfg.optJSONArray("whiteSoon");
        if (white != null && !cfg.optBoolean("excused", false))
            for (int i = 0; i < white.length(); i++)
                if (key.equals(white.optString(i)))
                    out.add(new Ev("wd-" + key, d.maghrib, CH_SUNNAH, L.t("The white days begin in two days", "الأيام البيض بعد يومين"),
                            L.t("The 13th, 14th and 15th of the month. Tap to plan the fasts.", "الثالث عشر والرابع عشر والخامس عشر من الشهر. اضغط لتخطّط لصيامها."), "#/calendar", null, null, false));
        JSONObject today = cfg.optJSONObject("today");
        boolean smart = n.optBoolean("smart", true) && today != null && key.equals(today.optString("key"));
        JSONObject pr = cfg.optBoolean("excused", false) ? null : n.optJSONObject("prayers"); // paused during a break from ṣalāh
        int pre = n.optInt("pre", 0);
        String atTime = n.optBoolean("adhan", true) ? CH_ADHAN : CH_PRAYER;
        Calendar dw0 = Calendar.getInstance(PrayerCalc.zone(o)); dw0.setTimeInMillis(d.dhuhr);
        boolean fri0 = dw0.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY, sis = "f".equals(cfg.optString("gender"));
        JSONObject rm = n.optJSONObject("ramadan");
        boolean isRamadanDay = Store.hijriMonth(cfg, d.y, d.m, d.d) == 9;
        boolean ramIftar = rm != null && rm.optBoolean("iftar", true) && (isRamadanDay || Store.fastPlanned(cfg, d)) && !cfg.optBoolean("excused", false);
        boolean maghribMerged = false;
        for (String k : PrayerCalc.PRAYERS) {
            long at = d.get(k);
            String nm = fri0 && k.equals("dhuhr") ? (sis ? L.t("Jumuʿah or Dhuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة")) : Store.name(k);
            if (pr != null && pr.optBoolean(k, false)) {
                long close = d.nextFajr;
                for (String boundary : PrayerCalc.ORDER) {
                    long t = d.get(boundary);
                    if (t > at) close = Math.min(close, t);
                }
                long end = Math.min(at + 45 * MIN, close);
                if (k.equals("maghrib") && ramIftar) {
                    maghribMerged = true;
                    out.add(new Ev("p-maghrib-" + key, at, atTime, L.t("Maghrib & Ifṭār · ", "المغرب والإفطار · ") + Store.fmtTime(cfg, o, at),
                            L.t("Dhahabaẓ-ẓama’u wabtallatil-ʿurūq, wa thabatal-ajru in shā’ Allāh.", "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ"),
                            isRamadanDay ? "#/ramadan" : "#/", L.t("Ifṭār duʿāʾ", "دعاء الإفطار"), "#/r/ramadan/1", false).through(end).until(close));
                    /* the fast is complete at this very moment: one tap writes it down */
                    out.get(out.size() - 1).fast = !(smart && today.optBoolean("fast")) && !Boolean.TRUE.equals(Store.widgetPrayed(c, key, "fast"));
                } else {
                    out.add(new Ev("p-" + k + "-" + key, at, atTime, nm + " · " + Store.fmtTime(cfg, o, at),
                            L.t("It is time for " + nm + (place.isEmpty() ? "" : " in " + place) + ". Then the adhkār after the prayer.", "حان وقت " + nm + (place.isEmpty() ? "" : " في " + place) + "، ثم أذكار بعد الصلاة."),
                            "#/salah", L.t("After-prayer adhkār", "أذكار بعد الصلاة"), "#/r/salah/0/" + k, false).through(end).until(close));
                }
                if (pre > 0) out.add(new Ev("q-" + k + "-" + key, at - pre * MIN, CH_PRAYER, L.t(nm + " in " + pre + " minutes", nm + " بعد " + L.n(pre) + " دقيقة"),
                        Store.fmtTime(cfg, o, at) + L.t(" · a moment to make wuḍūʾ", " · وقت للوضوء"), "#/salah", null, null, false).advance(nm).through(at));
            }
        }
        /* the reader's own rings for the Qurʾān, worded and timed by the page (quran.js) some days ahead */
        JSONObject qr = cfg.optJSONObject("quran");
        org.json.JSONArray rings = qr == null ? null : qr.optJSONArray("rings");
        for (int i = 0; rings != null && i < rings.length(); i++) {
            JSONObject r = rings.optJSONObject(i);
            if (r == null || !r.optString("id").endsWith(key)) continue;
            /* a share finished from the widget is not asked for again */
            if (r.optString("id").startsWith("qkhatm") && off == 0) { Shelf.Reading x = Shelf.reading(c, key); if (x.on && !x.late && x.togo() == 0) continue; }
            if (Shelf.ringDone(c, r.optString("id"))) continue;
            Ev ring = new Ev(r.optString("id"), r.optLong("at"), CH_ADHKAR, r.optString("t"), r.optString("b"), r.optString("r", "#/quran"), null, null, false);
            ring.ring = true; ring.stay = r.optBoolean("stay");
            out.add(ring.through(d.nextFajr));
        }
        /* the day's card to share, worded and timed by the page (cards.js) five weeks ahead */
        org.json.JSONArray cards = cfg.optJSONArray("cards");
        for (int i = 0; cards != null && i < cards.length(); i++) {
            JSONObject r = cards.optJSONObject(i);
            if (r == null || !r.optString("id").endsWith(key)) continue;
            Ev card = new Ev(r.optString("id"), r.optLong("at"), r.optString("id").startsWith("sg-") ? CH_DAYS : CH_SUNNAH, r.optString("t"), r.optString("b"), r.optString("r", "#/"), null, null, false);
            card.card = r.optString("c") + ("ar".equals(cfg.optString("lang")) ? "-ar" : "-en"); card.words = r.optString("x");
            out.add(card.through(Math.max(d.isha, card.at + 180 * MIN)));
        }
        JSONObject m = n.optJSONObject("morning");
        if (m != null && m.optBoolean("on") && !(smart && today.optBoolean("morning")))
            out.add("sunrise".equals(m.optString("from")) ? new Ev("m-" + key, d.sunrise + m.optInt("after", 20) * MIN, CH_ADHKAR, L.t("Morning adhkār", "أذكار الصباح"),
                    L.t("Begin the day with remembrance.", "ابدأ يومك بذكر الله."), "#/c/morning", L.t("Begin", "ابدأ"), "#/r/morning/0", true).through(d.dhuhr)
                : new Ev("m-" + key, d.fajr + m.optInt("after", 20) * MIN, CH_ADHKAR, L.t("Morning adhkār", "أذكار الصباح"),
                    L.t("Begin the day with remembrance. Before sunrise at " + Store.fmtTime(cfg, o, d.sunrise) + " is best.", "ابدأ يومك بذكر الله، والأفضل قبل الشروق " + Store.fmtTime(cfg, o, d.sunrise) + "."), "#/c/morning", L.t("Begin", "ابدأ"), "#/r/morning/0", true).through(d.dhuhr));
        JSONObject e = n.optJSONObject("evening");
        if (e != null && e.optBoolean("on") && !(smart && today.optBoolean("evening")))
            out.add("maghrib".equals(e.optString("from")) ? new Ev("e-" + key, d.maghrib + e.optInt("after", 30) * MIN, CH_ADHKAR, L.t("Evening adhkār", "أذكار المساء"),
                    L.t("Protect your night with remembrance.", "احفظ ليلتك بذكر الله."), "#/c/evening", L.t("Begin", "ابدأ"), "#/r/evening/0", true).through(d.isha + 90 * MIN)
                : new Ev("e-" + key, d.asr + e.optInt("after", 30) * MIN, CH_ADHKAR, L.t("Evening adhkār", "أذكار المساء"),
                    L.t("Protect your evening with remembrance. Maghrib is at " + Store.fmtTime(cfg, o, d.maghrib) + ".", "احفظ مساءك بذكر الله. المغرب " + Store.fmtTime(cfg, o, d.maghrib) + "."), "#/c/evening", L.t("Begin", "ابدأ"), "#/r/evening/0", true).through(d.isha + 90 * MIN));
        JSONObject sl = n.optJSONObject("sleep");
        if (sl != null && sl.optBoolean("on") && !(smart && today.optBoolean("sleep"))) {
            int sh = 22, sm = 30;
            String[] hm = sl.optString("at", "22:30").split(":");
            if (hm.length >= 2) {
                try {
                    int h0 = Integer.parseInt(hm[0].trim()), m0 = Integer.parseInt(hm[1].trim());
                    if (h0 >= 0 && h0 <= 23 && m0 >= 0 && m0 <= 59) { sh = h0; sm = m0; }
                } catch (NumberFormatException ignored) { }
            }
            Calendar cal = Calendar.getInstance(PrayerCalc.zone(o)); cal.clear();
            cal.set(d.y, d.m - 1, d.d, sh, sm, 0);
            out.add(new Ev("s-" + key, cal.getTimeInMillis(), CH_ADHKAR, L.t("Before you sleep", "قبل النوم"), L.t("The three Quls, Āyat al-Kursī and the adhkār of sleep.", "المعوذات وآية الكرسي وأذكار النوم."), "#/c/sleep", L.t("Begin", "ابدأ"), "#/r/sleep/0", true).through(d.nextFajr));
        }
        JSONObject du = n.optJSONObject("duha");
        if (du != null && du.optBoolean("on") && !(smart && today.optBoolean("duha")))
            out.add(new Ev("d-" + key, d.duhaStart, CH_SUNNAH, L.t("Ḍuḥā time", "وقت الضحى"), L.t("The window is open until " + Store.fmtTime(cfg, o, d.duhaEnd) + ". Two rakʿahs suffice.", "يمتد الوقت إلى " + Store.fmtTime(cfg, o, d.duhaEnd) + "، وتكفي ركعتان."), "#/duha", null, null, false).through(d.duhaEnd));
        JSONObject cy = cfg.optJSONObject("cycle");
        if (cy != null) {
            /* worded so nothing private shows on a lock screen */
            if (!cy.optBoolean("on") && key.equals(cy.optString("next")))
                out.add(new Ev("cy-" + key, d.sunrise + 60 * MIN, CH_SUNNAH, L.t("A gentle reminder", "تذكير لطيف"), L.t("Tap to update your days.", "اضغطي لتحديث أيامك."), "#/", null, null, false));
            if (cy.optBoolean("on") && key.equals(cy.optString("end")))
                out.add(new Ev("cz-" + key, d.dhuhr - 30 * MIN, CH_SUNNAH, L.t("A gentle reminder", "تذكير لطيف"), L.t("Your usual days are complete. Tap when you are ready.", "اكتملت أيام عادتك. اضغطي حين تكونين مستعدة."), "#/", null, null, false));
        }
        JSONObject jr = cfg.optJSONObject("journal"), jn = jr == null ? null : jr.optJSONObject("nudge");
        String dua = jr == null ? "" : jr.optString("dua", "");
        boolean jNight = jn != null && jn.optBoolean("night") && !dua.isEmpty(), jFri = jn != null && jn.optBoolean("friday") && !dua.isEmpty();
        JSONObject ni = n.optJSONObject("night");
        if (d.lastThird > 0 && d.nextFajr > d.lastThird && ((ni != null && ni.optBoolean("on")) || jNight)) {
            long offset = ni == null ? 0 : ni.optInt("off", 0) * MIN;
            int beforeFajr = ni == null ? 0 : Math.min(480, ni.optInt("beforeFajr", 0));
            long at = beforeFajr > 0
                    ? Math.max(d.lastThird, d.nextFajr - beforeFajr * MIN)
                    : Math.min(d.lastThird + offset, Math.max(d.lastThird, d.nextFajr - 15 * MIN));
            String title = at < d.lastThird ? L.t("Last third starts soon", "يقترب الثلث الأخير") : L.t("The last third of the night", "ثلث الليل الآخر");
            Ev event = new Ev("n-" + key, at, CH_SUNNAH, title,
                    L.t("Until Fajr · ", "حتى الفجر · ") + Store.fmtTime(cfg, o, d.nextFajr),
                    "#/answered/third:" + d.lastThird, jNight ? L.t("Your duʿāʾ list", "قائمة دعائك") : null,
                    jNight ? "#/journal" : null, false);
            out.add(at < d.lastThird ? event.through(d.lastThird) : event.countdown(d.nextFajr));
        }
        String ja = jn == null ? "" : jn.optString("adhan", "");
        if (!dua.isEmpty() && java.util.Arrays.asList(PrayerCalc.PRAYERS).contains(ja) && d.get(ja) > 0) {
            long adhan = d.get(ja);
            JSONObject iq = cfg.optJSONObject("iqama");
            boolean known = iq != null && iq.optBoolean("on");
            long end = known ? Store.iqamaTime(cfg, o, d, ja) : adhan + MIN;
            if (end > adhan) {
                Ev event = new Ev("ja-" + key, adhan, CH_SUNNAH,
                        L.t("Duʿāʾ at adhān", "الدعاء عند الأذان"),
                        known ? L.t("Scheduled iqāmah · ", "الإقامة المجدولة · ") + Store.fmtTime(cfg, o, end) : "",
                        known ? "#/answered/iqamah:" + adhan : "#/journal",
                        known ? L.t("Your duʿāʾ list", "قائمة دعائك") : null, known ? "#/journal" : null, false);
                out.add(known ? event.countdown(end) : event.through(end));
            }
        }
        if (rm != null) {
            PrayerCalc.Day nx = PrayerCalc.dayAt(now, off + 1, o);
            long imsak = cfg.optInt("imsak", 0) * MIN;
            boolean ramTomorrow = Store.hijriMonth(cfg, nx.y, nx.m, nx.d) == 9;
            if (rm.optBoolean("suhoor", true) && !cfg.optBoolean("excused", false) && (ramTomorrow || Store.fastPlanned(cfg, nx)))
                out.add(new Ev("rs-" + key, nx.fajr - imsak - rm.optInt("suhoorMin", 45) * MIN, CH_ADHKAR, L.t("Suḥūr", "السحور"),
                        L.t("Eat before " + Store.fmtTime(cfg, o, nx.fajr - imsak) + ". There is blessing in suḥūr.", "تسحّر قبل " + Store.fmtTime(cfg, o, nx.fajr - imsak) + "، فإن في السحور بركة."), ramTomorrow ? "#/ramadan" : "#/", null, null, false));
            int tenth = Store.hijriMonth(cfg, nx.y, nx.m, nx.d) == 9 ? Store.hijriDay(cfg, nx.y, nx.m, nx.d) : 0;
            if (rm.optBoolean("ten", true) && tenth >= 21)
                out.add(new Ev("rt-" + key, d.maghrib + 45 * MIN, CH_SUNNAH, L.t("Night " + tenth + " of Ramaḍān", "ليلة " + L.n(tenth) + " من رمضان"),
                        L.t("Seek Laylat al-Qadr in the last ten nights.", "تحرَّ ليلة القدر في العشر الأواخر."), "#/ramadan", L.t("The duʿāʾ", "الدعاء"), "#/r/ramadan/4", false).through(d.nextFajr));
            if (rm.optBoolean("fitr", true) && !cfg.optBoolean("fitr") && isRamadanDay && Store.hijriDay(cfg, d.y, d.m, d.d) == 28)
                out.add(new Ev("rz-" + key, d.asr, CH_SUNNAH, L.t("Zakāt al-fiṭr", "زكاة الفطر"),
                        L.t("Give it before the ʿĪd prayer.", "تُؤدّى قبل صلاة العيد."), "#/ramadan", null, null, false));
            /* after it: on the second of Shawwāl the days never logged, then once a week the fasts still owed (Tuesday
               evening, and Saturday too in Shaʿbān) */
            JSONObject left = cfg.optJSONObject("fasts");
            int month = Store.hijriMonth(cfg, d.y, d.m, d.d);
            if (left != null && rm.optBoolean("qada", true) && !cfg.optBoolean("excused", false) && month != 9 && Store.hijriMonth(cfg, nx.y, nx.m, nx.d) != 9) {
                Calendar wd = Calendar.getInstance(PrayerCalc.zone(o)); wd.setTimeInMillis(d.dhuhr);
                int w = wd.get(Calendar.DAY_OF_WEEK), owed = left.optInt("owed"), gaps = left.optInt("gaps");
                boolean planned = false;
                if (plan != null) for (int i = 0; i < plan.length(); i++) planned |= PrayerCalc.key(nx).equals(plan.optString(i));
                if (gaps > 0 && month == 10 && Store.hijriDay(cfg, d.y, d.m, d.d) == 2)
                    out.add(new Ev("rg-" + key, d.maghrib + 45 * MIN, CH_SUNNAH, L.t("Your Ramaḍān record", "سجل رمضان"),
                            L.t("Days not logged: " + gaps + ". Did you fast them?", "أيام غير مسجّلة: " + L.n(gaps) + ". هل صمتها؟"), "#/ramadan", null, null, false));
                else if (owed > 0 && !planned && !Store.noFastDay(cfg, nx.y, nx.m, nx.d) && (w == Calendar.TUESDAY || (w == Calendar.SATURDAY && month == 8)))
                    out.add(new Ev("rq-" + key, d.maghrib + 45 * MIN, CH_SUNNAH, L.t("Make-up fasts", "قضاء الصيام"),
                            L.t("Still to make up: " + owed + ". Would tomorrow suit you?", "المتبقي: " + L.n(owed) + ". هل يناسبك الغد؟"), "#/ramadan", null, null, false));
            }
            if (!maghribMerged && ramIftar)
                out.add(new Ev("ri-" + key, d.maghrib, CH_PRAYER, L.t("Ifṭār · ", "الإفطار · ") + Store.fmtTime(cfg, o, d.maghrib),
                        L.t("Dhahabaẓ-ẓama’u wabtallatil-ʿurūq, wa thabatal-ajru in shā’ Allāh.", "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ"), isRamadanDay ? "#/ramadan" : "#/", L.t("Ifṭār duʿāʾ", "دعاء الإفطار"), "#/r/ramadan/1", false));
        }
        Ev ask = question(c, cfg, n, o, d, key, dw0.get(Calendar.DAY_OF_WEEK), sis, isRamadanDay || key.equals(cfg.optString("fastToday")));
        if (ask != null) out.add(ask);
        JSONObject fr = n.optJSONObject("friday");
        Calendar dow = Calendar.getInstance(PrayerCalc.zone(o)); dow.setTimeInMillis(d.dhuhr);
        boolean friday = dow.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY;
        JSONObject ju = cfg.optJSONObject("jumuah");
        boolean kahfRead = ju != null && key.equals(ju.optString("kahf"));
        boolean frOn = fr != null && fr.optBoolean("on");
        PrayerCalc.Day morrow = PrayerCalc.dayAt(now, off + 1, o);
        long khutbah = (ju == null ? 0 : ju.optInt("khutbah")) * MIN;
        if (frOn && dow.get(Calendar.DAY_OF_WEEK) == Calendar.THURSDAY && !(ju != null && PrayerCalc.key(morrow).equals(ju.optString("kahf"))))
            out.add(new Ev("fn-" + key, d.isha + 20 * MIN, CH_SUNNAH, L.t("The night of Jumuʿah", "ليلة الجمعة"),
                    L.t("Sūrat al-Kahf and ṣalawāt. Khuṭbah tomorrow at " + Store.fmtTime(cfg, o, morrow.dhuhr + khutbah) + ".", "سورة الكهف والصلاة على النبي ﷺ. الخطبة غدًا " + Store.fmtTime(cfg, o, morrow.dhuhr + khutbah) + "."),
                    "#/jumuah", L.t("Read al-Kahf", "اقرأ الكهف"), "#/kahf", false).through(d.nextFajr));
        if (frOn && friday && !kahfRead)
            out.add(new Ev("fk-" + key, d.sunrise + 120 * MIN, CH_SUNNAH, L.t("Yawm al-Jumuʿah", "يوم الجمعة"), L.t("Read Sūrat al-Kahf and send abundant ṣalawāt upon the Prophet ﷺ.", "اقرأ سورة الكهف وأكثر من الصلاة على النبي ﷺ."), "#/kahf", L.t("Read al-Kahf", "اقرأ الكهف"), "#/kahf", false).through(d.maghrib).friday(cfg));
        else if (frOn && friday && !sis)
            out.add(new Ev("fk-" + key, d.sunrise + 120 * MIN, CH_SUNNAH, L.t("Yawm al-Jumuʿah", "يوم الجمعة"), L.t("Ghusl, siwāk, and go early. Khuṭbah at " + Store.fmtTime(cfg, o, d.dhuhr + khutbah) + ".", "الغسل والسواك والتبكير. الخطبة " + Store.fmtTime(cfg, o, d.dhuhr + khutbah) + "."), "#/jumuah", null, null, false).through(d.dhuhr + khutbah).friday(cfg));
        if (friday && d.fridayStart > 0 && ((fr != null && fr.optBoolean("on")) || jFri))
            out.add(new Ev("fh-" + key, d.fridayStart, CH_SUNNAH, L.t("Friday duʿāʾ", "دعاء الجمعة"),
                    L.t("Seek the hour of response before sunset · ", "تحرّ ساعة الإجابة قبل الغروب · ") + Store.fmtTime(cfg, o, d.sunset),
                    "#/answered/friday:" + d.fridayStart, L.t("Your duʿāʾ list", "قائمة دعائك"), "#/journal", false).countdown(d.sunset));
        return out;
    }

    /** Do Not Disturb (alarms only) from just before the iqāmah for the chosen minutes. Only a silence this app
     *  started is ended by it, and only if the phone is still in that state. Returns the next boundary. */
    static long silence(Context c, JSONObject cfg, PrayerCalc.Opts o, long now) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        android.content.SharedPreferences sp = Store.prefs(c);
        JSONObject si = cfg.optJSONObject("silence");
        boolean ours = sp.getBoolean("dndOurs", false), granted = nm != null && nm.isNotificationPolicyAccessGranted();
        boolean on = si != null && si.optBoolean("on") && !cfg.optBoolean("excused", false) && granted;
        long[] q = on ? quiet(cfg, o, now) : new long[]{0, Long.MAX_VALUE};
        long until = q[0], next = q[1];
        try {
            if (until > 0) {
                if (!ours && nm.getCurrentInterruptionFilter() == NotificationManager.INTERRUPTION_FILTER_ALL) {
                    nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALARMS);
                    sp.edit().putBoolean("dndOurs", true).apply();
                }
            } else if (ours) {
                if (granted && nm.getCurrentInterruptionFilter() == NotificationManager.INTERRUPTION_FILTER_ALARMS) nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
                sp.edit().putBoolean("dndOurs", false).apply();
            }
        } catch (SecurityException ignored) { }
        return next;
    }

    /** The quiet kept for the prayer, read from the timetable itself, whether or not the phone has been silenced yet:
     *  {when the one now in force ends (0: none), the next time this changes}. */
    static long[] quiet(JSONObject cfg, PrayerCalc.Opts o, long now) {
        JSONObject si = cfg.optJSONObject("silence"), iq = cfg.optJSONObject("iqama");
        long next = Long.MAX_VALUE, until = 0;
        if (o != null && si != null && si.optBoolean("on") && !cfg.optBoolean("excused", false)) for (int off = -1; off <= 1; off++) {
            PrayerCalc.Day d = PrayerCalc.dayAt(now, off, o);
            Calendar dw = Calendar.getInstance(PrayerCalc.zone(o)); dw.setTimeInMillis(d.dhuhr);
            boolean fri = dw.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY;
            for (String k : PrayerCalc.PRAYERS) {
                long iqAt = (iq != null && iq.optBoolean("on")) ? Store.iqamaTime(cfg, o, d, k) : d.get(k) + 10 * MIN;
                long start = iqAt - MIN;
                long end = start + ((fri && k.equals("dhuhr")) ? si.optInt("jumuah", 50) : si.optInt("min", 20)) * MIN;
                if (now >= start && now < end) until = Math.max(until, end);
                if (start > now) next = Math.min(next, start);
                if (end > now) next = Math.min(next, end);
            }
        }
        return new long[]{until, next};
    }

    /** The floating dhikr over other apps: at the chosen interval, from Fajr until an hour after ʿIshāʾ, never while
     *  the app is open or the phone is silenced for ṣalāh. Returns when it is next due. */
    static long nudge(Context c, JSONObject cfg, PrayerCalc.Opts o, long now) {
        JSONObject n = cfg.optJSONObject("nudge");
        if (n == null || !n.optBoolean("on") || !n.optBoolean("over") || !Overlay.allowed(c)) return Long.MAX_VALUE;
        long quiet = n.optLong("quietUntil", 0);
        if (quiet > now) return quiet;
        long every = Math.max(10, n.optInt("every", 20)) * MIN;
        android.content.SharedPreferences sp = Store.prefs(c);
        long at = sp.getLong("nudgeAt", 0);
        /* a shorter interval takes effect at once, and the in-app island and this one keep one clock: whichever
           showed last, the next waits a whole interval after it */
        if (at == 0 || at > now + every) at = now + every;
        long last = Math.max(n.optLong("last", 0), sp.getLong("nudgeLast", 0));
        if (last > 0 && last <= now && at < last + every) at = last + every;
        sp.edit().putLong("nudgeAt", at).apply();
        PrayerCalc.Day d = PrayerCalc.dayAt(now, 0, o);
        /* the evening runs to an hour after ʿIshāʾ, which in a northern summer can fall after midnight */
        PrayerCalc.Day y = PrayerCalc.dayAt(now, -1, o);
        boolean late = now < d.fajr && y.isha > 0 && now < y.isha + 60 * MIN;
        boolean awake = late || (now >= d.fajr + 20 * MIN && now < d.isha + 60 * MIN);
        if (now >= at - 5000) {
            /* the turn and the clock move on only once the island is really on screen (Overlay.add) */
            if (awake && !MainActivity.visible && !sp.getBoolean("dndOurs", false)) {
                /* a locked or dark phone keeps the reminder due: it shows as soon as the phone is unlocked */
                if (Overlay.onScreen(c)) Overlay.show(c, Overlay.next(c, n));
                else waitForUnlock(c);
            }
            at = now + every; sp.edit().putLong("nudgeAt", at).apply();
        }
        /* at night the next one waits for the morning, so the phone is not woken every few minutes */
        if (!awake) {
            long wake = now < d.fajr + 20 * MIN ? d.fajr + 20 * MIN : PrayerCalc.dayAt(now, 1, o).fajr + 20 * MIN;
            if (wake > at) { at = wake; sp.edit().putLong("nudgeAt", at).apply(); }
        }
        return at;
    }

    private static android.content.BroadcastReceiver unlock;
    /** While the process lives, listen once for the phone being unlocked and bring the skipped reminder then. */
    static synchronized void waitForUnlock(Context c) {
        if (unlock != null) return;
        final Context app = c.getApplicationContext();
        unlock = new android.content.BroadcastReceiver() {
            @Override public void onReceive(Context x, Intent i) {
                if (!Overlay.onScreen(app)) return;
                synchronized (Scheduler.class) {
                    try { app.unregisterReceiver(this); } catch (Exception ignored) { }
                    unlock = null;
                }
                Store.prefs(app).edit().putLong("nudgeAt", System.currentTimeMillis()).apply();
                final PendingResult result = goAsync();
                new Thread(() -> { try { refresh(app); } finally { result.finish(); } }).start();
            }
        };
        android.content.IntentFilter f = new android.content.IntentFilter(Intent.ACTION_USER_PRESENT);
        f.addAction(Intent.ACTION_SCREEN_ON);
        try {
            /* exported: the unlock is announced by System UI, another app; only the system may send these actions */
            if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(unlock, f, Context.RECEIVER_EXPORTED);
            else app.registerReceiver(unlock, f);
        } catch (Exception e) { unlock = null; }
    }

    /** "In 15 min" on adhkār reciting by themselves: the same reminder comes due again then. */
    static synchronized void putOff(Context c, String evId, long ms) {
        if (evId == null) return;
        android.content.SharedPreferences sp = Store.prefs(c);
        Set<String> fired = new HashSet<>(sp.getStringSet("firedReminders", java.util.Collections.emptySet()));
        fired.remove(evId);
        sp.edit().putStringSet("firedReminders", fired).putString("reciteHold", evId).putLong("reciteHoldAt", System.currentTimeMillis() + ms).apply();
        new Thread(() -> run(c)).start();
    }

    /** Fire anything due now, then re-arm. */
    static void run(Context c) { run(c, false); }
    /** @param alarm rung by the exact alarm itself, the only background moment at which sound may begin */
    static synchronized void run(Context c, boolean alarm) {
        List<Ev> recite = new ArrayList<>();
        pass(c, alarm, recite);
        /* the only place a recital begins by itself; where it may not, its ordinary reminder comes instead */
        for (Ev e : recite) if (!Recital.start(c, Recital.kind(e.id), e.id)) post(c, e);
    }

    /** After a restart, or an unlock: whatever is due is shown and everything ahead is armed, and nothing recites. From
     *  Android 15 a media service may not be started by a restart, so there is no road to one here (tools/boot_check.py). */
    static synchronized void refresh(Context c) { pass(c, false, null); }

    /** @param recite takes the adhkār that should begin reciting now; null where none may: they are given as notices */
    private static void pass(Context c, boolean alarm, List<Ev> recite) {
        try {
            runUnsafe(c, alarm, null, recite);
            if (Store.prefs(c).contains("scheduleRetry")) Store.prefs(c).edit().remove("scheduleRetry").apply();
        } catch (Throwable t) {
            android.util.Log.w("Adhkar", "scheduler", t);
            try {
                AlarmManager am = c.getSystemService(AlarmManager.class);
                android.content.SharedPreferences sp = Store.prefs(c);
                int delay = Math.min(360, sp.getInt("scheduleRetry", 5) * 2);
                if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + delay * MIN, rescue(c));
                sp.edit().putInt("scheduleRetry", delay).apply();
            } catch (RuntimeException ex) { android.util.Log.w("Adhkar", "scheduler retry", ex); }
        }
    }

    private static PendingIntent rescue(Context c) {
        return PendingIntent.getBroadcast(c, 4, new Intent(c, AlarmReceiver.class).setAction(ACTION_SEEN), PendingIntent.FLAG_IMMUTABLE);
    }

    /* A snooze may dismiss its original notice only once it has joined an armed schedule. */
    private static boolean runUnsafe(Context c, boolean alarm, String snoozing, List<Ev> recite) {
        boolean accepted = false;
        JSONObject cfg = Store.config(c);   /* read first: it sets the language for the channel names */
        channels(c);
        PrayerCalc.Opts o = Store.opts(cfg);
        long pillRefresh = Long.MAX_VALUE;
        try { pillRefresh = Widgets.updateAll(c); }
        catch (RuntimeException ex) { android.util.Log.w("Adhkar", "widget refresh", ex); }
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent tick = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class).setAction(ACTION_TICK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (o == null) {
            silence(c, cfg, null, System.currentTimeMillis());
            Store.prefs(c).edit().remove("nextReminderAt").remove("reminderPlan").apply();
            if (am != null) {
                am.cancel(tick);
                am.cancel(rescue(c));
                am.cancel(PendingIntent.getBroadcast(c, 3, new Intent(c, AlarmReceiver.class).setAction(ACTION_SEEN), PendingIntent.FLAG_IMMUTABLE));
                am.cancel(PendingIntent.getBroadcast(c, 2, new Intent(c, AlarmReceiver.class).setAction(ACTION_SUN), PendingIntent.FLAG_IMMUTABLE));
            }
            return false;
        }
        long now = System.currentTimeMillis();
        android.content.SharedPreferences sp = Store.prefs(c);
        boolean hadFired = sp.contains("firedReminders");
        boolean wasEnabled = sp.getBoolean("notifWasEnabled", hadFired);
        JSONObject nObj = cfg.optJSONObject("notif");
        boolean isEnabled = nObj != null && nObj.optBoolean("enabled", false);
        boolean seedPastOnly = !hadFired || (!wasEnabled && isEnabled);
        // Editing tonight's wake time can move it across "now". Re-arm a later choice,
        // but do not immediately deliver a choice whose time already passed.
        JSONObject night = nObj == null ? null : nObj.optJSONObject("night");
        String wakeChoice = night == null ? "" : night.optBoolean("on") + ":" + night.optInt("off", 0)
                + ":" + night.optInt("beforeFajr", 0);
        boolean wakeChanged = !wakeChoice.equals(sp.getString("nightWakeChoice", wakeChoice));
        Set<String> fired = new HashSet<>(sp.getStringSet("firedReminders", java.util.Collections.emptySet()));
        String from = PrayerCalc.key(PrayerCalc.dayAt(now, -3, o));
        String through = PrayerCalc.key(PrayerCalc.dayAt(now, 3, o));
        fired.removeIf(id -> {
            String date = id.substring(Math.max(0, id.length() - 10));
            return date.compareTo(from) < 0 || date.compareTo(through) > 0;
        });
        long legacy = sp.getLong("lastFired", 0);
        List<Ev> evs = new ArrayList<>();
        for (int off = -1; off <= 1; off++) evs.addAll(events(c, cfg, o, off));
        long next = Long.MAX_VALUE;
        Ev floating = null;
        String holdId = sp.getString("reciteHold", "");
        long holdAt = sp.getLong("reciteHoldAt", 0);
        for (Ev e : evs) {
            if (wakeChanged && e.id.startsWith("n-")) {
                if (e.at > now) fired.remove(e.id);
                else fired.add(e.id);
            }
            if (e.expires <= e.at) continue; /* its window closed before it was due: never armed, never shown as next */
            if (now >= e.expires) continue;
            if (e.snooze && fired.contains(e.id)) {
                String slot = "snooze-" + Recital.kind(e.id);
                long at = AlarmPlan.snoozeAt(e.id, sp.getString(slot, ""), sp.getLong(slot + "-at", 0), e.at, e.expires);
                if (at > now) {
                    next = Math.min(next, at);
                    if (e.id.equals(snoozing)) accepted = true;
                } else if (at > 0 && post(c, snoozed(e, at))) sp.edit().remove(slot).remove(slot + "-at").apply();
                continue;
            }
            if (fired.contains(e.id)) continue;
            if (e.at > now) { next = Math.min(next, e.at); continue; }
            if (seedPastOnly || (legacy <= now && e.at <= legacy)) { fired.add(e.id); continue; }
            /* the adhkār that recite by themselves: they begin, wait a little for a quiet moment, or leave it to the notice */
            if (Recital.auto(cfg, e.id)) {
                long hold = holdId.equals(e.id) ? holdAt : 0;
                boolean exact = alarm && (Build.VERSION.SDK_INT < 31 || am != null && am.canScheduleExactAlarms());
                int may = Recital.decide(c, cfg, e, now, hold, exact);
                if (may == ReciteGuard.WAIT) {
                    if (hold <= now) { hold = now + ReciteGuard.RETRY; holdId = e.id; holdAt = hold; sp.edit().putString("reciteHold", holdId).putLong("reciteHoldAt", holdAt).apply(); }
                    next = Math.min(next, hold);
                    continue;
                }
                if (may == ReciteGuard.GO && recite != null) { recite.add(e); fired.add(e.id); continue; }
            }
            if (!post(c, e)) continue;
            fired.add(e.id);
            JSONObject ju = cfg.optJSONObject("jumuah");
            if (e.countdown && ju != null && ju.optBoolean("overlay", true) && !MainActivity.visible &&
                    !sp.getBoolean("dndOurs", false) && (floating == null || e.expires < floating.expires))
                floating = e;
        }
        keep(c, evs, fired, now, alarm);
        if (floating != null) Overlay.countdown(c, floating.title, floating.expires, floating.route);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        // Use the real schedule, before adding widget, silent-mode and overlay wake-ups.
        org.json.JSONArray plan = new org.json.JSONArray();
        evs.sort(java.util.Comparator.comparingLong(e -> e.at));
        for (Ev e : evs) {
            if (e.at <= now || e.expires <= e.at || fired.contains(e.id)) continue;
            try {
                plan.put(new JSONObject().put("t", e.at).put("title", e.title)
                    .put("route", e.route).put("ch", e.ch));
            } catch (org.json.JSONException ignored) { }
        }
        sp.edit().putString("nightWakeChoice", wakeChoice)
                .putString("reminderPlan", plan.toString()).remove("lastFired").putBoolean("notifWasEnabled", isEnabled).putStringSet("firedReminders", fired)
                .putLong("nextReminderAt", next == Long.MAX_VALUE || nm == null || !nm.areNotificationsEnabled() ? 0 : next).apply();
        next = Math.min(next, silence(c, cfg, o, now));
        /* what is only seen (the widgets' faces, the floating dhikr) never wakes a sleeping phone: it comes with the screen */
        long seen = Math.min(pillRefresh, nudge(c, cfg, o, now));
        long previousIsha = PrayerCalc.dayAt(now, -1, o).isha;
        if (previousIsha > now) seen = Math.min(seen, previousIsha);
        for (int off = 0; off <= 1; off++) {
            PrayerCalc.Day d = PrayerCalc.dayAt(now, off, o);
            for (String k : PrayerCalc.ORDER) { long t = d.get(k); if (t > now && t < seen) seen = t; }
            long[] extra = {d.lastThird, d.fridayStart, d.sunset, d.fajr + 20 * MIN, d.dhuhr + 20 * MIN, d.asr + 20 * MIN, d.maghrib + 20 * MIN, d.isha + 20 * MIN};
            for (long t : extra) if (t > now + 5000 && t < seen) seen = t;
        }
        // Retire the widget's time label at the same instant as the dial, including custom iqamah times.
        if (Widgets.enabled(c) && Widgets.shown(c, Widgets.ADHKAR)) {
            Widgets.Window active = Widgets.activeWindow(cfg, o, now);
            if (active != null) seen = Math.min(seen, active.end);
        }
        Calendar mid = Calendar.getInstance(PrayerCalc.zone(o)); mid.setTimeInMillis(now); mid.add(Calendar.DATE, 1);
        mid.set(Calendar.HOUR_OF_DAY, 0); mid.set(Calendar.MINUTE, 0); mid.set(Calendar.SECOND, 5); mid.set(Calendar.MILLISECOND, 0);
        seen = Math.min(seen, mid.getTimeInMillis());
        if (am == null) return false;
        PendingIntent face = PendingIntent.getBroadcast(c, 3, new Intent(c, AlarmReceiver.class).setAction(ACTION_SEEN), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmPlan.arm(new AlarmPlan.Clock() {
            public void tick(long at, boolean exact) {
                if (at == Long.MAX_VALUE) am.cancel(tick);
                else if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, tick);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, tick);
            }
            public void rescue(long at, boolean wake) {
                try {
                    PendingIntent backup = Scheduler.rescue(c);
                    if (Build.VERSION.SDK_INT < 31 || at == Long.MAX_VALUE) am.cancel(backup);
                    else if (wake) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, backup);
                    else am.setWindow(AlarmManager.RTC, at, 10 * MIN, backup);
                } catch (RuntimeException ex) { android.util.Log.w("Adhkar", "backup alarm", ex); }
            }
            public void face(long at, boolean exact) {
                if (at == Long.MAX_VALUE) am.cancel(face);
                else if (exact) am.setExact(AlarmManager.RTC, at, face);
                else am.setWindow(AlarmManager.RTC, at, 10 * MIN, face);
            }
        }, next, seen, Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
        /* The picture on the home screen follows the sun. This one never wakes the phone: it rings when next in use. */
        try {
            PendingIntent sun = PendingIntent.getBroadcast(c, 2, new Intent(c, AlarmReceiver.class).setAction(ACTION_SUN), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (Widgets.skyShown(c)) am.setWindow(AlarmManager.RTC, now + 20 * MIN, 10 * MIN, sun);
            else am.cancel(sun);
        } catch (RuntimeException ex) { android.util.Log.w("Adhkar", "sky refresh", ex); }
        return accepted;
    }

    /* The three windows can overlap. Keep one dated choice per kind in the ordinary
       plan so boot, clock changes and loss of exact access rebuild it too. */
    static synchronized void snooze(Context c, String id, long at) {
        String kind = Recital.kind(id);
        if (kind == null) return;
        String slot = "snooze-" + kind;
        android.content.SharedPreferences sp = Store.prefs(c);
        try {
            if (!sp.edit().putString(slot, id).putLong(slot + "-at", at).commit()) {
                sp.edit().remove(slot).remove(slot + "-at").apply();
                return;
            }
            if (!runUnsafe(c, false, id, null)) {
                sp.edit().remove(slot).remove(slot + "-at").apply();
                return;
            }
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(noticeId(id));
        } catch (RuntimeException ex) {
            sp.edit().remove(slot).remove(slot + "-at").apply();
            android.util.Log.w("Adhkar", "snooze", ex);
        }
    }

    private static Ev snoozed(Ev e, long at) {
        return new Ev(e.id, at, e.ch, e.title, e.text, e.route, e.action, e.actionRoute, false).through(e.expires);
    }

    static synchronized void postSnooze(Context c, String id) {
        if (id == null) return;
        JSONObject cfg = Store.config(c);
        PrayerCalc.Opts opts = Store.opts(cfg);
        if (opts == null) return;
        long now = System.currentTimeMillis();
        for (int off = -1; off <= 0; off++) for (Ev e : events(c, cfg, opts, off)) {
            if (!e.snooze || !id.equals(e.id) || now < e.at || now >= e.expires) continue;
            channels(c);
            post(c, snoozed(e, now));
            return;
        }
    }

    static int noticeId(String evId) { return evId.replaceAll("-\\d{4}-\\d{2}-\\d{2}$", "").hashCode(); }

    static PendingIntent open(Context c, String route, int req) {
        return PendingIntent.getActivity(c, req, routeIntent(c, route), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Intent routeIntent(Context c, String route) {
        return new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(Uri.parse("adhkar://route/" + route.replaceFirst("^#/?", "")))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    /** Opened out, a prayer's notice shows the masjid in the light of that prayer. */
    private static void scene(Context c, Notification.Builder b, Ev e) {
        try {
            JSONObject cfg = Store.config(c);
            PrayerCalc.Opts o = Store.opts(cfg);
            if (o == null) return;
            android.graphics.Bitmap art = SkyArt.draw(c, 400, 200, PrayerCalc.dayAt(e.at, 0, o), e.at, new MoonCalc(e.at, o.lat, o.lng), false, 0, 0);
            Notification.BigPictureStyle style = new Notification.BigPictureStyle().bigPicture(art).setSummaryText(e.text);
            if (Build.VERSION.SDK_INT >= 31) style.setContentDescription(e.title);
            b.setStyle(style);
        } catch (Throwable t) { android.util.Log.w("Adhkar", "notice picture", t); }
    }

    static java.io.File cardFile(Context c, String name) {
        return name != null && name.matches("[A-Za-z0-9-]{1,40}") ? new java.io.File(new java.io.File(c.getFilesDir(), "cards"), name + ".jpg") : null;
    }

    /** The card's picture in the notice, and one press to send it with its words and the app's link. Before the page
     *  has drawn it, the press opens the card in the app instead. */
    private static void card(Context c, Notification.Builder b, Ev e, int id) {
        PendingIntent send = open(c, e.route, id + 5);
        try {
            java.io.File full = cardFile(c, e.card), wide = cardFile(c, e.card + "-w");
            if (full != null && full.isFile() && wide != null && wide.isFile()) {
                android.graphics.Bitmap art = android.graphics.BitmapFactory.decodeFile(wide.getPath());
                if (art != null) {
                    Notification.BigPictureStyle style = new Notification.BigPictureStyle().bigPicture(art).setSummaryText(e.text);
                    if (Build.VERSION.SDK_INT >= 31) style.setContentDescription(e.title + ". " + e.text);
                    b.setStyle(style);
                }
                Uri u = Uri.parse("content://" + c.getPackageName() + ".share/card-" + e.card + ".jpg");
                Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, e.words)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(android.content.ClipData.newRawUri(e.title, u));
                Intent ch = Intent.createChooser(i, L.t("Share", "مشاركة")).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                send = PendingIntent.getActivity(c, id + 5, ch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            }
        } catch (Throwable t) { android.util.Log.w("Adhkar", "card", t); }
        b.addAction(new Notification.Action.Builder(null, L.t("Share", "مشاركة"), send).build());
    }

    /** The app's own mark for what the notice is about. */
    private static int mark(Ev e) {
        switch (e.id.substring(0, Math.max(0, e.id.indexOf('-')))) {
            case "m": return R.drawable.ic_sc_morning;
            case "e": return R.drawable.ic_sc_evening;
            case "s": return R.drawable.ic_n_sleep;
            case "d": return R.drawable.ic_n_sun;
            case "n": case "rt": case "sn": return R.drawable.ic_n_night;
            case "ja": return R.drawable.ic_n_dua;
            case "sc": case "sg": return R.drawable.ic_n_sun;
            case "fp": case "wd": case "rs": case "rg": case "rq": return R.drawable.ic_n_fast;
            case "ri": return R.drawable.ic_n_dates;
            case "rz": return R.drawable.ic_n_give;
            case "fn": case "qkhatm": case "qtw": case "qhifz": return R.drawable.ic_n_quran;
            case "fk": return "#/kahf".equals(e.route) ? R.drawable.ic_n_quran : R.drawable.ic_n_minbar;
            case "fh": return R.drawable.ic_n_hour;
            case "q": return R.drawable.ic_n_wudu;
            default: return e.countdown ? R.drawable.ic_sc_tasbih : 0;
        }
    }

    static boolean post(Context c, Ev e) {
        try { return postNotice(c, e); }
        catch (RuntimeException ex) { android.util.Log.w("Adhkar", "reminder", ex); return false; }
    }

    private static boolean postNotice(Context c, Ev e) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        NotificationChannel channel = nm.getNotificationChannel(e.ch);
        if (channel == null || channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        String chosen = e.quiet ? CH_LOG : e.ch;
        if (!e.quiet) try { chosen = voice(c, nm, e); }
        catch (RuntimeException ex) { android.util.Log.w("Adhkar", "voice channel", ex); }
        int id = noticeId(e.id);
        Notification.Builder b = new Notification.Builder(c, chosen)
                .setSmallIcon(R.drawable.ic_notif).setColor(0xFFD9B26F)
                .setContentTitle(e.title).setContentText(e.text).setStyle(new Notification.BigTextStyle().bigText(e.text))
                .setContentIntent(open(c, e.route, id)).setAutoCancel(true).setWhen(e.at).setShowWhen(true)
                .setCategory(prayerCh(e.ch) ? Notification.CATEGORY_REMINDER : Notification.CATEGORY_RECOMMENDATION);
        long remaining = e.expires - System.currentTimeMillis();
        if (remaining <= 0) return false;
        // Android updates the clock without waking the app every second.
        boolean advance = e.clockTitle != null;
        int mark = mark(e);
        if (mark != 0) b.setLargeIcon(android.graphics.drawable.Icon.createWithResource(c, mark));
        if (e.countdown || advance) {
            if (advance) b.setContentTitle(e.clockTitle);
            b.setWhen(e.expires).setUsesChronometer(true).setChronometerCountDown(true)
                    .setSubText(advance ? L.t("Until prayer", "حتى الصلاة") : L.t("Time left", "الوقت المتبقي"));
            if (Build.VERSION.SDK_INT >= 36) {
                try {
                    Boolean ok = (Boolean) NotificationManager.class.getMethod("canPostPromotedNotifications").invoke(nm);
                    if (Boolean.TRUE.equals(ok)) {
                        String chip = advance ? e.clockTitle : L.t("Duʿāʾ", "دعاء");
                        if (chip != null && chip.length() > 7) chip = chip.substring(0, 7).trim();
                        android.os.Bundle ex = new android.os.Bundle();
                        ex.putBoolean("android.requestPromotedOngoing", true);
                        b.addExtras(ex);
                        if (chip != null && !chip.isEmpty())
                            Notification.Builder.class.getMethod("setShortCriticalText", String.class).invoke(b, chip);
                        b.setOngoing(true);
                    }
                } catch (Throwable ignored) { }
            }
        }
        long leaves = Math.max(e.expires, e.gone) - System.currentTimeMillis();
        if (e.gone > 0 || CH_ADHKAR.equals(e.ch)) b.setTimeoutAfter(leaves);
        if (e.id.startsWith("p-")) scene(c, b, e);
        if (e.card != null) card(c, b, e, id);
        Notification.WearableExtender wear = new Notification.WearableExtender();
        if (e.countdown && e.route.startsWith("#/answered/")) {
            Notification.Action dial = new Notification.Action.Builder(null, L.t("Open dial", "افتح القرص"),
                    open(c, e.route, id)).build();
            b.addAction(dial); wear.addAction(dial);
        }
        if (e.action != null) {
            Notification.Action a0 = new Notification.Action.Builder(null, e.action, open(c, e.actionRoute, id + 1)).build();
            b.addAction(a0); wear.addAction(a0);
        }
        if (prayerCh(e.ch) && e.id.matches("p-[a-z]+-\\d{4}-\\d{2}-\\d{2}")) {
            /* log the prayer straight from the notification or mirrored smartwatch */
            String k = e.id.substring(2, e.id.length() - 11), day = e.id.substring(e.id.length() - 10);
            if (e.fast) { Notification.Action af = log(c, L.t("Fasted", "صُمت"), day, "fast", id, id + 5); b.addAction(af); wear.addAction(af); }
            Notification.Action ap = log(c, L.t("Prayed", "صلّيت"), day, k, id, id + 3);
            b.addAction(ap); wear.addAction(ap);
        }
        if (e.ring) {
            Notification.Action go = new Notification.Action.Builder(null, L.t("Open", "افتح"), open(c, e.route, id)).build(),
                done = log(c, L.t("Done", "تم"), e.id.substring(e.id.length() - 10), "ring:" + e.id, id, id + 9);
            b.addAction(go); b.addAction(done); wear.addAction(done);
            if (e.stay) b.setAutoCancel(false).setOngoing(true).setOnlyAlertOnce(true);
        }
        if (e.id.startsWith("lg-")) {
            String day = e.id.substring(3);
            b.setOnlyAlertOnce(true);
            Notification.Action[] all = {
                e.prayers > 0 ? log(c, e.prayers > 1 ? L.t("All prayed", "صلّيتها كلها") : L.t("Prayed", "صلّيت"), day, "*", id, id + 6) : null,
                e.fast ? log(c, L.t("Fasted", "صُمت"), day, "fast", id, id + 7) : null,
                e.rest ? new Notification.Action.Builder(null, L.t("Excused", "في عذر"), open(c, "#/break", id + 8)).build() : null};
            for (Notification.Action a : all) if (a != null) { b.addAction(a); wear.addAction(a); }
        }
        String own = Recital.kind(e.id);
        if (own != null && Recital.auto(Store.config(c), e.id)) {
            /* it was not a moment to begin by itself: one touch begins it */
            boolean aloud = Recital.needsHeadphones(c); /* headphones only, and none are in: the button says where it will sound */
            Notification.Action play = new Notification.Action.Builder(null, aloud ? L.t("Recite on speaker", "ابدأ من مكبّر الصوت") : L.t("Recite now", "ابدأ التلاوة"),
                    PendingIntent.getForegroundService(c, id + 4, Recital.intent(c, own, e.id).putExtra("aloud", aloud), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
            b.addAction(play); wear.addAction(play);
        }
        if (e.snooze && remaining > 15 * MIN) {
            Intent s = new Intent(c, AlarmReceiver.class).setAction(ACTION_SNOOZE)
                    .putExtra("id", e.id).putExtra("expires", e.expires);
            Notification.Action as = new Notification.Action.Builder(null, L.t("In 15 min", "بعد ١٥ دقيقة"), PendingIntent.getBroadcast(c, id + 2, s, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
            b.addAction(as); wear.addAction(as);
        }
        b.extend(wear);
        try { nm.notify(id, b.build()); return true; } catch (SecurityException ignored) { return false; }
    }
}
