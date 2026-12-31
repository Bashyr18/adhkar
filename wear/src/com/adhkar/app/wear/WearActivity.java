package com.adhkar.app.wear;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.text.format.DateFormat;
import android.view.Display;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.View;
import android.view.ViewConfiguration;

import com.adhkar.app.MoonCalc;
import com.adhkar.app.PrayerCalc;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Adhkār for Wear OS — OLED wrist companion (standalone APK and Play Store Wear OS AAB).
 * Faces (vertical swipe or rotary crown):
 *   0 - The day as a ring, midnight at the top, one arc to each prayer time; the next prayer counts down
 *       within it. Tap the button to mark the prayer, tap the city to change it.
 *   1 - Today's times.
 *   2 - Tasbīḥ: a ring of beads, one to each count, with the crown or a tap.
 *   3 - Qibla: a compass rose corrected for display rotation and true north.
 *   4 - The moon as it stands tonight, within the Hijri month: a bead to each of its days.
 */
public final class WearActivity extends Activity implements SensorEventListener {
    private static final int PAGE_PRAYER = 0, PAGE_TIMES = 1, PAGE_TASBIH = 2, PAGE_QIBLA = 3, PAGE_MOON = 4, PAGES = 5;
    private static final int REQ_LOC = 41, REQ_SEARCH = 42;
    static final String[] PHRASES_AR = {
            "سُبْحَانَ اللَّهِ", "الْحَمْدُ لِلَّهِ", "اللَّهُ أَكْبَرُ", "لَا إِلَٰهَ إِلَّا اللَّهُ", "أَسْتَغْفِرُ اللَّهَ"
    };
    static final String[] PHRASES_TR = {
            "Subḥānallāh", "Alḥamdulillāh", "Allāhu akbar", "Lā ilāha illallāh", "Astaghfirullāh"
    };
    static final int[] PHRASES_TGT = {33, 33, 34, 100, 100};

    private static final class City {
        final String en, ar, tz, method, asr;
        final double lat, lng;
        City(String en, String ar, double lat, double lng, String tz, String method, String asr) {
            this.en = en; this.ar = ar; this.lat = lat; this.lng = lng;
            this.tz = tz; this.method = method; this.asr = asr;
        }
    }

    private static final City[] CITIES = {
            new City("Makkah", "مكة المكرمة", 21.4225, 39.8262, "Asia/Riyadh", "makkah", "std"),
            new City("Madīnah", "المدينة المنورة", 24.4672, 39.6111, "Asia/Riyadh", "makkah", "std"),
            new City("Riyadh", "الرياض", 24.7136, 46.6753, "Asia/Riyadh", "makkah", "std"),
            new City("Dubai", "دبي", 25.2048, 55.2708, "Asia/Dubai", "dubai", "std"),
            new City("Doha", "الدوحة", 25.2854, 51.5310, "Asia/Qatar", "qatar", "std"),
            new City("Cairo", "القاهرة", 30.0444, 31.2357, "Africa/Cairo", "egypt", "std"),
            new City("Istanbul", "إسطنبول", 41.0082, 28.9784, "Europe/Istanbul", "turkey", "std"),
            new City("London", "لندن", 51.5074, -0.1278, "Europe/London", "mwl", "std"),
            new City("Paris", "باريس", 48.8566, 2.3522, "Europe/Paris", "france", "std"),
            new City("Berlin", "برلين", 52.5200, 13.4050, "Europe/Berlin", "mwl", "std"),
            new City("Lagos", "لاغوس", 6.5244, 3.3792, "Africa/Lagos", "mwl", "std"),
            new City("Abuja", "أبوجا", 9.0765, 7.3986, "Africa/Lagos", "mwl", "std"),
            new City("Nairobi", "نيروبي", -1.2921, 36.8219, "Africa/Nairobi", "mwl", "std"),
            new City("Casablanca", "الدار البيضاء", 33.5731, -7.5898, "Africa/Casablanca", "morocco", "std"),
            new City("Karachi", "كراتشي", 24.8607, 67.0011, "Asia/Karachi", "karachi", "hanafi"),
            new City("Lahore", "لاهور", 31.5204, 74.3587, "Asia/Karachi", "karachi", "hanafi"),
            new City("Delhi", "دلهي", 28.6139, 77.2090, "Asia/Kolkata", "karachi", "hanafi"),
            new City("Dhaka", "دكا", 23.8103, 90.4125, "Asia/Dhaka", "karachi", "hanafi"),
            new City("Jakarta", "جاكرتا", -6.2088, 106.8456, "Asia/Jakarta", "kemenag", "std"),
            new City("Kuala Lumpur", "كوالالمبور", 3.1390, 101.6869, "Asia/Kuala_Lumpur", "jakim", "std"),
            new City("Singapore", "سنغافورة", 1.3521, 103.8198, "Asia/Singapore", "singapore", "std"),
            new City("New York", "نيويورك", 40.7128, -74.0060, "America/New_York", "isna", "std"),
            new City("Toronto", "تورونتو", 43.6532, -79.3832, "America/Toronto", "isna", "std"),
            new City("Sydney", "سيدني", -33.8688, 151.2093, "Australia/Sydney", "mwl", "std")
    };

    private SharedPreferences sp;
    private Vibrator vib;
    private SensorManager sm;
    private Sensor rotSensor;
    private WatchView view;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private int page = PAGE_PRAYER;
    private int cityIdx = 0; /* -1 = live GPS / watch location; 0..CITIES.length-1 = curated city */
    private String asrOverride = ""; /* "" = follow city/region default, "std" or "hanafi" */
    private int phraseIdx = 0;
    private int tasbihCount = 0;
    private float smoothHeading = 0f;
    private boolean hasHeading = false;
    private boolean lastAligned = false;
    private int sensorAcc = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private String flashHint = "";
    private final Runnable clearHint = () -> { flashHint = ""; if (view != null) view.invalidate(); };

    /* Cached per-minute / per-config prayer calculations to minimize OLED battery draw */
    private long cachedMin = -1;
    private String cachedSig = "";
    private PrayerCalc.Opts cachedOpts;
    private PrayerCalc.Day cachedToday, cachedTomorrow, cachedYesterday;
    private double cachedQibla = 0;
    private float cachedDeclination = 0f;
    private SimpleDateFormat cachedTimeFmt;
    private LocationListener pendingLoc;
    private int locationRequest;
    private final Runnable locationTimeout = () -> {
        stopLoc();
        flash(t("No location found", "تعذّر التحديد"));
        if(!sp.contains("placeId")) places();
    };

    private static String cityKey(int i) { return i < 0 ? "gps" : CITIES[i].tz + "/" + CITIES[i].en; }
    private static String[] allCityKeys() {
        String[] keys = new String[CITIES.length];
        for (int i = 0; i < CITIES.length; i++) keys[i] = cityKey(i);
        return keys;
    }

    private void selectCity(int i) {
        stopLoc();
        ++locationRequest;
        cityIdx = i;
        String key = cityKey(i);
        String recent = WearMigration.recordRecent(sp.getString("recentCities", ""), key);
        sp.edit().putString("placeId", key).putString("recentCities", recent).remove("city").putBoolean("paired",false).apply();
        cachedSig = "";
        ensureCache(System.currentTimeMillis());
        PairLink.refreshSurfaces(this);
        updateA11y();
        view.invalidate();
    }

    private RoundPicker picker;
    @Override protected void onDestroy(){
        if(picker!=null){picker.setOnDismissListener(null);picker.dismiss();}
        super.onDestroy();
    }
    /** A list of choices; swiping one away returns to the list before it. */
    private void pick(String title, java.util.List<String> labels, java.util.List<String> notes, int current, java.util.List<Runnable> actions, Runnable back) {
        if (isFinishing() || isDestroyed()) return;
        final boolean[] picked = {false};
        picker = new RoundPicker(this, title, labels, notes, current, i -> {
            picked[0] = true;
            ui.post(actions.get(i));
        });
        picker.setOnDismissListener(d -> { if (!picked[0] && back != null) back.run(); });
        picker.show();
    }

