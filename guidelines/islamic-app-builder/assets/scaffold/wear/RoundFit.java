package com.adhkar.app.wear;

/** Geometry of the round list, free of Android classes so it can be unit tested. */
public final class RoundFit {
    private RoundFit() { }

    /** Sizes in dp. */
    public static final int ROW_W = 150, ROW_H = 52, HEAD_W = 118, HEAD_H = 34, GAP = 4, EDGE = 4;

    /** Largest scale (up to 1) that keeps a w × h row inside a circle of radius r, anchored at its inner edge. */
    public static float scaleInCircle(float w, float h, float inner, float r) {
        double a = w * w / 4.0 + h * h, b = 2.0 * inner * h, c = inner * inner - r * r;
        if (inner >= r) return 0f;
        double d = b * b - 4 * a * c;
        return d <= 0 ? 0f : (float) Math.max(0, Math.min(1, (-b + Math.sqrt(d)) / (2 * a)));
    }
}
