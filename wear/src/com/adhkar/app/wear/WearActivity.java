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

import com.adhkar.app.PrayerCalc;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Adhkār for Wear OS — OLED wrist companion (standalone APK and Play Store Wear OS AAB).
 * Faces (vertical swipe or rotary crown):
 *   0 — Next Prayer countdown arc, 5 prayer dots (tap lower zone to mark active prayer),
 *       tap top city to toggle Standard / Ḥanafī ʿAṣr, long-press to switch GPS / 24 global cities.
 *   1 — Rotary-crown / tap Tasbīḥ bead arc with milestone haptics & phrase switcher.
 *   2 — Display-rotation-remapped, true-north declination-corrected Qibla compass with
 *       non-gyro geomagnetic fallback, low-accuracy calibration cue & alignment glow.
 */
public final class WearActivity extends Activity implements SensorEventListener {
    private static final int PAGE_PRAYER = 0, PAGE_TASBIH = 1, PAGE_QIBLA = 2;
    private static final int REQ_LOC = 41;
    private static final String[] PHRASES_AR = {
            "سُبْحَانَ اللَّهِ", "الْحَمْدُ لِلَّهِ", "اللَّهُ أَكْبَرُ", "لَا إِلَٰهَ إِلَّا اللَّهُ", "أَسْتَغْفِرُ اللَّهَ"
    };
    private static final String[] PHRASES_TR = {
            "Subḥānallāh", "Alḥamdulillāh", "Allāhu akbar", "Lā ilāha illallāh", "Astaghfirullāh"
    };
    private static final int[] PHRASES_TGT = {33, 33, 34, 100, 100};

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
        flash(t("No fix · choose a city", "اختر مدينة"));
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

    private android.app.AlertDialog picker;
    @Override protected void onDestroy(){
        if(picker!=null)picker.dismiss();
        super.onDestroy();
    }
    private void places() {
        if(isFinishing() || isDestroyed() || (picker!=null && picker.isShowing()))return;
        boolean phone=sp.contains("phoneSnapshot");
        java.util.ArrayList<String> labels = new java.util.ArrayList<>();
        java.util.ArrayList<Runnable> actions = new java.util.ArrayList<>();
        if(phone) {
            labels.add(t("Follow phone", "اتبع الهاتف"));
            actions.add(() -> {
                sp.edit().putBoolean("paired",true).putLong("pairStart",System.currentTimeMillis()).putBoolean("applied",false).putBoolean("localPhrase",false).remove("asr").apply();
                PairLink.publish(WearActivity.this);
                PairLink.refreshSurfaces(WearActivity.this);
                recreate();
            });
        }
        labels.add(t("Use location", "موقعي"));
        actions.add(this::requestWatchLocation);
        labels.add(t("Regional ʿAṣr", "العصر المحلي"));
        actions.add(() -> {
            asrOverride="";
            sp.edit().remove("asr").apply();
            cachedSig="";
            ensureCache(System.currentTimeMillis());
            PairLink.refreshSurfaces(WearActivity.this);
            view.invalidate();
            if(!sp.contains("placeId")) ui.post(this::places);
        });
        int[] recents = WearMigration.parseRecentIndices(sp.getString("recentCities", ""), allCityKeys());
        java.util.HashSet<Integer> seen = new java.util.HashSet<>();
        for (int idx : recents) {
            seen.add(idx);
            final int pick = idx;
            labels.add("★ " + (isAr() ? CITIES[idx].ar : CITIES[idx].en));
            actions.add(() -> selectCity(pick));
        }
        for (int i = 0; i < CITIES.length; i++) {
            if (seen.contains(i)) continue;
            final int pick = i;
            labels.add(isAr() ? CITIES[i].ar : CITIES[i].en);
            actions.add(() -> selectCity(pick));
        }
        android.app.AlertDialog dialog = new android.app.AlertDialog.Builder(this)
            .setTitle(t("Choose location","اختر الموقع"))
            .setItems(labels.toArray(new String[0]), (d, i) -> {
                if (i >= 0 && i < actions.size()) actions.get(i).run();
            }).create();
        dialog.setOnCancelListener(d->{ if(!sp.contains("placeId")) finish(); });
        picker=dialog;
        dialog.show();
        dialog.getListView().setSelection(0);
        dialog.getListView().requestFocus();
    }

