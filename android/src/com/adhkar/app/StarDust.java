package com.adhkar.app;

/** The dust in the island's glass. Each grain has a place of its own, drifts about it, and is held there by a soft spring:
 *  a movement of the hand carries it along, a flick or a fingertip throws it, the edge of the glass turns it back, and it
 *  settles home. Lengths are dp and time is seconds, so it moves alike on every screen and at every frame rate; the same
 *  numbers as fx.js. No Android classes here, so it can be tested on the computer. */
final class StarDust {
    static final int N = 260;
    /* a grain: its place (0 to 1), its phase, its depth, its own lot; then where it is and how fast it goes */
    final float[] u = new float[N], v = new float[N], turn = new float[N], depth = new float[N], lot = new float[N];
    final float[] x = new float[N], y = new float[N];
    private final float[] ox = new float[N], oy = new float[N], vx = new float[N], vy = new float[N];
    /** how much is astir, 0 at rest: the drawing goes faster and the grains shine a little more while it lasts */
    float stir;
    float phase;
    private float ax, ay;

    StarDust() {
        java.util.Random r = new java.util.Random(431);
        for (int i = 0; i < N; i++) {
            u[i] = r.nextFloat();
            float t = r.nextFloat();
            v[i] = r.nextFloat() < .24f ? t * t * .46f : 1 - t * t * .88f;
            turn[i] = r.nextFloat() * 6.283f;
            depth[i] = r.nextFloat();
            lot[i] = r.nextFloat();
        }
    }

    /** the hand moved: the dust is left a little behind */
    void sway(float mx, float my) {
        ax = soft(mx) * -560;
        ay = soft(my) * -360;
        stir = Math.min(1, stir + Math.min(.12f, (Math.abs(mx) + Math.abs(my)) * .02f));
    }
    private static float soft(float a) { return a / (1 + Math.abs(a) / 12); }

    /** a flick: all of it, each grain its own way but on the whole against the hand */
    void flick(float mx, float my, float firm) {
        float size = Math.max(.01f, (float) Math.hypot(mx, my)), dx = -mx / size, dy = -my / size;
        for (int i = 0; i < N; i++) {
            float go = (150 + 470 * depth[i]) * firm, a = lot[i] * 6.283f + turn[i];
            vx[i] += go * (.55f * dx + .8f * (float) Math.cos(a));
            vy[i] += go * .5f * (.55f * dy + .8f * (float) Math.sin(a));
        }
        stir = 1;
    }

    /** a fingertip: what lies near it is pushed away, less the further it is */
    void press(float px, float py) {
        for (int i = 0; i < N; i++) {
            float dx = x[i] - px, dy = y[i] - py, far = dx * dx + dy * dy, a = (float) Math.atan2(dy, dx) + (lot[i] - .5f) * 1.1f;
            float go = (140 + 430 * depth[i]) * (.12f + .88f / (1 + far / 3600));
            vx[i] += go * (float) Math.cos(a);
            vy[i] += go * .6f * (float) Math.sin(a);
        }
        stir = 1;
    }

    void step(float dt, float w, float h, boolean drift) {
        if (drift) phase += dt * .9f;
        boolean astir = stir > 0;
        /* short steps, so a late frame never throws a grain further than an early one */
        int parts = astir ? Math.max(1, (int) Math.ceil(dt / .017f)) : 0;
        float s = parts == 0 ? 0 : dt / parts, fast = 0;
        for (int i = 0; i < N; i++) {
            float d = depth[i], a = turn[i] + phase * (.45f + d);
            float hx = u[i] * w + (float) Math.sin(a) * 8, hy = v[i] * h + (float) Math.cos(a * 1.4f) * 3;
            if (astir) {
                float k = 30 + 22 * lot[i], c = 5.2f + 1.6f * (1 - d), light = .35f + d;
                for (int p = 0; p < parts; p++) {
                    vx[i] += (ax * light - k * ox[i] - c * vx[i]) * s;
                    vy[i] += (ay * light - k * oy[i] - c * vy[i]) * s;
                    ox[i] += vx[i] * s;
                    oy[i] += vy[i] * s;
                }
                /* the glass turns it back (one that lives just past the edge has its own place for a wall) */
                float l = Math.min(0, hx), r = Math.max(w, hx), t = Math.min(0, hy), b = Math.max(h, hy);
                if (hx + ox[i] < l) { ox[i] = l - hx; vx[i] = Math.abs(vx[i]) * .5f; }
                else if (hx + ox[i] > r) { ox[i] = r - hx; vx[i] = -Math.abs(vx[i]) * .5f; }
                if (hy + oy[i] < t) { oy[i] = t - hy; vy[i] = Math.abs(vy[i]) * .5f; }
                else if (hy + oy[i] > b) { oy[i] = b - hy; vy[i] = -Math.abs(vy[i]) * .5f; }
                fast = Math.max(fast, Math.abs(vx[i]) + Math.abs(vy[i]) + 4 * (Math.abs(ox[i]) + Math.abs(oy[i])));
            }
            x[i] = hx + ox[i];
            y[i] = hy + oy[i];
        }
        if (!astir) return;
        /* a movement of the hand lasts as long as the hand moves */
        float fade = (float) Math.exp(-14 * dt);
        ax *= fade;
        ay *= fade;
        stir = fast < 5 ? 0 : Math.max(.02f, stir * (float) Math.exp(-1.9f * dt));
        if (stir == 0) for (int i = 0; i < N; i++) ox[i] = oy[i] = vx[i] = vy[i] = 0;
    }
    /** a grain's own shine, breathing slowly */
    float shine(int i) { return .8f + .2f * (float) Math.sin(phase * (.8f + lot[i]) + turn[i] * 3); }
}
