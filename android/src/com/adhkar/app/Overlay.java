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
    private static View shown;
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

    /** Visual window context for TYPE_APPLICATION_OVERLAY on API 30+, avoiding ApplicationContext window-metrics violations. */
    private static Context overlayContext(Context app) {
        if (Build.VERSION.SDK_INT < 30) return app;
        DisplayManager displays = app.getSystemService(DisplayManager.class);
        Display display = displays == null ? null : displays.getDisplay(Display.DEFAULT_DISPLAY);
        return display == null ? null : app.createDisplayContext(display).createWindowContext(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null);
    }

    /** The dhikr island over other apps: Android keeps its status bar above every app's window, so the island drops
     *  from just beneath it, centred on the camera, opening from a bead to its full shape. Each tap on the words counts
     *  one more, up to a set of 33 (they join the Tracker); a tap on the ring counts the set at the dhikr's own pace, as
     *  on the computer, and another tap pauses or carries on; holding the ring opens the Tracker; × or a flick upwards
     *  lets it go. */
    private static void add(Context app, JSONObject phrase) {
        if (!allowed(app) || shown != null) return;
        /* only on a screen someone is looking at: never on a dark or locked phone, where it would count a turn unseen */
        if (!onScreen(app)) { Scheduler.waitForUnlock(app); return; }
        Context c = overlayContext(app);
        if (c == null) return;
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
        /* it never counts before you do: it asks, and the first tap begins (or counts one, in tap-only mode) */
        final boolean auto = phrase.optBoolean("auto", true);
        final String ask = auto ? L.t("Tap to begin", "اضغط للبدء") : L.t("Tap to count", "اضغط للعدّ");
        String wait = L.ar ? ask : transliteration + " · " + ask;
        if (L.ar) sub = auto ? "اضغط للإيقاف" : ask;

        TextView ar = new TextView(c);
        ar.setText(arabic);
        ar.setTextSize(19);
        ar.setTextColor(dress.acc);
        ar.setTypeface(app.getResources().getFont(R.font.amiri_bold));
        ar.setMaxLines(1);
        ar.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        ar.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        TextView line = new TextView(c);
        line.setText(wait);
        line.setTextSize(11);
        line.setTypeface(app.getResources().getFont(R.font.quicksand_bold));
        line.setTextColor(dress.acc);
        line.setMaxLines(1);
        line.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        line.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);

        LinearLayout words = new LinearLayout(c);
        words.setOrientation(LinearLayout.VERTICAL);
        words.setGravity(Gravity.CENTER_VERTICAL);
        words.setPaddingRelative(dp(c, 12), dp(c, 2), dp(c, 8), dp(c, 2));
        words.setMinimumHeight(dp(c, 44));
        words.setContentDescription(L.ar ? arabic + " · " + ask : wait);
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
        ring.setContentDescription(auto ? L.t("Count 33 at your pace", "عُدّ ٣٣ على مهلك") : ask);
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

        TextView badge = new TextView(c);
        badge.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 9);
        badge.setGravity(Gravity.CENTER);
        badge.setTextColor(dress.bg);
        badge.setIncludeFontPadding(false);
        badge.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        GradientDrawable dot = new GradientDrawable();
        dot.setShape(GradientDrawable.OVAL);
        dot.setColor(dress.acc);
        dot.setStroke(dp(c, 1), dress.bg);
        badge.setBackground(dot);
        badge.setText("▶");
        badge.setVisibility(auto ? View.VISIBLE : View.GONE);
        ring.addView(badge, new android.widget.FrameLayout.LayoutParams(dp(c, 17), dp(c, 17), Gravity.BOTTOM | Gravity.END));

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
        pill.drift = motion;
        pill.interactive = true;
        pill.setOrientation(LinearLayout.HORIZONTAL);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        pill.setPaddingRelative(dp(c, 4), dp(c, 4), dp(c, 2), dp(c, 4));
        pill.setMinimumHeight(dp(c, 52));
        GradientDrawable face = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{dress.bg2, dress.bg, dress.bg});
        face.setCornerRadius(dp(c, 26));
        face.setStroke(dp(c, 1), alpha(dress.acc, 0.18f));
        pill.setBackground(face);
        final float baseElev = dp(c, dress.light ? 8 : 12);
        pill.setElevation(baseElev);
        pill.addView(words, new LinearLayout.LayoutParams(0, -2, 1f));
        pill.addView(ring, new LinearLayout.LayoutParams(dp(c, 44), dp(c, 44)));
        pill.addView(close, new LinearLayout.LayoutParams(dp(c, 44), dp(c, 44)));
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

        /* The width the words themselves need, kept between a small island and the screen's edges. The prompt is not one
           of them: it is set smaller to fit the words' own line, and the line takes its full size back as counting
           begins, so neither the width nor the height ever changes. */
        Metrics m = metrics(c, wm);
        float need = Math.max(ar.getPaint().measureText(arabic), line.getPaint().measureText(sub));
        int width = Math.max(Math.min(dp(c, 208), m.width - dp(c, 16)),
                Math.min(Math.min(dp(c, 352), m.width - dp(c, 16)), (int) Math.ceil(need) + dp(c, 12 + 8 + 4 + 2 + 44 + 44 + 2)));
        /* where the meaning leaves no room, the transliteration keeps its size and the meaning steps out first; then a
           line still wider than its room is set smaller, half a point at a time, down to a readable floor */
        int room = width - dp(c, 12 + 8 + 4 + 2 + 44 + 44 + 2);
        if (!sub.equals(transliteration) && line.getPaint().measureText(sub) > room) {
            sub = transliteration;
        }
        fit(ar, arabic, room, 14);
        fit(line, sub, room, 10);
        if (ar.getPaint().measureText(arabic) > room) ar.setMaxLines(3);
        if (line.getPaint().measureText(sub) > room) line.setMaxLines(2);
        final float normal = line.getTextSize();
        line.setMinHeight(line.getPaint().getFontMetricsInt(null));
        line.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        fit(line, wait, room, 9);
        if (line.getPaint().measureText(wait) > room) {
            line.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, normal);
            fit(line, ask, room, 9);
            line.setText(ask);
        }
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

        final String subtitle = sub;
        line.setMaxLines(2);
        pill.onResize = () -> {
            if (shown != pill || !pill.isAttachedToWindow()) return;
            Metrics changed = metrics(ctx, wm);
            lp.width = Math.min(width, changed.width - dp(ctx, 16));
            lp.x = Math.max(dp(ctx, 8), Math.min(changed.width - lp.width - dp(ctx, 8), Math.round(changed.cameraX - lp.width / 2f)));
            beadX[0] = Math.max(dp(ctx, 15), Math.min(lp.width - dp(ctx, 15), Math.round(changed.cameraX - lp.x)));
            ar.setMaxLines(3);
            line.setMaxLines(2);
            try { wm.updateViewLayout(pill, lp); } catch (RuntimeException e) { remove(); }
        };
        View[] content = {words, ring, close};
        if (motion) for (View v : content) v.setAlpha(0f);
        wm.addView(pill, lp);
        owner = wm;
        shown = pill;
        /* on screen now: the turn moves on and the clock starts from here, shared with the app */
        if (phrase.has("turn"))
            Store.prefs(app).edit().putInt("nudgeTurn", phrase.optInt("turn") + 1).putLong("nudgeLast", System.currentTimeMillis()).apply();
        final ValueAnimator[] activeAnim = {null};
        if (motion) {
            ValueAnimator grow = ValueAnimator.ofFloat(0f, 1f);
            activeAnim[0] = grow;
            grow.setDuration(460);
            grow.setInterpolator(new android.view.animation.PathInterpolator(0.2f, 1.25f, 0.35f, 1f));
            grow.addUpdateListener(a -> { k[0] = (float) a.getAnimatedValue(); pill.invalidateOutline(); });
            grow.start();
            for (View v : content) v.animate().alpha(1f).setStartDelay(160).setDuration(200).start();
        }

        Handler h = new Handler(Looper.getMainLooper());
        /* away again: the island dissolves smoothly to full transparency as it folds back into the camera,
           reaching alpha 0 a couple of frames before removeView so SurfaceFlinger never flashes a final frame.
           Closing on its own (a finished set, a quiet while) it settles more slowly, the words softening first;
           flicked away or closed, it goes at once */
        final boolean[] soft = {true};
        Runnable gone = () -> {
            if (shown != pill || pill.closing) return;
            pill.closing = true;
            words.setClickable(false);
            ring.setClickable(false);
            if (activeAnim[0] != null) activeAnim[0].cancel();
            if (!motion || !pill.isAttachedToWindow()) { remove(); return; }
            boolean settle = soft[0];
            for (View v : content) {
                v.animate().cancel();
                v.animate().alpha(0f).setStartDelay(0).setDuration(settle ? 240 : 110).start();
            }
            ValueAnimator fold = ValueAnimator.ofFloat(k[0], 0f);
            activeAnim[0] = fold;
            fold.setStartDelay(settle ? 80 : 0);
            fold.setDuration(settle ? 560 : 280);
            fold.setInterpolator(settle
                    ? new android.view.animation.PathInterpolator(0.4f, 0f, 0.2f, 1f)
                    : new android.view.animation.AccelerateDecelerateInterpolator());
            fold.addUpdateListener(a -> {
                float t = (float) a.getAnimatedValue();
                k[0] = t;
                float fade = Math.max(0f, Math.min(1f, (t - 0.16f) / 0.64f));
                pill.setAlpha(fade);
                pill.setElevation(baseElev * fade);
                pill.invalidateOutline();
            });
            fold.addListener(new android.animation.AnimatorListenerAdapter() {
                @Override public void onAnimationEnd(android.animation.Animator a) {
                    if (shown == pill) {
                        pill.setAlpha(0f);
                        pill.setVisibility(View.INVISIBLE);
                        remove();
                    }
                }
            });
            fold.start();
        };
        pill.dispose = () -> {
            if (activeAnim[0] != null) activeAnim[0].cancel();
            h.removeCallbacksAndMessages(null);
        };
        h.postDelayed(gone, 14000);
        pill.onFlick = () -> { h.removeCallbacks(gone); soft[0] = false; gone.run(); };
        close.setOnClickListener(v -> { h.removeCallbacks(gone); soft[0] = false; gone.run(); });
        ring.setOnLongClickListener(v -> {
            if (shown != pill) return false;
            h.removeCallbacks(gone);
            /* Start activity while this authorised overlay is still visible (required for Android 14-16 BAL);
               MainActivity.onResume() dismisses it immediately, with a short fallback if launch is cancelled. */
            try { app.startActivity(Scheduler.routeIntent(app, "#/tracker")); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open tracker", e); }
            h.postDelayed(() -> { if (shown == pill) remove(); }, 300);
            return true;
        });
        /* every tap on the words counts one more, up to a set of 33: the ring fills and shows how many, the island
           stays while the counting goes on, and at the end of the set it glows once and folds away */
        final int[] count = {0};
        /* a round at your pace: one each turn of the dhikr's own time, as the computer's ring does; 0 not pacing,
           1 pacing, 2 paused */
        final int[] pacing = {0};
        final long rep = Math.max(650, phrase.optLong("ms", 2000));
        final Runnable[] beat = new Runnable[1];
        final Runnable countOne = () -> {
            if (shown != pill || pill.closing || count[0] >= SET) return;
            int n = ++count[0];
            boolean full = n >= SET;
            Store.bumpNudge(app, phrase.optString("id"));
            if (haptics) words.performHapticFeedback(full && Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CLOCK_TICK);
            glyph.setVisibility(View.GONE);
            tally.setVisibility(View.VISIBLE);
            line.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, normal);
            line.setText(subtitle);
            line.setTextColor(dress.t2);
            tally.setText(num(n));
            if (motion) {
                tally.setScaleX(1.22f); tally.setScaleY(1.22f);
                tally.animate().scaleX(1f).scaleY(1f).setDuration(240).start();
            }
            ring.to((float) n / SET, motion);
            pill.beads = n;
            pill.invalidate();
            if (pacing[0] == 0) ring.setContentDescription(ask + " · " + num(n));
            if (full || pacing[0] == 0) line.announceForAccessibility(full ? L.t("Counted " + n, "حُسبت " + num(n)) : num(n) + " / " + num(SET));
            h.removeCallbacks(gone);
            if (full) {
                badge.setVisibility(View.GONE);
                ring.setContentDescription(num(SET) + " / " + num(SET));
                words.setContentDescription(arabic);
                pacing[0] = 0;
                h.removeCallbacks(beat[0]);
                words.setClickable(false);
                ring.setClickable(false);
                face.setStroke(dp(ctx, 1), alpha(dress.acc, 0.45f));
                h.postDelayed(gone, 2400);
            } else if (pacing[0] == 0) h.postDelayed(gone, 8000);
        };
        final long[] due = {0}, remaining = {rep};
        final Runnable describe = () -> {
            boolean paused = pacing[0] == 2;
            String label = L.t(paused ? "Continue" : "Pause", paused ? "متابعة" : "إيقاف مؤقت")
                    + " · " + num(count[0]) + " / " + num(SET);
            ring.setContentDescription(label);
            words.setContentDescription(arabic + " · " + label);
        };
        beat[0] = () -> {
            if (pacing[0] != 1 || shown != pill || pill.closing) return;
            if (!onScreen(app) || MainActivity.visible || !allowed(app)) { remove(); return; }
            countOne.run();
            if (pacing[0] == 1 && count[0] < SET) {
                describe.run();
                due[0] = android.os.SystemClock.uptimeMillis() + rep;
                h.postAtTime(beat[0], due[0]);
            }
        };
        final Runnable toggle = () -> {
            long now = android.os.SystemClock.uptimeMillis();
            h.removeCallbacks(beat[0]);
            h.removeCallbacks(gone);
            boolean pause = pacing[0] == 1;
            if (pause) {
                remaining[0] = Math.max(160, Math.min(rep, due[0] - now));
                h.postDelayed(gone, 60_000);
            } else {
                due[0] = now + remaining[0];
                h.postAtTime(beat[0], due[0]);
            }
            pacing[0] = pause ? 2 : 1;
            pill.paused = pause;
            pill.invalidate();
            glyph.setVisibility(View.GONE);
            tally.setVisibility(View.VISIBLE);
            tally.setText(num(count[0]));
            badge.setVisibility(View.VISIBLE);
            badge.setText(pause ? "▶" : "Ⅱ");
            line.setText(pause ? L.t("Paused · Continue", "متوقف · متابعة") : subtitle);
            line.setTextColor(pause ? dress.acc : dress.t2);
            describe.run();
        };
        ring.setOnClickListener(v -> {
            if (shown != pill || pill.closing || count[0] >= SET) return;
            if (pacing[0] == 0 && !auto) { countOne.run(); return; }
            if (haptics && pacing[0] == 0) v.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
            toggle.run();
            if (pacing[0] == 1) line.announceForAccessibility(L.t("Counting 33 at your pace", "يُعدّ ٣٣ على مهلك"));
        });
        words.setOnClickListener(v -> {
            if (shown != pill || pill.closing || count[0] >= SET) return;
            if (auto || pacing[0] != 0) ring.performClick(); else countOne.run();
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
        Runnable onFlick, onResize, dispose;
        private float y0 = Float.NaN;
        private final Dress dress;
        private final android.graphics.Paint motifPaint = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Path tile = new android.graphics.Path();
        private final android.graphics.Matrix step = new android.graphics.Matrix();
        private float tileW;
        boolean drift = ValueAnimator.areAnimatorsEnabled(), closing, paused, interactive;
        int beads;
        private long born, scattered = -2000, previous;
        private float phase, originX, originY, fill, tileTop;
        private static final int GRAINS = 240;
        private final float[] seeds = new float[GRAINS * 4];
        private final android.graphics.Paint dust = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Paint wash = new android.graphics.Paint();
        private final android.graphics.Path one = new android.graphics.Path();
        private IslandShake shake;

        @Override protected void onSizeChanged(int w, int h, int oldW, int oldH) {
            super.onSizeChanged(w, h, oldW, oldH);
            if (w <= 0 || h <= 0) return;
            boolean rtl = getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            wash.setShader(new android.graphics.LinearGradient(0, h*.48f, 0, h, alpha(dress.acc, 0),
                    alpha(dress.acc, .22f), android.graphics.Shader.TileMode.CLAMP));
            if (tileW <= 0) return;
            int a0 = alpha(dress.acc, 0f), a1 = alpha(dress.acc, .1f);
            motifPaint.setShader(new android.graphics.LinearGradient(rtl ? w : 0, 0, rtl ? 0 : w, 0,
                    new int[]{a0, a1, a0}, new float[]{.04f, .3f, .78f}, android.graphics.Shader.TileMode.CLAMP));
            android.graphics.RectF bounds = new android.graphics.RectF();
            tile.computeBounds(bounds, true);
            tileTop = (h - bounds.height()) / 2f - bounds.top;
        }
        Island(Context c, Dress d) {
            super(c);
            dress = d;
            setWillNotDraw(false);
            java.util.Random random = new java.util.Random(431);
            for (int i = 0; i < seeds.length; i += 4) {
                seeds[i] = random.nextFloat();
                float y = random.nextFloat();
                seeds[i+1] = random.nextFloat() < .24f ? y*y*.46f : 1 - y*y*.88f;
                seeds[i+2] = random.nextFloat() * 6.283f;
                seeds[i+3] = random.nextFloat();
            }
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
        @Override protected void onAttachedToWindow() {
            super.onAttachedToWindow();
            born = previous = android.os.SystemClock.uptimeMillis();
            if (drift && interactive) {
                shake = new IslandShake(getContext(), () -> scatter(-1, 0));
                shake.listen(true);
            }
        }
        @Override public void onScreenStateChanged(int state) {
            super.onScreenStateChanged(state);
            if (state == SCREEN_STATE_OFF) post(() -> { if (shown == this) remove(); });
        }
        @Override protected void onDetachedFromWindow() {
            if (shake != null) shake.listen(false);
            if (dispose != null) dispose.run();
            super.onDetachedFromWindow();
        }
        private void scatter(float x, float y) {
            if (!drift || closing) return;
            scattered = android.os.SystemClock.uptimeMillis();
            originX = x;
            originY = y;
            invalidate();
        }
        @Override protected void onDraw(android.graphics.Canvas cv) {
            super.onDraw(cv);
            long now = android.os.SystemClock.uptimeMillis();
            float dt = Math.min(.065f, (now - previous) / 1000f);
            previous = now;
            float age = (now - scattered) / 1000f;
            boolean moving = drift && !closing && isAttachedToWindow()
                    && ((!paused && now - born < 300_000) || age < 1.3f);
            if (moving) phase += dt;
            float burst = age < 1.3f ? (float) (16*age*Math.exp(-6*age)) : 0;
            float w = getWidth(), h = getHeight(), u = getResources().getDisplayMetrics().density;
            boolean rtl = getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            fill += (beads / (float) SET - fill) * (moving ? 1 - (float) Math.exp(-9*dt) : 1);
            float edge = w * fill;
            if (edge > 0) cv.drawRect(rtl ? w-edge : 0, 0, rtl ? w : edge, h, wash);
            for (int i = 0; i < seeds.length; i += 4) {
                float d = seeds[i+3], a = seeds[i+2] + phase*(.5f+d);
                float x = seeds[i]*w + (float)Math.sin(a)*8*u, y = seeds[i+1]*h + (float)Math.cos(a*1.4)*3*u;
                if (burst > 0) {
                    double angle = originX < 0 ? a : Math.atan2(y-originY, x-originX) + d - .5;
                    x += Math.cos(angle)*burst*(.25+d)*46*u;
                    y += Math.sin(angle)*burst*(.25+d)*h*.52;
                }
                float at = rtl ? w-x : x, rim = Math.abs(2*y/h-1);
                float bright = edge > 0 ? Math.max(0, 1-Math.abs(at-edge)/(26*u)) : 0;
                float opacity = (dress.light ? .65f : 1)*(.12f+rim*rim*.65f)*(.55f+d*.45f+bright+burst*.55f+(at<edge?.55f:0));
                dust.setColor(alpha(i%20 == 0 ? (dress.light ? 0xff006f73 : 0xff70e3d5) : dress.acc, Math.min(.92f, opacity)));
                cv.drawCircle(x, y, u*(.3f+d*d*.55f)*(1+bright*.48f+burst*.27f), dust);
            }
            if (moving) postInvalidateDelayed(age < 1.3f ? 33 : 50);
            if (tileW <= 0) return;
            float shift = (phase / 15f % 1f) * tileW * (rtl ? -1 : 1);
            for (float x = shift - tileW; x < w + tileW; x += tileW) {
                step.setTranslate(x, tileTop);
                tile.transform(step, one);
                cv.drawPath(one, motifPaint);
            }
        }
        @Override protected void onConfigurationChanged(Configuration config) {
            super.onConfigurationChanged(config);
            if (onResize != null) post(onResize);
            else if (onFlick != null) post(onFlick);
        }
        @Override public boolean onInterceptTouchEvent(android.view.MotionEvent e) {
            switch (e.getActionMasked()) {
                case android.view.MotionEvent.ACTION_DOWN:
                    y0 = e.getRawY();
                    scatter(e.getX(), e.getY());
                    break;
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
        @Override protected void onDetachedFromWindow() {
            if (run != null) { run.cancel(); run = null; }
            super.onDetachedFromWindow();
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

    private static void addCountdown(Context app, String title, long end, String route) {
        if (!onScreen(app)) return;
        Context c = overlayContext(app);
        if (c == null) return;
        WindowManager wm = c.getSystemService(WindowManager.class);
        if (wm == null) return;
        android.app.NotificationManager nm = app.getSystemService(android.app.NotificationManager.class);
        if (nm != null && nm.getCurrentInterruptionFilter() != android.app.NotificationManager.INTERRUPTION_FILTER_ALL) return;
        if (countdownEnd > System.currentTimeMillis() && countdownEnd <= end) return;
        remove();
        JSONObject nudge = Store.config(app).optJSONObject("nudge");
        Dress colors = dress(app, nudge, System.currentTimeMillis());
        Island pill = new Island(c, colors);
        if (nudge != null) pill.drift = pill.drift && nudge.optBoolean("motion", true);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        pill.setPaddingRelative(dp(c, 8), dp(c, 3), dp(c, 3), dp(c, 3));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{colors.bg2, colors.bg});
        bg.setCornerRadius(dp(c, 27));
        bg.setStroke(dp(c, 1), alpha(colors.acc, 0.25f));
        pill.setBackground(bg);
        pill.setClipToOutline(true);
        pill.setElevation(dp(c, 8));

        LinearLayout open = new LinearLayout(c);
        open.setGravity(Gravity.CENTER_VERTICAL);
        open.setMinimumHeight(dp(c, 48));
        open.setBackground(nudgeRipple(c, colors.acc, 0));
        TextView label = new TextView(c);
        label.setText(title);
        label.setTextSize(14);
        label.setTextColor(colors.acc);
        label.setTypeface(app.getResources().getFont(R.font.quicksand_bold));
        label.setPaddingRelative(dp(c, 10), dp(c, 4), dp(c, 6), dp(c, 4));
        TextView timer = new TextView(c);
        timer.setTextSize(16);
        timer.setTextDirection(View.TEXT_DIRECTION_LTR);
        timer.setTypeface(label.getTypeface());
        timer.setFontFeatureSettings("tnum");
        timer.setTextColor(colors.acc);
        open.addView(label, new LinearLayout.LayoutParams(0, -2, 1f));
        open.addView(timer, new LinearLayout.LayoutParams(-2, -2));
        pill.addView(open, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView close = new TextView(c);
        close.setText("×");
        close.setTextSize(20);
        close.setTextColor(colors.t2);
        close.setGravity(Gravity.CENTER);
        close.setBackground(nudgeRipple(c, colors.acc, 0));
        close.setContentDescription(L.t("Dismiss countdown", "إخفاء العد التنازلي"));
        pill.addView(close, new LinearLayout.LayoutParams(dp(c, 48), dp(c, 48)));

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                Math.min(dp(c, 316), metrics(c, wm).width - dp(c, 16)),
                WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(c, 6);
        if (Build.VERSION.SDK_INT >= 30) {
            lp.setFitInsetsTypes(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            lp.setFitInsetsIgnoringVisibility(true);
        }
        pill.onResize = () -> {
            if (shown != pill || !pill.isAttachedToWindow()) return;
            lp.width = Math.min(dp(c, 316), metrics(c, wm).width - dp(c, 16));
            try { wm.updateViewLayout(pill, lp); } catch (RuntimeException e) { remove(); }
        };
        wm.addView(pill, lp);
        owner = wm;
        shown = pill;
        countdownEnd = end;
        Handler h = new Handler(Looper.getMainLooper());
        Runnable clock = new Runnable() {
            @Override public void run() {
                if (shown != pill) return;
                long remaining = end - System.currentTimeMillis();
                if (remaining <= 0 || !allowed(app) || !onScreen(app) || MainActivity.visible) {
                    remove();
                    return;
                }
                long seconds = (remaining + 999) / 1000;
                String value = seconds >= 3600
                        ? String.format(java.util.Locale.US, "%d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
                        : String.format(java.util.Locale.US, "%d:%02d", seconds / 60, seconds % 60);
                timer.setText(L.n(value));
                open.setContentDescription(title + " · " + L.n(value) + " · " + L.t("Open dial", "افتح القرص"));
                h.postDelayed(this, (remaining - 1) % 1000 + 1);
            }
        };
        h.post(clock);
        pill.dispose = () -> h.removeCallbacks(clock);
        pill.onFlick = () -> { if (shown == pill) remove(); };
        close.setOnClickListener(v -> pill.onFlick.run());
        open.setOnClickListener(v -> {
            // Start from the user's tap while this authorised overlay is still visible.
            try { app.startActivity(Scheduler.routeIntent(app, route)); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open countdown", e); }
        });
    }

    private static void remove() {
        View v = shown;
        WindowManager wm = owner;
        shown = null;
        owner = null;
        countdownEnd = 0;
        if (v != null) {
            v.animate().cancel();
            v.setAlpha(0f);
            v.setVisibility(View.INVISIBLE);
            if (wm != null) {
                try { wm.removeView(v); } catch (IllegalArgumentException ignored) { }
            }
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
        try { p = new JSONObject(p.toString()).put("turn", i).put("auto", nudge.optBoolean("auto", true)); } catch (Exception e) { return null; }
        return p;
    }

    /** Android (not the app) posts "Adhkār is displaying over other apps" whenever an overlay shows, on a channel of its
     *  own that the person can switch off for good. That channel exists only once something has been drawn over other
     *  apps, so a single clear pixel is drawn first, then the channel's own page is opened. */
    static void openNote(Context c) {
        final Context app = c.getApplicationContext();
        final Context oc = overlayContext(app);
        final WindowManager wm = oc == null ? null : oc.getSystemService(WindowManager.class);
        final View dot = oc == null ? null : new View(oc);
        final Handler h = new Handler(Looper.getMainLooper());
        if (allowed(app) && wm != null && dot != null) try {
            WindowManager.LayoutParams p = new WindowManager.LayoutParams(1, 1, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, android.graphics.PixelFormat.TRANSLUCENT);
            wm.addView(dot, p);
            h.postDelayed(() -> { try { wm.removeView(dot); } catch (IllegalArgumentException ignored) { } }, 4000);
        } catch (RuntimeException e) { android.util.Log.w("Adhkar", "overlay note", e); }
        h.postDelayed(() -> {
            Intent one = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, "android")
                    .putExtra(Settings.EXTRA_CHANNEL_ID, "com.android.server.wm.AlertWindowNotification - " + c.getPackageName());
            try { c.startActivity(one); }
            catch (RuntimeException e) {
                try { c.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, "android")); }
                catch (RuntimeException ignored) { }
            }
            android.widget.Toast.makeText(app, L.t("Switch this notice off. The floating reminder stays on.", "أوقف هذا الإشعار، ويبقى التذكير العائم يعمل."), android.widget.Toast.LENGTH_LONG).show();
        }, 450);
    }

    static void openSettings(Context c) {
        try { c.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + c.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
    }
}
