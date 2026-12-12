package com.adhkar.app;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

/** Local, visual feedback only. No samples leave the listener or reach the counter. */
final class IslandShake implements SensorEventListener {
    private final SensorManager sensors;
    private final Runnable scatter;
    private long next;
    private boolean active;

    IslandShake(Context context, Runnable scatter) {
        sensors = context.getSystemService(SensorManager.class);
        this.scatter = scatter;
    }

    void listen(boolean on) {
        if (sensors == null || active == on) return;
        if (on) {
            Sensor sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            active = sensor != null && sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
        } else {
            active = false;
            sensors.unregisterListener(this);
        }
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (!active || e.timestamp < next) return;
        float x = e.values[0], y = e.values[1], z = e.values[2];
        if (x*x + y*y + z*z < 320f) return;
        next = e.timestamp + 700_000_000L;
        scatter.run();
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