    private void places() {
        if(isFinishing() || isDestroyed() || (picker!=null && picker.isShowing()))return;
        java.util.ArrayList<String> labels = new java.util.ArrayList<>();
        java.util.ArrayList<Runnable> actions = new java.util.ArrayList<>();
        boolean paired = sp.getBoolean("paired",false), chosen = sp.contains("placeId"), fixed = sp.getBoolean("gps_fixed",false);
        int current = -1;
        if(sp.contains("phoneSnapshot")) {
            if (paired) current = 0;
            labels.add(t("Follow phone", "اتبع الهاتف"));
            actions.add(() -> {
                sp.edit().putBoolean("paired",true).putLong("pairStart",System.currentTimeMillis()).putBoolean("applied",false).putBoolean("localPhrase",false).remove("asr").apply();
                PairLink.publish(WearActivity.this);
                PairLink.refreshSurfaces(WearActivity.this);
                stopLoc();
                reload();
            });
        }
        if (chosen && !paired && cityIdx == -1 && !fixed) current = labels.size();
        labels.add(t("Use location", "موقعي"));
        actions.add(this::requestWatchLocation);
        labels.add(t("Search", "بحث"));
        actions.add(this::searchCities);
        labels.add(t("All countries", "كل البلدان"));
        actions.add(this::countries);
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        for (String line : sp.getString("recentAtlas", "").split("\n")) {
            Atlas.Place p = Atlas.unpack(line);
            if (p == null) continue;
            seen.add(p.en);
            if (chosen && !paired && fixed && cityIdx == -1 && p.en.equals(sp.getString("gps_name", ""))) current = labels.size();
            labels.add(p.name(isAr()));
            actions.add(() -> choose(p));
        }
        java.util.ArrayList<Integer> order = new java.util.ArrayList<>();
        for (int idx : WearMigration.parseRecentIndices(sp.getString("recentCities", ""), allCityKeys())) order.add(idx);
        for (int i = 0; i < CITIES.length; i++) if (!order.contains(i)) order.add(i);
        for (int idx : order) {
            if (seen.contains(CITIES[idx].en)) continue;
            if (chosen && !paired && cityIdx == idx) current = labels.size();
            labels.add(isAr() ? CITIES[idx].ar : CITIES[idx].en);
            actions.add(() -> selectCity(idx));
        }
        if (chosen) {
            boolean hanafi = cachedOpts != null && "hanafi".equals(cachedOpts.asr);
            int top = sp.contains("phoneSnapshot") ? 4 : 3;
            labels.add(top, hanafi ? t("Standard ʿAṣr", "العصر (الجمهور)") : t("Ḥanafī ʿAṣr", "العصر الحنفي"));
            actions.add(top, () -> setAsr(hanafi ? "std" : "hanafi"));
            if (current >= top) current++;
            if (!asrOverride.isEmpty()) {
                labels.add(top + 1, t("Regional ʿAṣr", "العصر المحلي"));
                actions.add(top + 1, () -> setAsr(""));
                if (current > top) current++;
            }
        }
        pick(t("Choose location","اختر الموقع"), labels, null, current, actions, () -> { if(!sp.contains("placeId")) finish(); });
    }

    private void setAsr(String v) {
        asrOverride = v;
        if (v.isEmpty()) sp.edit().remove("asr").apply(); else sp.edit().putString("asr", v).apply();
        cachedSig = "";
        ensureCache(System.currentTimeMillis());
        haptic(20, 140);
        flash("hanafi".equals(cachedOpts.asr) ? t("Ḥanafī ʿAṣr", "العصر الحنفي") : t("Standard ʿAṣr", "العصر (الجمهور)"));
        PairLink.refreshSurfaces(this);
        updateA11y();
    }

    private final Atlas atlas = new Atlas(() -> new java.io.BufferedReader(
            new java.io.InputStreamReader(getAssets().open("cities.txt"), java.nio.charset.StandardCharsets.UTF_8), 1 << 15));
    private interface Read<T> { T run() throws java.io.IOException; }
    /** Reads the city list off the main thread, then shows what it found. */
    private <T> void read(Read<T> job, java.util.function.Consumer<T> then) {
        new Thread(() -> {
            T got = null;
            try { got = job.run(); } catch (Exception ignored) { }
            final T done = got;
            ui.post(() -> { if (done != null && !isFinishing() && !isDestroyed()) then.accept(done); });
        }).start();
    }
    private void countries() {
        read(() -> atlas.lands(isAr()), lands -> {
            java.util.ArrayList<String> labels = new java.util.ArrayList<>();
            java.util.ArrayList<Runnable> actions = new java.util.ArrayList<>();
            for (Atlas.Land l : lands) {
                labels.add(l.name(isAr()));
                actions.add(() -> read(() -> atlas.in(l, 150), found -> cities(l.name(isAr()), found, false, this::countries)));
            }
            pick(t("Countries", "البلدان"), labels, null, -1, actions, this::places);
        });
    }
    private void cities(String title, java.util.List<Atlas.Place> found, boolean notes, Runnable back) {
        java.util.ArrayList<String> labels = new java.util.ArrayList<>(), where = new java.util.ArrayList<>();
        java.util.ArrayList<Runnable> actions = new java.util.ArrayList<>();
        for (Atlas.Place p : found) {
            labels.add(p.name(isAr()));
            where.add(p.land.name(isAr()));
            actions.add(() -> choose(p));
        }
        pick(title, labels, notes ? where : null, -1, actions, back);
    }
    private void searchCities() {
        android.app.RemoteInput ask = new android.app.RemoteInput.Builder("q").setLabel(t("City", "المدينة")).build();
        ask.getExtras().putBoolean("android.support.wearable.input.extra.DISALLOW_EMOJI", true);
        try {
            startActivityForResult(new android.content.Intent("android.support.wearable.input.action.REMOTE_INPUT")
                    .putExtra("android.support.wearable.input.extra.REMOTE_INPUTS", new android.app.RemoteInput[]{ask}), REQ_SEARCH);
        } catch (android.content.ActivityNotFoundException e) { countries(); }
    }
    @Override protected void onActivityResult(int req, int result, android.content.Intent data) {
        super.onActivityResult(req, result, data);
        if (req != REQ_SEARCH) return;
        Bundle said = data == null ? null : android.app.RemoteInput.getResultsFromIntent(data);
        CharSequence q = said == null ? null : said.getCharSequence("q");
        if (q == null || q.toString().trim().isEmpty()) { places(); return; }
        searching = true;
        read(() -> atlas.search(q.toString(), 40), found -> {
            searching = false;
            if (found.isEmpty()) { flash(t("No city found", "لا توجد مدينة")); places(); }
            else cities(q.toString().trim(), found, true, this::places);
        });
    }
    private boolean searching;

    /** A place from the full list is kept with its own coordinates, clock and method. */
    private void choose(Atlas.Place p) {
        for (int i = 0; i < CITIES.length; i++)
            if (CITIES[i].tz.equals(p.tz) && Atlas.fold(CITIES[i].en).equals(Atlas.fold(p.en))) { selectCity(i); return; }
        stopLoc();
        ++locationRequest;
        cityIdx = -1;
        sp.edit().putString("placeId","gps").remove("city").putBoolean("paired",false).putBoolean("gps_fixed",true)
                .putString("recentAtlas", Atlas.recent(sp.getString("recentAtlas",""), p))
                .putFloat("gps_lat",(float)p.lat).putFloat("gps_lng",(float)p.lng).putString("gps_tz",p.tz)
                .putString("gps_name",p.en).putString("gps_ar",p.ar).putString("gps_method",p.land.method).putString("gps_asr",p.land.asr).apply();
        cachedSig = "";
        ensureCache(System.currentTimeMillis());
        PairLink.refreshSurfaces(this);
        haptic(30, 180);
        updateA11y();
        view.invalidate();
    }

    private final Runnable minuteTick = new Runnable() {
        @Override public void run() {
            if (view != null && timed()) {
                view.invalidate();
                updateA11y();
                scheduleMinuteTick();
            }
        }
    };

    private boolean timed() { return page != PAGE_TASBIH && page != PAGE_QIBLA; }

    private void scheduleMinuteTick() {
        ui.removeCallbacks(minuteTick);
        if (!timed()) return;
        long now = System.currentTimeMillis();
        long delay = 60000L - (now % 60000L) + 120L;
        ui.postDelayed(minuteTick, delay);
    }

    private boolean pairedPhrase(){return sp.getBoolean("paired",false) && !sp.getString("phoneId","").isEmpty() && !sp.getBoolean("localPhrase",false);}
    private String phraseArabic(){return pairedPhrase()?sp.getString("phoneAr",""):PHRASES_AR[phraseIdx];}
    private String phraseLabel(){return pairedPhrase()?sp.getString("phoneTr",""):PHRASES_TR[phraseIdx];}
    private int target(){return pairedPhrase()?Math.max(1,sp.getInt("phoneTarget",33)):PHRASES_TGT[phraseIdx];}

    private boolean isAr() {
        if(sp!=null && sp.getBoolean("paired",false))return sp.getBoolean("phoneArLang",false);
        return "ar".equals(Locale.getDefault().getLanguage());
    }

