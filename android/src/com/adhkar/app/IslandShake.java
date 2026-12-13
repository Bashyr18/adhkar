package com.adhkar.app;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

/** Local, visual feedback only. No samples leave the listener or reach the counter.
 *  Prefers hardware gravity-cancelled linear acceleration and falls back to a high-pass
 *  gravity filter on the raw accelerometer so shakes feel identical in any orientation. */
final class IslandShake implements SensorEventListener {
    private static final float LINEAR_THRESHOLD_SQ = 144f; // ~12 m/s^2 linear impulse (~1.22g)
    private final SensorManager sensors;
    private final Runnable scatter;
    private long next;
    private boolean active;
    private boolean rawAccel;
    private boolean hasGravity;
    private int warmup;
    private float gx, gy, gz;

    IslandShake(Context context, Runnable scatter) {
        sensors = context.getSystemService(SensorManager.class);
        this.scatter = scatter;
    }

    void listen(boolean on) {
        if (sensors == null || active == on) return;
        if (on) {
            Sensor sensor = sensors.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION);
            rawAccel = sensor == null;
            if (rawAccel) sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            hasGravity = false;
            warmup = 0;
            active = sensor != null && sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
        } else {
            active = false;
            hasGravity = false;
            warmup = 0;
            sensors.unregisterListener(this);
        }
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (!active) return;
        float x = e.values[0], y = e.values[1], z = e.values[2];
        float lx, ly, lz;
        if (rawAccel) {
            if (!hasGravity) {
                gx = x; gy = y; gz = z;
                hasGravity = true;
                warmup = 2;
                return;
            }
            gx = 0.8f * gx + 0.2f * x;
            gy = 0.8f * gy + 0.2f * y;
            gz = 0.8f * gz + 0.2f * z;
            if (warmup > 0) { warmup--; return; }
            lx = x - gx; ly = y - gy; lz = z - gz;
        } else {
            lx = x; ly = y; lz = z;
        }
        if (e.timestamp < next) return;
        if (lx * lx + ly * ly + lz * lz < LINEAR_THRESHOLD_SQ) return;
        next = e.timestamp + 700_000_000L;
        scatter.run();
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
