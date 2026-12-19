package com.adhkar.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The adhkār recited by themselves at their time, with the app closed. The page writes what is to be recited
 * ({@code recite} in the mirrored config); this follows it from the first dhikr to the last. It never marks
 * anything as said: hearing is not saying, so it only asks at the end.
 */
final class Recital implements Audio.Sink {
    private static final class Step { String title, ar; JSONArray files; int times; }
    private static final Pattern CALL = Pattern.compile("__native\\.(on[A-Za-z]+)\\((?:'([a-z]+)')?");
    private static final int DONE_NID = 4402;
    private static volatile Recital now;
    private static volatile MainActivity page;

    private final Context c;
    private final String id, evId;
    private final Audio audio;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final List<Step> steps = new ArrayList<>();
    private final float volume;
    private final boolean arabic;
    private final JSONArray lead;
    private int at, time;
    private boolean playing, over, whole;
    private final String startDay;
    private float gain;

    /** the page that shows it, while there is one */
    static void attach(MainActivity a) { page = a; tell(); }
    static void detach(MainActivity a) { if (page == a) page = null; }

    static boolean on() { return now != null; }
    static boolean leads(Audio a) { Recital r = now; return r != null && r.audio == a; }
    static String route() { Recital r = now; return r == null ? "#/" : "#/r/" + r.id + "/" + Math.max(0, Math.min(r.at, r.steps.size() - 1)); }

    /* ---------- may it start? ---------- */

    private static JSONObject plan(JSONObject cfg, String id) {
        JSONObject r = cfg.optJSONObject("recite");
        JSONObject p = r == null ? null : r.optJSONObject(id);
        return p != null && "auto".equals(p.optString("mode")) && p.optJSONArray("list") != null && p.optJSONArray("list").length() > 0 ? p : null;
    }
    static String kind(String evId) { return evId.startsWith("m-") ? "morning" : evId.startsWith("e-") ? "evening" : evId.startsWith("s-") ? "sleep" : null; }
    static boolean auto(JSONObject cfg, String evId) { String k = kind(evId); return k != null && plan(cfg, k) != null; }

    /** one of ReciteGuard's answers for a reminder that has come due */
    static int decide(Context c, JSONObject cfg, Scheduler.Ev e, long now, long hold, boolean alarm) {
        ReciteGuard.Now n = new ReciteGuard.Now();
        JSONObject r = cfg.optJSONObject("recite");
        AudioManager am = c.getSystemService(AudioManager.class);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (r == null || am == null || nm == null || !nm.areNotificationsEnabled()) return ReciteGuard.NOTICE;
        n.due = e.at; n.hold = hold; n.end = e.expires; n.now = now;
        n.awake = alarm || MainActivity.visible;
        int mode = am.getMode();
        n.call = mode != AudioManager.MODE_NORMAL;
        n.otherSound = am.isMusicActive() || Audio.sessionOn();
        n.prayerQuiet = Store.prefs(c).getBoolean("dndOurs", false);
        n.reading = MainActivity.visible && MainActivity.reading;
        n.doNotDisturb = !n.prayerQuiet && nm.getCurrentInterruptionFilter() != NotificationManager.INTERRUPTION_FILTER_ALL
                && nm.getCurrentInterruptionFilter() != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
        n.ringerSilent = am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        n.silentAllowed = r.optBoolean("silent", false);
        n.volumeZero = am.getStreamVolume(AudioManager.STREAM_MUSIC) == 0;
        n.headphonesOnly = "headphones".equals(r.optString("route"));
        n.headphones = headphones(am);
        return ReciteGuard.decide(n);
    }

