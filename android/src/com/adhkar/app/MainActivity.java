package com.adhkar.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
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
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.AlarmClock;
import android.provider.Settings;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.Surface;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Adhkār native shell.
 *  - The bundled web app is served from the reserved origin https://appassets.androidplatform.net/
 *    by request interception of assets/www (no network permission, no remote content).
 *  - File/content access is off; external links go to the system browser, so the bridge is
 *    only ever reachable by our own bundled code.
 *  - The bridge adds what a web page cannot: exact-alarm reminders, widgets, haptics, compass,
 *    location, clock alarms, share sheets, document backup, volume-key counting and edge-to-edge.
 */
public class MainActivity extends Activity implements SensorEventListener {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String URL = "https://" + HOST + "/index.html";
    private static final int REQ_LOC = 11, REQ_NOTIF = 12, REQ_EXPORT = 21, REQ_IMPORT = 22;
    private static int renderCrashes;
    private static long lastRenderCrash;

    private PageView web;
    private FrameLayout root;
    private boolean loaded, volumeKeys;
    private volatile boolean audioHold;
    private android.media.MediaPlayer preview;
    private synchronized void stopPreview() { if (preview != null) { try { preview.stop(); } catch (Exception ignored) { } preview.release(); preview = null; } }
    private final java.util.concurrent.ExecutorService stateExec = java.util.concurrent.Executors.newSingleThreadExecutor();
    private final java.util.concurrent.ExecutorService wallExec = java.util.concurrent.Executors.newSingleThreadExecutor();
    private final java.util.concurrent.ExecutorService syncExec = java.util.concurrent.Executors.newSingleThreadExecutor();
    private volatile boolean ready;
    static volatile boolean visible;
    /** the reader, a page of the Qurʾān or the notebook is open: adhkār reciting by themselves wait */
    static volatile boolean reading;
    private NotebookBiometrics notebook;

