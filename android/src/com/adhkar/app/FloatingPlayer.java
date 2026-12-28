package com.adhkar.app;

import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;

/** Activity-owned controls. Audio and sequencing stay in the current WebView session. */
final class FloatingPlayer {
    private final MainActivity owner;
    private final WindowManager wm;
    private final WindowManager.LayoutParams lp;
    private LinearLayout bar;
    private boolean outside, enabled, playing, expanded, ar, dismissed;
    private int tint, x = -1, y = -1;
    private TextView toggle;

    FloatingPlayer(MainActivity activity) {
        owner = activity;
        wm = activity.getSystemService(WindowManager.class);
        lp = new WindowManager.LayoutParams(-2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT;
        lp.setTitle("Adhkar media controls");
    }
    private int dp(int v) { return Math.round(v * owner.getResources().getDisplayMetrics().density); }
    void outside(boolean value) {
        outside = value;
        if (!value) dismissed = false;
        refresh();
    }
    void state(boolean on, boolean active, String accent, boolean arabic) {
        int color;
        try { color = Color.parseColor(accent); } catch (Exception ignored) { color = 0xfff1d59e; }
        if (color != tint || ar != arabic) remove();
        tint = color; ar = arabic; enabled = on; playing = active;
        if (!on) { dismissed = false; expanded = false; }
        refresh();
    }
    private String tr(String en, String arabic) { return ar ? arabic : en; }
    private void send(String cmd) {
        owner.js("window.A&&A.quran&&A.quran.sounding()&&A.kahfMedia('" + cmd + "')");
    }
    private TextView button(String glyph, String label, Runnable action) {
        TextView v = new TextView(owner);
        v.setGravity(Gravity.CENTER); v.setTextSize(17); v.setTextColor(tint);
        v.setText(glyph); v.setContentDescription(label);
        v.setOnClickListener(b -> action.run());
        v.setOnTouchListener(new Drag());
        bar.addView(v, new LinearLayout.LayoutParams(dp(48),dp(48)));
        return v;
    }
    private void refresh() {
        if (!outside || !enabled || dismissed || !Overlay.allowed(owner) || owner.isDestroyed() || owner.isFinishing()) {
            remove(); return;
        }
        if (bar == null) {
            bar = new LinearLayout(owner);
            bar.setLayoutDirection(ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(0xff151925); bg.setCornerRadius(dp(24)); bg.setStroke(dp(1),tint);
            bar.setBackground(bg);
            button(expanded ? "−" : "⋯", expanded ? tr("Collapse","طي") : tr("Expand or drag","توسيع أو سحب"), () -> {
                expanded = !expanded; remove(); refresh();
            });
            if (expanded) button(ar ? "▶|" : "|◀", tr("Previous","السابق"), () -> send("prev"));
            toggle = button("", "", () -> send("toggle"));
            if (expanded) {
                button(ar ? "|◀" : "▶|",tr("Next","التالي"), () -> send("next"));
                button("■",tr("Stop","إيقاف"), () -> send("stop"));
                button("×",tr("Hide player","إخفاء المشغّل"), () -> { dismissed=true; remove(); });
            }
            position();
            try { wm.addView(bar, lp); } catch (RuntimeException unavailable) { remove(); return; }
        }
        toggle.setText(playing ? "Ⅱ" : "▶");
        toggle.setContentDescription(playing ? tr("Pause","إيقاف مؤقت") : tr("Play","تشغيل"));
    }
    private void position() {
        android.util.DisplayMetrics screen = owner.getResources().getDisplayMetrics();
        int mx = Math.max(0, screen.widthPixels - dp(expanded ? 288 : 96));
        int my = Math.max(0, screen.heightPixels - dp(96));
        lp.x = Math.min(mx, Math.max(0, x < 0 ? mx - dp(12) : x));
        lp.y = Math.min(my, Math.max(0, y < 0 ? my / 2 : y));
    }
    private final class Drag implements View.OnTouchListener {
        float sx, sy;
        int ox, oy;
        boolean moved;
        final int threshold = ViewConfiguration.get(owner).getScaledTouchSlop();
        public boolean onTouch(View v, MotionEvent e) {
            if (bar == null) return true;
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    sx=e.getRawX(); sy=e.getRawY(); ox=lp.x; oy=lp.y; moved=false; break;
                case MotionEvent.ACTION_MOVE:
                    int dx=Math.round(e.getRawX()-sx), dy=Math.round(e.getRawY()-sy);
                    if (moved || Math.hypot(dx,dy)>threshold) {
                        moved=true; x=Math.max(0,ox+dx); y=Math.max(0,oy+dy); position();
                        try { wm.updateViewLayout(bar,lp); } catch (RuntimeException gone) { remove(); }
                    }
                    break;
                case MotionEvent.ACTION_UP: if (!moved) v.performClick(); break;
                case MotionEvent.ACTION_CANCEL: moved=true; break;
            }
            return true;
        }
    }
    private void remove() {
        if (bar != null) {
            try { wm.removeViewImmediate(bar); } catch (RuntimeException ignored) { }
            bar=null; toggle=null;
        }
    }
}