    private String t(String en, String ar) { return isAr() ? ar : en; }

    private String digits(String s) {
        if (!isAr()) return s;
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            sb.append(c >= '0' && c <= '9' ? (char) (0x0660 + (c - '0')) : c);
        }
        return sb.toString();
    }

    private void flash(String msg) {
        flashHint = msg;
        ui.removeCallbacks(clearHint);
        ui.postDelayed(clearHint, 2200L);
        if (view != null) view.invalidate();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        sp = getSharedPreferences("adhkar_wear", MODE_PRIVATE);
        vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sm != null) {
            rotSensor = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
            if (rotSensor == null) rotSensor = sm.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        }
        load();
        page = Math.floorMod(b != null ? b.getInt("page", PAGE_PRAYER) : getIntent().getIntExtra("page", PAGE_PRAYER), PAGES);
        ensureCache(System.currentTimeMillis());
        shownAr = isAr();
        view = new WatchView(this);
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);
        setContentView(view);
        view.requestFocus();
        updateA11y();
    }

    /** What is kept: the place, the ʿAṣr choice, the phrase and its count. */
    private void load() {
        // Builds 75 and 76 reused the same indices for different places.
        // Delegate migration to WearMigration so unit tests exercise the exact same rules.
        String saved = sp.getString("placeId", "");
        int resolved = WearMigration.resolveSavedPlace(
                saved, sp.contains("city"), sp.getInt("city", 0), sp.contains("gps_lat"), getPackageName(), allCityKeys()
        );
        if (resolved == WearMigration.NEEDS_CONFIRM) {
            cityIdx = 0;
        } else {
            cityIdx = resolved;
            if (saved.isEmpty()) sp.edit().putString("placeId", cityKey(resolved)).remove("city").apply();
        }
        if (cityIdx < -1 || cityIdx >= CITIES.length) cityIdx = 0;
        if (cityIdx == -1 && !sp.contains("gps_lat")) cityIdx = 0;
        asrOverride = sp.getString("asr", "");
        phraseIdx = Math.floorMod(sp.getInt("phrase", 0), PHRASES_AR.length);
        tasbihCount = Math.max(0, sp.getInt("count", 0));
        cachedSig = ""; // it does not carry the high-latitude rule or the minutes added to each time
    }

    private boolean shownAr;
    /** The phone sent something new: taken in place, so the face never blinks. */
    private void reload() {
        if (isFinishing() || isDestroyed()) return;
        // An open list, or a face in the other language, is built again from the start.
        if ((picker != null && picker.isShowing()) || isAr() != shownAr) { recreate(); return; }
        // A place name still being looked up belongs to the place before the phone's.
        if (sp.getBoolean("paired", false) && pendingLoc == null) ++locationRequest;
        load();
        shownCount = tasbihCount;
        ensureCache(System.currentTimeMillis());
        updateA11y();
        view.invalidate();
        askPlace();
    }

    /** A Tile or a watch-face complication opens the face it belongs to. */
    @Override protected void onNewIntent(android.content.Intent i) {
        super.onNewIntent(i);
        if (!i.hasExtra("page")) return;
        page = Math.floorMod(i.getIntExtra("page", PAGE_PRAYER), PAGES);
        updateA11y();
        view.turn();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("page", page);
    }

    private final SharedPreferences.OnSharedPreferenceChangeListener listener=(prefs,key)->{
        if("phoneRevision".equals(key)) reload();
    };
    @Override protected void onResume() {
        sp.registerOnSharedPreferenceChangeListener(listener);
        super.onResume();
        if(sp.getBoolean("paired",false)){cityIdx=-1;cachedSig="";tasbihCount=sp.getInt("count",0);}
        shownCount = tasbihCount;
        syncSensors();
        scheduleMinuteTick();
        if (view != null) { view.marks.start(); view.invalidate(); }
        askPlace();
    }

    /** No place yet, or the watch has moved to another clock since it was found. */
    private void askPlace() {
        if(searching) return;
        if((!sp.contains("placeId") && pendingLoc==null) || (cityIdx==-1 && !sp.getBoolean("paired",false) && !sp.getBoolean("gps_fixed",false) &&
            !TimeZone.getDefault().getID().equals(sp.getString("gps_tz","")))) places();
    }

    private int shownCount;
    @Override protected void onPause() {
        super.onPause();
        if (tasbihCount != shownCount) PairLink.refreshSurfaces(this);
        sp.unregisterOnSharedPreferenceChangeListener(listener);
        ui.removeCallbacks(minuteTick);
        ui.removeCallbacks(clearHint);
        letSleep.run();
        ui.removeCallbacks(letSleep);
        ui.removeCallbacks(view.longPressTask);
        flashHint="";
        if (sm != null) sm.unregisterListener(this);
        stopLoc();
    }

    /* Turning to find the qibla needs no touch, so the screen stays lit for up to a minute. */
    private final Runnable letSleep = () -> { if (view != null) view.setKeepScreenOn(false); };

    private void syncSensors() {
        if (sm == null) return;
        sm.unregisterListener(this);
        ui.removeCallbacks(letSleep);
        if (view != null) view.setKeepScreenOn(page == PAGE_QIBLA && rotSensor != null);
        if (page == PAGE_QIBLA && rotSensor != null) {
            ui.postDelayed(letSleep, 60000L);
            sm.registerListener(this, rotSensor, SensorManager.SENSOR_DELAY_UI);
        }
    }

    private void haptic(int ms, int amp) {
        if (vib == null) return;
        try { vib.vibrate(VibrationEffect.createOneShot(ms, amp)); } catch (Throwable ignored) { }
    }

    private boolean hasLocPerm() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void stopLoc() {
        ui.removeCallbacks(locationTimeout);
        if (pendingLoc == null) return;
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm != null) lm.removeUpdates(pendingLoc);
        } catch (Throwable ignored) { }
        pendingLoc = null;
    }

    private boolean usable(Location l) {
        if (l == null) return false;
        long age = android.os.SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos();
        return WearMigration.isUsableFix(l.hasAccuracy(), l.getAccuracy(), age);
    }

    @SuppressWarnings("MissingPermission")
    private void requestWatchLocation() {
        if (!hasLocPerm()) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            return;
        }
        LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) {
            flash(t("No location found", "الموقع غير متاح"));
            if(!sp.contains("placeId")) ui.post(this::places);
            return;
        }
        Location best = null;
        for (String pr : lm.getProviders(true)) {
            try {
                Location l = lm.getLastKnownLocation(pr);
                if (usable(l) && (best == null || l.getTime() > best.getTime())) best = l;
            } catch (Throwable ignored) { }
        }
        if (best != null) {
            applyGpsLocation(best);
            return;
        }
        flash(t("Locating…", "جارٍ التحديد…"));
        stopLoc();
        pendingLoc = new LocationListener() {
            @Override public void onLocationChanged(Location l) {
                if(this != pendingLoc || !usable(l)) return;
                stopLoc();
                applyGpsLocation(l);
            }
            @Override public void onProviderDisabled(String p) {}
            @Override public void onProviderEnabled(String p) {}
        };
        try {
            String pr = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
                    ? LocationManager.NETWORK_PROVIDER
                    : LocationManager.GPS_PROVIDER;
            lm.requestLocationUpdates(pr, 1000L, 0f, pendingLoc, Looper.getMainLooper());
            ui.postDelayed(locationTimeout, 12000);
        } catch (Throwable e) {
            stopLoc();
            flash(t("No location found", "الموقع غير متاح"));
            if(!sp.contains("placeId")) places();
        }
    }

    private void applyGpsLocation(Location l) {
        stopLoc();
        final int generation=++locationRequest;
        final double lat = l.getLatitude(), lng = l.getLongitude();
        final String tz = TimeZone.getDefault().getID();
        String fallbackName = String.format(Locale.US, "%.2f°, %.2f°", lat, lng);
        sp.edit()
                .putString("placeId","gps").remove("city").putBoolean("paired",false).remove("gps_fixed").remove("gps_ar").putLong("gps_at",l.getTime())
                .putFloat("gps_lat", (float) lat)
                .putFloat("gps_lng", (float) lng)
                .putString("gps_tz", tz)
                .putString("gps_name", fallbackName)
                .putString("gps_method", "mwl")
                .putString("gps_asr", "std")
                .apply();
        cityIdx = -1;
        cachedSig = "";
        ensureCache(System.currentTimeMillis());
        PairLink.refreshSurfaces(this);
        haptic(30, 180);
        updateA11y();
        if (view != null) view.invalidate();

        new Thread(() -> {
            try {
                Geocoder g = new Geocoder(getApplicationContext(), Locale.getDefault());
                @SuppressWarnings("deprecation")
                List<Address> list = g.getFromLocation(lat, lng, 1);
                if (list != null && !list.isEmpty()) {
                    Address a = list.get(0);
                    String name = a.getLocality();
                    if (name == null || name.isEmpty()) name = a.getSubAdminArea();
                    if (name == null || name.isEmpty()) name = a.getAdminArea();
                    if (name == null || name.isEmpty()) name = fallbackName;
                    Atlas.Land land = atlas.land(String.valueOf(a.getCountryCode()));
                    String resolved=name;
                    ui.post(() -> {
                        if(generation!=locationRequest || cityIdx!=-1 || isDestroyed())return;
                        sp.edit()
                            .putString("gps_name", resolved)
                            .putString("gps_method", land == null ? "mwl" : land.method)
                            .putString("gps_asr", land == null ? "std" : land.asr)
                            .apply();
                        cachedSig = "";
                        ensureCache(System.currentTimeMillis());
                        PairLink.refreshSurfaces(WearActivity.this);
                        updateA11y();
                        if (view != null) view.invalidate();
                    });
                }
            } catch (Throwable ignored) { }
        }).start();
    }

    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == REQ_LOC) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) requestWatchLocation();
            else places();
        }
    }

    private String placeName() {
        if (cityIdx == -1 && sp.contains("gps_lat")) {
            boolean fixed = sp.getBoolean("gps_fixed", false), old = !fixed && System.currentTimeMillis()-sp.getLong("gps_at",0)>86400000L;
            String ar = sp.getString("gps_ar", ""), name = isAr() && !ar.isEmpty() ? ar : sp.getString("gps_name", t("My location", "موقعي"));
            return (old ? "↻ " : "") + name;
        }
        City c = CITIES[Math.max(0, Math.min(cityIdx, CITIES.length - 1))];
        return isAr() ? c.ar : c.en;
    }

    private void ensureCache(long now) {
        long min = now / 60000L;
        boolean h24 = DateFormat.is24HourFormat(this);
        String sig = cityIdx + "|" + asrOverride + "|" + h24 + "|" + isAr() + "|"
                + sp.getFloat("gps_lat", 0f) + "|" + sp.getFloat("gps_lng", 0f) + "|"
                + sp.getString("gps_method", "") + "|" + sp.getString("gps_asr", "") + "|" + sp.getInt("hijriAdj", 0);
        if (!sig.equals(cachedSig) || cachedOpts == null) {
            PrayerCalc.Opts o = new PrayerCalc.Opts();
            if (cityIdx == -1 && sp.contains("gps_lat")) {
                o.lat = sp.getFloat("gps_lat", 21.4225f);
                o.lng = sp.getFloat("gps_lng", 39.8262f);
                o.tz = sp.getString("gps_tz", TimeZone.getDefault().getID());
                o.method = sp.getString("gps_method", "mwl");
                o.asr = asrOverride.isEmpty() ? sp.getString("gps_asr", "std") : asrOverride;
            } else {
                City c = CITIES[Math.max(0, Math.min(cityIdx, CITIES.length - 1))];
                o.lat = c.lat;
                o.lng = c.lng;
                o.tz = c.tz;
                o.method = c.method;
                o.asr = asrOverride.isEmpty() ? c.asr : asrOverride;
            }
            o.hijriAdj = sp.getInt("hijriAdj", 0);
            if (sp.getBoolean("paired",false)) {
                o.highLat=sp.getString("highLat","angle");
                for(int i=0;i<6;i++)o.adj[i]=sp.getInt("adj"+i,0);
            }
            if(sp.contains("placeId")) {
                SharedPreferences.Editor face=sp.edit().putFloat("faceLat",(float)o.lat).putFloat("faceLng",(float)o.lng)
                    .putString("faceMethod",o.method).putString("faceTz",o.tz).putString("faceAsr",o.asr)
                    .putString("faceCity",placeName()).putString("faceHigh",o.highLat);
                for(int i=0;i<6;i++)face.putInt("faceAdj"+i,o.adj[i]);
                face.apply();
            }
            cachedOpts = o;
            cachedQibla = PrayerCalc.qibla(o.lat, o.lng);
            cachedDeclination = new GeomagneticField((float) o.lat, (float) o.lng, 0f, now).getDeclination();
            cachedTimeFmt = new SimpleDateFormat(h24 ? "HH:mm" : "h:mm a", Locale.US);
            cachedTimeFmt.setTimeZone(PrayerCalc.zone(o));
            cachedSig = sig;
            cachedMin = -1;
        }
        if (cachedMin != min || cachedToday == null) {
            // Solar events are constant for the civil day, including on DST transitions.
            if(cachedMin>=0 && cachedToday!=null && min>=cachedMin && min-cachedMin<1440) {
                java.util.Calendar local=java.util.Calendar.getInstance(PrayerCalc.zone(cachedOpts));
                local.setTimeInMillis(now);
                if(local.get(java.util.Calendar.DAY_OF_MONTH)==cachedToday.d) { cachedMin=min; return; }
            }
            cachedToday = PrayerCalc.dayAt(now, 0, cachedOpts);
            cachedTomorrow = PrayerCalc.dayAt(now, 1, cachedOpts);
            cachedYesterday = PrayerCalc.dayAt(now, -1, cachedOpts);
            cachedMin = min;
        }
    }

    private NextTime nextPrayer(long now) {
        ensureCache(now);
        return NextTime.of(now, cachedYesterday, cachedToday, cachedTomorrow);
    }

    /** Current active prayer + its civil day key (null between sunrise and dhuhr; yesterday's isha before fajr). */
    private String[] currentPrayerAndKey(long now) {
        ensureCache(now);
        PrayerCalc.Day d = cachedToday;
        if (cachedYesterday.maghrib > now) return new String[]{"asr", PrayerCalc.key(cachedYesterday)};
        if (cachedYesterday.isha > now) return new String[]{"maghrib", PrayerCalc.key(cachedYesterday)};
        if (now < d.fajr) return new String[]{"isha", PrayerCalc.key(cachedYesterday)};
        if (now < d.sunrise) return new String[]{"fajr", PrayerCalc.key(d)};
        if (now < d.dhuhr) return null;
        String cur = "dhuhr";
        if (now >= d.isha) cur = "isha";
        else if (now >= d.maghrib) cur = "maghrib";
        else if (now >= d.asr) cur = "asr";
        return new String[]{cur, PrayerCalc.key(d)};
    }

    private String prayedPrefKey(String dayKey, String p) { return "p_" + dayKey + "_" + p; }

    private void bumpTasbih(int delta) {
        int tgt = target();
        tasbihCount = Math.max(0, tasbihCount + delta);
        sp.edit().putInt("count", tasbihCount).apply();
        if (delta>0 && pairedPhrase()) {
            String day=PrayerCalc.key(PrayerCalc.dayAt(System.currentTimeMillis(),0,cachedOpts));
            String key="tap/"+day+"/"+sp.getString("phoneId","");
            sp.edit().putInt(key,sp.getInt(key,0)+delta).apply();
            PairLink.publish(this);
        }
        boolean milestone = delta > 0 && (tasbihCount == tgt || tasbihCount % 33 == 0);
        haptic(milestone ? 45 : 16, milestone ? 220 : 120);
        view.beat();
        if (milestone) view.bloom();
        updateA11y();
        view.invalidate();
    }

    private void nextPhrase() {
        phraseIdx = (phraseIdx + 1) % PHRASES_AR.length;
        tasbihCount = 0;
        sp.edit().putBoolean("localPhrase",true).putInt("phrase", phraseIdx).putInt("count", 0).apply();
        haptic(25, 160);
        updateA11y();
        view.invalidate();
    }

    private void switchPage(int delta) {
        page = (page + delta + PAGES) % PAGES;
        haptic(14, 90);
        syncSensors();
        scheduleMinuteTick();
        updateA11y();
        view.turn();
        view.invalidate();
    }

    private String fmtTime(long ms) {
        String s = cachedTimeFmt.format(new Date(ms));
        if (isAr()) s = digits(s.replace("AM", "ص").replace("PM", "م"));
        else s = s.toLowerCase(Locale.US);
        return s;
    }

    private void updateA11y() {
        if (view == null) return;
        if (page == PAGE_PRAYER) {
            long now = System.currentTimeMillis();
            NextTime ni = nextPrayer(now);
            long remMin = Math.max(0, (ni.at - now + 59999L) / 60000L);
            String cd = isAr()
                    ? (remMin >= 60 ? digits((remMin / 60) + " ساعة و" + (remMin % 60) + " دقيقة") : digits(remMin + " دقيقة"))
                    : (remMin >= 60 ? (remMin / 60) + " hours " + (remMin % 60) + " minutes" : remMin + " minutes");
            view.setContentDescription(t(
                    placeName() + ". Next " + pName(ni.key) + " in " + cd + " at " + fmtTime(ni.at) + ". Long press to change city.",
                    placeName() + ". الصلاة القادمة " + pName(ni.key) + " بعد " + cd + " عند " + fmtTime(ni.at) + ". اضغط مطولًا لتغيير المدينة."
            ));
        } else if (page == PAGE_TIMES) {
            ensureCache(System.currentTimeMillis());
            StringBuilder all = new StringBuilder(placeName());
            for (String k : PrayerCalc.ORDER) all.append(". ").append(pName(k)).append(' ').append(fmtTime(cachedToday.get(k)));
            view.setContentDescription(all);
        } else if (page == PAGE_TASBIH) {
            view.setContentDescription(t(
                    phraseLabel() + ", count " + tasbihCount + " of " + target() + ". Tap or turn crown to count.",
                    phraseArabic() + "، العدد " + digits(String.valueOf(tasbihCount)) + " من " + digits(String.valueOf(target())) + ". المس أو أدر التاج للعد."
            ));
        } else if (page == PAGE_MOON) {
            Month m = month(System.currentTimeMillis());
            view.setContentDescription(digits(m.day + " " + m.name(isAr()) + " " + m.year) + ". " + phase(moonNow(System.currentTimeMillis())) + ". " + whiteLine(m));
        } else {
            view.setContentDescription(t(
                    "Qibla bearing " + Math.round(cachedQibla) + " degrees from true north for " + placeName(),
                    "اتجاه القبلة " + digits(String.valueOf(Math.round(cachedQibla))) + " درجة من الشمال الحقيقي لـ " + placeName()
            ));
        }
    }

    @Override public void onSensorChanged(SensorEvent e) {
        int type = e.sensor.getType();
        if (type != Sensor.TYPE_ROTATION_VECTOR && type != Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR) return;
        float[] rm = new float[9], remapped = new float[9], ori = new float[3];
        SensorManager.getRotationMatrixFromVector(rm, e.values);
        /* Remap axes for flipped wrist / display rotation (prevents 180-degree inverted Qibla) */
        int rot = Surface.ROTATION_0;
        try {
            Display disp = getDisplay();
            if (disp != null) rot = disp.getRotation();
        } catch (Throwable ignored) { }
        int ax = SensorManager.AXIS_X, ay = SensorManager.AXIS_Y;
        if (rot == Surface.ROTATION_90) { ax = SensorManager.AXIS_Y; ay = SensorManager.AXIS_MINUS_X; }
        else if (rot == Surface.ROTATION_180) { ax = SensorManager.AXIS_MINUS_X; ay = SensorManager.AXIS_MINUS_Y; }
        else if (rot == Surface.ROTATION_270) { ax = SensorManager.AXIS_MINUS_Y; ay = SensorManager.AXIS_X; }
        if (SensorManager.remapCoordinateSystem(rm, ax, ay, remapped)) SensorManager.getOrientation(remapped, ori);
        else SensorManager.getOrientation(rm, ori);

        float magDeg = (float) ((Math.toDegrees(ori[0]) + 360.0) % 360.0);
        float trueDeg = (magDeg + cachedDeclination + 360f) % 360f;
        if (!hasHeading) {
            smoothHeading = trueDeg;
            hasHeading = true;
        } else {
            float diff = ((trueDeg - smoothHeading + 540f) % 360f) - 180f;
            smoothHeading = (smoothHeading + 0.15f * diff + 360f) % 360f;
        }
        double qDiff = Math.abs(((cachedQibla - smoothHeading + 540.0) % 360.0) - 180.0);
        boolean aligned = qDiff <= 5.0;
        if (aligned && !lastAligned) haptic(40, 210);
        lastAligned = aligned;
        if (view != null && page == PAGE_QIBLA) view.invalidate();
    }

    @Override public void onAccuracyChanged(Sensor s, int acc) {
        sensorAcc = acc;
        if (view != null && page == PAGE_QIBLA) view.invalidate();
    }

    private String pName(String k) {
        switch (k) {
            case "fajr": return t("Fajr", "الفجر");
            case "sunrise": return t("Sunrise", "الشروق");
            case "dhuhr": return t("Dhuhr", "الظهر");
            case "asr": return t("ʿAṣr", "العصر");
            case "maghrib": return t("Maghrib", "المغرب");
            default: return t("ʿIshāʾ", "العشاء");
        }
    }

    private Month month(long now) {
        ensureCache(now);
        return new Month(now, cachedOpts, cachedToday, sp.getInt("hijriAdj", 0) + (PrayerCalc.key(cachedToday).equals(sp.getString("hold", "")) ? 1 : 0));
    }

    private MoonCalc moonNow(long now) { ensureCache(now); return new MoonCalc(now, cachedOpts.lat, cachedOpts.lng); }

    private String phase(MoonCalc m) {
        if (m.lit < .015) return t("New moon", "محاق");
        if (m.lit > .985) return t("Full moon", "بدر");
        if (Math.abs(m.lit - .5) < .06) return m.turn < 180 ? t("First quarter", "التربيع الأول") : t("Last quarter", "التربيع الأخير");
        if (m.turn < 90) return t("Waxing crescent", "هلال متزايد");
        if (m.turn < 180) return t("Waxing gibbous", "أحدب متزايد");
        return m.turn < 270 ? t("Waning gibbous", "أحدب متناقص") : t("Waning crescent", "هلال متناقص");
    }

    private String whiteLine(Month m) {
        String when;
        if (m.white == 0) when = t("Today", "اليوم");
        else if (m.white == 1) when = t("Tomorrow", "غدًا");
        else {
            java.util.Calendar c = java.util.Calendar.getInstance(PrayerCalc.zone(cachedOpts));
            c.add(java.util.Calendar.DATE, m.white);
            SimpleDateFormat f = new SimpleDateFormat("d MMM", isAr() ? new Locale("ar") : Locale.US);
            f.setTimeZone(PrayerCalc.zone(cachedOpts));
            when = digits(f.format(c.getTime()));
        }
        return t("White days", "الأيام البيض") + " · " + when;
    }

    private final class WatchView extends View {
        private final Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint arcFg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint txt = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint sub = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint dotOn = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint dotOff = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint needle = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint photo = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        private final RectF oval = new RectF();
        private final Path arrowPath = new Path();
        private final Typeface face, arabic;
        private final android.animation.ValueAnimator slide = android.animation.ValueAnimator.ofFloat(1f, 0f),
                beat = android.animation.ValueAnimator.ofFloat(0f, 1f, 0f),
                bloom = android.animation.ValueAnimator.ofFloat(0f, 1f, 0f),
                marks = android.animation.ValueAnimator.ofFloat(1f, 1f, 1f, 1f, 0f);
        private final Paint hair = new Paint(Paint.ANTI_ALIAS_FLAG);
        private float downX, downY, crownAcc;
        private long downAt;
        private boolean moved, longHandled;
        private final Runnable longPressTask = () -> {
            if (!moved) {
                longHandled = true;
                if (page == PAGE_TASBIH) {
                    tasbihCount = 0;
                    sp.edit().putInt("count", 0).apply();
                    haptic(45, 200);
                    updateA11y();
                    invalidate();
                } else if (page <= PAGE_TIMES) {
                    places();
                } else if (page == PAGE_QIBLA) {
                    requestWatchLocation();
                }
            }
        };

        WatchView(Context c) {
            super(c);
            bg.setColor(0xFF000000);
            arcFg.setStyle(Paint.Style.STROKE);
            arcFg.setStrokeCap(Paint.Cap.ROUND);
            arcFg.setColor(0xFFF1D59E);
            txt.setTextAlign(Paint.Align.CENTER);
            txt.setColor(0xFFF5F0E7);
            face = getResources().getFont(R.font.quicksand_bold);
            arabic = getResources().getFont(R.font.amiri_bold);
            txt.setTypeface(face);
            sub.setTypeface(face);
            sub.setTextAlign(Paint.Align.CENTER);
            sub.setColor(0xB8F5F0E7);
            dotOn.setColor(0xFF7FE0BB);
            dotOff.setColor(0x38F5F0E7);
            needle.setStyle(Paint.Style.FILL);
            needle.setColor(0xFFF1D59E);
            slide.setDuration(320);
            slide.setInterpolator(new android.view.animation.PathInterpolator(.16f, 1f, .3f, 1f));
            slide.addUpdateListener(a -> invalidate());
            beat.setDuration(170);
            beat.addUpdateListener(a -> invalidate());
            bloom.setDuration(900);
            bloom.addUpdateListener(a -> invalidate());
            marks.setDuration(2400);
            marks.addUpdateListener(a -> invalidate());
            hair.setStyle(Paint.Style.STROKE);
            hair.setStrokeCap(Paint.Cap.ROUND);
            hair.setStrokeJoin(Paint.Join.ROUND);
        }

        void turn() { slide.start(); marks.start(); }
        void beat() { beat.start(); }
        void bloom() { bloom.start(); }
        private float at(android.animation.ValueAnimator a) { return a.isRunning() ? (Float) a.getAnimatedValue() : 0f; }

        @Override public boolean onGenericMotionEvent(MotionEvent ev) {
            if (ev.getAction() == MotionEvent.ACTION_SCROLL && ev.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) {
                float delta = -ev.getAxisValue(MotionEvent.AXIS_SCROLL)
                        * ViewConfiguration.get(getContext()).getScaledVerticalScrollFactor();
                crownAcc += delta;
                if (Math.abs(crownAcc) >= 24f) {
                    int step = crownAcc > 0 ? 1 : -1;
                    crownAcc = 0f;
                    if (page == PAGE_TASBIH) bumpTasbih(step);
                    else switchPage(step);
                }
                return true;
            }
            return super.onGenericMotionEvent(ev);
        }

        @Override public boolean onTouchEvent(MotionEvent e) {
            switch (e.getAction()) {
                case MotionEvent.ACTION_DOWN:
                    downX = e.getX(); downY = e.getY();
                    downAt = System.currentTimeMillis();
                    moved = false; longHandled = false;
                    ui.postDelayed(longPressTask, 800);
                    return true;
                case MotionEvent.ACTION_MOVE:
                    if (Math.hypot(e.getX() - downX, e.getY() - downY) > 22f) {
                        moved = true;
                        ui.removeCallbacks(longPressTask);
                    }
                    return true;
                case MotionEvent.ACTION_UP:
                    ui.removeCallbacks(longPressTask);
                    if (longHandled) return true;
                    float dy = e.getY() - downY;
                    float dx = e.getX() - downX;
                    /* Vertical swipe switches faces so Wear OS swipe-right-to-dismiss works naturally */
                    if (Math.abs(dy) > 48f && Math.abs(dy) > Math.abs(dx)) {
                        switchPage(dy < 0 ? 1 : -1);
                        return true;
                    }
                    if (!moved && System.currentTimeMillis() - downAt < 750) handleTap(e.getY());
                    return true;
                case MotionEvent.ACTION_CANCEL:
                    ui.removeCallbacks(longPressTask);
                    return true;
            }
            return super.onTouchEvent(e);
        }

        private void handleTap(float y) {
            int h = getHeight();
            if (page == PAGE_PRAYER) {
                if (y <= h * 0.32f) {
                    places();
                } else if (y >= h * 0.62f) {
                    if(sp.getBoolean("paired",false) && !sp.getBoolean("track",true))return;
                    String[] ck = currentPrayerAndKey(System.currentTimeMillis());
                    if (ck != null) {
                        String key = prayedPrefKey(ck[1], ck[0]);
                        boolean next = !sp.getBoolean(key, false);
                        sp.edit().putBoolean(key, next).putLong("stamp/"+key,System.currentTimeMillis()).apply();
                        PairLink.publish(WearActivity.this);
                        haptic(next ? 35 : 15, next ? 200 : 100);
                        invalidate();
                    }
                }
            } else if (page == PAGE_TASBIH) {
                if (y < h * 0.34f) nextPhrase();
                else bumpTasbih(1);
            }
        }

        private static final int GOLD = 0xFFF1D59E, GOLD_DEEP = 0xFFB08B48, INK = 0xFFF5F0E7, SOFT = 0xFFACA79D, MINT = 0xFF7FE0BB, TRACK = 0xFF26231E, PILL = 0xFF1D1B18;
        /** Every measure is a share of the screen, so the faces keep their proportions on each watch. */
        private float ringR, inner;

        @Override protected void onDraw(Canvas cv) {
            int w = getWidth(), h = getHeight(), s = Math.min(w, h);
            float cx = w * 0.5f, cy = h * 0.5f, stroke = s * 0.030f;
            cv.drawRect(0, 0, w, h, bg);
            arcFg.setStrokeWidth(stroke);
            ringR = s * 0.472f;
            inner = s * 0.392f;
            oval.set(cx - ringR, cy - ringR, cx + ringR, cy + ringR);

            float enter = at(slide);
            int layer = enter > 0f ? cv.saveLayerAlpha(0, 0, w, h, Math.round(255 * (1f - enter))) : cv.save();
            if (page == PAGE_PRAYER) drawPrayer(cv, cx, cy, s, enter);
            else if (page == PAGE_TIMES) drawTimes(cv, cx, cy, s, enter);
            else if (page == PAGE_TASBIH) drawTasbih(cv, cx, cy, s, enter);
            else if (page == PAGE_QIBLA) drawQibla(cv, cx, cy, s);
            else drawMoon(cv, cx, cy, s, enter);
            cv.restoreToCount(layer);

            /* Which face this is: a mark to each, following the screen's own curve, there on arriving and then away */
            float shown = at(marks);
            if (shown <= 0f) return;
            layer = cv.saveLayerAlpha(0, 0, w, h, Math.round(255 * shown));
            float r = s * 0.427f;
            for (int i = 0; i < PAGES; i++) {
                double a = Math.toRadians((i - (PAGES - 1) / 2f) * 5.2f);
                float px = cx + (isAr() ? -1 : 1) * (float) Math.cos(a) * r, py = cy + (float) Math.sin(a) * r;
                cv.drawCircle(px, py, i == page ? s * 0.0115f : s * 0.0075f, i == page ? dotOn : dotOff);
            }
            cv.restoreToCount(layer);
        }

        /** An arc in degrees clockwise from the top, its rounded ends kept inside its own length. */
        private void arc(Canvas cv, float from, float sweep, int colour) {
            float cap = (float) Math.toDegrees(arcFg.getStrokeWidth() / 2f / ringR);
            arcFg.setColor(colour);
            cv.drawArc(oval, from - 90f + cap, Math.max(0.01f, sweep - 2 * cap), false, arcFg);
        }

        private void bead(Canvas cv, float cx, float cy, float deg, float r) {
            double a = Math.toRadians(deg - 90.0);
            float x = cx + (float) Math.cos(a) * ringR, y = cy + (float) Math.sin(a) * ringR;
            cv.drawCircle(x, y, r * 1.55f, bg);
            needle.setColor(0xFFFFF6E2);
            cv.drawCircle(x, y, r, needle);
        }

        private float clock(long ms) {
            java.util.Calendar c = java.util.Calendar.getInstance(PrayerCalc.zone(cachedOpts));
            c.setTimeInMillis(ms);
            return (c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE)) / 4f;
        }

        /**
         * One centred line that always fits the round screen. It follows the text size chosen on the
         * watch, never starts below minSp, and shrinks only as far as the circle at that height needs.
         */
        private float line(Canvas cv, String text, float cx, float cy, float base, float size, float minSp, float radius, Paint p) {
            android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
            float scale = getResources().getConfiguration().fontScale, floor = minSp * dm.density;
            // Large numerals have little room to grow, so they follow the setting part of the way.
            float px = Math.max(size * (size > floor * 1.4f ? Math.min(scale, 1.12f) : scale), floor * scale);
            for (;;) {
                p.setTextSize(px);
                float far = Math.max(Math.abs(base - px * 0.78f), Math.abs(base + px * 0.22f));
                float room = far < radius ? 2f * (float) Math.sqrt(radius * radius - far * far) : 0f;
                if (p.measureText(text) <= room) break;
                if (px <= floor) {
                    text = android.text.TextUtils.ellipsize(text, new android.text.TextPaint(p), room, android.text.TextUtils.TruncateAt.END).toString();
                    break;
                }
                px = Math.max(floor, px - 1f);
            }
            cv.drawText(text, cx, cy + base, p);
            return p.measureText(text);
        }

        private void drawPin(Canvas cv, float x, float y, float r) {
            needle.setColor(0xFFF1D59E);
            arrowPath.reset();
            arrowPath.addCircle(x, y - r * 0.3f, r, Path.Direction.CW);
            arrowPath.moveTo(x - r * 0.86f, y + r * 0.2f);
            arrowPath.lineTo(x, y + r * 1.7f);
            arrowPath.lineTo(x + r * 0.86f, y + r * 0.2f);
            arrowPath.close();
            cv.drawPath(arrowPath, needle);
            cv.drawCircle(x, y - r * 0.3f, r * 0.38f, bg);
        }

        /** The hours and minutes left: large figures with small units, centred as one. */
        private void drawLeft(Canvas cv, long min, float cx, float cy, float base, int s) {
            String[] part = min >= 60
                    ? new String[]{digits(String.valueOf(min / 60)), t("h", "س"), digits(String.format(Locale.US, "%02d", min % 60)), t("m", "د")}
                    : new String[]{digits(String.valueOf(min)), t("m", "د")};
            float big = s * 0.185f, small = Math.max(s * 0.080f, 12 * getResources().getDisplayMetrics().density), gap = s * 0.012f, wide = s * 0.034f, total = 0f;
            float[] w = new float[part.length];
            for (int i = 0; i < part.length; i++) {
                txt.setTextSize(i % 2 == 0 ? big : small);
                w[i] = txt.measureText(part[i]);
                total += w[i] + (i == 0 ? 0f : i % 2 == 1 ? gap : wide);
            }
            boolean rtl = isAr();
            float x = rtl ? cx + total / 2f : cx - total / 2f;
            txt.setTextAlign(Paint.Align.LEFT);
            for (int i = 0; i < part.length; i++) {
                float step = i == 0 ? 0f : i % 2 == 1 ? gap : wide;
                txt.setTextSize(i % 2 == 0 ? big : small);
                txt.setColor(i % 2 == 0 ? INK : SOFT);
                if (rtl) { x -= step + w[i]; cv.drawText(part[i], x, cy + base, txt); }
                else { x += step; cv.drawText(part[i], x, cy + base, txt); x += w[i]; }
            }
            txt.setTextAlign(Paint.Align.CENTER);
        }

        private boolean prayed(String day, String p) { return sp.getBoolean(prayedPrefKey(day, p), false); }

        private void drawPrayer(Canvas cv, float cx, float cy, int s, float enter) {
            long now = System.currentTimeMillis();
            NextTime ni = nextPrayer(now);
            /* The day's ring: night, Fajr, the forenoon, Dhuhr, ʿAṣr, Maghrib and ʿIshāʾ, each as long as it lasts today */
            PrayerCalc.Day d = cachedToday;
            float at = clock(now);
            String today = PrayerCalc.key(d);
            String[] owner = {"fajr", null, "dhuhr", "asr", "maghrib", "isha"};
            for (int i = 0; i < 6; i++) {
                long a = d.get(PrayerCalc.ORDER[i]), b = i < 5 ? d.get(PrayerCalc.ORDER[i + 1]) : cachedTomorrow.fajr;
                boolean before = i == 5 && now < d.fajr;
                if (before) { a = cachedYesterday.isha; b = d.fajr; }
                float from = clock(a), sweep = (clock(b) - from + 360f) % 360f, gap = 1.6f;
                if (sweep < 3f * gap) continue;
                boolean open = now >= a && now < b, past = now >= b;
                boolean done = owner[i] != null && prayed(before ? PrayerCalc.key(cachedYesterday) : today, owner[i]);
                arc(cv, from + gap / 2f, sweep - gap, past ? (done ? 0xFF4C8671 : 0xFF5F4F30) : TRACK);
                if (open) {
                    float lit = ((at - from + 360f) % 360f) * (1f - enter);
                    if (lit > 3f * gap) arc(cv, from + gap / 2f, lit - gap / 2f, done ? MINT : GOLD);
                }
            }
            bead(cv, cx, cy, at, s * 0.014f);

            String[] ck = sp.getBoolean("paired",false) && !sp.getBoolean("track",true) ? null : currentPrayerAndKey(now);
            /* with no prayer to mark, the words stand in the middle of the ring */
            if (ck == null) cy += s * 0.045f;
            boolean pin = flashHint.isEmpty() && cityIdx == -1 && !sp.getBoolean("gps_fixed", false);
            String top = flashHint.isEmpty() ? placeName() : flashHint;
            sub.setColor(flashHint.isEmpty() ? SOFT : GOLD);
            float shift = pin ? s * 0.022f * (isAr() ? -1 : 1) : 0f;
            float half = line(cv, top, cx + shift, cy, -s * 0.236f, s * 0.062f, 12, pin ? inner - s * 0.03f : inner, sub) / 2f;
            if (pin) drawPin(cv, cx + shift + (half + s * 0.034f) * (isAr() ? 1 : -1), cy - s * 0.256f, s * 0.019f);

            txt.setColor(GOLD);
            line(cv, pName(ni.key), cx, cy, -s * 0.103f, s * 0.104f, 14, inner, txt);
            drawLeft(cv, Math.max(0, (ni.at - now + 59999L) / 60000L), cx, cy, s * 0.066f, s);
            sub.setColor(SOFT);
            line(cv, fmtTime(ni.at), cx, cy, s * 0.155f, s * 0.064f, 12, inner, sub);

            /* The prayer whose time it is: one tap marks it */
            if (ck == null) return;
            boolean done = prayed(ck[1], ck[0]);
            float ph = Math.max(s * 0.125f, sub.getTextSize() * 1.9f), mid = cy + s * 0.272f, r = ph * 0.20f;
            String name = pName(ck[0]);
            float tw = sub.measureText(name), pw = tw + ph * 1.35f, left = cx - pw / 2f;
            boolean rtl = isAr();
            needle.setColor(done ? 0xFF17362B : PILL);
            cv.drawRoundRect(left, mid - ph / 2f, left + pw, mid + ph / 2f, ph / 2f, ph / 2f, needle);
            float mx = rtl ? left + pw - ph * 0.52f : left + ph * 0.52f;
            hair.setStrokeWidth(s * 0.0095f);
            hair.setColor(done ? MINT : GOLD);
            if (done) {
                arrowPath.reset();
                arrowPath.moveTo(mx - r * 0.85f, mid + r * 0.05f);
                arrowPath.lineTo(mx - r * 0.2f, mid + r * 0.7f);
                arrowPath.lineTo(mx + r * 0.95f, mid - r * 0.65f);
                cv.drawPath(arrowPath, hair);
            } else cv.drawCircle(mx, mid, r, hair);
            sub.setColor(done ? MINT : INK);
            Paint.FontMetrics fm = sub.getFontMetrics();
            cv.drawText(name, rtl ? left + ph * 0.42f + tw / 2f : left + pw - ph * 0.42f - tw / 2f, mid - (fm.ascent + fm.descent) / 2f, sub);
        }

        private void drawTimes(Canvas cv, float cx, float cy, int s, float enter) {
            long now = System.currentTimeMillis();
            NextTime ni = nextPrayer(now);
            String day = PrayerCalc.key(cachedToday);
            boolean rtl = isAr(), track = !sp.getBoolean("paired",false) || sp.getBoolean("track",true);
            float row = s * 0.122f, edge = s * 0.300f, size = Math.max(s * 0.066f, 12 * getResources().getDisplayMetrics().density * Math.min(1.1f, getResources().getConfiguration().fontScale));
            for (int i = 0; i < 6; i++) {
                String k = PrayerCalc.ORDER[i];
                float mid = cy + (i - 2.5f) * row * (1f + 0.12f * enter);
                long at = cachedToday.get(k);
                boolean next = k.equals(ni.key) && at == ni.at;
                if (next) {
                    needle.setColor(PILL);
                    cv.drawRoundRect(cx - edge - s * 0.035f, mid - row * 0.47f, cx + edge + s * 0.035f, mid + row * 0.47f, row * 0.47f, row * 0.47f, needle);
                }
                sub.setTextSize(size);
                sub.setColor(next ? GOLD : at <= now ? 0xFF8A867D : INK);
                Paint.FontMetrics fm = sub.getFontMetrics();
                float base = mid - (fm.ascent + fm.descent) / 2f;
                String time = digits(cachedTimeFmt.format(new Date(at)).replaceAll("[^0-9:]", ""));
                sub.setTextAlign(rtl ? Paint.Align.RIGHT : Paint.Align.LEFT);
                cv.drawText(pName(k), rtl ? cx + edge : cx - edge, base, sub);
                sub.setTextAlign(rtl ? Paint.Align.LEFT : Paint.Align.RIGHT);
                cv.drawText(time, rtl ? cx - edge : cx + edge, base, sub);
                if (track && prayed(day, k)) {
                    float x = edge - s * 0.205f;
                    cv.drawCircle(rtl ? cx - x : cx + x, mid, s * 0.012f, dotOn);
                }
            }
            sub.setTextAlign(Paint.Align.CENTER);
        }

        private void drawTasbih(Canvas cv, float cx, float cy, int s, float enter) {
            int tgt = target(), mod = tasbihCount % tgt;
            int lit = Math.round((tasbihCount > 0 && mod == 0 ? tgt : mod) * (1f - enter));
            float glow = at(bloom);
            int on = glow > 0f ? mix(GOLD, MINT, glow) : GOLD;
            if (tgt <= 100) {
                /* a bead to each count */
                float step = 360f / tgt, gap = Math.min(step * 0.34f, 3.4f);
                arcFg.setStrokeCap(tgt > 50 ? Paint.Cap.BUTT : Paint.Cap.ROUND);
                for (int i = 0; i < tgt; i++) {
                    int c = i >= lit ? TRACK : glow > 0f ? on : i == lit - 1 ? 0xFFFFF6E2 : mix(GOLD_DEEP, GOLD, (i + 1f) / lit);
                    if (tgt > 50) { arcFg.setColor(c); cv.drawArc(oval, i * step + gap / 2f - 90f, step - gap, false, arcFg); }
                    else arc(cv, i * step + gap / 2f, step - gap, c);
                }
                arcFg.setStrokeCap(Paint.Cap.ROUND);
            } else {
                arc(cv, 0f, 360f, TRACK);
                if (lit > 0) arc(cv, 0f, Math.max(4f, 360f * lit / tgt), on);
            }

            txt.setTypeface(arabic);
            txt.setColor(GOLD);
            line(cv, phraseArabic(), cx, cy, -s * 0.180f, s * 0.112f, 14, inner, txt);
            txt.setTypeface(face);
            txt.setColor(glow > 0f ? mix(INK, MINT, glow) : INK);
            float grow = 1f + 0.06f * at(beat);
            cv.save();
            cv.scale(grow, grow, cx, cy);
            line(cv, digits(String.valueOf(tasbihCount)), cx, cy, s * 0.095f, s * 0.265f, 14, inner, txt);
            cv.restore();
            sub.setColor(SOFT);
            String pl = phraseLabel();
            String label = isAr() ? t("", "من ") + digits(String.valueOf(tgt)) : pl.isEmpty() ? "of " + tgt : pl + " · " + tgt;
            line(cv, label, cx, cy, s * 0.192f, s * 0.062f, 12, inner, sub);
            if (tasbihCount > 0) {
                sub.setColor(0xFF7D7970);
                line(cv, t("Hold to reset", "مطولًا للتصفير"), cx, cy, s * 0.290f, s * 0.054f, 10, inner, sub);
            }
        }

        private void drawQibla(Canvas cv, float cx, float cy, int s) {
            float turn = (float) (((cachedQibla - smoothHeading + 540.0) % 360.0) - 180.0);
            float rel = hasHeading ? turn : (float) cachedQibla;
            boolean aligned = hasHeading && Math.abs(turn) <= 5f;

            /* The rose turns with the wrist; the arrow keeps to the qibla */
            float spin = hasHeading ? -smoothHeading : 0f, out = s * 0.487f;
            cv.save();
            cv.rotate(spin, cx, cy);
            hair.setStrokeCap(Paint.Cap.ROUND);
            for (int i = 0; i < 72; i++) {
                boolean major = i % 6 == 0;
                hair.setStrokeWidth(s * (major ? 0.0085f : 0.0050f));
                hair.setColor(aligned ? (major ? MINT : 0xFF3D6E5C) : major ? 0xFFBFA873 : 0xFF4A453B);
                cv.drawLine(cx, cy - out, cx, cy - out + s * (major ? 0.036f : 0.022f), hair);
                cv.rotate(5f, cx, cy);
            }
            String[] rose = {t("N", "ش"), t("E", "ق"), t("S", "ج"), t("W", "غ")};
            for (int i = 0; i < 4; i++) {
                float apart = Math.abs((((float) cachedQibla - i * 90f + 540f) % 360f) - 180f);
                if (apart > 17f) {
                    sub.setTextSize(Math.max(s * 0.058f, 10 * getResources().getDisplayMetrics().density));
                    sub.setColor(i == 0 ? 0xFFF08A78 : 0xFF7D7970);
                    cv.drawText(rose[i], cx, cy - s * 0.366f, sub);
                }
                cv.rotate(90f, cx, cy);
            }
            cv.restore();

            cv.save();
            cv.rotate(rel, cx, cy);
            needle.setColor(aligned ? MINT : GOLD);
            // The arrow keeps to its own band, so it never crosses the words whichever way it points.
            arrowPath.reset();
            arrowPath.moveTo(cx, cy - s * 0.432f);
            arrowPath.lineTo(cx - s * 0.058f, cy - s * 0.304f);
            arrowPath.lineTo(cx, cy - s * 0.334f);
            arrowPath.lineTo(cx + s * 0.058f, cy - s * 0.304f);
            arrowPath.close();
            cv.drawPath(arrowPath, needle);
            cv.restore();

            float in = s * 0.292f;
            txt.setColor(aligned ? MINT : GOLD);
            line(cv, t("Qibla", "القبلة"), cx, cy, -s * 0.092f, s * 0.082f, 12, in, txt);
            txt.setColor(INK);
            line(cv, digits(Math.round(cachedQibla) + "°"), cx + s * 0.012f, cy, s * 0.062f, s * 0.160f, 14, in, txt);
            sub.setColor(aligned ? MINT : SOFT);
            String note;
            if (rotSensor == null) note = t("No compass", "لا توجد بوصلة");
            else if (!hasHeading) note = t("Calibrating", "معايرة البوصلة");
            else if (sensorAcc <= SensorManager.SENSOR_STATUS_ACCURACY_LOW) note = t("Move wrist in ∞", "حرّك المعصم بشكل ∞");
            else if (aligned) note = t("Facing Qibla", "باتجاه القبلة");
            else note = turn > 0 ? t("Turn right", "استدر يمينًا") : t("Turn left", "استدر يسارًا");
            line(cv, note, cx, cy, s * 0.160f, s * 0.060f, 12, in, sub);
        }

        private android.graphics.Bitmap moonArt;
        private void drawMoon(Canvas cv, float cx, float cy, int s, float enter) {
            long now = System.currentTimeMillis();
            Month m = month(now);
            MoonCalc moon = moonNow(now);
            /* the month: a bead to each day, today's the brightest, the white days pale as the moon */
            float step = 360f / m.length, gap = step * 0.34f, lit = m.day * (1f - enter);
            for (int i = 1; i <= m.length; i++) {
                boolean white = Month.white(m.month, i);
                int c = i == m.day ? 0xFFFFF6E2 : i <= lit ? (white ? 0xFFC9D2DE : mix(GOLD_DEEP, GOLD, i / (float) m.day)) : white ? 0xFF4F5763 : TRACK;
                arc(cv, (i - 1) * step + gap / 2f, step - gap, c);
            }

            float r = s * 0.168f, my = cy - s * 0.156f;
            if (moonArt == null) moonArt = android.graphics.BitmapFactory.decodeResource(getResources(), R.drawable.moon);
            needle.setColor(0xFF1B2029);
            cv.drawCircle(cx, my, r, needle);
            cv.save();
            cv.translate(cx, my);
            cv.rotate((float) moon.shade);
            arrowPath.reset();
            oval.set(-r, -r, r, r);
            arrowPath.arcTo(oval, -90, 180, true);
            for (int i = 0; i <= 60; i++) {
                double a = Math.PI * i / 60;
                arrowPath.lineTo((float) (r * (1 - 2 * moon.lit) * Math.sin(a)), (float) (r * Math.cos(a)));
            }
            arrowPath.close();
            cv.clipPath(arrowPath);
            cv.rotate((float) (moon.north - moon.shade));
            cv.drawBitmap(moonArt, null, oval, photo);
            cv.restore();

            txt.setColor(GOLD);
            line(cv, digits(String.valueOf(m.day)) + " " + m.name(isAr()), cx, cy, s * 0.122f, s * 0.090f, 12, inner, txt);
            sub.setColor(0xFFC9D2DE);
            line(cv, whiteLine(m), cx, cy, s * 0.205f, s * 0.058f, 10, inner, sub);
            sub.setColor(SOFT);
            line(cv, phase(moon), cx, cy, s * 0.284f, s * 0.058f, 10, inner, sub);
        }

        private int mix(int a, int b, float k) {
            int out = 0;
            for (int sh = 0; sh < 32; sh += 8) {
                int x = a >>> sh & 255, y = b >>> sh & 255;
                out |= Math.round(x + (y - x) * k) << sh;
            }
            return out;
        }
    }
}
