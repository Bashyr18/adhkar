package com.adhkar.app;

import android.app.Activity;
import android.content.pm.PackageInfo;

import org.json.JSONObject;

import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Google Play build updater: read-only version check against GitHub releases.
 * Play updates its own installs; no APK download or PackageInstaller code is compiled into the Play bundle.
 */
final class Updater {
    private static final String API = "https://api.github.com/repos/Bashyr18/adhkar/releases/latest";
    private static final int MAX_TEXT = 2 * 1024 * 1024;

    interface Sink { void send(String js); }

    private final Activity a;
    private final Sink sink;
    private volatile boolean busy;

    Updater(Activity a, Sink sink) { this.a = a; this.sink = sink; }

    String can() { return "store"; }

    void onResume() { }

    void check() {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            try {
                HttpURLConnection h = (HttpURLConnection) new URL(API).openConnection();
                h.setInstanceFollowRedirects(false);
                h.setConnectTimeout(20000);
                h.setReadTimeout(30000);
                h.setRequestProperty("User-Agent", "Adhkar-Android");
                h.setRequestProperty("Accept", "application/vnd.github+json");
                String raw;
                try {
                    if (h.getResponseCode() != 200) throw new Exception("http " + h.getResponseCode());
                    try (InputStreamReader r = new InputStreamReader(h.getInputStream(), "UTF-8")) {
                        StringBuilder b = new StringBuilder();
                        char[] buf = new char[8192];
                        int n;
                        while ((n = r.read(buf)) > 0) {
                            if (b.length() + n > MAX_TEXT) throw new Exception("too large");
                            b.append(buf, 0, n);
                        }
                        raw = b.toString();
                    }
                } finally { h.disconnect(); }
                JSONObject d = new JSONObject(raw);
                String version = d.optString("tag_name", "").replaceFirst("^[vV]", "");
                String published = d.optString("published_at", "");
                String notes = d.optString("body", "");
                if (notes.length() > 600) notes = notes.substring(0, 600);
                boolean found = newer(version, current());
                send(found
                        ? new JSONObject().put("state", "found").put("v", version).put("size", 0).put("notes", notes).put("at", published)
                        : new JSONObject().put("state", "none").put("v", version));
            } catch (Exception e) {
                try { send(new JSONObject().put("state", "error").put("step", "check").put("why", String.valueOf(e.getMessage()))); } catch (Exception ignored) { }
            } finally { busy = false; }
        }).start();
    }

    void get() {
        try { send(new JSONObject().put("state", "error").put("step", "get").put("why", "store")); } catch (Exception ignored) { }
    }

    private String current() {
        try {
            PackageInfo pi = a.getPackageManager().getPackageInfo(a.getPackageName(), 0);
            return pi.versionName == null ? "0" : pi.versionName;
        } catch (Exception e) { return "0"; }
    }

    static boolean newer(String x, String y) {
        if (x == null || !x.matches("\\d+(\\.\\d+)*")) return false;
        String[] p = x.split("\\."), q = (y == null ? "" : y).split("\\.");
        for (int i = 0; i < Math.max(p.length, q.length); i++) {
            int m = 0, n = 0;
            try { if (i < p.length) m = Integer.parseInt(p[i]); } catch (Exception ignored) { }
            try { if (i < q.length) n = Integer.parseInt(q[i]); } catch (Exception ignored) { }
            if (m != n) return m > n;
        }
        return false;
    }

    private void send(JSONObject o) {
        sink.send("__native.onUpdate&&__native.onUpdate(" + JSONObject.quote(o.toString()) + ")");
    }
}