    private final Runnable minuteTick = new Runnable() {
        @Override public void run() {
            if (view != null && page == PAGE_PRAYER) {
                view.invalidate();
                updateA11y();
                scheduleMinuteTick();
            }
        }
    };

    private void scheduleMinuteTick() {
        ui.removeCallbacks(minuteTick);
        if (page != PAGE_PRAYER) return;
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
        ensureCache(System.currentTimeMillis());
        view = new WatchView(this);
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);
        setContentView(view);
        view.requestFocus();
        updateA11y();
    }

    private final SharedPreferences.OnSharedPreferenceChangeListener listener=(prefs,key)->{
        if("phoneRevision".equals(key) && !isFinishing()) recreate();
    };
    @Override protected void onResume() {
        sp.registerOnSharedPreferenceChangeListener(listener);
        super.onResume();
        if(sp.getBoolean("paired",false)){cityIdx=-1;cachedSig="";tasbihCount=sp.getInt("count",0);}
        if((!sp.contains("placeId") && pendingLoc==null) || (cityIdx==-1 && !sp.getBoolean("paired",false) &&
            !TimeZone.getDefault().getID().equals(sp.getString("gps_tz","")))) places();
        syncSensors();
        scheduleMinuteTick();
        if (view != null) view.invalidate();
    }

    @Override protected void onPause() {
        super.onPause();
        sp.unregisterOnSharedPreferenceChangeListener(listener);
        ui.removeCallbacks(minuteTick);
        ui.removeCallbacks(clearHint);
        ui.removeCallbacks(view.longPressTask);
        flashHint="";
        if (sm != null) sm.unregisterListener(this);
        stopLoc();
    }

    private void syncSensors() {
        if (sm == null) return;
        sm.unregisterListener(this);
        if (page == PAGE_QIBLA && rotSensor != null) {
            sm.registerListener(this, rotSensor, SensorManager.SENSOR_DELAY_UI);
        }
    }

    private void haptic(int ms, int amp) {
        if (vib == null) return;
        try { vib.vibrate(VibrationEffect.createOneShot(ms, amp)); } catch (Throwable ignored) { }
    }

    private static String methodForCountry(String cc) {
        if (cc == null) return "mwl";
        switch (cc.toUpperCase(Locale.US)) {
            case "SA": case "YE": case "BH": case "OM": return "makkah";
            case "AE": return "dubai";
            case "QA": return "qatar";
            case "KW": return "kuwait";
            case "EG": case "LY": case "SD": case "LB": case "SY": case "IQ": case "PS": return "egypt";
            case "TR": return "turkey";
            case "US": case "CA": return "isna";
            case "PK": case "IN": case "BD": case "AF": return "karachi";
            case "MY": case "BN": return "jakim";
            case "SG": return "singapore";
            case "ID": return "kemenag";
            case "FR": return "france";
            case "MA": return "morocco";
            case "DZ": return "algeria";
            case "TN": return "tunisia";
            case "JO": return "jordan";
            case "RU": return "russia";
            default: return "mwl";
        }
    }

    private static String asrForCountry(String cc) {
        if (cc == null) return "std";
        switch (cc.toUpperCase(Locale.US)) {
            case "PK": case "IN": case "BD": case "AF":
            case "AZ": case "UZ": case "TJ": case "KZ": case "KG": case "TM":
                return "hanafi";
            default:
                return "std"; /* Türkiye Diyanet uses 1x standard ʿAṣr */
        }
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
            flash(t("Location unavailable", "الموقع غير متاح"));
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
            flash(t("Location unavailable", "الموقع غير متاح"));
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
                .putString("placeId","gps").remove("city").putBoolean("paired",false).putLong("gps_at",l.getTime())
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
                    String cc = a.getCountryCode();
                    String resolved=name;
                    ui.post(() -> {
                        if(generation!=locationRequest || cityIdx!=-1 || isDestroyed())return;
                        sp.edit()
                            .putString("gps_name", resolved)
                            .putString("gps_method", methodForCountry(cc))
                            .putString("gps_asr", asrForCountry(cc))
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
        if (cityIdx == -1 && sp.contains("gps_lat")) return (System.currentTimeMillis()-sp.getLong("gps_at",0)>86400000L ? "↻ " : "")+sp.getString("gps_name", t("My location", "موقعي"));
        City c = CITIES[Math.max(0, Math.min(cityIdx, CITIES.length - 1))];
        return isAr() ? c.ar : c.en;
    }

    private void ensureCache(long now) {
        long min = now / 60000L;
        boolean h24 = DateFormat.is24HourFormat(this);
        String sig = cityIdx + "|" + asrOverride + "|" + h24 + "|" + isAr() + "|"
                + sp.getFloat("gps_lat", 0f) + "|" + sp.getFloat("gps_lng", 0f) + "|"
                + sp.getString("gps_method", "") + "|" + sp.getString("gps_asr", "");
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

    /** Next prayer name, timestamp, and preceding prayer boundary (handles post-midnight high-latitude Isha). */
    private static final class NextInfo { String key; long at, prevAt; }
    private NextInfo nextPrayer(long now) {
        ensureCache(now);
        NextInfo out = new NextInfo();
        PrayerCalc.Day d = cachedToday, tm = cachedTomorrow, yd = cachedYesterday;
        if (yd.isha > now) {
            out.key = "isha"; out.at = yd.isha; out.prevAt = yd.maghrib;
            return out;
        }
        out.key = "fajr"; out.at = tm.fajr; out.prevAt = yd.isha;
        for (String k : PrayerCalc.ORDER) {
            long pt = d.get(k);
            if (pt > now && out.at == tm.fajr) { out.key = k; out.at = pt; }
            if (pt <= now) out.prevAt = pt;
        }
        return out;
    }

    /** Current active prayer + its civil day key (null between sunrise and dhuhr; yesterday's isha before fajr). */
    private String[] currentPrayerAndKey(long now) {
        ensureCache(now);
        PrayerCalc.Day d = cachedToday;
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
        page = (page + delta + 3) % 3;
        haptic(14, 90);
        syncSensors();
        scheduleMinuteTick();
        updateA11y();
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
            NextInfo ni = nextPrayer(now);
            long remMin = Math.max(0, (ni.at - now + 59999L) / 60000L);
            String cd = isAr()
                    ? (remMin >= 60 ? digits((remMin / 60) + " ساعة و" + (remMin % 60) + " دقيقة") : digits(remMin + " دقيقة"))
                    : (remMin >= 60 ? (remMin / 60) + " hours " + (remMin % 60) + " minutes" : remMin + " minutes");
            view.setContentDescription(t(
                    placeName() + ". Next " + pName(ni.key) + " in " + cd + " at " + fmtTime(ni.at) + ". Long press to change city.",
                    placeName() + ". الصلاة القادمة " + pName(ni.key) + " بعد " + cd + " عند " + fmtTime(ni.at) + ". اضغط مطولًا لتغيير المدينة."
            ));
        } else if (page == PAGE_TASBIH) {
            view.setContentDescription(t(
                    phraseLabel() + ", count " + tasbihCount + " of " + target() + ". Tap or turn crown to count.",
                    phraseArabic() + "، العدد " + digits(String.valueOf(tasbihCount)) + " من " + digits(String.valueOf(target())) + ". المس أو أدر التاج للعد."
            ));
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

    private final class WatchView extends View {
        private final Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint arcBg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint arcFg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint txt = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint sub = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint dotOn = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint dotOff = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint needle = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF oval = new RectF();
        private final Path arrowPath = new Path();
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
                } else if (page == PAGE_PRAYER) {
                    places();
                } else if (page == PAGE_QIBLA) {
                    requestWatchLocation();
                }
            }
        };

        WatchView(Context c) {
            super(c);
            bg.setColor(0xFF000000);
            arcBg.setStyle(Paint.Style.STROKE);
            arcBg.setStrokeCap(Paint.Cap.ROUND);
            arcBg.setColor(0x28F1D59E);
            arcFg.setStyle(Paint.Style.STROKE);
            arcFg.setStrokeCap(Paint.Cap.ROUND);
            arcFg.setColor(0xFFF1D59E);
            txt.setTextAlign(Paint.Align.CENTER);
            txt.setColor(0xFFF5F0E7);
            txt.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            sub.setTextAlign(Paint.Align.CENTER);
            sub.setColor(0xB8F5F0E7);
            dotOn.setColor(0xFF7FE0BB);
            dotOff.setColor(0x38F5F0E7);
            needle.setStyle(Paint.Style.FILL);
            needle.setColor(0xFFF1D59E);
        }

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
                if (y <= h * 0.28f) {
                    /* Tap city header to toggle Standard (1x) vs Ḥanafī (2x) ʿAṣr */
                    String curAsr = cachedOpts != null ? cachedOpts.asr : "std";
                    asrOverride = "hanafi".equals(curAsr) ? "std" : "hanafi";
                    sp.edit().putString("asr", asrOverride).apply();
                    cachedSig = "";
                    ensureCache(System.currentTimeMillis());
                    haptic(20, 140);
                    flash("hanafi".equals(asrOverride) ? t("Ḥanafī ʿAṣr", "العصر الحنفي") : t("Standard ʿAṣr", "العصر (الجمهور)"));
                    ensureCache(System.currentTimeMillis());
                    PairLink.refreshSurfaces(WearActivity.this);
                    updateA11y();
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
                if (y < h * 0.28f) nextPhrase();
                else bumpTasbih(1);
            }
        }

        @Override protected void onDraw(Canvas cv) {
            int w = getWidth(), h = getHeight(), s = Math.min(w, h);
            float cx = w * 0.5f, cy = h * 0.5f;
            cv.drawRect(0, 0, w, h, bg);
            float stroke = Math.max(6f, s * 0.042f);
            arcBg.setStrokeWidth(stroke);
            arcFg.setStrokeWidth(stroke);
            float pad = stroke * 1.4f;
            oval.set(cx - s * 0.5f + pad, cy - s * 0.5f + pad, cx + s * 0.5f - pad, cy + s * 0.5f - pad);

            if (page == PAGE_PRAYER) drawPrayer(cv, cx, cy, s);
            else if (page == PAGE_TASBIH) drawTasbih(cv, cx, cy, s);
            else drawQibla(cv, cx, cy, s);

            /* Vertical 3-dot page indicator (trailing edge for LTR/RTL) */
            float edgeX = isAr() ? s * 0.05f : (w - s * 0.05f);
            for (int i = 0; i < 3; i++) {
                float py = cy + (i - 1) * (s * 0.046f);
                cv.drawCircle(edgeX, py, i == page ? s * 0.014f : s * 0.009f, i == page ? dotOn : dotOff);
            }
        }

        private void drawBezelTicks(Canvas cv, float cx, float cy, int s, int count, int majorEvery) {
            float stw = arcBg.getStrokeWidth(), rIn = s * 0.5f - stw * 2.25f, rOut = s * 0.5f - stw * 1.85f;
            for (int ti = 0; ti < count; ti++) {
                double rad = Math.toRadians((ti * 360.0 / count) - 90.0);
                float cos = (float) Math.cos(rad), sin = (float) Math.sin(rad);
                boolean major = majorEvery > 0 && (ti % majorEvery == 0);
                sub.setStrokeWidth(major ? 2.2f : 1.2f);
                sub.setColor(major ? 0x4CF1D59E : 0x24F5F0E7);
                cv.drawLine(cx + cos * rIn, cy + sin * rIn, cx + cos * rOut, cy + sin * rOut, sub);
            }
        }

        private void drawPrayer(Canvas cv, float cx, float cy, int s) {
            long now = System.currentTimeMillis();
            NextInfo ni = nextPrayer(now);
            float frac = Math.max(0f, Math.min(1f, (float) (now - ni.prevAt) / Math.max(1f, (float) (ni.at - ni.prevAt))));
            arcFg.setColor(0xFFF1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            drawBezelTicks(cv, cx, cy, s, 8, 2);
            cv.drawArc(oval, -90f, 360f * frac, false, arcFg);

            sub.setTextSize(s * 0.060f);
            sub.setColor(flashHint.isEmpty() ? 0x99F5F0E7 : 0xFFF1D59E);
            String top = flashHint.isEmpty() ? (cityIdx == -1 ? "◎ " : "") + placeName() : flashHint;
            cv.drawText(top, cx, cy - s * 0.24f, sub);

            txt.setTextSize(s * 0.115f);
            txt.setColor(0xFFF1D59E);
            cv.drawText(pName(ni.key), cx, cy - s * 0.07f, txt);

            long remMin = Math.max(0, (ni.at - now + 59999L) / 60000L);
            String cd = isAr()
                    ? (remMin >= 60 ? digits((remMin / 60) + "س " + String.format(Locale.US, "%02d", remMin % 60) + "د") : digits(remMin + "د"))
                    : (remMin >= 60 ? String.format(Locale.US, "%dh %02dm", remMin / 60, remMin % 60) : (remMin + "m"));
            txt.setTextSize(s * 0.145f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(cd, cx, cy + s * 0.085f, txt);

            sub.setTextSize(s * 0.062f);
            sub.setColor(0xB8F5F0E7);
            cv.drawText(fmtTime(ni.at), cx, cy + s * 0.175f, sub);

            String[] ck = sp.getBoolean("paired",false) && !sp.getBoolean("track",true) ? null : currentPrayerAndKey(now);
            if (ck != null) {
                boolean done = sp.getBoolean(prayedPrefKey(ck[1], ck[0]), false);
                sub.setTextSize(s * 0.052f);
                sub.setColor(done ? 0xFF7FE0BB : 0x99F1D59E);
                cv.drawText((done ? "✓ " : t("Tap · ", "اضغط · ")) + pName(ck[0]), cx, cy + s * 0.265f, sub);
            }

            /* Before Fajr (or post-midnight Isha), show yesterday's 5 prayer dots so toggling Isha visibly lights dot 5 */
            String dk = (cachedYesterday.isha > now || now < cachedToday.fajr)
                    ? PrayerCalc.key(cachedYesterday)
                    : PrayerCalc.key(cachedToday);
            float r = s * 0.022f, gap = s * 0.075f;
            boolean rtl = isAr();
            for (int i = 0; i < PrayerCalc.PRAYERS.length; i++) {
                boolean ok = sp.getBoolean(prayedPrefKey(dk, PrayerCalc.PRAYERS[i]), false);
                int pos = rtl ? (2 - i) : (i - 2);
                cv.drawCircle(cx + pos * gap, cy + s * 0.34f, r, ok ? dotOn : dotOff);
            }
        }

        private void drawTasbih(Canvas cv, float cx, float cy, int s) {
            int tgt = target();
            int mod = tasbihCount % tgt;
            float frac = (tasbihCount > 0 && mod == 0) ? 1f : (float) mod / tgt;
            arcFg.setColor(0xFFF1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            drawBezelTicks(cv, cx, cy, s, tgt == 100 ? 10 : 11, tgt == 100 ? 5 : 11);
            cv.drawArc(oval, -90f, 360f * frac, false, arcFg);

            String ar = phraseArabic();
            float arSize = s * 0.095f;
            txt.setTextSize(arSize);
            float maxW = s * 0.72f;
            float measured = txt.measureText(ar);
            if (measured > maxW && measured > 0) txt.setTextSize(arSize * (maxW / measured));
            txt.setColor(0xFFF1D59E);
            cv.drawText(ar, cx, cy - s * 0.16f, txt);

            txt.setTextSize(s * 0.24f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(digits(String.valueOf(tasbihCount)), cx, cy + s * 0.08f, txt);

            sub.setTextSize(s * 0.062f);
            sub.setColor(0xB8F5F0E7);
            String label = isAr()
                    ? digits(String.valueOf(tgt)) + " · " + t("Tap top to switch", "المس الأعلى للتبديل")
                    : phraseLabel() + " · " + tgt;
            cv.drawText(label, cx, cy + s * 0.21f, sub);

            sub.setTextSize(s * 0.050f);
            sub.setColor(0x70F5F0E7);
            cv.drawText(t("Tap / crown · hold reset", "المس أو التاج · مطولًا للتصفير"), cx, cy + s * 0.31f, sub);
        }

        private void drawQibla(Canvas cv, float cx, float cy, int s) {
            float rel = hasHeading ? (float) (cachedQibla - smoothHeading) : (float) cachedQibla;
            double diff = Math.abs(((cachedQibla - smoothHeading + 540.0) % 360.0) - 180.0);
            boolean aligned = hasHeading && diff <= 5.0;

            arcFg.setColor(aligned ? 0xFF7FE0BB : 0x55F1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            if (aligned) cv.drawArc(oval, -90f, 360f, false, arcFg);

            double qFromN = Math.abs(((cachedQibla + 180.0) % 360.0) - 180.0);
            if (hasHeading && qFromN > 22.0) {
                cv.save();
                cv.rotate(-smoothHeading, cx, cy);
                sub.setTextSize(s * 0.055f);
                sub.setColor(0x88E98A8A);
                cv.drawText(t("N", "ش"), cx, cy - s * 0.36f, sub);
                cv.restore();
            }

            cv.save();
            cv.rotate(rel, cx, cy);
            needle.setColor(aligned ? 0xFF7FE0BB : 0xFFF1D59E);
            arrowPath.reset();
            arrowPath.moveTo(cx, cy - s * 0.37f);
            arrowPath.lineTo(cx - s * 0.065f, cy - s * 0.20f);
            arrowPath.lineTo(cx + s * 0.065f, cy - s * 0.20f);
            arrowPath.close();
            cv.drawPath(arrowPath, needle);
            cv.restore();

            txt.setTextSize(s * 0.102f);
            txt.setColor(aligned ? 0xFF7FE0BB : 0xFFF1D59E);
            cv.drawText(aligned ? t("Facing Qibla", "باتجاه القبلة") : t("Qibla", "القبلة"), cx, cy - s * 0.02f, txt);

            txt.setTextSize(s * 0.115f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(digits(Math.round(cachedQibla) + "°"), cx, cy + s * 0.12f, txt);

            sub.setTextSize(s * 0.056f);
            sub.setColor(0x99F5F0E7);
            String note;
            if (rotSensor == null) note = t("No compass sensor", "لا توجد بوصلة");
            else if (!hasHeading) note = t("Calibrating compass", "معايرة البوصلة");
            else if (sensorAcc <= SensorManager.SENSOR_STATUS_ACCURACY_LOW) note = t("Move wrist in ∞", "حرّك المعصم بشكل ∞");
            else note = placeName();
            cv.drawText(note, cx, cy + s * 0.25f, sub);
        }
    }
}
