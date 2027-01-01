package com.adhkar.app;

import android.app.WallpaperManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Point;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.WindowManager;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** The wallpapers: set on this device at its own size, or kept whole among the person's pictures. */
final class Wall {
    private Wall() { }

    private static InputStream open(Context c, String pic) throws IOException { return c.getAssets().open("www/img/wall/" + pic + ".webp"); }

    /** where: 1 the home screen, 2 the lock screen, 3 both */
    static boolean set(Context c, String pic, int where) throws IOException {
        Point p = screen(c);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = open(c, pic)) { BitmapFactory.decodeStream(in, null, o); }
        /* a square picture stays square, for a tablet that is turned; a tall one is cut to this screen's own shape */
        boolean square = o.outWidth == o.outHeight;
        int need = square ? Math.max(p.x, p.y) : Math.min(p.x, p.y);
        o.inJustDecodeBounds = false;
        o.inMutable = true;
        o.inSampleSize = 1;
        while (o.outWidth / (o.inSampleSize * 2) >= need && o.outHeight / (o.inSampleSize * 2) >= (square ? need : Math.max(p.x, p.y))) o.inSampleSize *= 2;
        Bitmap b;
        try (InputStream in = open(c, pic)) { b = BitmapFactory.decodeStream(in, null, o); }
        if (b == null) return false;
        Rect cut = cut(b.getWidth(), b.getHeight(), square ? b.getWidth() : Math.min(p.x, p.y), square ? b.getHeight() : Math.max(p.x, p.y));
        if (cut.width() != b.getWidth() || cut.height() != b.getHeight()) {
            Bitmap k = Bitmap.createBitmap(b, cut.left, cut.top, cut.width(), cut.height());
            if (k != b) { b.recycle(); b = k; }
            if (!b.isMutable()) { k = b.copy(Bitmap.Config.ARGB_8888, true); b.recycle(); b = k; }
        }
        finish(b, 90 / o.inSampleSize);
        int flags = (where & 1) != 0 ? WallpaperManager.FLAG_SYSTEM : 0;
        if ((where & 2) != 0) flags |= WallpaperManager.FLAG_LOCK;
        boolean ok = WallpaperManager.getInstance(c).setBitmap(b, null, true, flags) != 0;
        b.recycle();
        return ok;
    }

    /** One made the person's own (v-wall.js, told()): cut from the large picture itself, softened, coloured, grained, and the
        words laid on last. at: 0 keeps it among their pictures, else where it is set. Answers the size it came to, or null. */
    static int[] mine(Context c, String pic, int at, String file, org.json.JSONObject k) throws Exception {
        if (at == 0 && Build.VERSION.SDK_INT < 29) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = open(c, pic)) { BitmapFactory.decodeStream(in, null, o); }
        int w = o.outWidth, h = o.outHeight;
        double q = Math.max(0.2, Math.min(5, k.getDouble("q"))), z = Math.max(1, Math.min(2.5, k.optDouble("z", 1)));
        double cw = Math.min(w, h * q) / z, ch = cw / q;
        int x = (int) Math.round((w - cw) * unit(k, "x")), y = (int) Math.round((h - ch) * unit(k, "y"));
        Rect cut = new Rect(Math.max(0, x), Math.max(0, y), Math.min(w, x + (int) cw), Math.min(h, y + (int) ch));
        int sample = 1;
        if (at != 0) {
            Point p = screen(c);
            int need = Math.abs(q - 1) < 0.01 ? Math.max(p.x, p.y) : Math.min(p.x, p.y);
            while (Math.min(cut.width(), cut.height()) / (sample * 2) >= need) sample *= 2;
        }
        /* where a device has not the memory for the whole, half of it is still more than its screen shows */
        for (; sample <= 8; sample *= 2) {
            Bitmap b = null;
            try {
                b = made(c, pic, cut, sample, k);
                int[] size = { b.getWidth(), b.getHeight() };
                if (at == 0) return keep(c, b, file.replaceAll("[0-9]+x[0-9]+$", size[0] + "x" + size[1])) ? size : null;
                int flags = (at & 1) != 0 ? WallpaperManager.FLAG_SYSTEM : 0;
                if ((at & 2) != 0) flags |= WallpaperManager.FLAG_LOCK;
                return WallpaperManager.getInstance(c).setBitmap(b, null, true, flags) != 0 ? size : null;
            } catch (OutOfMemoryError e) {
                android.util.Log.w("Adhkar", "Wallpaper at " + sample, e);
            } finally {
                if (b != null) b.recycle();
            }
        }
        return null;
    }
    private static double unit(org.json.JSONObject k, String n) { return Math.max(0, Math.min(1, k.optDouble(n, 0.5))); }
    private static Point screen(Context c) {
        Point p = new Point();
        WindowManager wm = c.getSystemService(WindowManager.class);
        if (Build.VERSION.SDK_INT >= 30) { Rect b = wm.getMaximumWindowMetrics().getBounds(); p.set(b.width(), b.height()); }
        else wm.getDefaultDisplay().getRealSize(p);
        return p;
    }
    @SuppressWarnings("deprecation")
    private static Bitmap made(Context c, String pic, Rect cut, int sample, org.json.JSONObject k) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inSampleSize = sample;
        o.inMutable = true;
        Bitmap src;
        try (InputStream in = open(c, pic)) {
            android.graphics.BitmapRegionDecoder d = android.graphics.BitmapRegionDecoder.newInstance(in, false);
            try { src = d.decodeRegion(cut, o); } finally { d.recycle(); }
        }
        if (src == null) throw new IOException("region");
        org.json.JSONArray bare = k.optJSONArray("bare");
        if (bare != null) {
            /* the place as it is without its masjid, for another to stand in */
            if (!src.isMutable()) { Bitmap n = src.copy(Bitmap.Config.ARGB_8888, true); src.recycle(); src = n; }
            BitmapFactory.Options half = new BitmapFactory.Options();
            half.inSampleSize = sample;
            Bitmap p;
            try (InputStream in = open(c, "bare/" + bare.getString(0))) { p = BitmapFactory.decodeStream(in, null, half); }
            if (p == null) throw new IOException("bare");
            float on = src.getWidth() / (float) cut.width(), l = (bare.getInt(1) - cut.left) * on, t = (bare.getInt(2) - cut.top) * on;
            lay(src, p, l, t, l + bare.getInt(3) * on, t + bare.getInt(4) * on);
        }
        org.json.JSONArray m = k.optJSONArray("m");
        float soft = (float) Math.max(0, Math.min(1, k.optDouble("soft", 0)));
        Bitmap b = src;
        if (src.isMutable() && soft == 0) {
            if (m != null && m.length() == 9) tint(src, m);
        } else {
            Bitmap from = soft > 0 ? soften(src, soft) : src;
            if (from != src) src.recycle();
            b = Bitmap.createBitmap((int) (cut.width() / sample), (int) (cut.height() / sample), Bitmap.Config.ARGB_8888);
            android.graphics.Paint t = new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG);
            if (m != null && m.length() == 9) {
                float[] f = new float[20];
                for (int r = 0; r < 3; r++) for (int i = 0; i < 3; i++) f[r * 5 + i] = (float) m.getDouble(r * 3 + i);
                f[18] = 1;
                t.setColorFilter(new android.graphics.ColorMatrixColorFilter(f));
            }
            float in = from != src ? 0.5f : 0;
            android.graphics.Matrix a = new android.graphics.Matrix();
            a.setRectToRect(new android.graphics.RectF(in, in, from.getWidth() - in, from.getHeight() - in), new android.graphics.RectF(0, 0, b.getWidth(), b.getHeight()), android.graphics.Matrix.ScaleToFit.FILL);
            new android.graphics.Canvas(b).drawBitmap(from, a, t);
            from.recycle();
        }
        finish(b, 90 / sample);
        org.json.JSONArray over = k.optJSONArray("over");
        for (int i = 0; over != null && i < over.length(); i++) {
            org.json.JSONObject a = over.getJSONObject(i);
            byte[] raw = android.util.Base64.decode(a.getString("p"), android.util.Base64.DEFAULT);
            Bitmap w = BitmapFactory.decodeByteArray(raw, 0, raw.length);
            if (w == null) throw new IOException("over");
            float l = (float) a.getDouble("l") * b.getWidth(), top = (float) a.getDouble("t") * b.getHeight();
            lay(b, w, l, top, l + (float) a.getDouble("w") * b.getWidth(), top + (float) a.getDouble("h") * b.getHeight());
        }
        return b;
    }
    private static void lay(Bitmap on, Bitmap p, float l, float t, float r, float b) {
        new android.graphics.Canvas(on).drawBitmap(p, null, new android.graphics.RectF(l, t, r, b), new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG));
        p.recycle();
    }
    /** in its own place, a strip at a time: a second picture of this size would be more than many phones can hold */
    private static void tint(Bitmap b, org.json.JSONArray m) throws org.json.JSONException {
        float[] f = new float[9];
        for (int i = 0; i < 9; i++) f[i] = (float) m.getDouble(i);
        int w = b.getWidth(), h = b.getHeight(), strip = 256;
        int[] d = new int[w * strip];
        for (int y = 0; y < h; y += strip) {
            int n = Math.min(strip, h - y);
            b.getPixels(d, 0, w, 0, y, w, n);
            for (int i = 0; i < w * n; i++) {
                int v = d[i], r = v >> 16 & 255, g = v >> 8 & 255, c = v & 255;
                d[i] = 0xff000000 | byt(r * f[0] + g * f[1] + c * f[2]) << 16 | byt(r * f[3] + g * f[4] + c * f[5]) << 8 | byt(r * f[6] + g * f[7] + c * f[8]);
            }
            b.setPixels(d, 0, w, 0, y, w, n);
        }
    }
    private static int byt(float v) { return v <= 0 ? 0 : v >= 255 ? 255 : (int) (v + 0.5f); }
    /** made small by halves, smoothed there, and drawn up again by doubles; v-wall.js does the same */
    private static Bitmap soften(Bitmap src, float soft) {
        int to = Math.max(40, Math.round(54 / (soft * soft * 0.9f + 0.1f)));
        if (to >= Math.min(src.getWidth(), src.getHeight())) return src;
        Bitmap b = src;
        while (Math.min(b.getWidth(), b.getHeight()) / 2 > to) b = scaled(b, b.getWidth() / 2, b.getHeight() / 2, src);
        float n = to / (float) Math.min(b.getWidth(), b.getHeight());
        b = scaled(b, Math.round(b.getWidth() * n), Math.round(b.getHeight() * n), src);
        if (b == src) return src;
        int w = b.getWidth(), h = b.getHeight();
        int[] d = new int[w * h];
        b.getPixels(d, 0, w, 0, 0, w, h);
        for (int i = 0; i < 2; i++) d = box(d, w, h);
        b.recycle();
        b = Bitmap.createBitmap(d, w, h, Bitmap.Config.ARGB_8888);
        for (int i = 0; i < 3 && b.getWidth() * 4 < src.getWidth(); i++) b = scaled(b, b.getWidth() * 2, b.getHeight() * 2, src);
        return b;
    }
    private static Bitmap scaled(Bitmap b, int w, int h, Bitmap keep) {
        Bitmap k = Bitmap.createScaledBitmap(b, Math.max(1, w), Math.max(1, h), true);
        if (k != b && b != keep) b.recycle();
        return k;
    }
    private static int[] box(int[] s, int w, int h) {
        int[] o = new int[s.length];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            int r = 0, g = 0, b = 0;
            for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
                int v = s[Math.max(0, Math.min(h - 1, y + j)) * w + Math.max(0, Math.min(w - 1, x + i))];
                r += v >> 16 & 255; g += v >> 8 & 255; b += v & 255;
            }
            o[y * w + x] = 0xff000000 | r / 9 << 16 | g / 9 << 8 | b / 9;
        }
        return o;
    }

    /** the largest part of w by h in the shape sw by sh; what stands in these pictures is below their middle, so more goes from the top */
    static Rect cut(int w, int h, int sw, int sh) {
        if (sw <= 0 || sh <= 0) return new Rect(0, 0, w, h);
        long a = (long) w * sh, b = (long) h * sw;
        if (a > b) { int cw = (int) (b / sh), x = (w - cw) / 2; return new Rect(x, 0, x + cw, h); }
        int ch = (int) (a / sw), y = (int) ((h - ch) * 0.6f);
        return new Rect(0, y, w, y + ch);
    }

    /** A packed sky has steps in it no eye should see. Where a pixel and eight others about it all but agree, it takes their
        mean; then a fine grain is laid over all, as the picture had when it was made. v-wall.js does the same. r: how far apart. */
    static void finish(Bitmap b, int r) {
        final int w = b.getWidth(), h = b.getHeight(), strip = 256, near = 4;
        java.util.Random rnd = new java.util.Random(1448);
        float[] noise = new float[65536];
        for (int i = 0; i < noise.length; i++) noise[i] = (float) rnd.nextGaussian() * 1.2f;
        int[] in = new int[w * (strip + 2 * r)], out = new int[w * strip];
        int seed = 88172645;
        for (int y0 = 0; y0 < h; y0 += strip) {
            int top = Math.max(0, y0 - r), end = Math.min(h, y0 + strip), rows = Math.min(h, end + r) - top;
            b.getPixels(in, 0, w, 0, top, w, rows);
            for (int y = y0; y < end; y++) {
                int ly = y - top, my = Math.min(r, Math.min(ly, rows - 1 - ly));
                for (int x = 0; x < w; x++) {
                    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
                    int mx = Math.min(r, Math.min(x, w - 1 - x)), m = Math.min(mx, my);
                    int dx = ((seed & 1023) * (mx + 1)) >> 10, dy = (((seed >>> 10) & 1023) * (my + 1)) >> 10;
                    int ex = (((seed >>> 20) & 63) * (m + 1)) >> 6, ey = (((seed >>> 26) & 63) * (m + 1)) >> 6;
                    int p = ly * w + x, a = dy * w + dx, c = dy * w - dx, e = ex * w - ey, f = ey * w + ex, v = in[p];
                    int n1 = in[p + a], n2 = in[p - a], n3 = in[p + c], n4 = in[p - c], n5 = in[p + e], n6 = in[p - e], n7 = in[p + f], n8 = in[p - f];
                    boolean flat = like(n1, v, near) && like(n2, v, near) && like(n3, v, near) && like(n4, v, near) && like(n5, v, near) && like(n6, v, near) && like(n7, v, near) && like(n8, v, near);
                    float g = noise[(seed >>> 7) & 65535] + 0.5f;
                    int o = 0xff;
                    for (int s = 16; s >= 0; s -= 8) {
                        float k = flat ? ((n1 >> s & 255) + (n2 >> s & 255) + (n3 >> s & 255) + (n4 >> s & 255) + (n5 >> s & 255) + (n6 >> s & 255) + (n7 >> s & 255) + (n8 >> s & 255)) / 8f : (v >> s & 255);
                        int z = (int) (k + g + noise[(seed >>> (3 + s / 8)) & 65535] * 0.35f);
                        o = o << 8 | (z < 0 ? 0 : Math.min(z, 255));
                    }
                    out[(y - y0) * w + x] = o;
                }
            }
            b.setPixels(out, 0, w, 0, y0, w, end - y0);
        }
    }
    private static boolean like(int a, int b, int t) {
        return Math.abs((a >> 16 & 255) - (b >> 16 & 255)) <= t && Math.abs((a >> 8 & 255) - (b >> 8 & 255)) <= t && Math.abs((a & 255) - (b & 255)) <= t;
    }

    /** as a JPEG, which every program opens; as it is, where this device has not the memory to open so large a picture */
    static boolean save(Context c, String pic, String file) throws IOException {
        if (Build.VERSION.SDK_INT < 29) return false;
        Bitmap b = null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inMutable = true;
        try (InputStream in = open(c, pic)) { b = BitmapFactory.decodeStream(in, null, o); if (b != null) finish(b, 90); } catch (OutOfMemoryError e) { b = null; }
        try { return put(c, pic, b, file); } finally { if (b != null) b.recycle(); }
    }
    /** one that has been made, as a JPEG */
    private static boolean keep(Context c, Bitmap b, String file) throws IOException { return put(c, null, b, file); }
    private static boolean put(Context c, String pic, Bitmap b, String file) throws IOException {
        ContentResolver r = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, file + (b != null ? ".jpg" : ".webp"));
        v.put(MediaStore.MediaColumns.MIME_TYPE, b != null ? "image/jpeg" : "image/webp");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Adhkar");
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (u == null) return false;
        boolean ok = false;
        try (OutputStream out = r.openOutputStream(u)) {
            if (out == null) throw new IOException();
            if (b != null) ok = b.compress(Bitmap.CompressFormat.JPEG, 97, out);
            else try (InputStream in = open(c, pic)) {
                byte[] k = new byte[1 << 16];
                for (int n; (n = in.read(k)) > 0; ) out.write(k, 0, n);
                ok = true;
            }
        } finally {
            if (!ok) r.delete(u, null, null);
        }
        v.clear();
        v.put(MediaStore.MediaColumns.IS_PENDING, 0);
        return ok && r.update(u, v, null, null) == 1;
    }
}
