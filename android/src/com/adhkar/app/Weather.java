package com.adhkar.app;

import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * What the weather is over the area now, and the dust in its air, for the sky on Today. Asked only while the person has
 * it switched on, from Open-Meteo's two hosts, with the place cut to one decimal (about 11 km) and nothing else. No answer is not an error: the sky then shows
 * the hour alone.
 */
final class Weather {
    interface Got { void json(String s); }
    private static final AtomicBoolean BUSY = new AtomicBoolean();
    private static final int MAX = 16384;
    private Weather() { }

    static String url(double lat, double lng) {
        return String.format(Locale.US, "https://api.open-meteo.com/v1/forecast?latitude=%.1f&longitude=%.1f"
            + "&current=weather_code,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,temperature_2m,snow_depth&hourly=precipitation,snowfall,temperature_2m&past_hours=6&forecast_hours=1&timeformat=unixtime", lat, lng);
    }

    static String airUrl(double lat, double lng) {
        return String.format(Locale.US, "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=%.1f&longitude=%.1f&current=dust&timeformat=unixtime", lat, lng);
    }

    /** One answer of the two: the dust goes in under "air", and is left out when it is not known. */
    static String join(String sky, String air) {
        if (air == null || !sky.startsWith("{") || !air.startsWith("{") || !air.endsWith("}")) return sky;
        return "{\"air\":" + air + "," + sky.substring(1);
    }

    private static String fetch(String url) {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(url).openConnection();
            h.setInstanceFollowRedirects(false);
            h.setConnectTimeout(10000); h.setReadTimeout(10000);
            h.setRequestProperty("User-Agent", "Adhkar-Android");
            if (h.getResponseCode() != 200) return null;
            StringBuilder b = new StringBuilder();
            try (InputStreamReader r = new InputStreamReader(h.getInputStream(), "UTF-8")) {
                char[] buf = new char[2048];
                int n;
                while ((n = r.read(buf)) > 0) {
                    if (b.length() + n > MAX) return null;
                    b.append(buf, 0, n);
                }
            }
            return b.toString().trim();
        } catch (Exception ignored) {
            return null;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    static void ask(double lat, double lng, Got got) {
        if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || !BUSY.compareAndSet(false, true)) return;
        new Thread(() -> {
            try {
                String sky = fetch(url(lat, lng));
                if (sky != null) got.json(join(sky, fetch(airUrl(lat, lng))));
            } catch (Exception ignored) {
            } finally {
                BUSY.set(false);
            }
        }, "weather").start();
    }
}
