package com.adhkar.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Display;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

/** A short dhikr floating over other apps for a few seconds. Tap to count it (it joins the Tracker), × to dismiss. */
final class Overlay {
    private Overlay() {}
    private static View shown, dhikr;
    private static long countdownEnd;
    private static WindowManager owner;

    static void dismiss() {
        Runnable r = Overlay::remove;
        if (Looper.myLooper() == Looper.getMainLooper()) r.run();
        else new Handler(Looper.getMainLooper()).post(r);
    }

    /** The phone is awake and unlocked. */
    static boolean onScreen(Context c) {
        android.os.PowerManager pm = c.getSystemService(android.os.PowerManager.class);
        android.app.KeyguardManager km = c.getSystemService(android.app.KeyguardManager.class);
        return (pm == null || pm.isInteractive()) && (km == null || !km.isKeyguardLocked());
    }

    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    static void show(final Context c, final JSONObject p) {
        if (!allowed(c) || p == null) return;
        new Handler(Looper.getMainLooper()).post(() -> {
            try { if (!MainActivity.visible) add(c.getApplicationContext(), p); } catch (Exception e) { android.util.Log.w("Adhkar", "overlay", e); }
        });
    }

    private static int dp(Context c, float v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    /** The island wears the app's dress: its light or dark, its accent, and Jumuʿah's or Ramaḍān's season while
     *  each holds. The app reads its own colours for every light and season and hands them over with the times
     *  (nudge.dress); without them it keeps the app's night. A set of tasbīḥ is 33, as after the prayer. */
    static final class Dress {
        int bg = 0xFF10131C, bg2 = 0xFF151925, acc = 0xFFF1D59E, t2 = 0xFFACA79D;
        boolean light;
        int motif;   /* 0 none, 1 Ramaḍān's crescents, 2 Jumuʿah's arches */
    }
    static final int SET = 33;

    static Dress dress(Context app, JSONObject nudge, long now) {
        Dress d = new Dress();
        JSONObject dr = nudge == null ? null : nudge.optJSONObject("dress");
        if (dr == null) return d;
        String theme = dr.optString("theme", "auto");
        boolean night = (app.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        d.light = "light".equals(theme) || (!"dark".equals(theme) && !night);
        String season = within(dr.optJSONArray("ram"), now) ? "ramadan" : within(dr.optJSONArray("fri"), now) ? "friday" : "plain";
        d.motif = "ramadan".equals(season) ? 1 : "friday".equals(season) ? 2 : 0;
        JSONObject pal = dr.optJSONObject("pal");
        JSONObject set = pal == null ? null : pal.optJSONObject(season);
        JSONArray c = set == null ? null : set.optJSONArray(d.light ? "light" : "dark");
        if (c == null || c.length() < 6) return d;
        try {
            int s1 = color(c, 0), s2 = color(c, 1), s1b = color(c, 2);
            d.bg = d.light ? s1b : s1;
            d.bg2 = d.light ? s1 : s2;
            d.acc = color(c, 3);
            d.t2 = color(c, 5);
        } catch (IllegalArgumentException e) { return new Dress(); }
        return d;
    }
    /* one window [from, to], or a list of them (Fridays for the weeks ahead) */
    private static boolean within(JSONArray w, long now) {
        if (w == null) return false;
        if (w.optJSONArray(0) != null) { for (int i = 0; i < w.length(); i++) if (within(w.optJSONArray(i), now)) return true; return false; }
        return w.length() == 2 && now >= w.optLong(0) && now < w.optLong(1);
    }
    private static int color(JSONArray c, int i) { return android.graphics.Color.parseColor(c.optString(i)); }
    private static int alpha(int color, float a) { return (color & 0x00FFFFFF) | (Math.round(a * 255) << 24); }
    private static String num(int n) {
        String s = String.valueOf(n);
        if (!L.ar) return s;
        StringBuilder b = new StringBuilder();
        for (char ch : s.toCharArray()) b.append((char) ('\u0660' + (ch - '0')));
        return b.toString();
    }

    /** The dhikr island over other apps: Android keeps its status bar above every app's window, so the island drops
     *  from just beneath it, centred on the camera, opening from a bead to its full shape. Each tap on the words counts
     *  one more, up to a set of 33 (they join the Tracker); the ring shows the count and opens the Tracker; × or a flick
     *  upwards lets it go. */
    private static void add(Context app, JSONObject phrase) {
        if (!allowed(app) || (shown != null && shown != dhikr)) return;
        /* only on a screen someone is looking at: never on a dark or locked phone, where it would count a turn unseen */
        if (!onScreen(app)) { Scheduler.waitForUnlock(app); return; }
        Context c = app;
        if (Build.VERSION.SDK_INT >= 30) {
            DisplayManager displays = app.getSystemService(DisplayManager.class);
            Display display = displays == null ? null : displays.getDisplay(Display.DEFAULT_DISPLAY);
            if (display == null) return;
            c = app.createDisplayContext(display).createWindowContext(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null);
        }
        final Context ctx = c;
        WindowManager wm = c.getSystemService(WindowManager.class);
        if (wm == null) return;
        remove();

        JSONObject prefs = Store.config(app).optJSONObject("nudge");
        boolean motion = (prefs == null || prefs.optBoolean("motion", true)) && ValueAnimator.areAnimatorsEnabled();
        boolean haptics = prefs == null || prefs.optBoolean("haptics", true);
        final Dress dress = dress(app, prefs, System.currentTimeMillis());
        String arabic = phrase.optString("ar"), transliteration = phrase.optString("tr"),
                meaning = phrase.optString("en").replaceAll("\\.$", "");
        String sub = L.ar ? "" : !meaning.isEmpty() && (transliteration + meaning).length() <= 34
                ? transliteration + " · " + meaning : transliteration;

        TextView ar = new TextView(c);
        ar.setText(arabic);
        ar.setTextSize(19);
        ar.setTextColor(dress.acc);
        ar.setTypeface(app.getResources().getFont(R.font.amiri_bold));
        ar.setMaxLines(1);
        ar.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        ar.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        TextView line = new TextView(c);
        line.setText(sub);
        line.setTextSize(11);
        line.setTypeface(app.getResources().getFont(R.font.quicksand_bold));
        line.setTextColor(dress.t2);
        line.setMaxLines(1);
        line.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        line.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        line.setVisibility(sub.isEmpty() ? View.GONE : View.VISIBLE);

        LinearLayout words = new LinearLayout(c);
        words.setOrientation(LinearLayout.VERTICAL);
        words.setGravity(Gravity.CENTER_VERTICAL);
        words.setPaddingRelative(dp(c, 12), dp(c, 2), dp(c, 8), dp(c, 2));
        words.setMinimumHeight(dp(c, 44));
        words.setContentDescription(L.t("Count " + transliteration, "عُدّ " + arabic));
        words.setBackground(nudgeRipple(c, dress.acc, 0x00000000));
        /* Amiri's own line already holds its marks; the system's extra padding only made the island tall. Nothing
           inside clips, so a mark that reaches past the line still shows whole */
        ar.setIncludeFontPadding(false);
        line.setIncludeFontPadding(false);
        words.setClipChildren(false);
        words.setClipToPadding(false);
        words.addView(ar, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout.LayoutParams under = new LinearLayout.LayoutParams(-1, -2);
        under.topMargin = -dp(c, 3);
        words.addView(line, under);

        Ring ring = new Ring(c, dress.acc);
        ring.setContentDescription(L.t("Open the Tracker", "افتح العدّاد"));
        ring.setBackground(nudgeRipple(c, dress.acc, 0x00000000));
        android.widget.ImageView glyph = new android.widget.ImageView(c);
        glyph.setImageResource(R.drawable.ic_nudge_tracker);
        glyph.setImageTintList(ColorStateList.valueOf(dress.acc));
        glyph.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        android.widget.FrameLayout.LayoutParams gp = new android.widget.FrameLayout.LayoutParams(dp(c, 18), dp(c, 18), Gravity.CENTER);
        ring.addView(glyph, gp);
        /* once counting starts, the count takes the Tracker's place in the ring */
        TextView tally = new TextView(c);
        tally.setTextSize(13);
        tally.setTypeface(app.getResources().getFont(R.font.quicksand_bold));
        tally.setTextColor(dress.acc);
        tally.setGravity(Gravity.CENTER);
        tally.setIncludeFontPadding(false);
        tally.setVisibility(View.GONE);
        tally.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        ring.addView(tally, new android.widget.FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));

        TextView close = new TextView(c);
        close.setText("×");
        close.setTextSize(20);
        close.setGravity(Gravity.CENTER);
        close.setTextColor(dress.t2);
        close.setContentDescription(L.t("Dismiss", "إغلاق"));
        close.setBackground(nudgeRipple(c, dress.acc, 0x00000000));

        final float[] k = {motion ? 0f : 1f};
        final int[] beadX = {0};
        Island pill = new Island(c, dress);
        pill.setOrientation(LinearLayout.HORIZONTAL);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        pill.setPaddingRelative(dp(c, 4), dp(c, 4), dp(c, 2), dp(c, 4));
        pill.setMinimumHeight(dp(c, 52));
        GradientDrawable face = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{dress.bg2, dress.bg, dress.bg});
        face.setCornerRadius(dp(c, 26));
        face.setStroke(dp(c, 1), alpha(dress.acc, 0.18f));
        pill.setBackground(face);
        pill.setElevation(dp(c, dress.light ? 8 : 12));
        pill.addView(words, new LinearLayout.LayoutParams(0, -2, 1f));
        pill.addView(ring, new LinearLayout.LayoutParams(dp(c, 44), dp(c, 44)));
        pill.addView(close, new LinearLayout.LayoutParams(dp(c, 36), dp(c, 44)));
        /* it opens from a bead at the camera: the outline grows round the words, and the shadow follows it */
        pill.setOutlineProvider(new android.view.ViewOutlineProvider() {
            @Override public void getOutline(View v, android.graphics.Outline o) {
                float w = v.getWidth(), h = v.getHeight(), bead = dp(v.getContext(), 30), t = Math.min(1f, k[0]);
                float bx = beadX[0] > 0 ? beadX[0] : w / 2f;
                float l = lerp(bx - bead / 2f, 0, t), top = lerp((h - bead) / 2f, 0, t);
                float r = lerp(bx + bead / 2f, w, t), b = lerp((h + bead) / 2f, h, t);
                o.setRoundRect(Math.round(l), Math.round(top), Math.round(r), Math.round(b), lerp(bead / 2f, dp(v.getContext(), 26), t));
            }
        });
        pill.setClipToOutline(true);
        pill.setClipChildren(false);

        /* the width the words need, kept between a small island and the screen's edges */
        Metrics m = metrics(c, wm);
        float need = Math.max(ar.getPaint().measureText(arabic), sub.isEmpty() ? 0 : line.getPaint().measureText(sub));
        int width = Math.max(Math.min(dp(c, 208), m.width - dp(c, 16)),
                Math.min(Math.min(dp(c, 352), m.width - dp(c, 16)), (int) Math.ceil(need) + dp(c, 12 + 8 + 4 + 2 + 44 + 36 + 2)));
        /* where the meaning leaves no room, the transliteration keeps its size and the meaning steps out first; then a
           line still wider than its room is set smaller, half a point at a time, down to a readable floor */
        int room = width - dp(c, 12 + 8 + 4 + 2 + 44 + 36 + 2);
        if (!sub.equals(transliteration) && line.getPaint().measureText(sub) > room) {
            sub = transliteration;
            line.setText(sub);
        }
        fit(ar, arabic, room, 14);
        fit(line, sub, room, 9);
        int left = Math.max(dp(c, 8), Math.min(m.width - width - dp(c, 8), Math.round(m.cameraX - width / 2f)));
        beadX[0] = Math.max(dp(c, 15), Math.min(width - dp(c, 15), Math.round(m.cameraX - left)));
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(width, WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT;
        lp.x = left;
        lp.y = dp(c, 6);
        if (Build.VERSION.SDK_INT >= 30) {
            lp.setFitInsetsTypes(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            lp.setFitInsetsIgnoringVisibility(true);
        }

        View[] content = {words, ring, close};
        if (motion) for (View v : content) v.setAlpha(0f);
        wm.addView(pill, lp);
        owner = wm;
        shown = dhikr = pill;
        /* on screen now: the turn moves on and the clock starts from here, shared with the app */
        if (phrase.has("turn"))
            Store.prefs(app).edit().putInt("nudgeTurn", phrase.optInt("turn") + 1).putLong("nudgeLast", System.currentTimeMillis()).apply();
        if (motion) {
            ValueAnimator grow = ValueAnimator.ofFloat(0f, 1f);
            grow.setDuration(460);
            grow.setInterpolator(new android.view.animation.PathInterpolator(0.2f, 1.25f, 0.35f, 1f));
            grow.addUpdateListener(a -> { k[0] = (float) a.getAnimatedValue(); pill.invalidateOutline(); });
            grow.start();
            for (View v : content) v.animate().alpha(1f).setStartDelay(160).setDuration(200).start();
        }

        Handler h = new Handler(Looper.getMainLooper());
        /* away again: the island folds back into the camera, then leaves */
        Runnable gone = () -> {
            if (shown != pill) return;
            if (!motion || !pill.isAttachedToWindow()) { remove(); return; }
            for (View v : content) v.animate().alpha(0f).setStartDelay(0).setDuration(120).start();
            ValueAnimator fold = ValueAnimator.ofFloat(k[0], 0f);
            fold.setDuration(260);
            fold.addUpdateListener(a -> { k[0] = (float) a.getAnimatedValue(); pill.invalidateOutline(); });
            fold.addListener(new android.animation.AnimatorListenerAdapter() {
                @Override public void onAnimationEnd(android.animation.Animator a) { if (shown == pill) remove(); }
            });
            fold.start();
        };
        h.postDelayed(gone, 14000);
        pill.onFlick = () -> { h.removeCallbacks(gone); gone.run(); };
        close.setOnClickListener(v -> { h.removeCallbacks(gone); gone.run(); });
        ring.setOnClickListener(v -> {
            if (shown != pill) return;
            h.removeCallbacks(gone);
            remove();
            try { app.startActivity(Scheduler.routeIntent(app, "#/tracker")); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open tracker", e); }
        });
        /* every tap counts one more, up to a set of 33: the ring fills and shows how many, the island stays while the
           counting goes on, and at the end of the set it glows once and folds away */
        final int[] count = {0};
        words.setOnClickListener(v -> {
            if (shown != pill || count[0] >= SET) return;
            int n = ++count[0];
            boolean full = n >= SET;
            Store.bumpNudge(app, phrase.optString("id"));
            if (haptics) v.performHapticFeedback(full && Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CLOCK_TICK);
            glyph.setVisibility(View.GONE);
            tally.setVisibility(View.VISIBLE);
            tally.setText(num(n));
            if (motion) {
                tally.setScaleX(1.22f); tally.setScaleY(1.22f);
                tally.animate().scaleX(1f).scaleY(1f).setDuration(240).start();
            }
            ring.to((float) n / SET, motion);
            ring.setContentDescription(L.t("Open the Tracker · " + n, "افتح العدّاد · " + num(n)));
            line.announceForAccessibility(full ? L.t("Counted " + n, "حُسبت " + num(n)) : num(n) + " / " + num(SET));
            if (full) {
                words.setClickable(false);
                face.setStroke(dp(ctx, 1), alpha(dress.acc, 0.45f));
            }
            h.removeCallbacks(gone);
            h.postDelayed(gone, full ? 1400 : 8000);
        });
    }

    private static float lerp(float a, float b, float t) { return a + (b - a) * t; }

    /** One line, never cut short: a line wider than its room is set smaller until it fits, down to a floor. */
    private static void fit(TextView t, String text, int room, float floorSp) {
        android.util.DisplayMetrics dm = t.getResources().getDisplayMetrics();
        float px = t.getTextSize(), floor = android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, floorSp, dm),
                step = android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, 0.5f, dm);
        while (px > floor && t.getPaint().measureText(text) > room) t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, px -= step);
    }

    /** The room the overlay may use and the camera's centre along the top edge, in that room's own coordinates. */
    private static final class Metrics { int width; float cameraX; }
    private static Metrics metrics(Context c, WindowManager wm) {
        Metrics m = new Metrics();
        m.width = c.getResources().getDisplayMetrics().widthPixels;
        m.cameraX = m.width / 2f;
        if (Build.VERSION.SDK_INT >= 30) {
            android.view.WindowMetrics wmx = wm.getCurrentWindowMetrics();
            WindowInsets all = wmx.getWindowInsets();
            android.graphics.Insets in = all.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            m.width = wmx.getBounds().width() - in.left - in.right;
            m.cameraX = m.width / 2f;
            android.view.DisplayCutout cut = all.getDisplayCutout();
            android.graphics.Rect cam = cut == null ? null : cut.getBoundingRectTop();
            if (cam != null && !cam.isEmpty()) m.cameraX = cam.exactCenterX() - in.left;
        }
        return m;
    }

    /** The island's frame: a flick upwards anywhere on it lets it go, before the words or the ring take the touch. */
    private static final class Island extends LinearLayout {
        Runnable onFlick;
        private float y0 = Float.NaN;
        private final Dress dress;
        private final android.graphics.Paint motifPaint = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Path tile = new android.graphics.Path();
        private final android.graphics.Matrix step = new android.graphics.Matrix();
        private float tileW;
        Island(Context c, Dress d) {
            super(c);
            dress = d;
            setWillNotDraw(d.motif == 0);
            float u = c.getResources().getDisplayMetrics().density;
            if (d.motif == 1) {
                /* a crescent and a small star, as on the app's Ramaḍān page */
                tileW = 30 * u;
                float k = tileW / 40f;
                android.graphics.Path moon = new android.graphics.Path(), bite = new android.graphics.Path();
                moon.addCircle(20 * k, 17 * k, 9 * k, android.graphics.Path.Direction.CW);
                bite.addCircle(23.5f * k, 14 * k, 7.5f * k, android.graphics.Path.Direction.CW);
                moon.op(bite, android.graphics.Path.Op.DIFFERENCE);
                tile.addPath(moon);
                float sx = 9 * k, sy = 30 * k, r = 3 * k, q = 0.7f * k;
                tile.moveTo(sx, sy - r); tile.lineTo(sx + q, sy - q); tile.lineTo(sx + r, sy); tile.lineTo(sx + q, sy + q);
                tile.lineTo(sx, sy + r); tile.lineTo(sx - q, sy + q); tile.lineTo(sx - r, sy); tile.lineTo(sx - q, sy - q); tile.close();
                motifPaint.setStyle(android.graphics.Paint.Style.FILL);
            } else if (d.motif == 2) {
                /* a pointed arch, as on the app's Jumuʿah page */
                tileW = 26 * u;
                float k = tileW / 48f;
                tile.moveTo(4 * k, 64 * k); tile.lineTo(4 * k, 32 * k);
                tile.cubicTo(4 * k, 18 * k, 13 * k, 9 * k, 24 * k, 3 * k);
                tile.cubicTo(35 * k, 9 * k, 44 * k, 18 * k, 44 * k, 32 * k);
                tile.lineTo(44 * k, 64 * k);
                motifPaint.setStyle(android.graphics.Paint.Style.STROKE);
                motifPaint.setStrokeWidth(2 * k);
            }
        }
        /* the season shows itself faintly behind the words, fading out before the ring */
        @Override protected void onDraw(android.graphics.Canvas cv) {
            super.onDraw(cv);
            if (dress.motif == 0 || tileW <= 0) return;
            float w = getWidth(), h = getHeight();
            int a0 = alpha(dress.acc, 0f), a1 = alpha(dress.acc, 0.13f);
            boolean rtl = getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            motifPaint.setShader(new android.graphics.LinearGradient(rtl ? w : 0, 0, rtl ? 0 : w, 0,
                    new int[]{a0, a1, a0}, new float[]{0.04f, 0.30f, 0.78f}, android.graphics.Shader.TileMode.CLAMP));
            android.graphics.RectF b = new android.graphics.RectF();
            tile.computeBounds(b, true);
            float top = (h - b.height()) / 2f - b.top;
            android.graphics.Path one = new android.graphics.Path();
            for (float x = 0; x < w; x += tileW) {
                step.setTranslate(x, top);
                tile.transform(step, one);
                cv.drawPath(one, motifPaint);
            }
        }
        /* turned on its side while showing: it lets go rather than sit where the camera no longer is */
        @Override protected void onConfigurationChanged(Configuration config) {
            super.onConfigurationChanged(config);
            if (onFlick != null) post(onFlick);
        }
        @Override public boolean onInterceptTouchEvent(android.view.MotionEvent e) {
            switch (e.getActionMasked()) {
                case android.view.MotionEvent.ACTION_DOWN: y0 = e.getRawY(); break;
                case android.view.MotionEvent.ACTION_MOVE:
                    if (!Float.isNaN(y0) && y0 - e.getRawY() > dp(getContext(), 24)) {
                        y0 = Float.NaN;
                        if (onFlick != null) onFlick.run();
                        return true;
                    }
                    break;
                default: y0 = Float.NaN;
            }
            return false;
        }
    }

    /** The ring to the Tracker: a faint circle that fills in the accent as the set is counted. */
    private static final class Ring extends android.widget.FrameLayout {
        private final android.graphics.Paint track = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG),
                arc = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.RectF box = new android.graphics.RectF();
        private float done;
        private ValueAnimator run;
        Ring(Context c, int accent) {
            super(c);
            setWillNotDraw(false);
            float w = c.getResources().getDisplayMetrics().density * 2.2f;
            track.setStyle(android.graphics.Paint.Style.STROKE); track.setStrokeWidth(w); track.setColor(alpha(accent, 0.22f));
            arc.setStyle(android.graphics.Paint.Style.STROKE); arc.setStrokeWidth(w); arc.setColor(accent);
            arc.setStrokeCap(android.graphics.Paint.Cap.ROUND);
        }
        /* the arc moves on to how far through the set the counting has come */
        void to(float target, boolean motion) {
            if (run != null) run.cancel();
            if (!motion) { done = target; invalidate(); return; }
            run = ValueAnimator.ofFloat(done, target);
            run.setDuration(320);
            run.addUpdateListener(v -> { done = (float) v.getAnimatedValue(); invalidate(); });
            run.start();
        }
        @Override protected void onDraw(android.graphics.Canvas cv) {
            super.onDraw(cv);
            float r = getResources().getDisplayMetrics().density * 17f, cx = getWidth() / 2f, cy = getHeight() / 2f;
            box.set(cx - r, cy - r, cx + r, cy + r);
            cv.drawOval(box, track);
            if (done > 0) cv.drawArc(box, -90f, 360f * done, false, arc);
        }
    }

