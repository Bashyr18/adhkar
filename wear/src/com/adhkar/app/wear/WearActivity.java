package com.adhkar.app.wear;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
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
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;

import com.adhkar.app.PrayerCalc;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Adhkār for Wear OS (distinct package com.adhkar.app.wear, standalone OLED companion).
 * Uniquely built for circular and square wrist screens:
 *   0 — Next Prayer countdown arc, 5 prayer dots (tap dots to mark current prayer), long-press city picker
 *   1 — Rotary-crown / tap Tasbīḥ bead arc with subtle milestone haptics
 *   2 — True-north declination-corrected Wrist Qibla compass with low-pass filter & alignment glow
 * Vertical swipe up/down or rotary crown switches faces so Wear OS swipe-right-to-dismiss works naturally.
 */
public final class WearActivity extends Activity implements SensorEventListener {
    private static final int PAGE_PRAYER = 0, PAGE_TASBIH = 1, PAGE_QIBLA = 2;
    private static final String[] PHRASES_AR = {
            "سُبْحَانَ اللَّهِ", "الْحَمْدُ لِلَّهِ", "اللَّهُ أَكْبَرُ", "لَا إِلَٰهَ إِلَّا اللَّهُ", "أَسْتَغْفِرُ اللَّهَ"
    };
    private static final String[] PHRASES_TR = {
            "Subḥānallāh", "Alḥamdulillāh", "Allāhu akbar", "Lā ilāha illallāh", "Astaghfirullāh"
    };
    private static final int[] PHRASES_TGT = {33, 33, 34, 100, 100};

    private static final String[] CITY_NAMES = {"Makkah", "Madīnah", "London", "Lagos", "Cairo", "Istanbul", "New York", "Kuala Lumpur"};
    private static final double[] CITY_LAT = {21.4225, 24.4672, 51.5074, 6.5244, 30.0444, 41.0082, 40.7128, 3.1390};
    private static final double[] CITY_LNG = {39.8262, 39.6111, -0.1278, 3.3792, 31.2357, 28.9784, -74.0060, 101.6869};
    private static final String[] CITY_TZ = {"Asia/Riyadh", "Asia/Riyadh", "Europe/London", "Africa/Lagos", "Africa/Cairo", "Europe/Istanbul", "America/New_York", "Asia/Kuala_Lumpur"};
    private static final String[] CITY_METHOD = {"makkah", "makkah", "mwl", "mwl", "egypt", "turkey", "isna", "jakim"};

    private SharedPreferences sp;
    private Vibrator vib;
    private SensorManager sm;
    private Sensor rotSensor;
    private WatchView view;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private int page = PAGE_PRAYER;
    private int cityIdx = 0;
    private int phraseIdx = 0;
    private int tasbihCount = 0;
    private float smoothHeading = 0f;
    private boolean hasHeading = false;
    private boolean lastAligned = false;

