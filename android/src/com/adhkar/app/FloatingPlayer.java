package com.adhkar.app;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.*;
import android.widget.*;
import java.io.File;
import java.util.Arrays;

/** Sleek external recitation island. Audio and sequencing stay in the active session;
 *  the waveform reads local MP3 side-info only while visible, playing and screen-on. */
final class FloatingPlayer {
    private static final int FRAME_MS = 48;
    private static final int COMPACT_BARS = 11, EXPANDED_BARS = 15;

    private final MainActivity owner;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private boolean failed;
    private final WindowManager.LayoutParams lp;
    private LinearLayout bar;
    private boolean outside, enabled, playing, expanded, ar, dismissed;
    private int tint = 0xfff1d59e, x = -1, y = -1, page;
    private View toggle, detail, openBtn;
    private final RecitationWave wave = new RecitationWave();
    private final float[] target = new float[EXPANDED_BARS];
    private final float[] bars = new float[EXPANDED_BARS];
    private File lastFile;
    private int lastPos;
    private float lastRate = 1f, progress;
    private long lastTick;
    private boolean pulsing;
    private String verse = "";

    private final Runnable pulse = new Runnable() {
        @Override public void run() {
            pulsing = false;
            if (!canAnimate()) {
                relax();
                return;
            }
            long elapsed = Math.min(260L, Math.max(0L, SystemClock.uptimeMillis() - lastTick));
            int now = lastPos + Math.round(elapsed * lastRate);
            int count = expanded ? EXPANDED_BARS : COMPACT_BARS;
            float[] slice = new float[count];
            wave.read(lastFile, now, slice);
            for (int i = 0; i < count; i++) {
                target[i] = slice[i];
                bars[i] += (target[i] - bars[i]) * 0.44f;
            }
            if (detail != null) detail.invalidate();
            schedulePulse();
        }
    };