    private static RippleDrawable nudgeRipple(Context c, int accent, int fill) {
        GradientDrawable face = new GradientDrawable();
        face.setCornerRadius(dp(c, 26));
        face.setColor(fill);
        GradientDrawable mask = new GradientDrawable();
        mask.setCornerRadius(dp(c, 26));
        mask.setColor(0xFFFFFFFF);
        return new RippleDrawable(ColorStateList.valueOf((accent & 0x00FFFFFF) | 0x33000000), face, mask);
    }

    static void countdown(Context c, String title, long end, String route) {
        if (!allowed(c)) return;
        new Handler(Looper.getMainLooper()).post(() -> {
            if (MainActivity.visible || System.currentTimeMillis() >= end) return;
            try { addCountdown(c.getApplicationContext(), title, end, route); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "countdown overlay", e); }
        });
    }

    private static void addCountdown(Context c, String title, long end, String route) {
        WindowManager wm = c.getSystemService(WindowManager.class);
        if (wm == null) return;
        android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class);
        if (nm != null && nm.getCurrentInterruptionFilter() != android.app.NotificationManager.INTERRUPTION_FILTER_ALL) return;
        if (countdownEnd > System.currentTimeMillis() && countdownEnd <= end) return;
        remove();
        LinearLayout pill = new LinearLayout(c);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setPadding(dp(c, 8), dp(c, 4), dp(c, 6), dp(c, 4));
        pill.setLayoutDirection(L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFF152022, 0xFF10131C});
        bg.setCornerRadius(dp(c, 28));
        bg.setStroke(dp(c, 1), 0x66F1D59E);
        pill.setBackground(bg);
        pill.setElevation(dp(c, 10));

        TextView open = button(c, title, false);
        open.setContentDescription(title + " · " + L.t("Open dial", "افتح القرص"));
        open.setTextColor(0xFFF1D59E);
        open.setMaxLines(2);
        pill.addView(open, new LinearLayout.LayoutParams(0, dp(c, 52), 1f));
        TextView close = button(c, "×", false);
        close.setContentDescription(L.t("Dismiss countdown", "إخفاء العد التنازلي"));
        LinearLayout.LayoutParams closeParams = new LinearLayout.LayoutParams(dp(c, 48), dp(c, 52));
        closeParams.setMarginStart(dp(c, 4));
        pill.addView(close, closeParams);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                Math.min(dp(c, 340), c.getResources().getDisplayMetrics().widthPixels - dp(c, 28)),
                WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(c, 12);
        wm.addView(pill, lp);
        owner = wm;
        shown = pill;
        countdownEnd = end;
        Handler h = new Handler(Looper.getMainLooper());
        Runnable clock = new Runnable() {
            @Override public void run() {
                if (shown != pill) return;
                long remaining = end - System.currentTimeMillis();
                if (remaining <= 0 || !allowed(c) || MainActivity.visible) {
                    remove();
                    return;
                }
                long seconds = (remaining + 999) / 1000;
                String value = String.format(java.util.Locale.US, "%d:%02d", seconds / 60, seconds % 60);
                open.setText(title + "\n" + L.n(value));
                h.postDelayed(this, (remaining - 1) % 1000 + 1);
            }
        };
        h.post(clock);
        close.setOnClickListener(v -> { h.removeCallbacks(clock); remove(); });
        open.setOnClickListener(v -> {
            // Start from the user's tap while this authorised overlay is still visible.
            try { c.startActivity(Scheduler.routeIntent(c, route)); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open countdown", e); }
        });
    }

    private static TextView button(Context c, String label, boolean pri) {
        TextView b = new TextView(c);
        b.setText(label); b.setGravity(Gravity.CENTER); b.setTextSize(14); b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setTextColor(pri ? 0xFF13110B : 0xFFF5F0E7);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(c, 23));
        if (pri) g.setColor(0xFFF1D59E); else { g.setColor(0x14F5F0E7); g.setStroke(dp(c, 1), 0x33F5F0E7); }
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30F1D59E), g, null));
        b.setContentDescription(label);
        return b;
    }

    private static void remove() {
        if (shown != null) {
            shown.animate().cancel();
            try { owner.removeView(shown); } catch (IllegalArgumentException ignored) { }
            shown = dhikr = null;
            owner = null;
            countdownEnd = 0;
        }
    }

    /** next phrase in turn from the app's list */
    static JSONObject next(Context c, JSONObject nudge) {
        JSONArray l = nudge == null ? null : nudge.optJSONArray("phrases");
        if (l == null || l.length() == 0) return null;
        int i = Math.max(Store.prefs(c).getInt("nudgeTurn", 0), nudge.optInt("turn", 0));
        JSONObject p = l.optJSONObject(Math.floorMod(i, l.length()));
        if (p == null) return null;
        /* the turn it was chosen at travels with it, and is kept only once it has shown */
        try { p = new JSONObject(p.toString()).put("turn", i); } catch (Exception e) { return null; }
        return p;
    }

    static void openSettings(Context c) {
        try { c.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + c.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
    }
}