    /* Per-minute / per-city cached calculation state to avoid per-frame allocations & OLED battery drain */
    private long cachedMin = -1;
    private int cachedCity = -1;
    private PrayerCalc.Opts cachedOpts;
    private PrayerCalc.Day cachedToday, cachedTomorrow, cachedYesterday;
    private double cachedQibla = 0;
    private float cachedDeclination = 0f;
    private SimpleDateFormat cachedTimeFmt;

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

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        sp = getSharedPreferences("adhkar_wear", MODE_PRIVATE);
        vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sm != null) rotSensor = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        cityIdx = sp.getInt("city", 0) % CITY_NAMES.length;
        phraseIdx = sp.getInt("phrase", 0) % PHRASES_AR.length;
        tasbihCount = sp.getInt("count", 0);
        ensureCache(System.currentTimeMillis());
        view = new WatchView(this);
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);
        setContentView(view);
        view.requestFocus();
        updateA11y();
    }

    @Override protected void onResume() {
        super.onResume();
        syncSensors();
        scheduleMinuteTick();
        if (view != null) view.invalidate();
    }

    @Override protected void onPause() {
        super.onPause();
        ui.removeCallbacks(minuteTick);
        if (sm != null) sm.unregisterListener(this);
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

    private void ensureCache(long now) {
        long min = now / 60000L;
        if (cachedCity != cityIdx || cachedOpts == null) {
            PrayerCalc.Opts o = new PrayerCalc.Opts();
            o.lat = CITY_LAT[cityIdx];
            o.lng = CITY_LNG[cityIdx];
            o.tz = CITY_TZ[cityIdx];
            o.method = CITY_METHOD[cityIdx];
            cachedOpts = o;
            cachedQibla = PrayerCalc.qibla(o.lat, o.lng);
            cachedDeclination = new GeomagneticField((float) o.lat, (float) o.lng, 0f, now).getDeclination();
            cachedTimeFmt = new SimpleDateFormat("h:mm a", Locale.US);
            cachedTimeFmt.setTimeZone(PrayerCalc.zone(o));
            cachedCity = cityIdx;
            cachedMin = -1;
        }
        if (cachedMin != min || cachedToday == null) {
            cachedToday = PrayerCalc.dayAt(now, 0, cachedOpts);
            cachedTomorrow = PrayerCalc.dayAt(now, 1, cachedOpts);
            cachedYesterday = PrayerCalc.dayAt(now, -1, cachedOpts);
            cachedMin = min;
        }
    }

    /** Current active prayer + its civil day key (null between sunrise and dhuhr; yesterday's isha before fajr). */
    private String[] currentPrayerAndKey(long now) {
        ensureCache(now);
        PrayerCalc.Day d = cachedToday;
        if (now < d.fajr) return new String[]{"isha", PrayerCalc.key(cachedYesterday)};
        if (now < d.sunrise) return new String[]{"fajr", PrayerCalc.key(d)};
        if (now < d.dhuhr) return null; /* after sunrise, before dhuhr: no active obligatory prayer */
        String cur = "dhuhr";
        if (now >= d.isha) cur = "isha";
        else if (now >= d.maghrib) cur = "maghrib";
        else if (now >= d.asr) cur = "asr";
        return new String[]{cur, PrayerCalc.key(d)};
    }

    private String prayedPrefKey(String dayKey, String p) { return "p_" + dayKey + "_" + p; }

    private void bumpTasbih(int delta) {
        int tgt = PHRASES_TGT[phraseIdx];
        tasbihCount = Math.max(0, tasbihCount + delta);
        sp.edit().putInt("count", tasbihCount).apply();
        boolean milestone = delta > 0 && (tasbihCount == tgt || tasbihCount % 33 == 0);
        haptic(milestone ? 45 : 16, milestone ? 220 : 120);
        updateA11y();
        view.invalidate();
    }

    private void nextPhrase() {
        phraseIdx = (phraseIdx + 1) % PHRASES_AR.length;
        tasbihCount = 0;
        sp.edit().putInt("phrase", phraseIdx).putInt("count", 0).apply();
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

    private void updateA11y() {
        if (view == null) return;
        if (page == PAGE_PRAYER) {
            long now = System.currentTimeMillis();
            ensureCache(now);
            String nk = "fajr";
            long nat = cachedTomorrow.fajr;
            for (String k : PrayerCalc.ORDER) {
                long t = cachedToday.get(k);
                if (t > now && nat == cachedTomorrow.fajr) { nk = k; nat = t; }
            }
            long remMin = Math.max(0, (nat - now + 59999L) / 60000L);
            String cd = remMin >= 60 ? (remMin / 60) + " hours " + (remMin % 60) + " minutes" : remMin + " minutes";
            view.setContentDescription(CITY_NAMES[cityIdx] + ". Next " + pName(nk) + " in " + cd + " at " + cachedTimeFmt.format(new Date(nat)) + ". Long press to change city.");
        } else if (page == PAGE_TASBIH) {
            view.setContentDescription(PHRASES_TR[phraseIdx] + ", count " + tasbihCount + " of " + PHRASES_TGT[phraseIdx] + ". Tap or turn crown to count.");
        } else {
            view.setContentDescription("Qibla bearing " + Math.round(cachedQibla) + " degrees from true north for " + CITY_NAMES[cityIdx]);
        }
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() != Sensor.TYPE_ROTATION_VECTOR) return;
        float[] rm = new float[9], ori = new float[3];
        SensorManager.getRotationMatrixFromVector(rm, e.values);
        SensorManager.getOrientation(rm, ori);
        float magDeg = (float) ((Math.toDegrees(ori[0]) + 360.0) % 360.0);
        float trueDeg = (magDeg + cachedDeclination + 360f) % 360f;
        if (!hasHeading) {
            smoothHeading = trueDeg;
            hasHeading = true;
        } else {
            /* Circular low-pass filter (alpha = 0.15) to eliminate needle jitter */
            float diff = ((trueDeg - smoothHeading + 540f) % 360f) - 180f;
            smoothHeading = (smoothHeading + 0.15f * diff + 360f) % 360f;
        }
        double qDiff = Math.abs(((cachedQibla - smoothHeading + 540.0) % 360.0) - 180.0);
        boolean aligned = qDiff <= 5.0;
        if (aligned && !lastAligned) haptic(40, 210);
        lastAligned = aligned;
        if (view != null && page == PAGE_QIBLA) view.invalidate();
    }

    @Override public void onAccuracyChanged(Sensor s, int acc) {}

    private static String pName(String k) {
        switch (k) {
            case "fajr": return "Fajr";
            case "sunrise": return "Sunrise";
            case "dhuhr": return "Dhuhr";
            case "asr": return "ʿAṣr";
            case "maghrib": return "Maghrib";
            default: return "ʿIshāʾ";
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
                    cityIdx = (cityIdx + 1) % CITY_NAMES.length;
                    sp.edit().putInt("city", cityIdx).apply();
                    ensureCache(System.currentTimeMillis());
                    haptic(25, 160);
                    updateA11y();
                    invalidate();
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
                /* Restrict prayer logging to the lower dot cluster to avoid accidental taps */
                if (y >= h * 0.62f) {
                    String[] ck = currentPrayerAndKey(System.currentTimeMillis());
                    if (ck != null) {
                        String key = prayedPrefKey(ck[1], ck[0]);
                        boolean next = !sp.getBoolean(key, false);
                        sp.edit().putBoolean(key, next).apply();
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

            /* Vertical 3-dot page indicator on the right edge */
            for (int i = 0; i < 3; i++) {
                float py = cy + (i - 1) * (s * 0.046f);
                cv.drawCircle(w - s * 0.05f, py, i == page ? s * 0.014f : s * 0.009f, i == page ? dotOn : dotOff);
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
            ensureCache(now);
            PrayerCalc.Day d = cachedToday, tm = cachedTomorrow;
            String nk = "fajr";
            long nat = tm.fajr, prevAt = d.fajr;
            for (String k : PrayerCalc.ORDER) {
                long t = d.get(k);
                if (t > now && nat == tm.fajr) { nk = k; nat = t; }
                if (t <= now) prevAt = t;
            }
            if (now < d.fajr) prevAt = cachedYesterday.isha;
            float frac = Math.max(0f, Math.min(1f, (float) (now - prevAt) / Math.max(1f, (float) (nat - prevAt))));
            arcFg.setColor(0xFFF1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            drawBezelTicks(cv, cx, cy, s, 8, 2);
            cv.drawArc(oval, -90f, 360f * frac, false, arcFg);

            sub.setTextSize(s * 0.062f);
            sub.setColor(0x99F5F0E7);
            cv.drawText(CITY_NAMES[cityIdx], cx, cy - s * 0.24f, sub);

            txt.setTextSize(s * 0.115f);
            txt.setColor(0xFFF1D59E);
            cv.drawText(pName(nk), cx, cy - s * 0.07f, txt);

            long remMin = Math.max(0, (nat - now + 59999L) / 60000L);
            String cd = remMin >= 60
                    ? String.format(Locale.US, "%dh %02dm", remMin / 60, remMin % 60)
                    : (remMin + "m");
            txt.setTextSize(s * 0.145f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(cd, cx, cy + s * 0.085f, txt);

            sub.setTextSize(s * 0.062f);
            sub.setColor(0xB8F5F0E7);
            cv.drawText(cachedTimeFmt.format(new Date(nat)).toLowerCase(Locale.US), cx, cy + s * 0.175f, sub);

            String[] ck = currentPrayerAndKey(now);
            if (ck != null) {
                boolean done = sp.getBoolean(prayedPrefKey(ck[1], ck[0]), false);
                sub.setTextSize(s * 0.052f);
                sub.setColor(done ? 0xFF7FE0BB : 0x99F1D59E);
                cv.drawText((done ? "✓ " : "Tap · ") + pName(ck[0]), cx, cy + s * 0.265f, sub);
            }

            String dk = PrayerCalc.key(d);
            float r = s * 0.022f, gap = s * 0.075f;
            for (int i = 0; i < PrayerCalc.PRAYERS.length; i++) {
                boolean ok = sp.getBoolean(prayedPrefKey(dk, PrayerCalc.PRAYERS[i]), false);
                cv.drawCircle(cx + (i - 2) * gap, cy + s * 0.34f, r, ok ? dotOn : dotOff);
            }
        }

        private void drawTasbih(Canvas cv, float cx, float cy, int s) {
            int tgt = PHRASES_TGT[phraseIdx];
            int mod = tasbihCount % tgt;
            float frac = (tasbihCount > 0 && mod == 0) ? 1f : (float) mod / tgt;
            arcFg.setColor(0xFFF1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            drawBezelTicks(cv, cx, cy, s, tgt == 100 ? 10 : 11, tgt == 100 ? 5 : 11);
            cv.drawArc(oval, -90f, 360f * frac, false, arcFg);

            /* Fit Arabic phrase cleanly inside 78% of circular chord width */
            String ar = PHRASES_AR[phraseIdx];
            float arSize = s * 0.095f;
            txt.setTextSize(arSize);
            float maxW = s * 0.72f;
            float measured = txt.measureText(ar);
            if (measured > maxW && measured > 0) txt.setTextSize(arSize * (maxW / measured));
            txt.setColor(0xFFF1D59E);
            cv.drawText(ar, cx, cy - s * 0.16f, txt);

            txt.setTextSize(s * 0.24f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(String.valueOf(tasbihCount), cx, cy + s * 0.08f, txt);

            sub.setTextSize(s * 0.062f);
            sub.setColor(0xB8F5F0E7);
            cv.drawText(PHRASES_TR[phraseIdx] + " · " + tgt, cx, cy + s * 0.21f, sub);

            sub.setTextSize(s * 0.052f);
            sub.setColor(0x70F5F0E7);
            cv.drawText("Tap / crown · hold reset", cx, cy + s * 0.31f, sub);
        }

        private void drawQibla(Canvas cv, float cx, float cy, int s) {
            float rel = hasHeading ? (float) (cachedQibla - smoothHeading) : (float) cachedQibla;
            double diff = Math.abs(((cachedQibla - smoothHeading + 540.0) % 360.0) - 180.0);
            boolean aligned = hasHeading && diff <= 5.0;

            arcFg.setColor(aligned ? 0xFF7FE0BB : 0x55F1D59E);
            cv.drawArc(oval, -90f, 360f, false, arcBg);
            if (aligned) cv.drawArc(oval, -90f, 360f, false, arcFg);

            /* Subtle rotated North indicator when heading is live and clear of the Qibla pointer */
            double qFromN = Math.abs(((cachedQibla + 180.0) % 360.0) - 180.0);
            if (hasHeading && qFromN > 22.0) {
                cv.save();
                cv.rotate(-smoothHeading, cx, cy);
                sub.setTextSize(s * 0.055f);
                sub.setColor(0x88E98A8A);
                cv.drawText("N", cx, cy - s * 0.36f, sub);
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

            txt.setTextSize(s * 0.105f);
            txt.setColor(aligned ? 0xFF7FE0BB : 0xFFF1D59E);
            cv.drawText(aligned ? "Facing Qibla" : "Qibla", cx, cy - s * 0.02f, txt);

            txt.setTextSize(s * 0.115f);
            txt.setColor(0xFFF5F0E7);
            cv.drawText(Math.round(cachedQibla) + "°", cx, cy + s * 0.12f, txt);

            sub.setTextSize(s * 0.058f);
            sub.setColor(0x99F5F0E7);
            cv.drawText(hasHeading ? CITY_NAMES[cityIdx] : "Calibrating compass", cx, cy + s * 0.25f, sub);
        }
    }
}
