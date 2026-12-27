package com.adhkar.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;

/** What a widget cannot draw by itself: Arabic in the app's own hand, a sūrah's name in calligraphy, the 33 beads, the parts of a session and the
 *  month's moons. Words are kept as ink alone, one byte a point, and coloured where they are shown. */
final class Ink {
    private Ink() {}
    private static final android.util.LruCache<String, Bitmap> kept = new android.util.LruCache<String, Bitmap>(6 << 20) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };
    private static Typeface arabic, quran, latin, names;
    static float density(Context c) { return c.getResources().getDisplayMetrics().density; }
    private static Typeface arabic(Context c) { if (arabic == null) arabic = c.getResources().getFont(R.font.amiri_bold); return arabic; }
    /** The words of the Qurʾān are known by their own letters and pause marks, and take the face made for them, with
     *  its pause marks set beside their words. */
    private static boolean isQuran(String s) { return s.matches("(?s).*[\u0671\u06D6-\u06DE\u06E1].*"); }
    private static Typeface quran(Context c) { if (quran == null) quran = c.getResources().getFont(R.font.amiri_quran); return quran; }
    private static Typeface latin(Context c) { if (latin == null) latin = c.getResources().getFont(R.font.quicksand_bold); return latin; }

    /** Arabic set within a width (dp), no taller than a height where one is given: it is set smaller to fit, down to
     *  the least size; what still does not fit runs on, for the widget to scroll. */
    static Bitmap words(Context c, String text, float most, float least, int widthDp, int heightDp) {
        float u = density(c);
        text = text.replaceAll("\\s+(?=[\u06DD\u0660-\u0669\uFD3E])", "\u00A0") /* a verse's number stays with its verse */
                .replaceAll("\\s+(?=[\u06D6-\u06DC])", ""); /* and a pause mark beside the word it follows: drawing alone, see build_android_fonts.py */
        String key = "w" + most + "|" + least + "|" + widthDp + "|" + heightDp + "|" + u + "|" + text;
        Bitmap b = kept.get(key);
        if (b != null) return b;
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setTypeface(isQuran(text) ? quran(c) : arabic(c));
        int w = Math.max(1, Math.round(widthDp * u)), pad = Math.round(3 * u);
        StaticLayout l = null;
        for (float s = most; ; s -= 1f) {
            p.setTextSize(Math.max(s, least) * u);
            l = StaticLayout.Builder.obtain(text, 0, text.length(), p, w).setAlignment(Layout.Alignment.ALIGN_CENTER)
                    .setTextDirection(android.text.TextDirectionHeuristics.RTL).setIncludePad(false).setLineSpacing(0, .98f).build();
            if (s <= least || heightDp <= 0 || l.getHeight() + 2 * pad <= heightDp * u) break;
        }
        float wide = 0;
        for (int i = 0; i < l.getLineCount(); i++) wide = Math.max(wide, l.getLineWidth(i));
        int bw = Math.min(w, (int) Math.ceil(wide) + 2 * pad);
        b = Bitmap.createBitmap(Math.max(1, bw), l.getHeight() + 2 * pad, Bitmap.Config.ALPHA_8);
        Canvas cv = new Canvas(b);
        cv.translate((bw - w) / 2f, pad);
        l.draw(cv);
        b.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        kept.put(key, b);
        return b;
    }
    static int high(Context c, Bitmap b) { return (int) Math.ceil(b.getHeight() / density(c)); }

    /** The calligraphy of a sūrah's name, as large as its room allows. */
    static Bitmap sura(Context c, int n, int widthDp, int heightDp) {
        float u = density(c);
        int w = Math.max(1, Math.round(Math.max(24, widthDp) * u)), h = Math.max(1, Math.round(Math.max(14, heightDp) * u));
        String key = "s" + n + "|" + w + "|" + h;
        Bitmap b = kept.get(key);
        if (b != null) return b;
        if (names == null) names = c.getResources().getFont(R.font.sura_names);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(names);
        p.setTextSize(400);
        android.graphics.Path way = new android.graphics.Path();
        String glyph = String.valueOf((char) (n == 1 ? 0xE001 : 0xE100 + n));
        p.getTextPath(glyph, 0, 1, 0, 0, way);
        RectF box = new RectF();
        way.computeBounds(box, true);
        if (box.isEmpty()) return Bitmap.createBitmap(1, 1, Bitmap.Config.ALPHA_8);
        float k = Math.min((w - 2 * u) / box.width(), (h - 2 * u) / box.height());
        b = Bitmap.createBitmap(Math.max(1, (int) Math.ceil(box.width() * k + 2 * u)), Math.max(1, (int) Math.ceil(box.height() * k + 2 * u)), Bitmap.Config.ALPHA_8);
        android.graphics.Matrix m = new android.graphics.Matrix();
        m.setTranslate(-box.left, -box.top);
        m.postScale(k, k);
        m.postTranslate(u, u);
        way.transform(m);
        new Canvas(b).drawPath(way, p);
        b.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        kept.put(key, b);
        return b;
    }

    /** The day's pages: a part for each prayer, or one for the whole day; what is read is filled, and ticked when done. */
    static Bitmap shares(Context c, int share, int now, boolean five, boolean names, int widthDp, int accent, boolean light) {
        float u = density(c);
        int w = Math.max(1, Math.round(widthDp * u)), bar = Math.round(12 * u), h = bar + (names ? Math.round(17 * u) : 0), n = five ? 5 : 1;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        b.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float gap = 5 * u, one = (w - gap * (n - 1)) / n, line = 1f * u;
        int left = now;
        boolean next = true;
        for (int i = 0; i < n; i++) {
            int part = five ? share / 5 + (i < share % 5 ? 1 : 0) : share, got = Math.min(part, left);
            left -= got;
            boolean done = part > 0 && got >= part, here = !done && part > 0 && next;
            if (here) next = false;
            float x = i * (one + gap);
            if (L.ar) x = w - x - one;
            RectF r = new RectF(x + line / 2, line / 2, x + one - line / 2, bar - line / 2);
            p.setStyle(Paint.Style.FILL);
            p.setColor(light ? 0x1A402E12 : 0x1FF5F0E7);
            cv.drawRoundRect(r, bar, bar, p);
            if (got > 0) {
                cv.save();
                float f = one * got / part;
                cv.clipRect(L.ar ? new RectF(x + one - f, 0, x + one, bar) : new RectF(x, 0, x + f, bar));
                p.setColor(accent);
                cv.drawRoundRect(r, bar, bar, p);
                cv.restore();
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(line);
            p.setColor(done || here ? accent : light ? 0x33402E12 : 0x33F5F0E7);
            cv.drawRoundRect(r, bar, bar, p);
            if (done) {
                float mx = x + one / 2, my = bar / 2f, s = 3.4f * u;
                p.setStrokeWidth(1.7f * u); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND); p.setColor(light ? 0xFFFFFDF9 : 0xFF1B2238);
                android.graphics.Path t = new android.graphics.Path();
                t.moveTo(mx - s, my); t.lineTo(mx - s * .25f, my + s * .7f); t.lineTo(mx + s, my - s * .75f);
                cv.drawPath(t, p);
            }
            if (names && five) {
                p.setStyle(Paint.Style.FILL);
                p.setTypeface(L.ar ? arabic(c) : latin(c));
                p.setTextAlign(Paint.Align.CENTER);
                p.setTextSize(10.5f * u);
                String word = Store.name(PrayerCalc.PRAYERS[i]);
                p.setTextSize(Math.min(10.5f, 10.5f * (one + gap * .6f) / Math.max(1, p.measureText(word))) * u);
                p.setColor(done || here ? accent : light ? 0xFF71695C : 0x99F5F0E7);
                cv.drawText(word, x + one / 2, h - 3.5f * u, p);
            }
        }
        return b;
    }

    private static int alpha(int color, float a) { return Math.round(255 * a) << 24 | color & 0xffffff; }

    /** The ring of 33 beads the reminder counts on; a longer number fills the same beads in proportion. */
    static Bitmap beads(Context c, int sizeDp, float part, int accent, boolean whole) {
        float u = density(c);
        int px = Math.max(1, Math.round(sizeDp * u));
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        /* the light within grows as the round fills */
        if (part > 0 || whole) {
            float glow = whole ? .26f : .05f + .19f * part;
            p.setShader(new android.graphics.RadialGradient(px / 2f, px / 2f, px * .47f, new int[]{alpha(accent, glow), alpha(accent, glow * .45f), alpha(accent, 0)}, new float[]{0, .5f, 1}, android.graphics.Shader.TileMode.CLAMP));
            cv.drawCircle(px / 2f, px / 2f, px / 2f, p);
            p.setShader(null);
        }
        float m = px / 2f, big = Math.max(2.1f * u, sizeDp * .022f * u), r = m - big * 1.9f;
        float at = part * 33;
        int last = (int) Math.ceil(at - 1e-4);
        for (int i = 1; i <= 33; i++) {
            double a = i * 2 * Math.PI / 33;
            float x = m + (L.ar ? -1 : 1) * r * (float) Math.sin(a), y = m - r * (float) Math.cos(a);
            float lit = Math.max(0, Math.min(1, at - (i - 1))), size = (i % 11 == 0 ? 1.42f : 1f) * big * .82f;
            if (i == last && lit > 0 || whole) { p.setColor(alpha(accent, whole ? .1f : .2f)); cv.drawCircle(x, y, size * 1.9f, p); }
            p.setColor(alpha(accent, .22f + .78f * lit));
            cv.drawCircle(x, y, size, p);
        }
        return b;
    }

    /** The parts of a session as the app shows them over a reading: said, being said, still to come. */
    static Bitmap stories(Context c, java.util.List<Shelf.Item> items, int at, int widthDp, int accent, boolean light) {
        float u = density(c);
        int w = Math.max(1, Math.round(widthDp * u)), h = Math.max(2, Math.round(3 * u)), n = items.size();
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        if (n == 0) return b;
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float gap = 3 * u, one = (w - gap * (n - 1)) / n;
        for (int i = 0; i < n; i++) {
            Shelf.Item it = items.get(i);
            float x = i * (one + gap), said = Math.min(1f, it.n / (float) it.target);
            if (L.ar) x = w - x - one;
            p.setColor(light ? i == at ? 0x66402E12 : 0x26402E12 : i == at ? 0x66F5F0E7 : 0x2EF5F0E7);
            cv.drawRoundRect(new RectF(x, 0, x + one, h), h, h, p);
            if (said > 0) {
                p.setColor(accent);
                float k = Math.max(h, one * said);
                cv.drawRoundRect(L.ar ? new RectF(x + one - k, 0, x + one, h) : new RectF(x, 0, x + k, h), h, h, p);
            }
        }
        return b;
    }

    /** Under each day its own moon, and round it what the day holds: today, a day chosen, a fast kept or planned. */
    static Bitmap month(Context c, Shelf.Date[] grid, int rows, int widthDp, int heightDp, String today, String chosen, int accent, boolean light, double lat, double lng, java.util.TimeZone tz) {
        float u = Math.min(density(c), (float) Math.sqrt(600000.0 / Math.max(1, widthDp * heightDp)));
        int w = Math.max(1, Math.round(widthDp * u)), h = Math.max(1, Math.round(heightDp * u));
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float cw = w / 7f, ch = h / (float) rows;
        float[] set = cell(heightDp / (float) rows);
        for (int i = 0; i < grid.length; i++) {
            Shelf.Date d = grid[i];
            if (d == null) continue;
            int col = i % 7;
            float x = (L.ar ? 6 - col : col) * cw, y = i / 7 * ch, half = Math.min(cw, 56 * u) / 2f, mx = x + cw / 2, inset = 2f * u;
            RectF cell = new RectF(mx - half + inset, y + inset, mx + half - inset, y + ch - inset);
            float r = Math.min(12 * u, cell.height() / 2);
            int hue = hue(d.hue, light);
            if (d.key.equals(chosen)) { p.setColor(light ? 0x26402E12 : 0x2BF5F0E7); cv.drawRoundRect(cell, r, r, p); }
            else if (hue != 0) { p.setColor(alpha(hue, light ? .12f : .15f)); cv.drawRoundRect(cell, r, r, p); }
            if (d.key.equals(today)) {
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.5f * u); p.setColor(accent);
                cv.drawRoundRect(cell, r, r, p);
                p.setStyle(Paint.Style.FILL);
            }
            float mark = set[3] * u, size = mark * .76f, my = y + set[2] * u;
            boolean kept = !d.fast.isEmpty();
            if (!kept) moon(cv, p, mx, my, size, noon(d.key, tz), lat, lng, light);
            boolean fast = !d.fast.isEmpty(), plan = !d.plan.isEmpty() && d.key.compareTo(today) >= 0;
            if (fast || plan) {
                p.setColor(accent);
                if (!fast) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.2f * u); }
                cv.drawCircle(mx, my, fast ? mark : mark - .6f * u, p);
                p.setStyle(Paint.Style.FILL);
                if (fast) {
                    p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.7f * u); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND); p.setColor(light ? 0xFFFFFDF9 : 0xFF1B2238);
                    android.graphics.Path t = new android.graphics.Path();
                    t.moveTo(mx - size * .62f, my + size * .05f); t.lineTo(mx - size * .12f, my + size * .5f); t.lineTo(mx + size * .68f, my - size * .5f);
                    cv.drawPath(t, p);
                    p.setStyle(Paint.Style.FILL);
                }
            }
        }
        return b;
    }
    /** How a day sits in its cell, in dp: the size of its number, the space over it, the middle of its moon, and the
     *  reach of the mark round that moon. The two are centred as one, clear of the edge on every side. */
    static float[] cell(float high) {
        float text = high < 34 ? 12 : high < 48 ? 13 : high < 62 ? 14.5f : 16, tall = text * .72f, gap = Math.max(3f, high * .09f);
        float mark = Math.max(3.8f, Math.min(9f, (high - 13 - tall - gap) / 2)), top = (high - tall - gap - 2 * mark) / 2;
        return new float[]{text, Math.max(0, top - text * .21f), top + tall + gap + mark, mark};
    }
    private static long noon(String key, java.util.TimeZone tz) {
        java.util.Calendar g = java.util.Calendar.getInstance(tz);
        g.clear();
        g.set(Integer.parseInt(key.substring(0, 4)), Integer.parseInt(key.substring(5, 7)) - 1, Integer.parseInt(key.substring(8, 10)), 20, 0);
        return g.getTimeInMillis();
    }
    private static void moon(Canvas cv, Paint p, float x, float y, float r, long at, double lat, double lng, boolean light) {
        MoonCalc m = new MoonCalc(at, lat, lng);
        p.setColor(light ? 0x2E3A3F66 : 0x38DDE6FF);
        cv.drawCircle(x, y, r, p);
        if (m.lit < .012) return;
        cv.save();
        cv.translate(x, y);
        cv.rotate((float) m.shade);
        android.graphics.Path lit = new android.graphics.Path();
        lit.arcTo(new RectF(-r, -r, r, r), -90, 180, true);
        for (int i = 0; i <= 24; i++) {
            double a = Math.PI * i / 24;
            lit.lineTo((float) (r * (1 - 2 * m.lit) * Math.sin(a)), (float) (r * Math.cos(a)));
        }
        lit.close();
        p.setColor(light ? 0xFFB08A3E : 0xFFF1ECDD);
        cv.drawPath(lit, p);
        cv.restore();
    }
    static int hue(String h, boolean light) {
        if (light) switch (h) {
            case "goldh": return 0xFF8A6420;
            case "rose": return 0xFFA53F61;
            case "teal": return 0xFF0F747B;
            case "sand": return 0xFF83612E;
            case "jade": return 0xFF157756;
            default: return 0;
        }
        switch (h) {
            case "goldh": return 0xFFF1D59E;
            case "rose": return 0xFFF2A9BC;
            case "teal": return 0xFF7FD8D0;
            case "sand": return 0xFFE4C79A;
            case "jade": return 0xFF8FDDB8;
            default: return 0;
        }
    }
    static int color(String hex, int or) {
        try { return hex.matches("#[0-9a-fA-F]{6}") ? Color.parseColor(hex) : or; } catch (Exception e) { return or; }
    }
}
