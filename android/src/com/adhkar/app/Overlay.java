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
    static Context overlayContext(Context app) {
        if (Build.VERSION.SDK_INT < 30) return app;
        DisplayManager displays = app.getSystemService(DisplayManager.class);
        Display display = displays == null ? null : displays.getDisplay(Display.DEFAULT_DISPLAY);
        return display == null ? null : app.createDisplayContext(display).createWindowContext(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null);
    }

    /** The dhikr island over other apps: Android keeps its status bar above every app's window, so the island drops
     *  from just beneath it, centred on the camera, opening from a bead to its full shape. It goes with the finger: upwards
     *  it lets go, sideways another dhikr comes until the counting begins. Each tap on the words counts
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
        boolean haptics = prefs == null || prefs.optBoolean("haptics", true) && !"off".equals(prefs.optString("touch"));
        /* as firm as was asked: a tick on each count and a click on the eleventh, or one or two steps up from that */
        final String touch = prefs == null ? "light" : prefs.optString("touch", "light");
        final int each = "strong".equals(touch) ? HapticFeedbackConstants.LONG_PRESS
                : "medium".equals(touch) ? HapticFeedbackConstants.CONTEXT_CLICK : HapticFeedbackConstants.CLOCK_TICK;
        final int bead = "light".equals(touch) ? HapticFeedbackConstants.CONTEXT_CLICK : HapticFeedbackConstants.LONG_PRESS;
        final Dress dress = dress(app, prefs, System.currentTimeMillis());
        /* it never counts before you do: it asks, and the first tap begins (or counts one, in tap-only mode) */
        final boolean auto = phrase.optBoolean("auto", true);
        final String ask = auto ? L.t("Tap to begin", "اضغط للبدء") : L.t("Tap to count", "اضغط للعدّ");
        final Say say = new Say(phrase, auto, ask);

        TextView ar = new TextView(c);
        ar.setTextSize(19);
        ar.setTextColor(dress.acc);
        ar.setTypeface(app.getResources().getFont(R.font.amiri_bold));
        ar.setMaxLines(1);
        ar.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        ar.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        TextView line = new TextView(c);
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
        /* the marks below the letters keep clear of the line under them */
        ar.setTranslationY(dp(c, L.ar ? 1 : -1));
        line.setTranslationY(dp(c, L.ar ? 4 : 2));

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
        ring.digits(app.getResources().getFont(R.font.quicksand_bold));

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
        final Morph morph = new Morph(pill, motion, baseElev, words, ring, close);
        pill.setClipChildren(false);

        Metrics m = metrics(c, wm);
        /* A window that is moved and widened is moved first and drawn a moment later: the whole island jumped to the side and
           back as a longer dhikr came. Where the phone can be told which part of a window takes the touch (Android 13), the
           window is as wide as any dhikr may need from the beginning and never moves, and only the island in it does. */
        final boolean fixed = Build.VERSION.SDK_INT >= 33;
        int width = say.set(c, m.width, 0, words, ar, line);
        int left = Math.max(dp(c, 8), Math.min(m.width - width - dp(c, 8), Math.round(m.cameraX - width / 2f)));
        morph.bead = Math.max(dp(c, 15), Math.min(width - dp(c, 15), Math.round(m.cameraX - left)));
        final int[] at = {left, width};
        final android.widget.FrameLayout stage = fixed ? new android.widget.FrameLayout(c) : null;
        final View root = fixed ? stage : pill;
        if (fixed) {
            stage.setClipChildren(false);
            stage.setOutlineProvider(null);
            stage.setElevation(baseElev);   /* only so that the window leaves room for the island's shadow */
            android.widget.FrameLayout.LayoutParams in = new android.widget.FrameLayout.LayoutParams(width, -2, Gravity.TOP | Gravity.LEFT);
            stage.addView(pill, in);
        }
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

        line.setMaxLines(2);
        final int[] wide = {width};
        /* the window: from the left edge of the widest island to its right */
        final java.util.function.Consumer<Metrics> room = now -> {
            int most = Math.min(dp(ctx, 352), now.width - dp(ctx, 16));
            lp.width = Math.max(most, at[1]);
            lp.x = Math.max(dp(ctx, 8), Math.min(now.width - lp.width - dp(ctx, 8), Math.round(now.cameraX - lp.width / 2f)));
        };
        final Runnable put = () -> {
            android.widget.FrameLayout.LayoutParams in = (android.widget.FrameLayout.LayoutParams) pill.getLayoutParams();
            in.width = at[1];
            in.leftMargin = Math.max(0, at[0] - lp.x);
            pill.setLayoutParams(in);
        };
        if (fixed) {
            room.accept(m);
            put.run();
            pill.addOnLayoutChangeListener((v, l, t, r, b, a1, a2, a3, a4) -> touchOnly(stage, l, t, r, b));
            pill.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
                @Override public void onViewAttachedToWindow(View v) {
                    v.post(() -> touchOnly(stage, v.getLeft(), v.getTop(), v.getRight(), v.getBottom()));
                }
                @Override public void onViewDetachedFromWindow(View v) { }
            });
        }
        pill.onResize = () -> {
            if (shown != root || !pill.isAttachedToWindow()) return;
            Metrics changed = metrics(ctx, wm);
            at[1] = Math.min(wide[0], changed.width - dp(ctx, 16));
            at[0] = Math.max(dp(ctx, 8), Math.min(changed.width - at[1] - dp(ctx, 8), Math.round(changed.cameraX - at[1] / 2f)));
            morph.bead = Math.max(dp(ctx, 15), Math.min(at[1] - dp(ctx, 15), Math.round(changed.cameraX - at[0])));
            ar.setMaxLines(3);
            line.setMaxLines(2);
            if (fixed) {
                int x = lp.x, w = lp.width;
                room.accept(changed);
                put.run();
                if (lp.x == x && lp.width == w) return;   /* the same screen: nothing but the island changes */
            } else { lp.x = at[0]; lp.width = at[1]; }
            try { wm.updateViewLayout(root, lp); } catch (RuntimeException e) { remove(); }
        };
        wm.addView(root, lp);
        owner = wm;
        shown = root;
        /* on screen now: the turn moves on and the clock starts from here, shared with the app */
        if (phrase.has("turn"))
            Store.prefs(app).edit().putInt("nudgeTurn", phrase.optInt("turn") + 1).putLong("nudgeLast", System.currentTimeMillis()).apply();
        morph.open();
        pill.lap(500);

        Handler h = new Handler(Looper.getMainLooper());
        /* away again: the island dissolves smoothly to full transparency as it folds back into the camera,
           reaching alpha 0 a couple of frames before removeView so SurfaceFlinger never flashes a final frame.
           Closing on its own (a finished set, a quiet while) it settles more slowly, the words softening first;
           flicked away or closed, it goes at once */
        final boolean[] soft = {true};
        Runnable gone = () -> {
            if (!on(pill) || pill.closing) return;
            pill.closing = true;
            pill.rest();
            words.setClickable(false);
            ring.setClickable(false);
            morph.close(soft[0]);
        };
        pill.dispose = () -> {
            morph.stop();
            h.removeCallbacksAndMessages(null);
        };
        h.postDelayed(gone, 14000);
        pill.onFlick = () -> { h.removeCallbacks(gone); soft[0] = false; gone.run(); };
        close.setOnClickListener(v -> { h.removeCallbacks(gone); soft[0] = false; gone.run(); });
        ring.setOnLongClickListener(v -> {
            if (!on(pill)) return false;
            h.removeCallbacks(gone);
            /* Start activity while this authorised overlay is still visible (required for Android 14-16 BAL);
               MainActivity.onResume() dismisses it immediately, with a short fallback if launch is cancelled. */
            try { app.startActivity(Scheduler.routeIntent(app, "#/tracker")); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open tracker", e); }
            h.postDelayed(() -> { if (on(pill)) remove(); }, 300);
            return true;
        });
        /* every tap on the words counts one more, up to a set of 33: the ring fills and shows how many, the island
           stays while the counting goes on, and at the end of the set it glows once and folds away */
        final int[] count = {0};
        /* a round at your pace: one each turn of the dhikr's own time, as the computer's ring does; 0 not pacing,
           1 pacing, 2 paused */
        final int[] pacing = {0};
        final Runnable[] beat = new Runnable[1];
        final Runnable countOne = () -> {
            if (!on(pill) || pill.closing || count[0] >= SET) return;
            int n = ++count[0];
            boolean full = n >= SET;
            if (!auto) Store.bumpNudge(app, say.id, 1);

            if (haptics) words.performHapticFeedback(full && Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM
                    : n % 11 == 0 ? bead : each);
            glyph.setVisibility(View.GONE);
            line.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, say.normal);
            line.setText(full && L.ar ? "حُسبت" : say.sub);
            line.setTextColor(dress.t2);
            if (full && auto) {
                pacing[0] = 3;
                h.removeCallbacks(beat[0]);
                h.removeCallbacks(gone);
                badge.setVisibility(View.GONE);
                String confirm = L.t("Confirm ", "تأكيد ") + num(n);
                line.setText(confirm);
                words.setContentDescription(say.arabic + " · " + confirm);
                ring.setContentDescription(confirm);
                line.announceForAccessibility(confirm);
                ring.count(n, num(n), false);
                h.postDelayed(gone, 60000);
                return;
            }
            ring.count(n, num(n), motion);
            pill.beads = n;
            pill.invalidate();
            if (pacing[0] == 0) ring.setContentDescription(ask + " · " + num(n));
            if (full || pacing[0] == 0) line.announceForAccessibility(full ? L.t("Counted " + n, "حُسبت " + num(n)) : num(n) + " / " + num(SET));
            h.removeCallbacks(gone);
            if (full) {
                badge.setVisibility(View.GONE);
                ring.setContentDescription(num(SET) + " / " + num(SET));
                words.setContentDescription(say.arabic);
                pacing[0] = 0;
                h.removeCallbacks(beat[0]);
                words.setClickable(false);
                ring.setClickable(false);
                face.setStroke(dp(ctx, 1), alpha(dress.acc, 0.45f));
                pill.lap(0);
                h.postDelayed(gone, 2400);
            } else if (pacing[0] == 0) h.postDelayed(gone, 8000);
        };
        final long[] due = {0}, remaining = {say.rep};
        final Runnable describe = () -> {
            boolean paused = pacing[0] == 2;
            String label = L.t(paused ? "Continue" : "Pause", paused ? "متابعة" : "إيقاف مؤقت")
                    + " · " + num(count[0]) + " / " + num(SET);
            ring.setContentDescription(label);
            words.setContentDescription(say.arabic + " · " + label);
        };
        beat[0] = () -> {
            if (pacing[0] != 1 || !on(pill) || pill.closing) return;
            if (!onScreen(app) || MainActivity.visible || !allowed(app)) { remove(); return; }
            countOne.run();
            if (pacing[0] == 1 && count[0] < SET) {
                describe.run();
                /* timed from the one before it, so a late turn never slows the round */
                due[0] = Math.max(android.os.SystemClock.uptimeMillis(), due[0] + say.rep);
                h.postAtTime(beat[0], due[0]);
            }
        };
        final Runnable toggle = () -> {
            long now = android.os.SystemClock.uptimeMillis();
            h.removeCallbacks(beat[0]);
            h.removeCallbacks(gone);
            boolean pause = pacing[0] == 1;
            if (pause) {
                remaining[0] = Math.max(160, Math.min(say.rep, due[0] - now));
                h.postDelayed(gone, 60_000);
            } else {
                due[0] = now + remaining[0];
                h.postAtTime(beat[0], due[0]);
            }
            pacing[0] = pause ? 2 : 1;
            pill.paused = pause;
            pill.invalidate();
            glyph.setVisibility(View.GONE);
            ring.count(count[0], num(count[0]), false);
            badge.setVisibility(View.VISIBLE);
            badge.setText(pause ? "▶" : "Ⅱ");
            line.setText(pause ? L.t("Paused · Continue", "متوقف · متابعة") : say.sub);
            line.setTextColor(pause ? dress.acc : dress.t2);
            describe.run();
        };
        ring.setOnClickListener(v -> {
            if (on(pill) && !pill.closing && pacing[0] == 3) {
                pacing[0] = 0;
                Store.bumpNudge(app, say.id, count[0]);
                line.setText(L.t("Counted", "حُسبت"));
                h.removeCallbacks(gone);
                h.postDelayed(gone, 700);
                return;
            }
            if (!on(pill) || pill.closing || count[0] >= SET) return;
            if (pacing[0] == 0 && !auto) { countOne.run(); return; }
            if (haptics && pacing[0] == 0) v.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
            toggle.run();
            if (pacing[0] == 1) line.announceForAccessibility(L.t("Counting 33 at your pace", "يُعدّ ٣٣ على مهلك"));
        });
        words.setOnClickListener(v -> {
            if (pacing[0] == 3) { ring.performClick(); return; }
            if (!on(pill) || pill.closing || count[0] >= SET) return;
            if (auto || pacing[0] != 0) ring.performClick(); else countOne.run();
        });
        /* sideways, before the counting begins: the words go with the finger, and another dhikr comes in their place */
        pill.words = words;
        pill.free = () -> on(pill) && !pill.closing && count[0] == 0 && pacing[0] == 0;
        /* the one that follows is read before it is asked for, its letters already shaped: a swipe waits for nothing */
        final JSONObject[] after = {null};
        final Runnable ready = () -> {
            after[0] = next(app, prefs);
            if (after[0] == null) return;
            ar.getPaint().measureText(after[0].optString("ar"));
            line.getPaint().measureText(after[0].optString("tr"));
        };
        h.postDelayed(ready, 900);
        pill.onSide = dir -> {
            h.removeCallbacks(ready);
            if (after[0] == null) after[0] = next(app, prefs);
            final JSONObject other = after[0];
            after[0] = null;
            if (other == null) { pill.settle(); return; }
            if (haptics) words.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
            h.removeCallbacks(gone);
            Runnable swap = () -> {
                if (!on(pill) || pill.closing) return;
                Metrics now = metrics(ctx, wm);
                say.of(other, auto, ask);
                remaining[0] = say.rep;
                int was = at[0], had = at[1];
                wide[0] = say.set(ctx, now.width, had, words, ar, line);
                if (wide[0] != had) pill.onResize.run(); else { ar.setMaxLines(3); line.setMaxLines(2); }
                if (motion && at[1] > had) morph.grow(was - at[0], at[0] + at[1] - was - had, ring, close, words);
                Store.prefs(app).edit().putInt("nudgeTurn", other.optInt("turn") + 1).putLong("nudgeLast", System.currentTimeMillis()).apply();
                words.animate().cancel();
                words.setTranslationX(motion ? -dir * dp(ctx, 16) : 0);
                words.setAlpha(motion ? .3f : 1f);
                /* the wait and the softness it opened with are not for this */
                if (Build.VERSION.SDK_INT >= 31) words.setRenderEffect(null);
                words.setTranslationY(0f);
                words.animate().setUpdateListener(null).setStartDelay(0).translationX(0).alpha(1f).setDuration(motion ? 90 : 0)
                        .setInterpolator(new android.view.animation.PathInterpolator(0.18f, 0.92f, 0.28f, 1f)).start();
                h.postDelayed(gone, 14000);
                h.postDelayed(ready, 120);
            };
            /* the finger has already carried the old words off: the new ones come at once */
            swap.run();
        };
    }

    /** One dhikr as the island says it: its Arabic, the line beneath, what it asks, and its own pace. */
    private static final class Say {
        String id, arabic, sub, wait, ask, tr;
        long rep;
        float normal;
        Say(JSONObject p, boolean auto, String ask) { of(p, auto, ask); }
        void of(JSONObject p, boolean auto, String ask) {
            id = p.optString("id");
            arabic = p.optString("ar");
            tr = L.ar ? "" : p.optString("tr");
            String en = L.ar ? "" : p.optString("en").replaceAll("\\.$", "");
            sub = L.ar ? (auto ? "اضغط للإيقاف" : ask) : tr.isEmpty() ? en : !en.isEmpty() && (tr + en).length() <= 34 ? tr + " · " + en : tr;
            this.ask = ask;
            wait = L.ar || tr.isEmpty() ? ask : tr + " · " + ask;
            rep = Math.max(325, p.optLong("ms", 2000));
        }
        /** Puts the words in place and gives the width they need, kept between a small island (or the one already open) and
         *  the screen's edges. The prompt is not one of them: it is set smaller to fit the words' own line, and the line
         *  takes its full size back as counting begins, so neither the width nor the height ever changes. */
        int set(Context c, int screen, int least, View words, TextView ar, TextView line) {
            ar.setText(arabic);
            ar.setTextSize(19);
            ar.setMaxLines(1);
            line.setTextSize(11);
            line.setMaxLines(1);
            line.setMinHeight(0);
            words.setContentDescription(L.ar ? arabic + " · " + ask : wait);
            int most = screen - dp(c, 16), rest = dp(c, 12 + 8 + 4 + 2 + 44 + 44 + 2);
            float need = Math.max(ar.getPaint().measureText(arabic), line.getPaint().measureText(sub));
            int width = Math.max(Math.min(Math.max(least, dp(c, 208)), most), Math.min(Math.min(dp(c, 352), most), (int) Math.ceil(need) + rest));
            /* where the meaning leaves no room, the transliteration keeps its size and the meaning steps out first; then a
               line still wider than its room is set smaller, half a point at a time, down to a readable floor */
            int room = width - rest;
            if (!L.ar && !tr.isEmpty() && line.getPaint().measureText(sub) > room) sub = tr;
            fit(ar, arabic, room, 14);
            fit(line, sub, room, 10);
            if (ar.getPaint().measureText(arabic) > room) ar.setMaxLines(3);
            normal = line.getTextSize();
            line.setMinHeight(line.getPaint().getFontMetricsInt(null));
            line.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
            line.setText(wait);
            fit(line, wait, room, 9);
            if (line.getPaint().measureText(wait) > room) {
                line.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, normal);
                fit(line, ask, room, 9);
                line.setText(ask);
            }
            line.setMaxLines(2);
            return width;
        }
    }

    /** The island opens as a drop of light let down from the camera: it runs out to its width, then fills to its height, and
     *  the words come into focus one after another; the shadow follows its outline. Letting go, it folds back the same way,
     *  and is wholly clear a frame or two before its window goes, so nothing flashes. */
    private static final class Morph {
        private final Island pill;
        private final View[] content;
        private final boolean motion;
        private final float elevation;
        private float k, more, before, after;
        private ValueAnimator run, wider;
        int bead;
        Morph(Island pill, boolean motion, float elevation, View... content) {
            this.pill = pill; this.motion = motion; this.elevation = elevation; this.content = content;
            k = motion ? 0f : 1f;
            if (motion) for (View v : content) v.setAlpha(0f);
            pill.morph = this;
            pill.setOutlineProvider(new android.view.ViewOutlineProvider() {
                @Override public void getOutline(View v, android.graphics.Outline o) {
                    float w = v.getWidth(), h = v.getHeight(), x = bead > 0 ? bead : w / 2f;
                    float drop = ease(k / 0.24f), run = ease((k - 0.24f) / 0.4f), fill = ease((k - 0.62f) / 0.38f);
                    float half = lerp(dp(v.getContext(), 4), dp(v.getContext(), 15), drop);
                    float tall = lerp(lerp(half, dp(v.getContext(), 20), run), h / 2f, fill), cy = lerp(half, h / 2f, drop);
                    /* room just made at either end is taken up as it opens to it */
                    float l = lerp(x - half, before * more, run), r = lerp(x + half, w - after * more, run);
                    o.setRoundRect(Math.round(l), Math.round(cy - tall), Math.round(r), Math.round(cy + tall),
                            Math.min(tall, dp(v.getContext(), 27)));
                }
            });
            pill.setClipToOutline(true);
        }
        private static float ease(float t) { t = Math.max(0f, Math.min(1f, t)); return t * t * (3f - 2f * t); }
        void open() {
            if (!motion) return;
            run = ValueAnimator.ofFloat(0f, 1f);
            run.setDuration(680);
            run.setInterpolator(new android.view.animation.PathInterpolator(0.25f, 0.35f, 0.4f, 1f));
            run.addUpdateListener(a -> { k = (float) a.getAnimatedValue(); pill.invalidateOutline(); });
            run.start();
            for (int i = 0; i < content.length; i++) focus(content[i], 270 + i * 60);
        }
        private void focus(View v, long wait) {
            v.setTranslationY(dp(v.getContext(), 3));
            v.animate().alpha(1f).translationY(0f).setStartDelay(wait).setDuration(300)
                    .setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f));
            if (Build.VERSION.SDK_INT >= 31) {
                float soft = dp(v.getContext(), 6);
                v.setRenderEffect(android.graphics.RenderEffect.createBlurEffect(soft, soft, android.graphics.Shader.TileMode.DECAL));
                v.animate().setUpdateListener(a -> {
                    float b = soft * (1f - a.getAnimatedFraction());
                    v.setRenderEffect(b < 0.6f ? null : android.graphics.RenderEffect.createBlurEffect(b, b, android.graphics.Shader.TileMode.DECAL));
                });
            }
            v.animate().start();
        }
        /** a wider dhikr: the two ends run out to their new places, with what stands at them */
        void grow(int start, int end, View ring, View close, View words) {
            before = Math.max(0, start);
            after = Math.max(0, end);
            boolean rtl = pill.getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            if (wider != null) wider.cancel();
            wider = ValueAnimator.ofFloat(1f, 0f);
            wider.setDuration(150);
            wider.setInterpolator(new android.view.animation.DecelerateInterpolator(1.8f));
            wider.addUpdateListener(a -> {
                more = (float) a.getAnimatedValue();
                float by = rtl ? before * more : -after * more;
                ring.setTranslationX(by);
                close.setTranslationX(by);
                pill.invalidateOutline();
            });
            more = 1f;
            wider.start();
        }
        /** soft: it closes of itself, and settles more slowly; sent away, it goes at once */
        void close(boolean soft) {
            stop();
            if (!motion || !pill.isAttachedToWindow()) { remove(); return; }
            for (View v : content) {
                v.animate().cancel();
                v.animate().setUpdateListener(null).alpha(0f).setStartDelay(0).setDuration(soft ? 220 : 110).start();
            }
            run = ValueAnimator.ofFloat(k, 0f);
            run.setStartDelay(soft ? 60 : 0);
            run.setDuration(soft ? 600 : 300);
            run.setInterpolator(new android.view.animation.PathInterpolator(0.4f, 0f, 0.4f, 1f));
            run.addUpdateListener(a -> {
                k = (float) a.getAnimatedValue();
                float fade = Math.max(0f, Math.min(1f, (k - 0.05f) / 0.2f));
                pill.setAlpha(fade);
                pill.setElevation(elevation * fade);
                pill.invalidateOutline();
            });
            run.addListener(new android.animation.AnimatorListenerAdapter() {
                private boolean cut;
                @Override public void onAnimationCancel(android.animation.Animator a) { cut = true; }
                @Override public void onAnimationEnd(android.animation.Animator a) { if (!cut && on(pill)) remove(); }
            });
            run.start();
        }
        void stop() { if (run != null) run.cancel(); if (wider != null) wider.cancel(); }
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
        /* sideways: whether another dhikr may come, which words go with the finger, and what to do */
        java.util.function.BooleanSupplier free;
        java.util.function.IntConsumer onSide;
        View words;
        Morph morph;
        private float y0 = Float.NaN, x0;
        private long down;
        private int axis;   /* 0 undecided, 1 across, 2 up */
        private long lapAt = -1;
        private final android.graphics.Paint light = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Matrix turn = new android.graphics.Matrix();
        private final android.graphics.RectF rim = new android.graphics.RectF();
        private final Dress dress;
        private final android.graphics.Paint motifPaint = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Path tile = new android.graphics.Path(), tiles = new android.graphics.Path();
        private final android.graphics.Matrix step = new android.graphics.Matrix();
        private float tileW;
        boolean drift = ValueAnimator.areAnimatorsEnabled(), closing, paused, interactive;
        int beads;
        float gone;
        private long born, previous;
        private float fill, tileTop;
        private static final int FADE = 16;
        private final StarDust grains = new StarDust();
        private final android.graphics.Paint dust = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG | android.graphics.Paint.FILTER_BITMAP_FLAG);
        private final android.graphics.Paint wash = new android.graphics.Paint();
        /* the brightest few are stars with a glow about them, drawn once at the screen's own sharpness */
        private android.graphics.Bitmap star, starTeal;
        private final android.graphics.RectF spot = new android.graphics.RectF();
        private IslandShake shake;

        @Override protected void onSizeChanged(int w, int h, int oldW, int oldH) {
            super.onSizeChanged(w, h, oldW, oldH);
            if (w <= 0 || h <= 0) return;
            boolean rtl = getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            int bright = dress.light ? dress.acc : 0xffffffff;
            light.setStyle(android.graphics.Paint.Style.STROKE);
            light.setStrokeWidth(getResources().getDisplayMetrics().density * 1.6f);
            light.setShader(new android.graphics.SweepGradient(w / 2f, h / 2f,
                    new int[]{alpha(dress.acc, 0), alpha(dress.acc, 0), alpha(dress.acc, .5f), dress.acc, bright, alpha(dress.acc, 0)},
                    new float[]{0, .58f, .8f, .94f, .985f, 1f}));
            wash.setShader(new android.graphics.LinearGradient(0, h*.48f, 0, h, alpha(dress.acc, 0),
                    alpha(dress.acc, .22f), android.graphics.Shader.TileMode.CLAMP));
            if (tileW <= 0) return;
            int a0 = alpha(dress.acc, 0f), a1 = alpha(dress.acc, .1f);
            motifPaint.setShader(new android.graphics.LinearGradient(rtl ? w : 0, 0, rtl ? 0 : w, 0,
                    new int[]{a0, a1, a0}, new float[]{.04f, .3f, .78f}, android.graphics.Shader.TileMode.CLAMP));
            android.graphics.RectF bounds = new android.graphics.RectF();
            tile.computeBounds(bounds, true);
            tileTop = (h - bounds.height()) / 2f - bounds.top;
            /* the whole row as one shape, moved along as one */
            tiles.reset();
            for (float x = -tileW; x < w + 2 * tileW; x += tileW) {
                step.setTranslate(x, tileTop);
                tiles.addPath(tile, step);
            }
        }
        Island(Context c, Dress d) {
            super(c);
            dress = d;
            setWillNotDraw(false);
            float u = c.getResources().getDisplayMetrics().density;
            star = star(d.acc, u, d.light);
            starTeal = star(d.light ? 0xff006f73 : 0xff70e3d5, u, d.light);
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
        /** A four-pointed star in its own soft light. */
        private static android.graphics.Bitmap star(int color, float u, boolean light) {
            int px = Math.max(24, Math.round(14 * u));
            float m = px / 2f, arm = px * .3f, waist = px * .035f;
            android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(px, px, android.graphics.Bitmap.Config.ARGB_8888);
            android.graphics.Canvas cv = new android.graphics.Canvas(b);
            android.graphics.Paint q = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            q.setShader(new android.graphics.RadialGradient(m, m, m, new int[]{alpha(color, light ? .24f : .5f), alpha(color, light ? .07f : .14f), alpha(color, 0)},
                    new float[]{0, .38f, 1}, android.graphics.Shader.TileMode.CLAMP));
            cv.drawCircle(m, m, m, q);
            q.setShader(null);
            q.setColor(color);
            android.graphics.Path s = new android.graphics.Path();
            for (int i = 0; i < 4; i++) {
                double a = Math.PI / 2 * i, n = a + Math.PI / 4;
                float ax = m + arm * (float) Math.cos(a), ay = m + arm * (float) Math.sin(a), nx = m + waist * 1.9f * (float) Math.cos(n), ny = m + waist * 1.9f * (float) Math.sin(n);
                if (i == 0) s.moveTo(ax, ay); else s.lineTo(ax, ay);
                s.lineTo(nx, ny);
            }
            s.close();
            cv.drawPath(s, q);
            return b;
        }
        @Override protected void onAttachedToWindow() {
            super.onAttachedToWindow();
            born = previous = android.os.SystemClock.uptimeMillis();
            if (drift && interactive) {
                shake = new IslandShake(getContext(), getDisplay(), (x, y, flick) -> {
                    if (!drift || closing) return;
                    boolean still = grains.stir == 0;
                    grains.sway(x, y);
                    if (flick > 0) grains.flick(x, y, flick);
                    if (still) { previous = android.os.SystemClock.uptimeMillis(); invalidate(); }
                });
                shake.listen(true);
            }
        }
        @Override public void onScreenStateChanged(int state) {
            super.onScreenStateChanged(state);
            if (state == SCREEN_STATE_OFF) post(() -> { if (on(this)) remove(); });
        }
        @Override protected void onDetachedFromWindow() {
            rest();
            if (dispose != null) dispose.run();
            super.onDetachedFromWindow();
        }
        /* nothing to follow any more: the sensor sleeps */
        void rest() { if (shake != null) shake.listen(false); }
        /* the finger comes down on the glass */
        private void scatter(float x, float y) {
            if (!drift || closing) return;
            float u = getResources().getDisplayMetrics().density;
            if (grains.stir == 0) previous = android.os.SystemClock.uptimeMillis();
            grains.press(x / u, y / u);
            invalidate();
        }
        @Override protected void onDraw(android.graphics.Canvas cv) {
            super.onDraw(cv);
            long now = android.os.SystemClock.uptimeMillis();
            float dt = Math.min(.065f, (now - previous) / 1000f);
            previous = now;
            boolean alive = drift && !closing && isAttachedToWindow(), moving = alive && !paused && now - born < 300_000,
                    astir = alive && grains.stir > 0;
            float w = getWidth(), h = getHeight(), u = getResources().getDisplayMetrics().density;
            boolean rtl = getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            fill += (Math.max(gone, beads / (float) SET) - fill) * (moving || astir ? 1 - (float) Math.exp(-9*dt) : 1);
            float edge = w * fill;
            if (edge > 0) {
                /* the light runs out softly ahead of the count, never as a line across the words */
                float soft = Math.min(edge, 56*u), slice = soft / FADE;
                wash.setAlpha(255);
                cv.drawRect(rtl ? w-edge+soft : 0, 0, rtl ? w : edge-soft, h, wash);
                for (int i = 0; i < FADE; i++) {
                    float from = edge - soft + i*slice, t = 1 - (i + .5f) / FADE;
                    if (fill < .995f) wash.setAlpha(Math.round(255 * t*t*(3 - 2*t)));
                    cv.drawRect(rtl ? w-from-slice : from, 0, rtl ? w-from : from+slice, h, wash);
                }
            }
            grains.step(alive ? dt : 0, w / u, h / u, moving || astir);
            float stir = grains.stir;
            for (int i = 0; i < StarDust.N; i++) {
                float d = grains.depth[i], x = grains.x[i]*u, y = grains.y[i]*u;
                if (x < -4*u || x > w+4*u) continue;
                float at = rtl ? w-x : x, rim = Math.abs(2*y/h-1);
                float bright = edge > 0 ? Math.max(0, 1-Math.abs(at-edge)/(26*u)) : 0;
                float opacity = Math.min(.95f, (dress.light ? .65f : 1)*(.12f+rim*rim*.65f)*(.55f+d*.45f+bright+stir*.6f+(at<edge?.55f:0))*grains.shine(i));
                float r = u*(.3f+d*d*.55f)*(1+bright*.48f+stir*.25f);
                boolean teal = i%20 == 0;
                if (d > .9f) {
                    float half = r*4.6f;
                    dust.setColor(alpha(0xffffffff, Math.min(1, opacity*1.25f)));
                    spot.set(x-half, y-half, x+half, y+half);
                    cv.drawBitmap(teal ? starTeal : star, null, spot, dust);
                } else {
                    dust.setColor(alpha(teal ? (dress.light ? 0xff006f73 : 0xff70e3d5) : dress.acc, opacity));
                    cv.drawCircle(x, y, r, dust);
                }
            }
            /* every frame the screen has while something is astir; a slow drift needs half of them, and rest needs none */
            if (lapping(now) || astir) postInvalidateOnAnimation();
            else if (moving) postInvalidateDelayed(interactive ? 32 : 50);
            if (tileW <= 0) return;
            float shift = (grains.phase / 15f % 1f) * tileW * (rtl ? -1 : 1);
            step.setTranslate(-shift, 0);
            motifPaint.getShader().setLocalMatrix(step);
            cv.save();
            cv.translate(shift, 0);
            cv.drawPath(tiles, motifPaint);
            cv.restore();
        }
        /** One lap of light along the edge: as it arrives, and when what it counts is whole. */
        void lap(long wait) {
            if (!drift) return;
            lapAt = android.os.SystemClock.uptimeMillis() + wait;
            invalidate();
        }
        private static final int LAP = 1300;
        private boolean lapping(long now) { return lapAt >= 0 && !closing && now < lapAt + LAP; }
        @Override protected void dispatchDraw(android.graphics.Canvas cv) {
            super.dispatchDraw(cv);
            long now = android.os.SystemClock.uptimeMillis();
            if (!lapping(now) || now < lapAt) return;
            float t = (now - lapAt) / (float) LAP, go = t * t * (3 - 2 * t), half = light.getStrokeWidth() / 2f;
            turn.setRotate(-90 + 360 * go, getWidth() / 2f, getHeight() / 2f);
            light.getShader().setLocalMatrix(turn);
            light.setAlpha(Math.round(255 * Math.min(1, Math.min(t / .18f, (1 - t) / .3f))));
            rim.set(half, half, getWidth() - half, getHeight() - half);
            float r = Math.min(getHeight() / 2f, dp(getContext(), 26));
            cv.drawRoundRect(rim, r, r, light);
        }
        /** the finger let go before it went far enough: it springs back */
        void settle() {
            android.view.animation.Interpolator back = new android.view.animation.OvershootInterpolator(1.6f);
            animate().scaleX(1f).scaleY(1f).setDuration(280).setInterpolator(back).start();
            if (words != null) words.animate().setStartDelay(0).translationX(0).alpha(1f).setDuration(200).setInterpolator(back).start();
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
                    x0 = e.getRawX();
                    down = e.getEventTime();
                    axis = 0;
                    scatter(e.getX(), e.getY());
                    break;
                case android.view.MotionEvent.ACTION_MOVE:
                    return follow(e);
                default: y0 = Float.NaN;
            }
            return false;
        }
        /* a finger on its way sideways presses nothing: no glow behind a swipe */
        @Override public boolean shouldDelayChildPressedState() { return true; }
        @Override public boolean onTouchEvent(android.view.MotionEvent e) {
            switch (e.getActionMasked()) {
                case android.view.MotionEvent.ACTION_DOWN: return true;
                case android.view.MotionEvent.ACTION_MOVE: follow(e); return true;
                case android.view.MotionEvent.ACTION_UP:
                case android.view.MotionEvent.ACTION_CANCEL:
                    if (Float.isNaN(y0)) return true;
                    boolean up = e.getActionMasked() == android.view.MotionEvent.ACTION_UP;
                    float dx = e.getRawX() - x0, dy = e.getRawY() - y0, u = getResources().getDisplayMetrics().density;
                    float ms = Math.max(1, e.getEventTime() - down);
                    y0 = Float.NaN;
                    if (up && axis == 2 && onFlick != null && (dy < -30 * u || dy < -12 * u && -dy / u / ms > .4f)) { onFlick.run(); return true; }
                    if (up && axis == 1 && onSide != null && free.getAsBoolean()
                            && (Math.abs(dx) > 44 * u || Math.abs(dx) > 16 * u && Math.abs(dx) / u / ms > .4f)) { onSide.accept(dx < 0 ? -1 : 1); return true; }
                    if (axis != 0) settle();
                    return true;
                default: return false;
            }
        }
        /* it goes with the finger: upwards it narrows towards the camera, and far enough it goes; sideways its words go along */
        private boolean follow(android.view.MotionEvent e) {
            if (Float.isNaN(y0) || closing) return false;
            float dx = e.getRawX() - x0, dy = e.getRawY() - y0, u = getResources().getDisplayMetrics().density;
            if (axis == 0) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) < 8 * u) return false;
                axis = Math.abs(dx) > Math.abs(dy) ? 1 : 2;
                animate().cancel();
            }
            if (axis == 2) {
                float far = Math.max(0, Math.min(1, -dy / (72 * u)));
                if (drift) {
                    setPivotX(morph != null && morph.bead > 0 ? morph.bead : getWidth() / 2f);
                    setPivotY(0);
                    setScaleX(1 - .16f * far);
                    setScaleY(1 - .1f * far);
                }
                if (far >= 1 && onFlick != null) { y0 = Float.NaN; onFlick.run(); }
            } else if (words != null && free != null && free.getAsBoolean()) {
                /* far enough, the next one comes under the finger: it need not be lifted first */
                if (Math.abs(dx) > 48 * u && onSide != null) { y0 = Float.NaN; onSide.accept(dx < 0 ? -1 : 1); return true; }
                words.setTranslationX(dx * .7f);
                words.setAlpha(Math.max(.12f, 1 - Math.abs(dx) / (64 * u)));
            }
            return true;
        }
    }

    /** Continuous progress for the current round. */
    private static final class Ring extends android.widget.FrameLayout {
        private final android.graphics.Paint bead = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG),
                ink = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG),
                tick = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        private final android.graphics.Path whole = new android.graphics.Path(), part = new android.graphics.Path();
        private final android.graphics.PathMeasure along = new android.graphics.PathMeasure();
        private final int accent;
        private String now = "", was = "";
        private int n;
        private float roll = 1, done;
        private ValueAnimator run, end;
        Ring(Context c, int accent) {
            super(c);
            this.accent = accent;
            setWillNotDraw(false);
            float u = c.getResources().getDisplayMetrics().density;
            ink.setColor(accent);
            ink.setTextAlign(android.graphics.Paint.Align.CENTER);
            ink.setTextSize(android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, 13, c.getResources().getDisplayMetrics()));
            tick.setColor(accent);
            tick.setStyle(android.graphics.Paint.Style.STROKE);
            tick.setStrokeWidth(2.3f * u);
            tick.setStrokeCap(android.graphics.Paint.Cap.ROUND);
            tick.setStrokeJoin(android.graphics.Paint.Join.ROUND);
            whole.moveTo(-5.4f * u, .5f * u);
            whole.lineTo(-1.6f * u, 4.3f * u);
            whole.lineTo(5.6f * u, -4 * u);
            along.setPath(whole, false);
        }
        void digits(android.graphics.Typeface face) { ink.setTypeface(face); }
        void count(int to, String text, boolean motion) {
            if (run != null) run.cancel();
            was = now;
            now = text;
            n = to;
            roll = 1;
            if (motion) {
                run = ValueAnimator.ofFloat(0f, 1f);
                run.setDuration(260);
                run.setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f));
                run.addUpdateListener(v -> { roll = (float) v.getAnimatedValue(); invalidate(); });
                run.start();
            }
            if (to >= SET) {
                if (!motion) done = 1;
                else {
                    end = ValueAnimator.ofFloat(0f, 1f);
                    end.setStartDelay(460);
                    end.setDuration(520);
                    end.addUpdateListener(v -> { done = (float) v.getAnimatedValue(); invalidate(); });
                    end.start();
                }
            }
            invalidate();
        }
        @Override protected void onDetachedFromWindow() {
            if (run != null) { run.cancel(); run = null; }
            if (end != null) { end.cancel(); end = null; }
            super.onDetachedFromWindow();
        }
        @Override protected void onDraw(android.graphics.Canvas cv) {
            super.onDraw(cv);
            float u = getResources().getDisplayMetrics().density, r = 16.6f * u, cx = getWidth() / 2f, cy = getHeight() / 2f;
            bead.setStyle(android.graphics.Paint.Style.STROKE);
            bead.setStrokeWidth(2 * u);
            bead.setStrokeCap(android.graphics.Paint.Cap.ROUND);
            bead.setColor(alpha(accent, .26f));
            cv.drawCircle(cx, cy, r, bead);
            bead.setColor(accent);
            if (n > 0) cv.drawArc(cx-r, cy-r, cx+r, cy+r, -90f,
                    (L.ar ? -360f : 360f) * (n - 1 + roll) / SET, false, bead);
            if (now.isEmpty()) return;
            float base = cy - (ink.descent() + ink.ascent()) / 2f, move = 9 * u, clear = 1 - Math.min(1, done * 2.6f);
            if (roll < 1 && !was.isEmpty()) {
                ink.setAlpha(Math.round(255 * Math.max(0, 1 - roll * 1.3f) * clear));
                cv.drawText(was, cx, base - move * roll, ink);
            }
            ink.setAlpha(Math.round(255 * roll * clear));
            cv.drawText(now, cx, base + move * (1 - roll), ink);
            if (done > .38f) {
                part.reset();
                along.getSegment(0, along.getLength() * (done - .38f) / .62f, part, true);
                cv.save();
                cv.translate(cx, cy);
                cv.drawPath(part, tick);
                cv.restore();
            }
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
        boolean motion = ValueAnimator.areAnimatorsEnabled() && (nudge == null || nudge.optBoolean("motion", true));
        pill.drift = motion;
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(L.ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        pill.setPaddingRelative(dp(c, 6), dp(c, 4), dp(c, 2), dp(c, 4));
        pill.setMinimumHeight(dp(c, 52));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{colors.bg2, colors.bg, colors.bg});
        bg.setCornerRadius(dp(c, 26));
        bg.setStroke(dp(c, 1), alpha(colors.acc, 0.18f));
        pill.setBackground(bg);
        final float lift = dp(c, colors.light ? 8 : 12);
        pill.setElevation(lift);

        LinearLayout open = new LinearLayout(c);
        open.setGravity(Gravity.CENTER_VERTICAL);
        open.setMinimumHeight(dp(c, 44));
        open.setBackground(nudgeRipple(c, colors.acc, 0));
        TextView label = new TextView(c);
        label.setText(title);
        label.setTextSize(14);
        label.setTextColor(colors.acc);
        label.setTypeface(app.getResources().getFont(R.font.quicksand_bold));
        label.setPaddingRelative(dp(c, 12), 0, dp(c, 8), 0);
        label.setIncludeFontPadding(false);
        label.setMaxLines(1);
        TextView timer = new TextView(c);
        timer.setTextSize(16);
        timer.setTextDirection(View.TEXT_DIRECTION_LTR);
        timer.setTypeface(label.getTypeface());
        timer.setFontFeatureSettings("tnum");
        timer.setTextColor(colors.acc);
        timer.setIncludeFontPadding(false);
        timer.setPaddingRelative(0, 0, dp(c, 6), 0);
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
        pill.addView(close, new LinearLayout.LayoutParams(dp(c, 44), dp(c, 44)));

        /* as wide as its words and its clock need, and centred on the camera like the dhikr's */
        final long whole = Math.max(1, end - System.currentTimeMillis());
        String longest = whole >= 3600_000 ? "0:00:00" : "00:00";
        final int need = (int) Math.ceil(label.getPaint().measureText(title) + timer.getPaint().measureText(longest)) + dp(c, 6 + 12 + 8 + 6 + 44 + 2 + 6);
        Morph morph = new Morph(pill, motion, lift, open, close);
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(0,
                WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT;
        lp.y = dp(c, 6);
        if (Build.VERSION.SDK_INT >= 30) {
            lp.setFitInsetsTypes(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            lp.setFitInsetsIgnoringVisibility(true);
        }
        final Runnable place = () -> {
            Metrics m = metrics(c, wm);
            lp.width = Math.min(Math.max(dp(c, 208), Math.min(dp(c, 352), need)), m.width - dp(c, 16));
            lp.x = Math.max(dp(c, 8), Math.min(m.width - lp.width - dp(c, 8), Math.round(m.cameraX - lp.width / 2f)));
            morph.bead = Math.max(dp(c, 15), Math.min(lp.width - dp(c, 15), Math.round(m.cameraX - lp.x)));
        };
        place.run();
        label.setMaxWidth(lp.width);
        fit(label, title, lp.width - (need - (int) label.getPaint().measureText(title)), 11);
        pill.onResize = () -> {
            if (!on(pill) || !pill.isAttachedToWindow()) return;
            place.run();
            try { wm.updateViewLayout(pill, lp); } catch (RuntimeException e) { remove(); }
        };
        wm.addView(pill, lp);
        owner = wm;
        shown = pill;
        countdownEnd = end;
        morph.open();
        pill.lap(500);
        Handler h = new Handler(Looper.getMainLooper());
        Runnable clock = new Runnable() {
            @Override public void run() {
                if (!on(pill)) return;
                long remaining = end - System.currentTimeMillis();
                if (!allowed(app) || !onScreen(app) || MainActivity.visible) { remove(); return; }
                if (remaining <= 0) {
                    /* the time has come: one lap of light, and it lets go */
                    pill.gone = 1f;
                    timer.setText(L.n("0:00"));
                    pill.lap(0);
                    h.postDelayed(pill.onFlick, motion ? 1200 : 0);
                    return;
                }
                /* the time that has gone fills it, as a set of tasbīḥ does */
                pill.gone = 1f - (float) remaining / whole;
                long seconds = (remaining + 999) / 1000;
                String value = seconds >= 3600
                        ? String.format(java.util.Locale.US, "%d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
                        : String.format(java.util.Locale.US, "%d:%02d", seconds / 60, seconds % 60);
                timer.setText(L.n(value));
                open.setContentDescription(title + " · " + L.n(value) + " · " + L.t("Open dial", "افتح القرص"));
                h.postDelayed(this, (remaining - 1) % 1000 + 1);
            }
        };
        pill.onFlick = () -> {
            if (!on(pill) || pill.closing) return;
            pill.closing = true;
            h.removeCallbacks(clock);
            morph.close(false);
        };
        pill.dispose = () -> { morph.stop(); h.removeCallbacksAndMessages(null); };
        h.post(clock);
        close.setOnClickListener(v -> pill.onFlick.run());
        open.setOnClickListener(v -> {
            // Start from the user's tap while this authorised overlay is still visible.
            try { app.startActivity(Scheduler.routeIntent(app, route)); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "open countdown", e); }
        });
    }

    /** Only the island takes the touch: what lies beside it in its window belongs to the app beneath. */
    private static void touchOnly(View stage, int l, int t, int r, int b) {
        if (Build.VERSION.SDK_INT < 33 || stage.getRootSurfaceControl() == null) return;
        stage.getRootSurfaceControl().setTouchableRegion(new android.graphics.Region(l, t, r, b));
    }

    /** the island on screen now, whether it is the window itself or stands inside one */
    private static boolean on(View pill) { return shown != null && (shown == pill || (Object) shown == pill.getParent()); }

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
