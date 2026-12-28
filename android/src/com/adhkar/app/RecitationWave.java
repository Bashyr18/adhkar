package com.adhkar.app;

import android.media.MediaExtractor;
import android.media.MediaFormat;
import java.io.File;
import java.nio.ByteBuffer;
import java.util.Arrays;

/** Adaptive audio envelope extracted directly from MPEG Layer III frame side-info.
 *  No microphone, no PCM decode, no network calls, and no background clock.
 *  Only queried while the external floating pill is visible and reciting. */
final class RecitationWave {
    private static final int STEP = 40, COUNT = 300;
    private File source;
    private int start;
    private volatile float[] levels;
    private volatile int generation;
    private volatile boolean busy;

    void clear() {
        generation++;
        source = null;
        levels = null;
    }

    void read(File file, int ms, float[] bars) {
        Arrays.fill(bars, 0f);
        if (file == null) return;
        if (!file.equals(source) || ms < start || ms >= start + STEP * COUNT) {
            if (busy) return;
            clear();
            source = file;
            start = Math.max(0, ms - bars.length * STEP);
            final int offset = start, token = generation;
            busy = true;
            new Thread(() -> {
                try {
                    android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
                    scan(file, offset, token);
                } catch (Exception ignored) {
                    // Unsupported encodings keep a calm baseline; playback stays independent.
                } finally {
                    busy = false;
                }
            }, "RecitationWave").start();
            return;
        }
        float[] data = levels;
        if (data == null) return;
        float head = (ms - start) / (float) STEP;
        int n = bars.length;
        // Center the current playback instant slightly toward the leading edge of the wave.
        float span = (n - 1) * 0.65f;
        for (int i = 0; i < n; i++) {
            float pos = head - span + i;
            int idx = (int) Math.floor(pos);
            float frac = pos - idx;
            float a = (idx >= 0 && idx < data.length) ? data[idx] : 0f;
            float b = (idx + 1 >= 0 && idx + 1 < data.length) ? data[idx + 1] : a;
            bars[i] = a + (b - a) * frac;
        }
    }

    private void scan(File file, int offset, int token) throws Exception {
        MediaExtractor ex = new MediaExtractor();
        try {
            ex.setDataSource(file.getPath());
            if (ex.getTrackCount() == 0) return;
            String mime = ex.getTrackFormat(0).getString(MediaFormat.KEY_MIME);
            if (!"audio/mpeg".equals(mime)) return;
            ex.selectTrack(0);
            if (offset > 0) ex.seekTo(offset * 1000L, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            float[] raw = new float[COUNT];
            ByteBuffer frame = ByteBuffer.allocate(4096);
            for (int n = 0; n < 1200 && token == generation; n++) {
                long time = ex.getSampleTime();
                if (time < 0) break;
                int at = ((int) (time / 1000) - offset) / STEP;
                if (at >= COUNT) break;
                if (at >= 0) {
                    int size = ex.readSampleData(frame, 0);
                    if (size >= 16) {
                        float g = rawGain(frame, size);
                        if (g > raw[at]) raw[at] = g;
                    }
                }
                if (!ex.advance()) break;
            }
            if (token != generation) return;
            // Adaptive normalization so both soft and loud reciters breathe naturally while silence stays flat.
            float[] active = new float[COUNT];
            int count = 0;
            for (float v : raw) if (v > 0f) active[count++] = v;
            float floor = 132f, peak = 196f;
            if (count >= 8) {
                Arrays.sort(active, 0, count);
                floor = Math.max(108f, Math.min(164f, active[(int) (count * 0.14f)]));
                peak = Math.max(floor + 30f, active[Math.min(count - 1, (int) (count * 0.96f))]);
            }
            float span = Math.max(28f, peak - floor);
            float[] norm = new float[COUNT];
            for (int i = 0; i < COUNT; i++) {
                if (raw[i] <= 0f) continue;
                float u = Math.min(1f, Math.max(0f, (raw[i] - floor) / span));
                norm[i] = (float) Math.pow(u, 0.82);
            }
            // Light 3-tap smoothing turns frame jitter into smooth vocal curves.
            float[] smooth = new float[COUNT];
            for (int i = 0; i < COUNT; i++) {
                float p = i > 0 ? norm[i - 1] : norm[i];
                float nx = i + 1 < COUNT ? norm[i + 1] : norm[i];
                smooth[i] = norm[i] > 0f ? (0.18f * p + 0.64f * norm[i] + 0.18f * nx) : 0f;
            }
            if (token == generation) levels = smooth;
        } finally {
            ex.release();
        }
    }

    // MPEG Layer III side-info: read part2_3_length and global_gain from granule 0 (and granule 1 on MPEG-1).
    static float rawGain(ByteBuffer frame, int size) {
        int h = frame.get(1) & 255;
        if ((frame.get(0) & 255) != 255 || (h & 230) != 226) return 0f;
        boolean v1 = (h & 24) == 24, mono = (frame.get(3) & 192) == 192;
        int bit = ((h & 1) == 0 ? 48 : 32) + (v1 ? (mono ? 18 : 20) : (mono ? 9 : 10));
        int maxGain = granuleGain(frame, size, bit);
        if (v1) {
            int g1 = granuleGain(frame, size, bit + (mono ? 59 : 118));
            if (g1 > maxGain) maxGain = g1;
        }
        return maxGain;
    }

    private static int granuleGain(ByteBuffer frame, int size, int bit) {
        if ((bit + 29 + 7) / 8 > size) return 0;
        if (bits(frame, bit, 12) == 0) return 0;
        return bits(frame, bit + 21, 8);
    }

    private static int bits(ByteBuffer b, int pos, int count) {
        int value = 0;
        for (int i = pos; i < pos + count; i++)
            value = (value << 1) | ((b.get(i / 8) >>> (7 - (i & 7))) & 1);
        return value;
    }
}