    FloatingPlayer(MainActivity activity) {
        owner = activity;
        lp = new WindowManager.LayoutParams(-2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT;
        lp.setTitle("Adhkar media controls");
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            lp.setFitInsetsTypes(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            lp.setFitInsetsIgnoringVisibility(true);
        }
    }

    private float density() { return owner.getResources().getDisplayMetrics().density; }
    private int dp(int v) { return Math.round(v * density()); }

    private boolean canAnimate() {
        if (bar == null || detail == null || !playing || !outside || !enabled || dismissed || lastFile == null)
            return false;
        if (!detail.isShown()) return false;
        Display d = detail.getDisplay();
        return d != null && d.getState() == Display.STATE_ON;
    }

    private void schedulePulse() {
        if (pulsing || !canAnimate()) return;
        pulsing = true;
        ui.postDelayed(pulse, FRAME_MS);
    }

    private void stopPulse() {
        ui.removeCallbacks(pulse);
        pulsing = false;
    }

    private void relax() {
        Arrays.fill(target, 0f);
        Arrays.fill(bars, 0f);
        if (detail != null) detail.invalidate();
    }

    void sample(File file, int position, float prog, float rate) {
        lastFile = file;
        lastPos = position;
        lastRate = rate > 0f ? rate : 1f;
        lastTick = SystemClock.uptimeMillis();
        if (Math.abs(prog - progress) >= 0.008f) {
            progress = prog;
            if (toggle != null && toggle.isShown()) toggle.invalidate();
        }
        if (!canAnimate()) {
            stopPulse();
            return;
        }
        int count = expanded ? EXPANDED_BARS : COMPACT_BARS;
        float[] slice = new float[count];
        wave.read(file, position, slice);
        for (int i = 0; i < count; i++) {
            target[i] = slice[i];
            bars[i] += (target[i] - bars[i]) * 0.5f;
        }
        if (detail != null) detail.invalidate();
        schedulePulse();
    }

    void outside(boolean value) {
        outside = value;
        if (!value) {
            dismissed = false;
            failed = false;
            stopPulse();
        }
        refresh();
    }

    void state(boolean on, boolean active, String accent, boolean arabic, String at, int pageNum) {
        verse = at == null ? "" : at;
        page = Math.max(0, pageNum);
        int color;
        try { color = Color.parseColor(accent); } catch (Exception ignored) { color = 0xfff1d59e; }
        if (color != tint || ar != arabic) remove();
        if (on && !enabled) failed = false;
        tint = color;
        ar = arabic;
        enabled = on;
        playing = active;
        if (!on) {
            failed = false;
            dismissed = false;
            expanded = false;
            lastFile = null;
            progress = 0f;
            page = 0;
            stopPulse();
        } else if (!active) {
            stopPulse();
            relax();
        }
        refresh();
    }

    private void openPage() {
        String route = page > 0 ? "#/q/" + page : "#/quran";
        try {
            android.content.Context app = owner.getApplicationContext();
            app.startActivity(Scheduler.routeIntent(app, route));
        } catch (RuntimeException unavailable) {
            android.util.Log.w("FloatingPlayer", "Cannot bring Adhkar to foreground", unavailable);
        }
        owner.js("window.A&&A.quran&&A.quran.openPlaying?A.quran.openPlaying():window.A&&A.go&&A.go("
            + org.json.JSONObject.quote(route) + ")");
    }

    private String tr(String en, String arabic) { return ar ? arabic : en; }

    private void send(String cmd) {
        owner.js("window.A&&A.quran&&A.quran.sounding()&&A.kahfMedia('" + cmd + "')");
    }

    private static int mix(int a, int b, float t) {
        float c = Math.max(0f, Math.min(1f, t));
        int r = Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * c);
        int g = Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * c);
        int bl = Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * c);
        return Color.rgb(r, g, bl);
    }

    private static int alpha(int rgb, int a) {
        return (rgb & 0x00ffffff) | ((Math.max(0, Math.min(255, a)) & 0xff) << 24);
    }

    private void drawWave(Canvas c, Paint ink, int count, float pitch, float maxHalf, float barW) {
        ink.setStyle(Paint.Style.STROKE);
        ink.setStrokeCap(Paint.Cap.ROUND);
        int mid = count - 1;
        for (int i = 0; i < count; i++) {
            float normPos = mid == 0 ? 0f : (2f * i / mid) - 1f;
            // Sculpted cosine taper so edge bars breathe gently and the core feels acoustic.
            float envelope = 0.42f + 0.58f * (float) Math.cos(normPos * Math.PI * 0.46);
            float amp = playing ? bars[i] : 0f;
            float h = 1.45f + amp * maxHalf * envelope;
            float bx = (i - mid / 2f) * pitch;
            if (ar) bx = -bx;
            if (amp > 0.35f) {
                ink.setColor(alpha(tint, Math.round(34 + amp * 46)));
                ink.setStrokeWidth(barW + 2.4f);
                c.drawLine(bx, -h, bx, h, ink);
            }
            int col = mix(tint, 0xfffaf7f0, amp * 0.48f);
            int a = playing ? Math.round(135 + amp * 120) : 115;
            ink.setColor(alpha(col, a));
            ink.setStrokeWidth(barW);
            c.drawLine(bx, -h, bx, h, ink);
        }
        ink.setStyle(Paint.Style.FILL);
    }

    private View makeButton(ViewGroup parent, String glyph, String label, int wDp, int hDp, Runnable action) {
        View v = new View(parent.getContext()) {
            private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Path tri = new Path();
            private final RectF arc = new RectF();
            @Override protected void onDraw(Canvas c) {
                c.save();
                float w = getWidth(), h = getHeight(), d = getResources().getDisplayMetrics().density;
                c.translate(w / 2f, h / 2f);
                c.scale(d, d);
                if (isPressed() && !glyph.equals("play") && !glyph.equals("detail") && !glyph.equals("wave") && !glyph.equals("open")) {
                    ink.setStyle(Paint.Style.FILL);
                    ink.setColor(0x1effffff);
                    c.drawCircle(0, 0, 17, ink);
                }
                ink.setStyle(Paint.Style.FILL);
                ink.setStrokeCap(Paint.Cap.ROUND);
                ink.setStrokeJoin(Paint.Join.ROUND);

                if (glyph.equals("detail")) {
                    // Compact mode: sculpted 11-bar acoustic wave + tabular verse ref + subtle expand cue.
                    c.save();
                    c.translate(ar ? 30f : -30f, 0f);
                    drawWave(c, ink, COMPACT_BARS, 3.85f, 9.8f, 2.15f);
                    c.restore();

                    String text = verse.isEmpty() ? "···" : verse;
                    ink.setColor(0xfff6f3ec);
                    ink.setTextAlign(Paint.Align.CENTER);
                    ink.setTypeface(Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD));
                    ink.setTextSize(12.2f);
                    float tw = ink.measureText(text);
                    if (tw > 46f) ink.setTextSize(12.2f * 46f / tw);
                    float tx = ar ? -24f : 24f;
                    c.drawText(text, tx, -(ink.ascent() + ink.descent()) / 2f, ink);

                    // Subtle expand chevron tucked near the outer edge.
                    float cx = ar ? -52f : 52f;
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(1.5f);
                    ink.setColor(0x78f6f3ec);
                    c.drawLine(cx - 3f, -1.2f, cx, 1.8f, ink);
                    c.drawLine(cx, 1.8f, cx + 3f, -1.2f, ink);
                } else if (glyph.equals("wave")) {
                    // Expanded top strip: sculpted 15-bar live acoustic wave.
                    drawWave(c, ink, EXPANDED_BARS, 4.1f, 9.5f, 2.15f);
                } else if (glyph.equals("open")) {
                    // Subtle accent-tinted jump-back pill: verse reference + crisp open-page micro-arrow.
                    float pw = 35f, ph = 12.2f;
                    arc.set(-pw, -ph, pw, ph);
                    ink.setStyle(Paint.Style.FILL);
                    ink.setColor(alpha(tint, isPressed() ? 58 : 28));
                    c.drawRoundRect(arc, ph, ph, ink);
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(0.95f);
                    ink.setColor(alpha(tint, isPressed() ? 150 : 88));
                    c.drawRoundRect(arc, ph, ph, ink);

                    String text = verse.isEmpty() ? (page > 0 ? "p." + page : "···") : verse;
                    ink.setStyle(Paint.Style.FILL);
                    ink.setColor(0xfff6f3ec);
                    ink.setTextAlign(Paint.Align.CENTER);
                    ink.setTypeface(Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD));
                    ink.setTextSize(11.6f);
                    float tw = ink.measureText(text);
                    if (tw > 46f) ink.setTextSize(11.6f * 46f / tw);
                    c.drawText(text, ar ? 7.5f : -7.5f, -(ink.ascent() + ink.descent()) / 2f, ink);

                    // Diagonal open-page micro-arrow (↗ in LTR, ↖ in RTL)
                    float ax = ar ? -23.5f : 23.5f, dir = ar ? -1f : 1f;
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(1.55f);
                    ink.setColor(mix(tint, 0xfffaf7f0, 0.38f));
                    c.drawLine(ax - dir * 3.1f, 3.1f, ax + dir * 3.1f, -3.1f, ink);
                    c.drawLine(ax - dir * 0.6f, -3.1f, ax + dir * 3.1f, -3.1f, ink);
                    c.drawLine(ax + dir * 3.1f, -3.1f, ax + dir * 3.1f, 0.6f, ink);
                } else if (glyph.equals("play")) {
                    // Track ring + live sweeping progress arc + luminous accent disc.
                    float ringR = 17.2f;
                    arc.set(-ringR, -ringR, ringR, ringR);
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(2.0f);
                    ink.setColor(alpha(tint, 56));
                    c.drawCircle(0, 0, ringR, ink);
                    if (progress > 0.01f) {
                        ink.setColor(tint);
                        c.drawArc(arc, -90f, 360f * progress, false, ink);
                    }
                    ink.setStyle(Paint.Style.FILL);
                    ink.setShader(new LinearGradient(0, -14f, 0, 14f,
                        mix(tint, 0xffffffff, isPressed() ? 0.28f : 0.16f), tint, Shader.TileMode.CLAMP));
                    c.drawCircle(0, 0, 14.2f, ink);
                    ink.setShader(null);
                    ink.setColor(0xff111520);
                    if (playing) {
                        c.drawRoundRect(-4.4f, -5.4f, -1.2f, 5.4f, 1.3f, 1.3f, ink);
                        c.drawRoundRect(1.2f, -5.4f, 4.4f, 5.4f, 1.3f, 1.3f, ink);
                    } else {
                        tri.rewind();
                        tri.moveTo(-3.6f, -5.8f);
                        tri.lineTo(6.2f, 0f);
                        tri.lineTo(-3.6f, 5.8f);
                        tri.close();
                        c.drawPath(tri, ink);
                    }
                } else if (glyph.equals("close")) {
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(1.75f);
                    ink.setColor(0xb8f6f3ec);
                    c.drawLine(-4.2f, -4.2f, 4.2f, 4.2f, ink);
                    c.drawLine(-4.2f, 4.2f, 4.2f, -4.2f, ink);
                } else if (glyph.equals("collapse")) {
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(1.75f);
                    ink.setColor(0xb8f6f3ec);
                    c.drawLine(-4.5f, 1.6f, 0f, -2.8f, ink);
                    c.drawLine(0f, -2.8f, 4.5f, 1.6f, ink);
                } else if (glyph.equals("stop")) {
                    ink.setColor(alpha(tint, 215));
                    c.drawRoundRect(-5.2f, -5.2f, 5.2f, 5.2f, 1.8f, 1.8f, ink);
                } else {
                    // Prev / Next transport controls
                    ink.setColor(0xebf6f3ec);
                    if (glyph.equals("prev") != ar) c.scale(-1f, 1f);
                    ink.setStyle(Paint.Style.STROKE);
                    ink.setStrokeWidth(1.9f);
                    c.drawLine(5.4f, -5.2f, 5.4f, 5.2f, ink);
                    ink.setStyle(Paint.Style.FILL);
                    tri.rewind();
                    tri.moveTo(-5.2f, -5.6f);
                    tri.lineTo(3.6f, 0f);
                    tri.lineTo(-5.2f, 5.6f);
                    tri.close();
                    c.drawPath(tri, ink);
                }
                c.restore();
            }
        };
        v.setContentDescription(label);
        v.setFocusable(true);
        v.setOnClickListener(b -> action.run());
        v.setOnTouchListener(new Drag());
        parent.addView(v, new LinearLayout.LayoutParams(dp(wDp), dp(hDp)));
        return v;
    }

    private LinearLayout makeShell(android.content.Context context, int radiusDp) {
        LinearLayout shell = new LinearLayout(context) {
            private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final RectF box = new RectF();
            @Override protected void dispatchDraw(Canvas c) {
                float w = getWidth(), h = getHeight(), d = getResources().getDisplayMetrics().density;
                float r = radiusDp * d;
                box.set(0.75f * d, 0.75f * d, w - 0.75f * d, h - 0.75f * d);
                // Obsidian glass body
                paint.setStyle(Paint.Style.FILL);
                paint.setAlpha(255);
                paint.setShader(new LinearGradient(0, 0, 0, h, 0xf61c2231, 0xfa10141f, Shader.TileMode.CLAMP));
                c.drawRoundRect(box, r, r, paint);
                paint.setShader(null);
                // Subtle top specular sheen
                paint.setStyle(Paint.Style.STROKE);
                paint.setAlpha(255);
                paint.setStrokeWidth(1f * d);
                paint.setShader(new LinearGradient(0, 0, 0, h, 0x30ffffff, alpha(tint, 48), Shader.TileMode.CLAMP));
                c.drawRoundRect(box, r, r, paint);
                paint.setShader(null);
                // Hairline accent tint glow along outer edge
                paint.setColor(alpha(tint, 56));
                paint.setStrokeWidth(1.1f * d);
                c.drawRoundRect(box, r, r, paint);
                super.dispatchDraw(c);
            }
        };
        shell.setWillNotDraw(false);
        shell.setClipToOutline(true);
        shell.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), dp(radiusDp));
            }
        });
        shell.setElevation(dp(12));
        return shell;
    }

    private void refresh() {
        if (!outside || !enabled || dismissed || !Overlay.allowed(owner) || owner.isDestroyed() || owner.isFinishing()) {
            remove();
            return;
        }
        if (bar == null) {
            if (failed) return;
            try {
                android.content.Context app = owner.getApplicationContext();
                android.content.Context context = Overlay.overlayContext(app);
                if (context == null) context = app;
                wm = context.getSystemService(WindowManager.class);
                if (wm == null) wm = app.getSystemService(WindowManager.class);
                if (wm == null) throw new IllegalStateException("No WindowManager");
                int radius = expanded ? 22 : 24;
                bar = makeShell(context, radius);
                bar.setLayoutDirection(ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
                Runnable resize = () -> { expanded = !expanded; remove(); refresh(); };
                if (expanded) {
                    bar.setOrientation(LinearLayout.VERTICAL);
                    bar.setPadding(dp(6), dp(4), dp(6), dp(4));

                    LinearLayout topRow = new LinearLayout(context);
                    topRow.setOrientation(LinearLayout.HORIZONTAL);
                    topRow.setGravity(Gravity.CENTER_VERTICAL);
                    topRow.setLayoutDirection(ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
                    detail = makeButton(topRow, "wave", "", 102, 38, resize);
                    openBtn = makeButton(topRow, "open", "", 76, 38, this::openPage);
                    makeButton(topRow, "collapse", tr("Collapse", "طي"), 32, 38, resize);
                    makeButton(topRow, "close", tr("Hide player", "إخفاء المشغّل"), 32, 38, () -> { dismissed = true; remove(); });
                    bar.addView(topRow, new LinearLayout.LayoutParams(-2, -2));

                    View divider = new View(context);
                    divider.setBackgroundColor(0x1bffffff);
                    LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, Math.max(1, dp(1)));
                    dlp.setMargins(dp(10), dp(1), dp(10), dp(2));
                    bar.addView(divider, dlp);

                    LinearLayout ctlRow = new LinearLayout(context);
                    ctlRow.setOrientation(LinearLayout.HORIZONTAL);
                    ctlRow.setGravity(Gravity.CENTER);
                    ctlRow.setLayoutDirection(ar ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
                    makeButton(ctlRow, "prev", tr("Previous", "السابق"), 54, 46, () -> send("prev"));
                    toggle = makeButton(ctlRow, "play", "", 58, 46, () -> send("toggle"));
                    makeButton(ctlRow, "next", tr("Next", "التالي"), 54, 46, () -> send("next"));
                    makeButton(ctlRow, "stop", tr("Stop", "إيقاف"), 50, 46, () -> send("stop"));
                    bar.addView(ctlRow, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, -2));
                } else {
                    bar.setOrientation(LinearLayout.HORIZONTAL);
                    bar.setGravity(Gravity.CENTER_VERTICAL);
                    bar.setPadding(dp(4), dp(2), dp(6), dp(2));
                    toggle = makeButton(bar, "play", "", 44, 44, () -> send("toggle"));
                    detail = makeButton(bar, "detail", "", 122, 44, resize);
                }
                position();
                try {
                    wm.addView(bar, lp);
                } catch (RuntimeException first) {
                    // Fallback to ApplicationContext WindowManager for OEM window-context quirks.
                    WindowManager fallback = app.getSystemService(WindowManager.class);
                    if (fallback == null || fallback == wm) throw first;
                    wm = fallback;
                    wm.addView(bar, lp);
                }
            } catch (RuntimeException unavailable) {
                android.util.Log.w("FloatingPlayer", "Cannot display playback controls", unavailable);
                failed = true;
                remove();
                Toast.makeText(owner, tr("Floating player unavailable. Use the media notification.",
                    "تعذّر عرض المشغّل العائم. استخدم إشعار التشغيل."), Toast.LENGTH_SHORT).show();
                return;
            }
        }
        if (detail != null) {
            detail.setContentDescription(verse + (expanded ? tr(" · Collapse or drag", " · طي أو سحب") : tr(" · Expand or drag", " · توسيع أو سحب")));
            detail.invalidate();
        }
        if (openBtn != null) {
            openBtn.setContentDescription(page > 0
                ? tr("Open page " + page + " in Adhkār", "فتح صفحة " + page + " في أذكار")
                : tr("Open in Adhkār", "فتح في أذكار"));
            openBtn.invalidate();
        }
        if (toggle != null) {
            toggle.invalidate();
            toggle.setContentDescription(playing ? tr("Pause", "إيقاف مؤقت") : tr("Play", "تشغيل"));
        }
        if (canAnimate()) schedulePulse();
        else stopPulse();
    }

    private void position() {
        android.util.DisplayMetrics screen = owner.getResources().getDisplayMetrics();
        int estW = dp(expanded ? 256 : 178);
        int estH = dp(expanded ? 98 : 50);
        int padX = dp(8), minY = dp(32), maxY = Math.max(minY, screen.heightPixels - estH - dp(40));
        int maxX = Math.max(padX, screen.widthPixels - estW - padX);
        lp.x = Math.min(maxX, Math.max(padX, x < 0 ? maxX : x));
        lp.y = Math.min(maxY, Math.max(minY, y < 0 ? screen.heightPixels / 2 - estH / 2 : y));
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
                    sx = e.getRawX(); sy = e.getRawY(); ox = lp.x; oy = lp.y; moved = false;
                    v.setPressed(true);
                    break;
                case MotionEvent.ACTION_MOVE:
                    int dx = Math.round(e.getRawX() - sx), dy = Math.round(e.getRawY() - sy);
                    if (moved || Math.hypot(dx, dy) > threshold) {
                        if (!moved) v.setPressed(false);
                        moved = true;
                        x = ox + dx;
                        y = oy + dy;
                        position();
                        try { wm.updateViewLayout(bar, lp); } catch (RuntimeException gone) { remove(); }
                    }
                    break;
                case MotionEvent.ACTION_UP:
                    v.setPressed(false);
                    if (!moved) v.performClick();
                    break;
                case MotionEvent.ACTION_CANCEL:
                    v.setPressed(false);
                    moved = true;
                    break;
            }
            return true;
        }
    }

    private void remove() {
        stopPulse();
        if (bar != null) {
            try { wm.removeViewImmediate(bar); } catch (RuntimeException ignored) { }
            bar = null;
            toggle = null;
            detail = null;
            openBtn = null;
            wave.clear();
            Arrays.fill(target, 0f);
            Arrays.fill(bars, 0f);
        }
    }
}