    private boolean onNotebookPage() {
        if (!visible || web == null || isFinishing() || isDestroyed()) return false;
        String url = web.getUrl();
        String route = url == null ? null : Uri.parse(url).getFragment();
        return url != null && url.startsWith(URL + "#")
                && route != null && route.matches("/*notebook(/.*)?");
    }
    private Audio audio;
    private synchronized Audio audio() { if (audio == null) audio = new Audio(this, this::js); return audio; }
    private String pendingRoute, pendingExport;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private SensorManager sensors;
    private long lastHeading;
    private float declination;
    private int compassAcc = 3;
    private Runnable locStop;
    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html"); MIME.put("css", "text/css"); MIME.put("js", "application/javascript");
        MIME.put("json", "application/json"); MIME.put("woff2", "font/woff2"); MIME.put("svg", "image/svg+xml"); MIME.put("png", "image/png"); MIME.put("webp", "image/webp");
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        orient(getResources().getConfiguration());
        Scheduler.channels(this);
        /* the bars are clear by the theme (values/styles.xml); from Android 15 they always are, and the calls that said so are gone */
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 29 && Build.VERSION.SDK_INT < 35) getWindow().setStatusBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 28 && Build.VERSION.SDK_INT < 35) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;

        root = new FrameLayout(this);
        web = new PageView(this);
        int bg = isNight() ? 0xFF07080D : 0xFFF5F1E9;
        root.setBackgroundColor(bg); web.setBackgroundColor(bg);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        /* hold the splash until the page has painted its first view (never longer than 3.5 s, on a slow phone) */
        final long t0 = android.os.SystemClock.uptimeMillis();
        root.getViewTreeObserver().addOnPreDrawListener(new android.view.ViewTreeObserver.OnPreDrawListener() {
            @Override public boolean onPreDraw() {
                if (!ready && android.os.SystemClock.uptimeMillis() - t0 < 3500) return false;
                root.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        /* honour the user's font size, capped so layouts stay intact */
        s.setTextZoom(zoom(getResources().getConfiguration()));
        s.setSupportZoom(false);
        s.setOffscreenPreRaster(true);
        s.setBuiltInZoomControls(false);
        s.setGeolocationEnabled(false);
        if (Build.VERSION.SDK_INT >= 29) s.setForceDark(WebSettings.FORCE_DARK_OFF);
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");

        web.setWebViewClient(new WebViewClient() {
            /* the system may end the page's process while the app rests: the page is opened again, and the app stays */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v != web) return true;
                ui.removeCallbacks(rest);
                v.resumeTimers();
                web = null; loaded = false;
                root.removeView(v);
                v.destroy();
                long now = android.os.SystemClock.elapsedRealtime();
                if (now - lastRenderCrash > 60_000L) renderCrashes = 0;
                lastRenderCrash = now;
                if (++renderCrashes <= 3 && !isFinishing() && !isDestroyed()) recreate();
                else if (!isFinishing() && !isDestroyed()) {
                    toast(L.t("Please reopen Adhkār", "أعد فتح تطبيق أذكار"));
                    finish();
                }
                return true;
            }
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return asset(u.getPath());
                return blocked();
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
                external(u);
                return true;
            }
            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
                // Keep the private notebook out of screenshots and the recent-apps thumbnail.
                String route = url == null ? null : Uri.parse(url).getFragment();
                if (route != null && route.matches("/*notebook(/.*)?")) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                loaded = true;
                pushInsets();
                pushSeam();
                if (pendingRoute != null) { js("__native.onRoute(" + JSONObject.quote(pendingRoute) + ")"); pendingRoute = null; }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }
        });
        root.setOnApplyWindowInsetsListener((v, ins) -> { lastInsets = ins; pushInsets(); return ins; });
        Fold.watch(this, bend -> { seam = bend; pushSeam(); });

        String route = routeOf(getIntent());
        /* nothing was kept when the page's own process had gone: it is opened afresh */
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(URL + (route != null ? route : ""));
    }

    /* the bend of a folding phone: the page keeps its columns either side of it (ui.js) */
    private Fold.Seam seam;
    private void pushSeam() {
        if (!loaded) return;
        if (seam == null) { js("__native.onFold&&__native.onFold(null)"); return; }
        float dp = getResources().getDisplayMetrics().density;
        js("__native.onFold&&__native.onFold({x:" + Math.round(seam.at.left / dp) + ",y:" + Math.round(seam.at.top / dp)
                + ",w:" + Math.round(seam.at.width() / dp) + ",h:" + Math.round(seam.at.height() / dp)
                + ",half:" + seam.half + ",gap:" + seam.gap + "})");
    }
    private WindowInsets lastInsets;
    private void pushInsets() {
        if (lastInsets == null || web == null) return;
        float dp = getResources().getDisplayMetrics().density;
        int top, bottom, left = 0, right = 0, ime = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets sb = lastInsets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            android.graphics.Insets im = lastInsets.getInsets(WindowInsets.Type.ime());
            /* the status bar's room is kept while the dhikr island hides it, so the page never jumps */
            top = lastInsets.getInsetsIgnoringVisibility(WindowInsets.Type.statusBars() | WindowInsets.Type.displayCutout()).top;
            bottom = lastInsets.getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars() | WindowInsets.Type.displayCutout()).bottom; ime = im.bottom;
            left = sb.left; right = sb.right;
        } else {
            top = lastInsets.getSystemWindowInsetTop(); bottom = lastInsets.getStableInsetBottom();
            left = lastInsets.getSystemWindowInsetLeft(); right = lastInsets.getSystemWindowInsetRight();
            int sys = lastInsets.getSystemWindowInsetBottom(); if (sys > bottom + 100) ime = sys;
        }
        root.setPadding(0, 0, 0, ime);
        if (!loaded) return;
        js("__native.onInsets(" + Math.round(top / dp) + "," + (ime > 0 ? 0 : (int) Math.ceil(bottom / dp))
                + "," + (int) Math.ceil(left / dp) + "," + (int) Math.ceil(right / dp) + ")");
        /* where the camera sits along the top edge, for the dhikr island to grow out of */
        int cx = -1, cy = -1;
        if (Build.VERSION.SDK_INT >= 29 && lastInsets.getDisplayCutout() != null) {
            android.graphics.Rect cam = lastInsets.getDisplayCutout().getBoundingRectTop();
            if (cam != null && !cam.isEmpty()) { cx = Math.round(cam.exactCenterX() / dp); cy = Math.round(cam.exactCenterY() / dp); }
        }
        js("__native.onCutout&&__native.onCutout(" + cx + "," + cy + ")");
    }

    /* the dhikr island: while it shows, the status bar steps aside so it can grow out of the camera */
    private IslandShake shake;
    private long stirred;
    private boolean island;
    private void setIsland(boolean on) {
        island = on && visible;
        if (island && android.animation.ValueAnimator.areAnimatorsEnabled()) {
            JSONObject nudge = Store.config(this).optJSONObject("nudge");
            if (nudge == null || nudge.optBoolean("motion", true)) {
                if (shake == null) shake = new IslandShake(this, getWindowManager().getDefaultDisplay(), (x, y, flick) -> {
                    /* the page draws it: what the hand did is handed over some sixteen times a second, a flick at once */
                    long now = android.os.SystemClock.uptimeMillis();
                    if (!island || !visible || flick == 0 && now - stirred < 60) return;
                    stirred = now;
                    js(String.format(java.util.Locale.US, "window.A&&A.stirNudge&&A.stirNudge(%.1f,%.1f,%.2f)", x, y, flick));
                });
                shake.listen(true);
            }
        } else if (shake != null) shake.listen(false);
        on = island;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (on) c.hide(WindowInsets.Type.statusBars()); else c.show(WindowInsets.Type.statusBars());
        } else {
            View d = getWindow().getDecorView();
            int f = d.getSystemUiVisibility();
            d.setSystemUiVisibility(on ? f | View.SYSTEM_UI_FLAG_FULLSCREEN : f & ~View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
    }

    private boolean isNight() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        orient(c);
        if (web != null && web.getSettings().getTextZoom() != zoom(c)) {
            web.getSettings().setTextZoom(zoom(c));
            if (loaded) js("A.render&&A.render({keep:true,preserveSheets:true})");
        }
        if (loaded) js("A.applyTheme&&A.applyTheme()");
    }
    private static int zoom(Configuration c) { return Math.round(Math.max(1f, Math.min(1.5f, c.fontScale)) * 100); }
    /* a phone stays upright; a tablet, or a foldable opened out, turns as it is held (the page lays itself out wide) */
    private void orient(Configuration c) {
        int want = c.smallestScreenWidthDp >= 600 ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
        if (getRequestedOrientation() != want) setRequestedOrientation(want);
    }

    /* ---------- routing ---------- */
    private String routeOf(Intent i) {
        if (i == null) return null;
        Uri d = i.getData();
        if (d != null && "adhkar".equals(d.getScheme()) && "route".equals(d.getHost())) {
            String p = d.getPath() == null ? "" : d.getPath();
            return "#/" + p.replaceFirst("^/+", "");
        }
        return null;
    }
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String r = routeOf(i);
        if (r == null) return;
        if (loaded) js("__native.onRoute(" + JSONObject.quote(r) + ")"); else pendingRoute = r;
    }

    /* ---------- asset server ---------- */
    private WebResourceResponse asset(String path) {
        try {
            if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
            String clean = path.replaceFirst("^/+", "");
            if (clean.contains("..") || clean.contains("\\")) return blocked();
            /* a page of the muṣḥaf downloaded to this phone (Audio.java) */
            boolean page = clean.startsWith("rec/") && Audio.page(clean.substring(4));
            InputStream is = page ? new java.io.FileInputStream(Audio.pageFile(this, clean.substring(4))) : getAssets().open("www/" + clean);
            String ext = clean.substring(clean.lastIndexOf('.') + 1).toLowerCase(Locale.US);
            String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            h.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(mime, mime.startsWith("text") || ext.equals("js") || ext.equals("json") ? "utf-8" : null, 200, "OK", h, is);
        } catch (IOException e) { return blocked(); }
    }
    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private void external(Uri u) {
        String sc = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.US);
        if (!(sc.equals("https") || sc.equals("http") || sc.equals("mailto"))) return;
        try { startActivity(new Intent(sc.equals("mailto") ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (ActivityNotFoundException e) { toast(L.t("No app can open this link", "لا يوجد تطبيق يفتح هذا الرابط")); }
    }

    /* ---------- lifecycle ---------- */
    /* Where the battery is left unrestricted. First Android's own question, one tap, where this copy may ask it (the
       direct one: Google Play keeps it from most apps); then the app's battery page; then the app's own page, with
       Battery on it; then the long list. Samsung closes the battery page the moment another app opens it, so it is
       passed over there, and anywhere it closes at once the next way is taken. */
    private int batteryTried = -1;
    private long batteryAt;
    private void batteryWay(int from) {
        Uri me = Uri.parse("package:" + getPackageName());
        batteryAt = 0;
        for (int i = from; i < 4; i++) {
            Intent way;
            String say = null;
            if (i == 0) {
                if (checkSelfPermission("android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) continue;
                way = new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", me);
            } else if (i == 1) {
                if (Build.VERSION.SDK_INT < 31 || "samsung".equalsIgnoreCase(Build.MANUFACTURER)) continue;
                way = new Intent("android.settings.VIEW_ADVANCED_POWER_USAGE_DETAIL", me);
                say = Build.VERSION.SDK_INT < 34 ? L.t("Choose Unrestricted", "اختر «غير مقيّد»") : L.t("Background usage, then Unrestricted", "الاستخدام في الخلفية ثم «غير مقيّد»");
            } else if (i == 2) {
                way = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me);
                say = L.t("Battery, then Unrestricted", "البطارية ثم «غير مقيّد»");
            } else {
                way = new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                say = L.t("Choose Adhkār, then Don't optimise", "اختر التطبيق ثم «عدم التحسين»");
            }
            try {
                startActivity(way);
                if (say != null) toast(say);
                batteryTried = i;
                batteryAt = i == 0 ? 0 : android.os.SystemClock.uptimeMillis();
                return;
            } catch (Exception ignored) { }
        }
    }
    /* back again before anyone could have read the page: it closed by itself */
    private void batteryBack() {
        long gone = android.os.SystemClock.uptimeMillis() - batteryAt;
        boolean shut = batteryAt != 0 && gone < 1200;
        batteryAt = 0;
        android.os.PowerManager pm = getSystemService(android.os.PowerManager.class);
        if (shut && batteryTried < 3 && pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) batteryWay(batteryTried + 1);
    }

    @Override protected void onResume() { super.onResume(); visible = true; batteryBack(); if (updater != null) updater.onResume(); Recital.attach(this); Overlay.dismiss(); if (loaded) js("__native.onResume&&__native.onResume()"); }
    @Override protected void onPause() {
        visible = false;
        if (notebook != null) notebook.cancel();
        js("if(window.__native && __native.lockNotebook)__native.lockNotebook()");
        if (island) setIsland(false);
        super.onPause(); stopCompass(); setKeepAwake(false); stopPreview();
    }
    /* out of sight the page comes to rest, its timers with it, once it has had a moment to save; a recitation keeps it awake */
    private final Runnable rest = new Runnable() {
        @Override public void run() {
            if (web == null) return;
            if (Audio.sessionOn() || Recital.on()) { ui.postDelayed(this, 60000); return; }
            web.onPause(); web.pauseTimers();
        }
    };
    private FloatingPlayer floating;
    private boolean outside;
    @Override protected void onStop() { super.onStop(); outside=true; if(floating!=null) floating.outside(true); ui.removeCallbacks(rest); ui.postDelayed(rest, 3000); }
    @Override protected void onStart() { super.onStart(); outside=false; if(floating!=null) floating.outside(false); ui.removeCallbacks(rest); if (web != null) { web.resumeTimers(); web.onResume(); } }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    @Override protected void onDestroy() { if(floating!=null) floating.outside(false); Recital.detach(this); stopCompass(); if (audio != null) { audio.session(false); audio.stop(); } if (web != null) { ui.removeCallbacks(rest); web.resumeTimers(); web.destroy(); web = null; } super.onDestroy(); }

    /* back: Android 12 and older call onBackPressed; Android 13 and later go through Back (predictive back) */
    private final Back back = new Back(this, new Back.Host() {
        @Override public void step() { backStep(); }
        @Override public void js(String code) { MainActivity.this.js(code); }
    });

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (!loaded || web == null) { super.onBackPressed(); return; }
        backStep();
    }

    /** one step back inside the app; if the page has nowhere left to go, the app goes to the background */
    private void backStep() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("(window.__native&&__native.onBack)?__native.onBack():'exit'", v -> {
            if (v == null || v.contains("exit")) moveTaskToBack(true);
        });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        /* while a recitation is active the volume keys control volume, not the count */
        if (volumeKeys && !audioHold && (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN)) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) js("__native.onVolume&&__native.onVolume(" + (k == KeyEvent.KEYCODE_VOLUME_UP ? 1 : -1) + ")");
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    private Updater updater;
    private Updater updater() { if (updater == null) updater = new Updater(this, this::js); return updater; }

    void js(final String code) {
        if (web == null) return;
        ui.post(() -> { if (web != null) web.evaluateJavascript("try{" + code + "}catch(e){}", null); });
    }
    private void toast(String s) { ui.post(() -> Toast.makeText(this, s, Toast.LENGTH_SHORT).show()); }
    private void setKeepAwake(boolean on) {
        ui.post(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }

    /* ---------- permissions & results ---------- */
    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        boolean ok = false; for (int r : res) if (r == PackageManager.PERMISSION_GRANTED) ok = true;
        if (req == REQ_LOC) { if (ok) locate(); else js("__native.onLocation('{\"error\":\"denied\"}')"); }
        if (req == REQ_NOTIF) { js("__native.onPermission&&__native.onPermission('notifications'," + ok + ")"); if (ok) syncExec.execute(() -> Scheduler.run(this)); }
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int req, int code, Intent data) {
        super.onActivityResult(req, code, data);
        Uri u = data == null ? null : data.getData();
        if (req == REQ_EXPORT) {
            boolean ok = false;
            if (code == RESULT_OK && u != null && pendingExport != null) {
                try (OutputStream os = getContentResolver().openOutputStream(u, "wt")) { os.write(pendingExport.getBytes(StandardCharsets.UTF_8)); ok = true; } catch (Exception ignored) { }
            }
            pendingExport = null;
            js("__native.onExported&&__native.onExported(" + ok + ")");
        } else if (req == REQ_IMPORT && code == RESULT_OK && u != null) {
            final Uri uri = u;
            new Thread(() -> {
                try (InputStream is = getContentResolver().openInputStream(uri); BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder(); char[] buf = new char[8192]; int n;
                    while ((n = br.read(buf)) > 0) { sb.append(buf, 0, n); if (sb.length() > 8_000_000) { toast(L.t("This file is too large", "هذا الملف كبير جدًّا")); return; } }
                    js("__native.onImport(" + JSONObject.quote(sb.toString()) + ")");
                } catch (Exception e) { toast(L.t("Could not read that file", "تعذّرت قراءة الملف")); }
            }).start();
        }
    }

    /* ---------- location ---------- */
    private boolean hasLoc() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }
    @SuppressWarnings({"MissingPermission", "deprecation"})
    private void locate() {
        if (locStop != null) locStop.run(); // a new request takes the place of one still waiting
        final LocationManager lm = getSystemService(LocationManager.class);
        if (lm == null) { js("__native.onLocation('{\"error\":\"fail\"}')"); return; }
        Location best = null;
        for (String p : lm.getProviders(true)) {
            try { Location l = lm.getLastKnownLocation(p); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; } catch (SecurityException ignored) { }
        }
        if (best != null && System.currentTimeMillis() - best.getTime() < 30 * 60000L) { deliver(best); return; }
        final boolean[] done = {false};
        final Location fallback = best;
        String provider = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER
                : lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER : null;
        if (provider == null) { if (fallback != null) deliver(fallback); else { toast(L.t("Turn on location services", "شغّل خدمة الموقع")); js("__native.onLocation('{\"error\":\"off\"}')"); } return; }
        final LocationListener listener = new LocationListener() {
            @Override public void onLocationChanged(Location l) { if (!done[0]) { locStop.run(); deliver(l); } }
            @Override public void onStatusChanged(String p, int s, Bundle b) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        locStop = () -> {
            done[0] = true; locStop = null;
            try { lm.removeUpdates(listener); } catch (Exception ignored) { }
        };
        try { lm.requestLocationUpdates(provider, 0, 0, listener, Looper.getMainLooper()); } catch (SecurityException e) { locStop.run(); js("__native.onLocation('{\"error\":\"denied\"}')"); return; }
        ui.postDelayed(() -> {
            if (done[0]) return;
            locStop.run();
            if (fallback != null) deliver(fallback); else js("__native.onLocation('{\"error\":\"timeout\"}')");
        }, 20000);
    }
    private void deliver(final Location l) {
        final JSONObject o = new JSONObject();
        try { o.put("lat", l.getLatitude()); o.put("lng", l.getLongitude()); o.put("acc", l.getAccuracy()); } catch (Exception ignored) { }
        final boolean[] sent = {false};
        final Runnable send = () -> { synchronized (sent) { if (sent[0]) return; sent[0] = true; } js("__native.onLocation(" + JSONObject.quote(o.toString()) + ")"); };
        ui.postDelayed(send, 2500); // never wait long for a place name; the app falls back to the nearest city
        new Thread(() -> {
            try {
                if (Geocoder.isPresent()) {
                    @SuppressWarnings("deprecation")
                    List<Address> a = new Geocoder(this, Locale.ENGLISH).getFromLocation(l.getLatitude(), l.getLongitude(), 1);
                    if (a != null && !a.isEmpty()) {
                        Address ad = a.get(0);
                        String name = ad.getLocality() != null ? ad.getLocality() : ad.getSubAdminArea() != null ? ad.getSubAdminArea() : ad.getAdminArea();
                        if (name != null) o.put("name", name);
                        if (ad.getCountryCode() != null) o.put("cc", ad.getCountryCode());
                        if (ad.getCountryName() != null) o.put("country", ad.getCountryName());
                    }
                }
            } catch (Exception ignored) { }
            send.run();
        }).start();
    }

    /* ---------- compass ---------- */
    private void startCompass() {
        if (sensors == null) sensors = getSystemService(SensorManager.class);
        if (sensors == null) return;
        Sensor rv = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (rv == null) rv = sensors.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        if (rv == null) { js("__native.onHeading&&0"); toast(L.t("This device has no compass sensor", "لا يحتوي الجهاز على بوصلة")); return; }
        try {
            JSONObject loc = Store.config(this).optJSONObject("loc");
            if (loc != null) declination = new GeomagneticField((float) loc.optDouble("lat"), (float) loc.optDouble("lng"), 0, System.currentTimeMillis()).getDeclination();
        } catch (Exception ignored) { }
        sensors.registerListener(this, rv, SensorManager.SENSOR_DELAY_GAME);
        Sensor mag = sensors.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        if (mag != null) sensors.registerListener(this, mag, SensorManager.SENSOR_DELAY_NORMAL);
    }
    private void stopCompass() { if (sensors != null) sensors.unregisterListener(this); }
    private final float[] rot = new float[9], rot2 = new float[9], ori = new float[3];
    @Override
    public void onSensorChanged(SensorEvent e) {
        int t = e.sensor.getType();
        if (t != Sensor.TYPE_ROTATION_VECTOR && t != Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR) return;
        long now = System.currentTimeMillis();
        if (now - lastHeading < 33) return;
        lastHeading = now;
        SensorManager.getRotationMatrixFromVector(rot, e.values);
        int r = getWindowManager().getDefaultDisplay().getRotation();
        int ax = SensorManager.AXIS_X, ay = SensorManager.AXIS_Y;
        if (r == Surface.ROTATION_90) { ax = SensorManager.AXIS_Y; ay = SensorManager.AXIS_MINUS_X; }
        else if (r == Surface.ROTATION_180) { ax = SensorManager.AXIS_MINUS_X; ay = SensorManager.AXIS_MINUS_Y; }
        else if (r == Surface.ROTATION_270) { ax = SensorManager.AXIS_MINUS_Y; ay = SensorManager.AXIS_X; }
        SensorManager.remapCoordinateSystem(rot, ax, ay, rot2);
        SensorManager.getOrientation(rot2, ori);
        float az = (float) ((Math.toDegrees(ori[0]) + declination + 360) % 360);
        js("__native.onHeading&&__native.onHeading(" + String.format(Locale.US, "%.1f,%d,%.1f,%.1f", az, compassAcc, Math.toDegrees(ori[1]), Math.toDegrees(ori[2])) + ")");
    }
    @Override public void onAccuracyChanged(Sensor s, int acc) { if (s.getType() == Sensor.TYPE_MAGNETIC_FIELD) compassAcc = acc; }

    /* ---------- the bridge ---------- */
    private class Bridge {
        @JavascriptInterface public String notebookBioType() {
            return Build.VERSION.SDK_INT >= 30 && NotebookBiometrics.available(MainActivity.this) ? "strong" : "";
        }

        @JavascriptInterface public void notebookBio(String action, String id, String salt, String key, boolean ar) {
            if (Build.VERSION.SDK_INT < 30) return;
            ui.post(() -> {
                if (notebook == null) notebook = new NotebookBiometrics(MainActivity.this, (request, result) -> {
                    if (onNotebookPage()) web.evaluateJavascript(
                        "window.__native&&__native.onNotebookBio&&__native.onNotebookBio("
                        + JSONObject.quote(request) + "," + JSONObject.quote(result) + ")", null);
                });
                if ("cancel".equals(action)) notebook.cancel();
                else if ("clear".equals(action)) notebook.clear(id);
                else if (onNotebookPage()) notebook.request(action, id, salt, key, ar);
            });
        }
        /** the web app says whether Back has somewhere to go inside the app */
        @JavascriptInterface public void setCanBack(final boolean can) { ui.post(() -> back.set(can)); }
        /* recited audio (optional downloads) */
        @JavascriptInterface public String audioHave(String names) { return audio().have(names); }
        @JavascriptInterface public double audioUsage() { return audio().usage(); }
        @JavascriptInterface public void audioDownload(String json, String tag) { audio().download(json, tag); }
        @JavascriptInterface public void audioCancel() { audio().cancel(); }
        /* updates from the release page, when the person asks (Updater) */
        @JavascriptInterface public String updateCan() { return updater().can(); }
        @JavascriptInterface public void updateCheck() { updater().check(); }
        @JavascriptInterface public void updateGet() { updater().get(); }
        /* present weather for the area, when the person has switched it on (Weather) */
        @JavascriptInterface public void weather(double lat, double lng) { Weather.ask(lat, lng, json -> MainActivity.this.js("window.__native&&__native.onWeather&&__native.onWeather(" + JSONObject.quote(json) + ")")); }
        @JavascriptInterface public void audioDeleteAll() { audio().deleteAll(); }
        @JavascriptInterface public void audioPlay(String names, double rate) { ui.post(() -> audio().play(names, (float) rate)); }
        @JavascriptInterface public void audioPause() { ui.post(() -> audio().pause()); }
        @JavascriptInterface public void audioResume() { ui.post(() -> audio().resume()); }
        @JavascriptInterface public void audioMore(String json) { ui.post(() -> audio().more(json)); }
        @JavascriptInterface public void audioRate(double r) { ui.post(() -> audio().setRate((float) r)); }
        @JavascriptInterface public void audioStop() { ui.post(() -> audio().stop()); }
        @JavascriptInterface public void audioSession(boolean on) {
            ui.post(() -> {
                /* the page leads the session, so Android must not put it to sleep when the screen goes off */
                if (web != null) { web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, !on); web.keep(on); }
                audio().session(on);
            });
        }
        /* the adhkār that recite by themselves at their time (Recital) */
        @JavascriptInterface public boolean reciteStart(String id) {
            return id != null && id.matches("morning|evening|sleep") && Recital.start(MainActivity.this, id, null);
        }
        @JavascriptInterface public void reciteCmd(String cmd) { Recital.command(cmd == null ? "" : cmd); }
        @JavascriptInterface public String reciteState() { return Recital.state(); }
        @JavascriptInterface public void reciteReading(boolean on) { reading = on; }
        /** hears one of the spoken reminders in Settings, at the loudness it will have */
        @JavascriptInterface public boolean reciteSay(String id) {
            JSONObject cfg = Store.config(MainActivity.this);
            if (cfg == null || id == null || !id.matches("morning|evening|sleep")) return false;
            Scheduler.channels(MainActivity.this);
            long now = System.currentTimeMillis();
            String t = "morning".equals(id) ? L.t("Morning adhkār", "أذكار الصباح") : "evening".equals(id) ? L.t("Evening adhkār", "أذكار المساء") : L.t("Before you sleep", "قبل النوم");
            return Scheduler.post(MainActivity.this, new Scheduler.Ev(id.charAt(0) + "-test", now, Scheduler.CH_ADHKAR, t,
                    L.t("This is how it will sound.", "هكذا سيكون صوته."), "#/settings/recite", null, null, false));
        }
        @JavascriptInterface public void mediaFloat(boolean on, boolean playing, String accent, boolean arabic, String verse) {
            mediaFloat(on, playing, accent, arabic, verse, 0);
        }
        @JavascriptInterface public void mediaFloat(boolean on, boolean playing, String accent, boolean arabic, String verse, int page) {
            ui.post(() -> {
                if(isDestroyed() || isFinishing()) return;
                if(floating==null) { if(!on)return; floating=new FloatingPlayer(MainActivity.this); floating.outside(outside); }
                floating.state(on, playing, accent, arabic, verse, page);
                audio().meter = on && playing ? floating::sample : null;
            });
        }
        @JavascriptInterface public void audioMeta(String title, String sub) { ui.post(() -> audio().setMeta(title, sub)); }
        @JavascriptInterface public void liveActivity(String json) { /* iOS Dynamic Island no-op on Android */ }
        /** Strictly parse a literal IPv4 address (zero DNS) and verify RFC1918 private LAN or loopback. */
        private byte[] parsePrivateIpv4(String h) {
            if (h == null) return null;
            String[] p = h.split("\\.", -1);
            if (p.length != 4) return null;
            byte[] out = new byte[4];
            for (int i = 0; i < 4; i++) {
                if (!p[i].matches("[0-9]{1,3}")) return null;
                int v = Integer.parseInt(p[i]);
                if (v < 0 || v > 255) return null;
                out[i] = (byte) v;
            }
            int a = out[0] & 0xFF, b = out[1] & 0xFF, c = out[2] & 0xFF, d = out[3] & 0xFF;
            boolean ok = a == 10 || (a == 192 && b == 168) || (a == 172 && b >= 16 && b <= 31) || (a == 127 && b == 0 && c == 0 && d == 1);
            return ok ? out : null;
        }
        /** End-to-end encrypted local-LAN Wi-Fi sync transport (strict literal RFC1918 IPv4, zero redirects, 4 MB cap, absolute deadline). */
        @JavascriptInterface public void lanSync(final String url, final String authTag, final String json, final String reqId) {
            new Thread(() -> {
                String out = "{\"error\":\"Could not reach computer on this Wi-Fi\"}";
                try {
                    java.net.URI u = java.net.URI.create(url);
                    String host = u.getHost(), path = u.getRawPath();
                    int port = u.getPort();
                    byte[] ipBytes = parsePrivateIpv4(host);
                    boolean okPath = "/hello".equals(path) || "/exchange".equals(path);
                    if (!"http".equals(u.getScheme()) || u.getUserInfo() != null || u.getQuery() != null
                            || ipBytes == null || port < 1024 || port > 65535 || !okPath) {
                        out = "{\"error\":\"Local Wi-Fi address required\"}";
                    } else {
                        boolean isPost = "/exchange".equals(path);
                        byte[] body = isPost ? (json == null ? "{}" : json).getBytes(java.nio.charset.StandardCharsets.UTF_8) : new byte[0];
                        if (body.length > 4 * 1024 * 1024) {
                            out = "{\"error\":\"Backup too large\"}";
                        } else {
                            long deadline = System.currentTimeMillis() + 12000L;
                            java.net.InetAddress addr = java.net.InetAddress.getByAddress(ipBytes);
                            try (java.net.Socket s = new java.net.Socket()) {
                                s.connect(new java.net.InetSocketAddress(addr, port), 5000);
                                int rem = (int) Math.max(1000L, deadline - System.currentTimeMillis());
                                s.setSoTimeout(rem);
                                java.io.OutputStream os = s.getOutputStream();
                                String safeTag = authTag == null ? "" : authTag.replaceAll("[^0-9a-fA-F]", "");
                                String hdr = isPost
                                        ? "POST /exchange HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nX-Adhkar-Auth: " + safeTag + "\r\nContent-Type: application/json\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n"
                                        : "GET /hello HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nConnection: close\r\n\r\n";
                                os.write(hdr.getBytes(java.nio.charset.StandardCharsets.US_ASCII));
                                if (body.length > 0) os.write(body);
                                os.flush();
                                java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
                                byte[] buf = new byte[8192];
                                int r, cap = isPost ? 4 * 1024 * 1024 : 32 * 1024;
                                boolean tooBig = false, timedOut = false;
                                while (true) {
                                    long left = deadline - System.currentTimeMillis();
                                    if (left <= 0) { timedOut = true; break; }
                                    s.setSoTimeout((int) Math.min(left, 12000L));
                                    r = s.getInputStream().read(buf);
                                    if (r <= 0) break;
                                    if (baos.size() + r > cap) { tooBig = true; break; }
                                    baos.write(buf, 0, r);
                                }
                                if (tooBig) {
                                    out = "{\"error\":\"Response too large\"}";
                                } else if (timedOut) {
                                    out = "{\"error\":\"Sync timed out\"}";
                                } else {
                                    String raw = baos.toString("UTF-8");
                                    int sep = raw.indexOf("\r\n\r\n");
                                    if (sep > 0) out = raw.substring(sep + 4);
                                }
                            }
                        }
                    }
                } catch (Exception ignored) { }
                final String res = out;
                final String id = reqId == null ? "" : reqId;
                js("__native.onLanSync&&__native.onLanSync(" + org.json.JSONObject.quote(id) + "," + org.json.JSONObject.quote(res) + ")");
            }).start();
        }
        /* the floating dhikr over other apps */
        @JavascriptInterface public boolean overlayOk() { return Overlay.allowed(MainActivity.this); }
        @JavascriptInterface public void openOverlay() { ui.post(() -> { Overlay.openSettings(MainActivity.this); toast(L.t("Allow Adhkār to display over other apps", "اسمح للتطبيق بالظهور فوق التطبيقات")); }); }
        /* Android's own "displaying over other apps" notice: its switch, so its owner can turn it off once */
        @JavascriptInterface public void openOverlayNote() { ui.post(() -> Overlay.openNote(MainActivity.this)); }
        @JavascriptInterface public String takeNudgeTally() { return Store.takeNudge(MainActivity.this, ""); }
        @JavascriptInterface public String takeNudgeTally(String ack) { return Store.takeNudge(MainActivity.this, ack == null ? "" : ack); }
        /* Do Not Disturb access, for silencing the phone during ṣalāh */
        @JavascriptInterface public boolean dndOk() { android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class); return nm != null && nm.isNotificationPolicyAccessGranted(); }
        @JavascriptInterface public void openDndAccess() { ui.post(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)); toast(L.t("Choose Adhkār, then allow", "اختر التطبيق ثم اسمح")); } catch (Exception ignored) { } }); }
        /* battery optimisation: null when not applicable (Android handles it), false when the app may be paused */
        @JavascriptInterface public boolean batteryOk() {
            android.os.PowerManager pm = getSystemService(android.os.PowerManager.class);
            return pm == null || pm.isIgnoringBatteryOptimizations(getPackageName());
        }
        @JavascriptInterface public void openBattery() { ui.post(() -> batteryWay(0)); }
        /* the first view is laid out: the splash goes once the screen's own next drawing holds it */
        @JavascriptInterface public void ready(final double ms) {
            if (ready) return;
            android.util.Log.i("Adhkar", "first view in " + Math.round(ms) + " ms");
            ui.post(() -> {
                if (web == null) return;
                web.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                    @Override public void onComplete(long id) { ready = true; root.invalidate(); }
                });
            });
        }
        /* durable mirror of the web state, used if WebView storage is ever wiped */
        @JavascriptInterface public void saveState(final String json) {
            if (json == null || json.length() > 8_000_000) return;
            stateExec.execute(() -> {
                try {
                    File tmp = new File(getFilesDir(), "state.json.tmp"), dst = new File(getFilesDir(), "state.json");
                    try (FileOutputStream fo = new FileOutputStream(tmp)) { fo.write(json.getBytes(StandardCharsets.UTF_8)); fo.getFD().sync(); }
                    if (!tmp.renameTo(dst)) return;
                    /* the state on disk now holds the counts it took from the floating island: the batch may go */
                    Store.ackNudge(MainActivity.this, json);
                    if (Store.ackEvents(MainActivity.this, json) && visible)
                        js("window.A&&A.drainWidgets&&A.drainWidgets()");
                } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface public String loadState() {
            File f = new File(getFilesDir(), "state.json");
            if (!f.exists()) return null;
            try (InputStream is = new java.io.FileInputStream(f)) {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
                while ((n = is.read(b)) > 0) bo.write(b, 0, n);
                return new String(bo.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) { return null; }
        }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "android"; }
        }
        @JavascriptInterface public boolean systemDark() { return isNight(); }

        @JavascriptInterface public void haptic(String k) {
            Vibrator vb = getSystemService(Vibrator.class);
            if (vb == null || !vb.hasVibrator()) return;
            try {
                VibrationEffect ef;
                if ("success".equals(k)) ef = VibrationEffect.createWaveform(new long[]{0, 14, 70, 22}, new int[]{0, 140, 0, 220}, -1);
                else if (Build.VERSION.SDK_INT >= 29) ef = VibrationEffect.createPredefined("heavy".equals(k) ? VibrationEffect.EFFECT_HEAVY_CLICK : "click".equals(k) ? VibrationEffect.EFFECT_CLICK : VibrationEffect.EFFECT_TICK);
                else ef = VibrationEffect.createOneShot("heavy".equals(k) ? 30 : "click".equals(k) ? 16 : 8, VibrationEffect.DEFAULT_AMPLITUDE);
                vb.vibrate(ef);
            } catch (Exception ignored) { }
        }
        @JavascriptInterface public void keepAwake(boolean on) { setKeepAwake(on); }
        /* a search opened by its button: the keyboard comes with it. The page has just put the caret in the field; the
           keyboard can only be asked for once that has reached this side, so it is asked for twice, a moment apart */
        @JavascriptInterface public void keyboard() {
            for (int wait : new int[]{40, 260}) ui.postDelayed(() -> {
                if (web == null || !visible) return;
                if (!web.hasFocus()) web.requestFocus();
                android.view.inputmethod.InputMethodManager im = getSystemService(android.view.inputmethod.InputMethodManager.class);
                if (im != null && im.isAcceptingText()) im.showSoftInput(web, 0);
            }, wait);
        }
        @JavascriptInterface public void island(final boolean on) { ui.post(() -> setIsland(on)); }
        @JavascriptInterface public void setSystemBars(final boolean light) {
            ui.post(() -> {
                int bg = light ? 0xFFF5F1E9 : 0xFF07080D;
                root.setBackgroundColor(bg); if (web != null) web.setBackgroundColor(bg);
                if (Build.VERSION.SDK_INT >= 30) {
                    WindowInsetsController c = getWindow().getInsetsController();
                    if (c != null) c.setSystemBarsAppearance(light ? WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS : 0,
                            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                } else {
                    View d = getWindow().getDecorView();
                    int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
                    if (light) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    if (island) f |= View.SYSTEM_UI_FLAG_FULLSCREEN;
                    d.setSystemUiVisibility(f);
                }
            });
        }
        @JavascriptInterface public void shareText(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, L.t("Share", "مشاركة")));
        }
        @JavascriptInterface public void shareImage(String b64, String text, String file) {
            try {
                File dir = new File(getCacheDir(), "share"); dir.mkdirs();
                /* the app it was sent to may read it only later: the last few are kept for a day */
                File[] old = dir.listFiles(); long dayAgo = System.currentTimeMillis() - 24 * 3600_000L;
                if (old != null) {
                    java.util.Arrays.sort(old, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                    for (int k = 0; k < old.length; k++) if (k >= 4 || old[k].lastModified() < dayAgo) old[k].delete();
                }
                boolean jpg = file != null && file.endsWith(".jpg");
                String name = "adhkar-" + System.currentTimeMillis() + (jpg ? ".jpg" : ".png");
                try (FileOutputStream fo = new FileOutputStream(new File(dir, name))) { fo.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = Uri.parse("content://" + getPackageName() + ".share/" + name);
                Intent i = new Intent(Intent.ACTION_SEND).setType(jpg ? "image/jpeg" : "image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                i.setClipData(ClipData.newRawUri(name, u));
                Intent ch = Intent.createChooser(i, L.t("Share", "مشاركة")); ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(ch);
            } catch (Exception e) { toast(L.t("Could not share the image", "تعذّرت مشاركة الصورة")); }
        }
        /** the cards of the days ahead, drawn by the page for their reminders (Scheduler.card) */
        @JavascriptInterface public boolean cardHas(String name) { File f = Scheduler.cardFile(MainActivity.this, name); return f != null && f.isFile() && System.currentTimeMillis() - f.lastModified() < 40 * 86400_000L; }
        @JavascriptInterface public void cardSave(String name, String b64, String wide) {
            File f = Scheduler.cardFile(MainActivity.this, name), w = Scheduler.cardFile(MainActivity.this, name + "-w");
            if (f == null || w == null) return;
            try {
                f.getParentFile().mkdirs();
                File[] old = f.getParentFile().listFiles();
                if (old != null && old.length > 14) {
                    java.util.Arrays.sort(old, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                    for (int k = 12; k < old.length; k++) old[k].delete();
                }
                try (FileOutputStream fo = new FileOutputStream(w)) { fo.write(Base64.decode(wide, Base64.DEFAULT)); }
                try (FileOutputStream fo = new FileOutputStream(f)) { fo.write(Base64.decode(b64, Base64.DEFAULT)); }
            } catch (Exception ignored) { f.delete(); w.delete(); }
        }
        /** the person's own pictures, in a folder of the app's name: no permission is needed from Android 10 */
        @JavascriptInterface public boolean canSaveImage() { return Build.VERSION.SDK_INT >= 29; }
        @JavascriptInterface public boolean saveImage(String b64, String file) {
            if (Build.VERSION.SDK_INT < 29 || file == null || !file.matches("[A-Za-z0-9._-]+")) return false;
            android.content.ContentResolver r = getContentResolver(); Uri u = null;
            try {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, file);
                v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, file.endsWith(".jpg") ? "image/jpeg" : "image/png");
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_PICTURES + "/Adhkar");
                v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
                u = r.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                try (java.io.OutputStream o = r.openOutputStream(u)) { if (o == null) throw new java.io.IOException(); o.write(Base64.decode(b64, Base64.DEFAULT)); }
                v.clear(); v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
                return r.update(u, v, null, null) == 1;
            } catch (Exception e) { if (u != null) try { r.delete(u, null, null); } catch (Exception x) { } return false; }
        }
        /** the wallpapers (web/js/v-wall.js): a picture is read from the app itself, never through the page */
        @JavascriptInterface public boolean wallCan() {
            android.app.WallpaperManager m = android.app.WallpaperManager.getInstance(MainActivity.this);
            return m != null && m.isWallpaperSupported() && m.isSetWallpaperAllowed();
        }
        /** a computer's own way: nothing to do on a phone */
        @JavascriptInterface public boolean wallSetDesk(String b64, String file) { return false; }
        @JavascriptInterface public boolean wallSet(String pic, String at) {
            if (pic == null || !pic.matches("[a-z]+-[a-z]+")) return false;
            int where = "1".equals(at) ? 1 : "2".equals(at) ? 2 : 3;
            wallExec.execute(() -> { boolean ok = false; try { ok = Wall.set(MainActivity.this, pic, where); } catch (Exception | OutOfMemoryError e) { android.util.Log.w("Adhkar", "Wallpaper", e); } js("__native.onWall&&__native.onWall(" + ok + ")"); });
            return true;
        }
        @JavascriptInterface public boolean wallSave(String pic, String file) {
            if (pic == null || !pic.matches("[a-z]+-[a-z]+") || file == null || !file.matches("[A-Za-z0-9._-]+")) return false;
            wallExec.execute(() -> { boolean ok = false; try { ok = Wall.save(MainActivity.this, pic, file); } catch (Exception | OutOfMemoryError e) { android.util.Log.w("Adhkar", "Wallpaper", e); } js("__native.onWall&&__native.onWall(" + ok + ")"); });
            return true;
        }
        /** one the person has made their own; at: 0 keeps it, 1 home, 2 lock, 3 both */
        @JavascriptInterface public boolean wallMine(String pic, int at, String file, String look) {
            if (pic == null || !pic.matches("[a-z]+-[a-z]+") || at < 0 || at > 3 || file == null || !file.matches("[A-Za-z0-9._-]+") || look == null) return false;
            wallExec.execute(() -> {
                int[] z = null;
                try { z = Wall.mine(MainActivity.this, pic, at, file, new JSONObject(look)); } catch (Exception | OutOfMemoryError e) { android.util.Log.w("Adhkar", "Wallpaper", e); }
                js("__native.onWall&&__native.onWall(" + (z == null ? "false" : "true," + z[0] + "," + z[1]) + ")");
            });
            return true;
        }
        @JavascriptInterface public void openUrl(String url) { if (url == null || url.isEmpty()) return; ui.post(() -> external(Uri.parse(url))); }
        @JavascriptInterface public boolean setAlarm(int h, int m, String label) {
            Intent i = new Intent(AlarmClock.ACTION_SET_ALARM).putExtra(AlarmClock.EXTRA_HOUR, h).putExtra(AlarmClock.EXTRA_MINUTES, m)
                    .putExtra(AlarmClock.EXTRA_MESSAGE, label).putExtra(AlarmClock.EXTRA_SKIP_UI, true).putExtra(AlarmClock.EXTRA_VIBRATE, true);
            try { startActivity(i); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void sync(String json) {
            Store.saveConfig(MainActivity.this, json);
            PairLink.publish(MainActivity.this);
            syncExec.execute(() -> Scheduler.run(MainActivity.this));
        }
        @JavascriptInterface public String takeTrackerEvents() {
            JSONObject t = Store.config(MainActivity.this).optJSONObject("tasbih");
            return Store.takeTracker(MainActivity.this, t == null ? null : t.optString("id", null));
        }
        @JavascriptInterface public void shelf(String name, String json) {
            syncExec.execute(() -> { Shelf.put(MainActivity.this, name, json); Widgets.update(MainActivity.this, "book".equals(name) ? Widgets.ADHKAR : "quran".equals(name) ? Widgets.QURAN | Widgets.LEAD : Widgets.DAYS); });
        }
        @JavascriptInterface public String takeShelfEvents() { return Shelf.take(MainActivity.this); }
        @JavascriptInterface public String takeWidgetEvents() { return Store.takeEvents(MainActivity.this); }
        @JavascriptInterface public boolean pinWidget(String kind) {
            if (!Widgets.enabled(MainActivity.this)) return false;
            AppWidgetManager m = getSystemService(AppWidgetManager.class);
            if (m == null || !m.isRequestPinAppWidgetSupported()) return false;
            Class<?> w = "days".equals(kind) ? MoonWidget.class : "tasbih".equals(kind) ? TasbihWidget.class
                    : "quran".equals(kind) ? QuranWidget.class : "lead".equals(kind) ? LeadWidget.class
                    : "adhkar".equals(kind) ? AdhkarWidget.class : PrayerWidget.class;
            android.os.Bundle face = new android.os.Bundle();
            try { face.putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW, Widgets.preview(MainActivity.this, w)); }
            catch (RuntimeException e) { android.util.Log.w("Adhkar", "Widget preview", e); }
            try { return m.requestPinAppWidget(new ComponentName(MainActivity.this, w), face, null); }
            catch (IllegalStateException e) { return false; }
        }
        @JavascriptInterface public void volumeKeys(boolean on) { volumeKeys = on; }
        @JavascriptInterface public void audioHold(boolean on) { audioHold = on; }
        /** plays (or stops) the prayer-time takbīr so it can be heard in Settings */
        @JavascriptInterface public boolean previewAdhan() {
            synchronized (MainActivity.this) {
                if (preview != null) { stopPreview(); return false; }
                try {
                    preview = android.media.MediaPlayer.create(MainActivity.this, R.raw.adhan_takbir);
                    if (preview == null) return false;
                    preview.setOnCompletionListener(p -> { stopPreview(); js("__native.onAdhanEnd&&__native.onAdhanEnd()"); });
                    preview.start(); return true;
                } catch (Exception e) { stopPreview(); return false; }
            }
        }
        @JavascriptInterface public void startCompass() { ui.post(MainActivity.this::startCompass); }
        @JavascriptInterface public void stopCompass() { ui.post(MainActivity.this::stopCompass); }
        /** refresh location only if permission was already granted; never prompts */
        @JavascriptInterface public boolean locateQuiet() { if (!hasLoc()) return false; ui.post(MainActivity.this::locate); return true; }
        @JavascriptInterface public void requestLocation() {
            ui.post(() -> { if (hasLoc()) locate(); else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, REQ_LOC); });
        }
        @JavascriptInterface public boolean requestNotifications() {
            if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
                NotificationManager nm = getSystemService(NotificationManager.class);
                boolean en = nm == null || nm.areNotificationsEnabled();
                if (!en) ui.post(() -> {
                    js("__native.onPermission&&__native.onPermission('notifications',false)");
                    openSettings("notifications");
                });
                return en;
            }
            ui.post(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF));
            return false;
        }
        @JavascriptInterface public String notificationState() {
            JSONObject o = new JSONObject();
            try {
                NotificationManager nm = getSystemService(NotificationManager.class);
                AlarmManager am = getSystemService(AlarmManager.class);
                o.put("granted", nm != null && nm.areNotificationsEnabled());
                o.put("exact", Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms()));
                android.content.SharedPreferences prefs = Store.prefs(MainActivity.this);
                o.put("nextAt", prefs.getLong("nextReminderAt", 0));
                if (o.optBoolean("granted") && prefs.contains("reminderPlan")) {
                    org.json.JSONArray plan = new org.json.JSONArray(prefs.getString("reminderPlan", "[]"));
                    org.json.JSONArray upcoming = new org.json.JSONArray(), muted = new org.json.JSONArray();
                    java.util.Map<String, String> off = new java.util.HashMap<>();
                    for (android.app.NotificationChannel ch : nm.getNotificationChannels())
                        if (ch.getImportance() == NotificationManager.IMPORTANCE_NONE)
                            off.put(ch.getId(), ch.getName().toString());
                    java.util.Set<String> reported = new java.util.HashSet<>();
                    long now = System.currentTimeMillis();
                    for (int j = 0; j < plan.length(); j++) {
                        JSONObject item = plan.getJSONObject(j);
                        if (item.getLong("t") <= now) continue;
                        String name = off.get(item.optString("ch"));
                        if (name != null) {
                            if (reported.add(name)) muted.put(name);
                        } else if (upcoming.length() < 4) upcoming.put(item);
                    }
                    o.put("upcoming", upcoming).put("muted", muted)
                        .put("nextAt", upcoming.length() == 0 ? 0 : upcoming.getJSONObject(0).getLong("t"));
                }
            } catch (Exception ignored) { }
            return o.toString();
        }
        @JavascriptInterface public boolean testReminder(String title, String body) {
            JSONObject cfg = Store.config(MainActivity.this);
            JSONObject n = cfg.optJSONObject("notif");
            Scheduler.channels(MainActivity.this);
            String ch = n != null && n.optBoolean("adhan", true) ? Scheduler.CH_ADHAN : Scheduler.CH_PRAYER;
            return Scheduler.post(MainActivity.this, new Scheduler.Ev("test-reminder", System.currentTimeMillis(),
                    ch, title, body, "#/settings/notifications", null, null, false));
        }
        @JavascriptInterface public void printPage(String name) {
            ui.post(() -> {
                try {
                    android.print.PrintManager pm = getSystemService(android.print.PrintManager.class);
                    if (pm == null || web == null) return;
                    String job = name == null || name.isEmpty() ? "Adhkar" : name;
                    pm.print(job, web.createPrintDocumentAdapter(job), new android.print.PrintAttributes.Builder()
                            .setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4)
                            .setMinMargins(android.print.PrintAttributes.Margins.NO_MARGINS).build());
                } catch (Exception e) { toast(L.t("Printing is not available", "الطباعة غير متاحة")); }
            });
        }
        @JavascriptInterface public void exportFile(String name, String text) {
            pendingExport = text;
            String mime = name != null && name.toLowerCase(Locale.US).endsWith(".html") ? "text/html" : "application/json";
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name);
            ui.post(() -> { try { startActivityForResult(i, REQ_EXPORT); } catch (Exception e) { toast(L.t("No file manager available", "لا يوجد مدير ملفات")); } });
        }
        /** the weekly copy, in Download/Adhkar: it outlives the app, and the last four are kept. Its own files only. */
        @JavascriptInterface public boolean canKeepCopy() { return Build.VERSION.SDK_INT >= 29; }
        @JavascriptInterface public boolean keepCopy(String name, String text) {
            if (Build.VERSION.SDK_INT < 29 || text == null || name == null || !name.matches("adhkar-backup-[0-9-]+[.]json")) return false;
            android.content.ContentResolver r = getContentResolver(); Uri u = null, all = android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            String dir = android.os.Environment.DIRECTORY_DOWNLOADS + "/Adhkar/";
            try {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, dir);
                v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
                u = r.insert(all, v);
                if (u == null) return false;
                try (java.io.OutputStream o = r.openOutputStream(u)) { if (o == null) throw new java.io.IOException(); o.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
                v.clear(); v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
                if (r.update(u, v, null, null) != 1) throw new java.io.IOException();
            } catch (Exception e) { if (u != null) try { r.delete(u, null, null); } catch (Exception x) { } return false; }
            try (android.database.Cursor c = r.query(all, new String[]{"_id"}, "relative_path=? AND owner_package_name=? AND _display_name LIKE 'adhkar-backup-%'",
                    new String[]{dir, getPackageName()}, "_id DESC")) { /* in the order they were written: a clock once set wrong must not cost the newest copy */
                for (int i = 0; c != null && c.moveToNext(); i++) if (i > 3 && c.getLong(0) != android.content.ContentUris.parseId(u)) r.delete(android.content.ContentUris.withAppendedId(all, c.getLong(0)), null, null);
            } catch (Exception ignored) { }
            return true;
        }
        @JavascriptInterface public void importFile() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream", "text/html"});
            /* opened where the weekly copies are kept; where there are none yet, the picker opens as it always has */
            if (Build.VERSION.SDK_INT >= 26) i.putExtra(android.provider.DocumentsContract.EXTRA_INITIAL_URI,
                    android.provider.DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Download/Adhkar"));
            ui.post(() -> { try { startActivityForResult(i, REQ_IMPORT); } catch (Exception e) { toast(L.t("No file manager available", "لا يوجد مدير ملفات")); } });
        }
        @JavascriptInterface public void openSettings(String which) { ui.post(() -> MainActivity.this.openSettings(which)); }
    }

    private void openSettings(String which) {
        Intent i;
        if ("exact".equals(which) && Build.VERSION.SDK_INT >= 31) i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()));
        else if ("battery".equals(which)) i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
        else i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        try { startActivity(i); } catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { } }
    }
}