    static boolean headphones(AudioManager am) {
        try {
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) switch (d.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP: case AudioDeviceInfo.TYPE_USB_HEADSET:
                case 23: /* a hearing aid */ case 26: /* an LE Audio headset */ return true;
                default:
            }
        } catch (Throwable ignored) { }
        return false;
    }

    /* ---------- starting ---------- */

    static Intent intent(Context c, String id, String evId) {
        return new Intent(c, ReciteService.class).setAction(ReciteService.RECITE).putExtra("id", id).putExtra("ev", evId);
    }
    static boolean start(Context c, String id, String evId) {
        try { c.startForegroundService(intent(c, id, evId)); return true; } catch (Throwable t) { return false; }
    }

    /** called by the service once it is in the foreground: sound asked for any earlier is refused from Android 15 on */
    static void begin(Context c, String id, String evId) {
        if (on()) return;
        JSONObject cfg = Store.config(c), p = plan(cfg, id);
        JSONObject r = cfg.optJSONObject("recite");
        if (p == null) return;
        if (Audio.sessionOn()) { giveNotice(c, evId); return; } /* a hands-free session is already reciting */
        Recital n = new Recital(c.getApplicationContext(), id, evId, p, r);
        if (n.steps.isEmpty() || n.steps.size() != p.optJSONArray("list").length()) { giveNotice(c, evId); return; }
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null) { nm.cancel(DONE_NID); if (evId != null) nm.cancel(Scheduler.noticeId(evId)); }
        now = n;
        n.audio.session(true);
        n.fade();
        if (n.lead != null && n.audio.hasAll(n.lead)) n.open(); else n.step(0);
    }

    /** it could not begin after all: the ordinary reminder comes in its place */
    static void giveNotice(Context c, String evId) {
        if (evId != null) new Thread(() -> Scheduler.postSnooze(c.getApplicationContext(), evId)).start();
    }

    private Recital(Context c, String id, String evId, JSONObject p, JSONObject r) {
        this.c = c; this.id = id; this.evId = evId;
        whole = p.optBoolean("full", false);
        JSONObject today = Store.config(c).optJSONObject("today");
        startDay = evId != null ? evId.substring(2) : today == null ? "" : today.optString("key");
        audio = new Audio(c, this);
        arabic = L.ar;
        lead = p.optJSONArray("lead");
        volume = (float) Math.max(.15, Math.min(1, r == null ? 1 : r.optDouble("vol", 1)));
        JSONArray l = p.optJSONArray("list");
        for (int i = 0; l != null && i < l.length(); i++) {
            JSONObject o = l.optJSONObject(i);
            if (o == null || o.optJSONArray("f") == null || !audio.hasAll(o.optJSONArray("f"))) continue;
            Step s = new Step();
            s.title = o.optString("t"); s.ar = o.optString("a"); s.files = o.optJSONArray("f"); s.times = Math.max(1, Math.min(1000, o.optInt("n", 1)));
            steps.add(s);
        }
    }

    /* it rises to its loudness over a few seconds, so it never startles */
    private void fade() {
        gain = .12f; audio.setGain(gain * volume);
        ui.postDelayed(new Runnable() {
            @Override public void run() {
                if (over || gain >= 1) return;
                gain = Math.min(1f, gain + .06f); audio.setGain(gain * volume);
                ui.postDelayed(this, 400);
            }
        }, 400);
    }

    private void step(int i) {
        if (over) return;
        if (i >= steps.size()) { finish(); return; }
        at = Math.max(0, i); time = 0; say();
    }
    /* a few spoken words first, so it is clear what is about to be heard */
    private void open() {
        at = -1; time = 0; playing = true;
        audio.setMeta(name(), ""); audio.play(lead.toString(), 1f); tell();
    }
    private void say() {
        if (over) return;
        Step s = steps.get(at);
        playing = true;
        audio.setMeta(arabic && !s.ar.isEmpty() ? s.ar : s.title, name() + " · " + L.n(at + 1) + " / " + L.n(steps.size()));
        audio.play(s.files.toString(), 1f);
        tell();
    }
    private String name() {
        return "morning".equals(id) ? L.t("Morning adhkār", "أذكار الصباح") : "evening".equals(id) ? L.t("Evening adhkār", "أذكار المساء") : L.t("Before you sleep", "قبل النوم");
    }

    /* ---------- what the player reports ---------- */

    @Override public void send(String js) {
        Matcher m = CALL.matcher(js);
        if (!m.find()) return;
        final String what = m.group(1), arg = m.group(2);
        ui.post(() -> {
            if (over) return;
            switch (what) {
                case "onAudioEnd":
                    ui.removeCallbacks(next); ui.post(next);
                    break;
                case "onAudioError": { boolean early = at <= 0 && time == 0; end(false); if (early) giveNotice(c, evId); break; }
                case "onAudioState": playing = "playing".equals(arg); rest(); tell(); break;
                case "onMediaCmd":
                    if ("next".equals(arg)) command("next"); else if ("prev".equals(arg)) command("prev");
                    else if ("stop".equals(arg)) end(false);
                    else command("toggle");
                    break;
                default:
            }
        });
    }
    private final Runnable next = new Runnable() {
        @Override public void run() { if (over) return; if (at >= 0 && ++time < steps.get(at).times) say(); else step(at + 1); }
    };
    /* left paused, it does not hold the phone awake: it ends by itself */
    private final Runnable tooLong = () -> end(false);
    private void rest() { ui.removeCallbacks(tooLong); if (!playing && !over) ui.postDelayed(tooLong, 12 * 60000L); }

    static void command(String cmd) {
        Recital r = now;
        if (r == null) return;
        r.ui.post(() -> {
            if (r.over) return;
            r.ui.removeCallbacks(r.next);
            if ("next".equals(cmd) || "prev".equals(cmd)) r.whole = false;
            if ("next".equals(cmd)) r.step(r.at + 1);
            else if ("prev".equals(cmd)) r.step(r.at - 1);
            else if ("pause".equals(cmd) || "toggle".equals(cmd) && r.playing) { r.playing = false; r.audio.pause(); r.rest(); tell(); }
            else if ("toggle".equals(cmd) || "play".equals(cmd)) { r.playing = true; r.rest(); if (r.audio.loaded()) r.audio.resume(); else r.next.run(); tell(); }
            else if ("later".equals(cmd)) { Scheduler.putOff(r.c, r.evId, 15 * 60000L); end(false); }
            else if ("stop".equals(cmd)) end(false);
        });
    }
    /** "In 15 min" makes sense only for a recital that came by itself */
    static boolean canWait() { Recital r = now; return r != null && r.evId != null; }

    private void finish() {
        end(true);
        if (!whole) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        try {
            nm.notify(DONE_NID, new Notification.Builder(c, Audio.channel(c)).setSmallIcon(R.drawable.ic_notif).setColor(0xFFD9B26F)
                    .setContentTitle(name()).setContentText(L.t("Finished. Did you say them too? Tap to count them.", "انتهت. هل ردّدتها أيضًا؟ اضغط لاحتسابها."))
                    .setContentIntent(Scheduler.open(c, "#/recited/" + id + "/" + startDay, DONE_NID)).setAutoCancel(true).setTimeoutAfter(6 * 3600_000L).build());
        } catch (Throwable ignored) { }
    }

    static void end(boolean whole) {
        Recital r = now;
        if (r == null) return;
        now = null; r.over = true; r.playing = false;
        r.ui.removeCallbacksAndMessages(null);
        r.audio.session(false); r.audio.stop();
        tell();
    }

    /* ---------- what the page shows ---------- */

    static String state() {
        JSONObject o = new JSONObject();
        Recital r = now;
        try {
            o.put("on", r != null);
            if (r != null && !r.steps.isEmpty()) {
                Step s = r.steps.get(Math.max(0, Math.min(r.at, r.steps.size() - 1)));
                o.put("id", r.id).put("i", Math.max(0, r.at)).put("n", r.steps.size()).put("t", s.title).put("a", s.ar).put("playing", r.playing);
            }
        } catch (Exception ignored) { }
        return o.toString();
    }
    private static void tell() { MainActivity p = page; if (p != null) p.js("__native.onRecital&&__native.onRecital(" + state() + ")"); }
}
