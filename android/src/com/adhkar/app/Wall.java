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
        Point p = new Point();
        WindowManager wm = c.getSystemService(WindowManager.class);
        if (Build.VERSION.SDK_INT >= 30) { Rect b = wm.getMaximumWindowMetrics().getBounds(); p.set(b.width(), b.height()); }
        else wm.getDefaultDisplay().getRealSize(p);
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
            if (b != null) b.recycle();
            if (!ok) r.delete(u, null, null);
        }
        v.clear();
        v.put(MediaStore.MediaColumns.IS_PENDING, 0);
        return ok && r.update(u, v, null, null) == 1;
    }
}
