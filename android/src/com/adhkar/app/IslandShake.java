package com.adhkar.app;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.Surface;

/** Local, visual feedback only. No samples leave the listener or reach the counter.
 *  Every movement of the hand is passed on, turned the way the screen is held, so the dust sways with it; a flick of the
 *  wrist is told apart and stirs all of it. Gravity is taken out by the phone, or here where it has no such sensor. */
final class IslandShake implements SensorEventListener {
    /** m/s². x to the right of the screen, y down it. `flick`: 0 while it only sways, else how firmly (0 to 1). */
    interface Hand { void moved(float x, float y, float flick); }

    /* below REST the hand is only holding the phone; from FLICK it means it: a third of what used to be asked */
    static final float REST = .35f, FLICK = 3.6f, FIRM = 16f;
    private final SensorManager sensors;
    private final android.view.Display display;
    private final Hand hand;
    private long next;
    private boolean active, rawAccel, hasGravity;
    private int warmup;
    private float gx, gy, gz;

    IslandShake(Context context, android.view.Display display, Hand hand) {
        sensors = context.getSystemService(SensorManager.class);
        this.display = display;
        this.hand = hand;
    }

    void listen(boolean on) {
        if (sensors == null || active == on) return;
        hasGravity = false;
        warmup = 0;
        if (on) {
            Sensor sensor = sensors.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION);
            rawAccel = sensor == null;
            if (rawAccel) sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            active = sensor != null && sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_GAME);
        } else {
            active = false;
            sensors.unregisterListener(this);
        }
    }

    /** how firm a movement of this size is, 0 when it is not a flick */
    static float flick(float size) {
        return size < FLICK ? 0 : .3f + .7f * Math.min(1, (size - FLICK) / (FIRM - FLICK));
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (!active) return;
        float x = e.values[0], y = e.values[1], z = e.values[2];
        if (rawAccel) {
            if (!hasGravity) {
                gx = x; gy = y; gz = z;
                hasGravity = true;
                warmup = 6;
                return;
            }
            gx = .92f * gx + .08f * x;
            gy = .92f * gy + .08f * y;
            gz = .92f * gz + .08f * z;
            if (warmup > 0) { warmup--; return; }
            x -= gx; y -= gy; z -= gz;
        }
        float size = (float) Math.sqrt(x * x + y * y + z * z);
        if (size < REST) return;
        float firm = 0;
        if (size >= FLICK && e.timestamp >= next) {
            next = e.timestamp + 420_000_000L;
            firm = flick(size);
        }
        /* the sensor's axes are the phone's; the dust's are the screen's, however it is turned */
        float sx, sy;
        switch (display == null ? Surface.ROTATION_0 : display.getRotation()) {
            case Surface.ROTATION_90: sx = -y; sy = -x; break;
            case Surface.ROTATION_180: sx = -x; sy = y; break;
            case Surface.ROTATION_270: sx = y; sy = x; break;
            default: sx = x; sy = -y;
        }
        hand.moved(sx, sy, firm);
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
