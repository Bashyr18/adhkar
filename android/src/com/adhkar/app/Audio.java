package com.adhkar.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Optional recited audio: downloads only from the two recitation sources, plays a playlist of local files. */
final class Audio {
    interface Sink { void send(String js); }

    /** the Ḥiṣn al-Muslim recordings, and the everyayah.com reciters the al-Kahf reader offers (web/js/v-friday.js) */
    private static final String[] HOSTS = {"https://www.hisnmuslim.com/audio/ar/",
        "https://everyayah.com/data/Alafasy_128kbps/",
        "https://everyayah.com/data/Husary_128kbps/",
        "https://everyayah.com/data/Minshawy_Murattal_128kbps/",
        "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/",
        "https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/",
        "https://everyayah.com/data/Saood_ash-Shuraym_128kbps/",
        "https://everyayah.com/data/MaherAlMuaiqly128kbps/",
        "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/",
        "https://everyayah.com/data/Abu_Bakr_Ash-Shaatree_128kbps/",
        "https://everyayah.com/data/Hudhaify_128kbps/",
        "https://everyayah.com/data/Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net/",
        "https://everyayah.com/data/Nasser_Alqatami_128kbps/",
        "https://everyayah.com/data/Muhammad_Ayyoub_128kbps/",
        "https://everyayah.com/data/Abdullah_Basfar_192kbps/",
        "https://everyayah.com/data/Muhammad_Jibreel_128kbps/",
        "https://everyayah.com/data/Ghamadi_40kbps/",
        "https://everyayah.com/data/Hani_Rifai_192kbps/",
        "https://everyayah.com/data/Ali_Jaber_64kbps/",
        "https://everyayah.com/data/Abdullaah_3awwaad_Al-Juhaynee_128kbps/",
        "https://everyayah.com/data/Salah_Al_Budair_128kbps/",
        "https://everyayah.com/data/Muhsin_Al_Qasim_192kbps/",
        "https://everyayah.com/data/Salaah_AbdulRahman_Bukhatir_128kbps/",
        "https://everyayah.com/data/Fares_Abbad_64kbps/",
        "https://everyayah.com/data/Mohammad_al_Tablaway_128kbps/",
        "https://everyayah.com/data/Husary_Muallim_128kbps/",
        "https://everyayah.com/data/Husary_128kbps_Mujawwad/",
        "https://everyayah.com/data/Minshawy_Mujawwad_192kbps/",
        "https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/"};
    /** reciters kept as whole sūrahs: only the verses asked for are fetched, as a part of the file ("…/002.mp3#from-to/size") */
    private static final String[] WHOLE = {
        "https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/",
        "https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/",
        "https://cdn.mp3quran.net/audio/raad-kurdi/r1/",
        "https://cdn.mp3quran.net/audio/bandar-baleela/r1/",
        "https://cdn.mp3quran.net/audio/khalid-jalil/r1/",
        "https://cdn.mp3quran.net/audio/idrees-abkar/r1/",
        "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/",
        "https://cdn.mp3quran.net/audio/mahmoud-banna/r1/",
        "https://cdn.mp3quran.net/audio/mustafa-ismail/r1/",
        "https://cdn.mp3quran.net/audio/ahmad-naina/r1/",
        "https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/",
        "https://cdn.mp3quran.net/audio/muhammad-shareef/r1/",
        "https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/"};
    private static final long MAX_BYTES = 12L * 1024 * 1024;
    private final Context c;
    private final Sink sink;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService net = Executors.newSingleThreadExecutor();
    /* what was cancelled stays cancelled, whatever is asked for next */
    private volatile int asked;
    private MediaPlayer mp;
    private MediaSession session;
    private AudioFocusRequest focusReq;
    private boolean noisyReg;
    private String metaTitle = "Adhkār", metaSub = "";
    private static final String CH_MEDIA = "media";
    static final int MEDIA_NID = 4401;
    private static final String ACT_MEDIA = "com.adhkar.app.MEDIA_CMD";
    /* a hands-free session: one notification, audio focus and wake lock from the first dhikr to the last, so the pauses
       between recitations do not end it. The page leads; `beat` keeps it in time while its own timers are slowed. */
    private static Audio live;
    private boolean inSession, lostFocus, waiting, sounding = true, ducked;
    private float gain = 1f;
    private void applyGain() {
        float eff = ducked ? gain * 0.25f : gain;
        try { if (mp != null) mp.setVolume(eff, eff); } catch (Exception ignored) { }
    }
    private PowerManager.WakeLock wake;
    private final Runnable beat = new Runnable() {
        @Override public void run() {
            if (!inSession) return;
            if (mp == null) sink.send("__native.onSessionBeat&&__native.onSessionBeat()");
            ui.postDelayed(this, 500);
        }
    };
    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (inSession) {
            ui.post(() -> {
                if (change == AudioManager.AUDIOFOCUS_GAIN) {
                    if (ducked) { ducked = false; applyGain(); }
                    /* the call or the other sound is over: carry on without a touch */
                    if (!lostFocus) return;
                    lostFocus = false;
                    if (Recital.leads(Audio.this) && !Recital.mayCarryOn()) return;
                    if (waiting) { waiting = false; start(); } else resume();
                    Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('playing')");
                } else if (change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                    ducked = true;
                    applyGain();
                } else if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
                    ducked = false;
                    boolean back = change != AudioManager.AUDIOFOCUS_LOSS && (sounding || lostFocus); /* already paused by you: it stays paused afterwards */
                    if (change == AudioManager.AUDIOFOCUS_LOSS) focusReq = null;
                    pause();
                    lostFocus = back;
                    Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('paused')");
                }
            });
            return;
        }
        if (change == AudioManager.AUDIOFOCUS_GAIN) {
            ui.post(() -> {
                if (ducked) { ducked = false; applyGain(); }
            });
        } else if (change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            ui.post(() -> {
                ducked = true;
                applyGain();
            });
        } else if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            ui.post(() -> {
                ducked = false;
                if (mp != null && mp.isPlaying()) {
                    pause();
                    Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('paused')");
                }
            });
        }
    };
    private final BroadcastReceiver mediaRx = new BroadcastReceiver() {
        @Override public void onReceive(Context ctx, Intent in) {
            String act = in == null ? null : in.getAction();
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(act)) {
                if (inSession || mp != null && mp.isPlaying()) {
                    pause();
                    Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('paused')");
                }
            } else if (ACT_MEDIA.equals(act)) {
                String cmd = in.getStringExtra("cmd");
                if ("toggle".equals(cmd)) {
                    if (mp != null && mp.isPlaying()) {
                        pause();
                        Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('paused')");
                    } else if (mp != null) {
                        resume();
                        Audio.this.sink.send("__native.onAudioState&&__native.onAudioState('playing')");
                    } else {
                        Audio.this.sink.send("__native.onMediaCmd&&__native.onMediaCmd('toggle')");
                    }
                } else if ("stop".equals(cmd)) {
                    session(false);
                    stop();
                    Audio.this.sink.send("__native.onMediaCmd&&__native.onMediaCmd('stop')");
                } else if ("later".equals(cmd)) {
                    Recital.command("later");
                } else if ("next".equals(cmd) || "prev".equals(cmd)) {
                    Audio.this.sink.send("__native.onMediaCmd&&__native.onMediaCmd('" + cmd + "')");
                }
            }
        }
    };
    private List<File> queue = new ArrayList<>();
    private List<int[]> cuts = new ArrayList<>();
    private int from() { return qi < cuts.size() ? cuts.get(qi)[0] : 0; }
    private int to() { int t = qi < cuts.size() ? cuts.get(qi)[1] : 0; return t > 0 ? t : mp == null ? 0 : mp.getDuration(); }
    /* a part that ends before its file does: looked at as it nears, so it stops in the pause and not after it */
    private final Runnable ender = new Runnable() {
        @Override public void run() {
            if (mp == null) return;
            try {
                long left = to() - mp.getCurrentPosition();
                if (left <= 0) { MediaPlayer p = mp; p.setOnCompletionListener(null); p.stop(); done(p); return; }
                ui.postDelayed(this, mp.isPlaying() ? Math.max(15, Math.min(250, (long) (left / rate))) : 250);
            } catch (Exception ignored) { }
        }
    };
    private int qi;
    private float rate = 1f;
    interface Meter { void sample(File file, int position, float progress, float rate); }
    Meter meter;
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (mp == null) return;
            try {
                int position = mp.getCurrentPosition();
                int start = from(), span = Math.max(1, to() - start);
                boolean active = mp.isPlaying();
                sink.send("__native.onAudioPos&&__native.onAudioPos(" + qi + "," + queue.size() + "," + Math.max(0, position - start) + "," + span + "," + active + "," + sessionTag + ")");
                if (active && meter != null && qi < queue.size()) {
                    float progress = Math.max(0f, Math.min(1f, (position - start) / (float) span));
                    meter.sample(queue.get(qi), position, progress, rate);
                }
            } catch (Exception ignored) { }
            ui.postDelayed(this, 200);
        }
    };

    Audio(Context c, Sink sink) { this.c = c.getApplicationContext(); this.sink = sink; }

    private File dir() { File d = new File(c.getFilesDir(), "audio"); if (!d.exists()) d.mkdirs(); return d; }
    /** A recording may say more than the dhikr: its title first, or how many times to say it. The app names the part to
     *  play: "h1.mp3@6430-12800", in thousandths of a second; 0 at the end means to the end of the file. */
    static String bare(String n) { int i = n == null ? -1 : n.indexOf('@'); return i < 0 ? n : n.substring(0, i); }
    static int[] cut(String n) {
        int i = n == null ? -1 : n.indexOf('@');
        if (i < 0 || !n.substring(i + 1).matches("[0-9]{1,7}-[0-9]{1,7}")) return new int[]{0, 0};
        String[] p = n.substring(i + 1).split("-");
        return new int[]{Integer.parseInt(p[0]), Integer.parseInt(p[1])};
    }
    private static boolean safeName(String n) { return n != null && n.matches("[a-z0-9]{1,24}\\.mp3"); }
    /** A page of the muṣḥaf: the font its words are set in. It comes from one address only, and is kept only when it is, byte
     *  for byte, the file the app knows (the sum sent with it). Pages stand apart from the recordings, so clearing those
     *  leaves them. */
    private static final String PAGES = "https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p";
    static boolean page(String n) { return n != null && n.matches("qp[1-9][0-9]{0,2}\\.woff2"); }
    static File pageFile(Context c, String n) { File d = new File(c.getFilesDir(), "pages"); if (!d.exists()) d.mkdirs(); return new File(d, n); }
    private File file(String n) { return page(n) ? pageFile(c, n) : new File(dir(), n); }
    private void fetchPage(String n, String u, String sum, File dst, int mine) throws Exception {
        if (!u.equals(PAGES + n.substring(2)) || !sum.matches("[0-9a-f]{16}")) throw new Exception("page");
        fetch(u, dst, "font/", 1024 * 1024, sum, mine);
    }
    static boolean part(String u) { if (u == null) return false; for (String h : WHOLE) if (u.startsWith(h) && u.substring(h.length()).matches("[0-9]{3}\\.mp3#[0-9]{1,9}-[0-9]{1,9}/[0-9]{1,9}")) return true; return false; }
    private static boolean allowed(String u) { if (u == null) return false; for (String h : HOSTS) if (u.startsWith(h) && u.substring(h.length()).matches("[0-9]{1,6}\\.mp3")) return true; return false; }

    /** every one of these recordings is on the device */
    boolean hasAll(JSONArray a) {
        for (int i = 0; i < a.length(); i++) { String n = bare(a.optString(i)); if (!safeName(n) || !new File(dir(), n).isFile()) return false; }
        return a.length() > 0;
    }
    boolean loaded() { return mp != null; }
    /** how loud, beside the phone's own volume */
    void setGain(float g) { gain = Math.max(0f, Math.min(1f, g)); applyGain(); }

    /** names (JSON array) → the subset already on the device */
    String have(String names) {
        JSONArray out = new JSONArray();
        try { JSONArray a = new JSONArray(names); for (int i = 0; i < a.length(); i++) { String n = a.optString(i); if ((safeName(n) || page(n)) && file(n).isFile()) out.put(n); } } catch (Exception ignored) { }
        return out.toString();
    }

    long usage() { long s = 0; File[] f = dir().listFiles(); if (f != null) for (File x : f) s += x.length(); return s; }

    void deleteAll() {
        cancel();
        ui.post(() -> {
            stop();
            net.execute(() -> {
                File[] f = dir().listFiles();
                if (f != null) for (File x : f) x.delete();
            });
        });
    }

    void cancel() { asked++; }

    /** [{n: name, u: url}] downloaded one by one; progress goes to __native.onAudio */
    void download(final String json, final String tag) {
        final int mine = asked;
        class Transfer implements Runnable {
            int done, failed, total, index;
            JSONArray a;
            public void run() {
            /* every file is tried (twice, on a flaky connection); one failure never stops the rest */
            String state = "done";
            try {
                if (a == null) { a = new JSONArray(json); total = a.length(); }
                // Yield between files so a requested verse need not wait for a whole book.
                for (; index < a.length();) {
                    int i = index++;
                    if (mine != asked) { state = "cancelled"; break; }
                    JSONObject o = a.getJSONObject(i); String n = o.optString("n"), u = o.optString("u");
                    if (!safeName(n) && !page(n)) { failed++; report(tag, "progress", done + failed, total); continue; }
                    File f = file(n);
                    boolean ok = false;
                    for (int attempt = 0; attempt < 2 && !ok && mine == asked; attempt++) {
                        try {
                            if (u.startsWith("asset:") && safeName(n) && u.substring(6).matches("audio/[a-z0-9-]{1,40}\\.mp3")) { if (!f.isFile()) copyAsset(u.substring(6), f); ok = true; }
                            else if (page(n)) { if (u.equals("drop:")) ok = !f.exists() || f.delete();
                                else { if (!f.isFile() || o.optBoolean("repair")) fetchPage(n, u, o.optString("h"), f, mine); ok = f.isFile(); } }
                            else if (part(u)) { if (!f.isFile()) fetch(u, f, "audio/", MAX_BYTES, null, mine); ok = true; }
                            else if (!allowed(u)) break;
                            else { if (!f.isFile()) fetch(u, f, "audio/", MAX_BYTES, null, mine); ok = true; }
                        } catch (Exception e) { new File(f.getPath() + ".part").delete(); }
                    }
                    if (ok) done++; else failed++;
                    report(tag, "progress", done + failed, total);
                    if (index < total) { net.execute(this); return; }
                }
            } catch (Exception e) { state = "error"; }
            if (state.equals("done") && failed > 0) state = done > 0 ? "partial" : "error";
            report(tag, state, done, total);
            }
        }
        net.execute(new Transfer());
    }

    /* recordings bundled with the app (web/audio) are copied out once and then play like downloads */
    private void copyAsset(String path, File dst) throws Exception {
        File tmp = new File(dst.getPath() + ".part");
        try (InputStream in = c.getAssets().open("www/" + path); FileOutputStream out = new FileOutputStream(tmp)) { byte[] b = new byte[32768]; int r; while ((r = in.read(b)) > 0) out.write(b, 0, r); }
        if (!tmp.renameTo(dst)) throw new Exception("rename");
    }

    private void fetch(String u, File dst, String type, long most, String sum, int mine) throws Exception {
        /* a part of a longer file: it is taken only when the file is still the length its places were measured in */
        int hash = u.indexOf('#'), slash = u.indexOf('/', Math.max(0, hash));
        String part = hash < 0 ? null : u.substring(hash + 1, slash), size = hash < 0 ? null : u.substring(slash);
        HttpURLConnection h = (HttpURLConnection) new URL(hash < 0 ? u : u.substring(0, hash)).openConnection();
        if (part != null) h.setRequestProperty("Range", "bytes=" + part);
        h.setConnectTimeout(15000); h.setReadTimeout(20000); h.setInstanceFollowRedirects(false);
        try {
            if (h.getResponseCode() != (part == null ? 200 : 206)) throw new Exception("http " + h.getResponseCode());
            if (part != null && !("bytes " + part + size).equals(h.getHeaderField("Content-Range"))) throw new Exception("not the recording expected");
            String ct = h.getContentType();
            if (ct != null && !ct.startsWith(type)) throw new Exception("type " + ct);
            File tmp = new File(dst.getPath() + ".part");
            long n = 0;
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(tmp)) {
                byte[] b = new byte[32768]; int r;
                while ((r = in.read(b)) > 0) { if (mine != asked) throw new Exception("cancelled"); n += r; if (n > most) throw new Exception("too large"); md.update(b, 0, r); out.write(b, 0, r); }
            }
            if (sum != null) {
                StringBuilder s = new StringBuilder();
                byte[] d = md.digest();
                for (int i = 0; i < 8; i++) s.append(String.format(java.util.Locale.ROOT, "%02x", d[i]));
                if (!s.toString().equals(sum)) throw new Exception("not the page expected");
            }
            if (!tmp.renameTo(dst)) throw new Exception("rename");
        } finally { h.disconnect(); }
    }

    private void report(String tag, String state, int done, int total) {
        try { sink.send("__native.onAudio&&__native.onAudio(" + JSONObject.quote(new JSONObject().put("tag", tag).put("state", state).put("done", done).put("total", total).toString()) + ")"); } catch (Exception ignored) { }
    }

    /** plays the named local files in order at the given speed */
    private int sessionTag;
    void play(String names, float speed) {
        sessionTag = 0;
        if (names.startsWith("{")) {
            try {
                JSONObject req = new JSONObject(names);
                sessionTag = req.getInt("session");
                names = req.getJSONArray("files").toString();
            } catch (Exception invalid) { return; }
        }
        if (Recital.on() && !Recital.leads(this)) Recital.end(false); /* you chose something yourself: it gives way */
        stop();
        queue = new ArrayList<>(); cuts = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(names);
            for (int i = 0; i < a.length(); i++) {
                String n = bare(a.optString(i)); File f = new File(dir(), n);
                if (safeName(n) && f.isFile()) { queue.add(f); cuts.add(cut(a.optString(i))); }
            }
        } catch (Exception ignored) { }
        if (queue.isEmpty()) return;
        rate = Math.max(.5f, Math.min(2f, speed));
        qi = 0; start();
    }

    /** more to follow what is playing, without a pause between; when it has already ended the page is told so by onAudioEnd, and asks again */
    void more(String names) {
        if (mp == null) return;
        try {
            JSONArray a = new JSONArray(names);
            for (int i = 0; i < a.length(); i++) {
                String n = bare(a.optString(i)); File f = new File(dir(), n);
                if (!safeName(n) || !f.isFile()) return;
                queue.add(f); cuts.add(cut(a.optString(i)));
            }
        } catch (Exception ignored) { }
    }

    /** a hands-free session begins or ends */
    void session(boolean on) {
        if (inSession == on) return;
        if (on && Recital.on() && !Recital.leads(this)) Recital.end(false);
        inSession = on;
        ui.removeCallbacks(beat);
        lostFocus = waiting = false;
        if (on) {
            live = this;
            try {
                if (wake == null) {
                    wake = c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "adhkar:recite");
                    wake.setReferenceCounted(false);
                }
                wake.acquire(3 * 3600_000L); /* never longer, whatever happens */
            } catch (Throwable ignored) { }
            requestFocusAndRx(); /* while the app is in front: later, from the background, it could be refused */
            waiting = false;
            updateSession(true);
            ReciteService.start(c);
            ui.post(beat);
        } else {
            if (live == this) live = null;
            try { if (wake != null && wake.isHeld()) wake.release(); } catch (Throwable ignored) { }
            ReciteService.stop(c);
            if (mp == null) clearSession();
        }
    }
    static boolean sessionOn() { return live != null; }
    static void endSession() { Audio a = live; if (a != null) { a.session(false); a.stop(); } }
    static Notification sessionNote(Context c) {
        Audio a = live;
        if (a != null) return a.note(a.sounding);
        channel(c);
        return new Notification.Builder(c, CH_MEDIA).setSmallIcon(R.drawable.ic_notif).setContentTitle(L.t("Recitation", "التلاوة")).build();
    }

    private void start() {
        try {
            mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            mp.setDataSource(queue.get(qi).getPath());
            mp.setOnCompletionListener(this::done);
            mp.setOnErrorListener((p, what, extra) -> {
                if (p != mp) return true;
                stop();
                sink.send("__native.onAudioError&&__native.onAudioError('Playback failed'," + sessionTag + ")");
                return true;
            });
            if (!requestFocusAndRx()) {
                if (waiting) { /* a call is on: this recitation starts when it ends */
                    mp.release(); mp = null; lostFocus = true;
                    updateSession(false);
                    sink.send("__native.onAudioState&&__native.onAudioState('paused')");
                    return;
                }
                stop();
                sink.send("__native.onAudioError&&__native.onAudioError('Audio focus denied'," + sessionTag + ")");
                return;
            }
            mp.prepare();
            if (gain != 1f) mp.setVolume(gain, gain);
            if (from() > 0) mp.seekTo(from(), MediaPlayer.SEEK_CLOSEST);
            if (rate != 1f) mp.setPlaybackParams(new PlaybackParams().setSpeed(rate));
            mp.start();
            ui.removeCallbacks(ender);
            if (qi < cuts.size() && cuts.get(qi)[1] > 0) ui.post(ender);
            updateSession(true);
            ui.removeCallbacks(tick); ui.post(tick);
        } catch (Exception e) { stop(); sink.send("__native.onAudioError&&__native.onAudioError('Playback failed'," + sessionTag + ")"); }
    }

    /** one recording is over: the next, or the end */
    private void done(MediaPlayer p) {
        if (p != mp) return;
        ui.removeCallbacks(ender);
        p.release(); mp = null;
        if (++qi < queue.size()) start();
        else {
            ui.removeCallbacks(tick);
            if (!inSession) clearSession();
            sink.send("__native.onAudioEnd&&__native.onAudioEnd(" + sessionTag + ")");
        }
    }

    private boolean requestFocusAndRx() {
        try {
            AudioManager am = c.getSystemService(AudioManager.class);
            if (am != null && !(inSession && focusReq != null && !waiting && !lostFocus)) {
                focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setOnAudioFocusChangeListener(focusListener)
                        .setAcceptsDelayedFocusGain(inSession)
                        .build();
                int res = am.requestAudioFocus(focusReq);
                waiting = res == AudioManager.AUDIOFOCUS_REQUEST_DELAYED;
                if (res != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) { if (!waiting) focusReq = null; return false; }
            }
            if (!noisyReg) {
                IntentFilter f = new IntentFilter();
                f.addAction(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
                f.addAction(ACT_MEDIA);
                if (Build.VERSION.SDK_INT >= 33) c.registerReceiver(mediaRx, f, Context.RECEIVER_NOT_EXPORTED);
                else c.registerReceiver(mediaRx, f);
                noisyReg = true;
            }
            return true;
        } catch (Throwable ignored) { return false; }
    }

    private void releaseFocusAndRx() {
        try {
            AudioManager am = c.getSystemService(AudioManager.class);
            if (am != null && focusReq != null) { am.abandonAudioFocusRequest(focusReq); focusReq = null; }
            if (noisyReg) { c.unregisterReceiver(mediaRx); noisyReg = false; }
        } catch (Throwable ignored) { }
    }

    void setMeta(String title, String sub) {
        metaTitle = (title == null || title.isEmpty()) ? "Adhkār" : title;
        metaSub = sub == null ? "" : sub;
        if (session != null && session.isActive()) updateSession(mp != null ? mp.isPlaying() : inSession && sounding);
    }

    private void ensureSession() {
        if (session != null) return;
        session = new MediaSession(c, "AdhkarAudio");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() {
                if (mp != null && !mp.isPlaying()) { resume(); sink.send("__native.onAudioState&&__native.onAudioState('playing')"); }
                else sink.send("__native.onMediaCmd&&__native.onMediaCmd('play')");
            }
            @Override public void onPause() {
                if (mp != null && mp.isPlaying()) { pause(); sink.send("__native.onAudioState&&__native.onAudioState('paused')"); }
                else sink.send("__native.onMediaCmd&&__native.onMediaCmd('pause')");
            }
            @Override public void onSkipToNext() { sink.send("__native.onMediaCmd&&__native.onMediaCmd('next')"); }
            @Override public void onSkipToPrevious() { sink.send("__native.onMediaCmd&&__native.onMediaCmd('prev')"); }
            @Override public void onStop() { session(false); stop(); sink.send("__native.onMediaCmd&&__native.onMediaCmd('stop')"); }
        });
    }

    private PendingIntent mediaPi(String cmd, int code) {
        Intent in = new Intent(ACT_MEDIA).setPackage(c.getPackageName()).putExtra("cmd", cmd);
        return PendingIntent.getBroadcast(c, code, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static String channel(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CH_MEDIA) != null) return CH_MEDIA;
        NotificationChannel ch = new NotificationChannel(CH_MEDIA, L.t("Recitation", "التلاوة"), NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
        return CH_MEDIA;
    }

    private Notification note(boolean playing) {
        ensureSession();
        channel(c);
        Notification.Builder b = new Notification.Builder(c, CH_MEDIA)
                .setSmallIcon(R.drawable.ic_notif).setColor(0xFFD9B26F)
                .setContentTitle(metaTitle).setContentText(metaSub.isEmpty() ? L.t("Recitation", "التلاوة") : metaSub)
                .setOngoing(playing).setOnlyAlertOnce(true)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(Recital.leads(this) ? Scheduler.open(c, Recital.route(), MEDIA_NID) : inSession ? back() : Scheduler.open(c, "#/", MEDIA_NID))
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, L.t("Prev", "السابق"), mediaPi("prev", 4411)).build())
                .addAction(new Notification.Action.Builder(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, playing ? L.t("Pause", "إيقاف مؤقت") : L.t("Play", "تشغيل"), mediaPi("toggle", 4412)).build())
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, L.t("Next", "التالي"), mediaPi("next", 4413)).build())
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, L.t("Stop", "إيقاف"), mediaPi("stop", 4414)).build())
                .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        if (Recital.leads(this) && Recital.canWait())
            b.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_recent_history, L.t("In 15 min", "بعد ١٥ دقيقة"), mediaPi("later", 4416)).build());
        return b.build();
    }

    /** back to the app as it was left, on the dhikr being recited */
    private PendingIntent back() {
        Intent in = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        return in == null ? Scheduler.open(c, "#/", MEDIA_NID) : PendingIntent.getActivity(c, 4415, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void updateSession(boolean playing) {
        sounding = playing;
        try {
            ensureSession();
            session.setMetadata(new MediaMetadata.Builder()
                    .putString(MediaMetadata.METADATA_KEY_TITLE, metaTitle)
                    .putString(MediaMetadata.METADATA_KEY_ARTIST, metaSub.isEmpty() ? "Adhkār" : metaSub)
                    .build());
            long acts = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                    | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP;
            long pos = mp != null ? mp.getCurrentPosition() : 0;
            session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(acts)
                    .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, playing ? rate : 0f)
                    .build());
            session.setActive(true);
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null && nm.areNotificationsEnabled()) {
                Notification n = note(playing);
                nm.notify(MEDIA_NID, n);
            }
        } catch (Throwable ignored) { }
    }

    private void clearSession() {
        releaseFocusAndRx();
        try {
            if (session != null) {
                session.setPlaybackState(new PlaybackState.Builder().setState(PlaybackState.STATE_STOPPED, 0, 0f).build());
                session.setActive(false);
                session.release();
                session = null;
            }
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(MEDIA_NID);
        } catch (Throwable ignored) { }
    }

    /** paused by you, or the headphones came out: the end of a call does not start it again */
    void pause() { lostFocus = false; ui.removeCallbacks(tick); if (mp != null && mp.isPlaying()) { mp.pause(); updateSession(false); } else if (mp == null && inSession) updateSession(false); }
    void resume() { if (mp == null && inSession) updateSession(true); else if (mp != null && !mp.isPlaying()) { if (inSession && focusReq == null) requestFocusAndRx(); mp.start(); updateSession(true); ui.removeCallbacks(tick); ui.post(tick); } }
    void setRate(float r) { rate = Math.max(.5f, Math.min(2f, r)); try { if (mp != null) { boolean was = mp.isPlaying(); mp.setPlaybackParams(new PlaybackParams().setSpeed(rate)); if (!was) mp.pause(); } } catch (Exception ignored) { } }
    void stop() { ui.removeCallbacks(tick); ui.removeCallbacks(ender); if (mp != null) { try { mp.stop(); } catch (Exception ignored) { } mp.release(); mp = null; } if (!inSession) clearSession(); }
}
