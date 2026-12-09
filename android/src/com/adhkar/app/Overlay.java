package com.adhkar.app;

import android.content.Context;
import android.content.res.ColorStateList;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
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

    static void dismiss(Context c) {
        Runnable r = () -> remove(c.getApplicationContext().getSystemService(WindowManager.class));
        if (Looper.myLooper() == Looper.getMainLooper()) r.run();
        else new Handler(Looper.getMainLooper()).post(r);
    }

    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    static void show(final Context c, final JSONObject p) {
        if (!allowed(c) || p == null) return;
        new Handler(Looper.getMainLooper()).post(() -> {
            try { if (!MainActivity.visible) add(c.getApplicationContext(), p); } catch (Exception e) { android.util.Log.w("Adhkar", "overlay", e); }
        });
    }

    private static int dp(Context c, float v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    private static void add(final Context c, final JSONObject p) {
        final WindowManager wm = c.getSystemService(WindowManager.class);
        if (wm == null || (shown != null && shown != dhikr)) return;
        remove(wm);
        LinearLayout pill = new LinearLayout(c);
        pill.setOrientation(LinearLayout.HORIZONTAL);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setPadding(dp(c, 18), dp(c, 10), dp(c, 10), dp(c, 10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColors(new int[]{0xFF202635, 0xFF131822});
        bg.setCornerRadius(dp(c, 24));
        bg.setStroke(dp(c, 1), 0x55F1D59E);
        pill.setBackground(bg);
        pill.setElevation(dp(c, 10));

        LinearLayout col = new LinearLayout(c);
        col.setOrientation(LinearLayout.VERTICAL);
        final TextView ar = new TextView(c);
        ar.setText(p.optString("ar")); ar.setTextColor(0xFFF1D59E); ar.setTextSize(20);
        ar.setTextDirection(View.TEXT_DIRECTION_RTL);
        final TextView tr = new TextView(c);
        tr.setText(L.ar ? L.t("tap to count", "اضغط للعد") : p.optString("tr") + "  ·  " + L.t("tap to count", "اضغط للعد")); tr.setTextColor(0xB3F5F0E7); tr.setTextSize(12); tr.setTypeface(Typeface.DEFAULT_BOLD);
        col.addView(ar); col.addView(tr);
        pill.addView(col, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        TextView x = new TextView(c);
        x.setText("×"); x.setTextColor(0x99F5F0E7); x.setTextSize(22); x.setGravity(Gravity.CENTER);
        x.setContentDescription(L.t("Dismiss", "إغلاق"));
        pill.addView(x, new LinearLayout.LayoutParams(dp(c, 48), dp(c, 48)));

        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                Math.min(dp(c, 420), c.getResources().getDisplayMetrics().widthPixels - dp(c, 24)), WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(c, 44);
        lp.windowAnimations = android.R.style.Animation_Toast;
        wm.addView(pill, lp);
        shown = dhikr = pill;

        final Handler h = new Handler(Looper.getMainLooper());
        final Runnable gone = () -> { if (shown == pill) remove(wm); };
        h.postDelayed(gone, 14000);
        x.setOnClickListener(v -> { h.removeCallbacks(gone); remove(wm); });
        col.setOnClickListener(v -> {
            col.setClickable(false);
            Store.bumpNudge(c, p.optString("id"));
            Vibrator vb = c.getSystemService(Vibrator.class);
            if (vb != null && vb.hasVibrator()) try { vb.vibrate(Build.VERSION.SDK_INT >= 29 ? VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK) : VibrationEffect.createOneShot(10, 80)); } catch (Exception ignored) { }
            tr.setText(L.t("Counted ✓", "حُسبت ✓")); tr.setTextColor(Widgets.accent(Store.config(c)));
            h.removeCallbacks(gone); h.postDelayed(gone, 900);
        });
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
        remove(wm);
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
        shown = pill;
        countdownEnd = end;
        Handler h = new Handler(Looper.getMainLooper());
        Runnable clock = new Runnable() {
            @Override public void run() {
                if (shown != pill) return;
                long remaining = end - System.currentTimeMillis();
                if (remaining <= 0 || !allowed(c) || MainActivity.visible) {
                    remove(wm);
                    return;
                }
                long seconds = (remaining + 999) / 1000;
                String value = String.format(java.util.Locale.US, "%d:%02d", seconds / 60, seconds % 60);
                open.setText(title + "\n" + L.n(value));
                h.postDelayed(this, (remaining - 1) % 1000 + 1);
            }
        };
        h.post(clock);
        close.setOnClickListener(v -> { h.removeCallbacks(clock); remove(wm); });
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

    private static void remove(WindowManager wm) {
        if (shown != null) {
            try { wm.removeView(shown); } catch (Exception ignored) { }
            shown = dhikr = null;
            countdownEnd = 0;
        }
    }

    /** next phrase in turn from the app's list */
    static JSONObject next(Context c, JSONObject nudge) {
        JSONArray l = nudge == null ? null : nudge.optJSONArray("phrases");
        if (l == null || l.length() == 0) return null;
        int i = Store.prefs(c).getInt("nudgeTurn", 0);
        Store.prefs(c).edit().putInt("nudgeTurn", i + 1).apply();
        return l.optJSONObject(i % l.length());
    }

    static void openSettings(Context c) {
        try { c.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + c.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
    }
}
