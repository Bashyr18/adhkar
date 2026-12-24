package com.adhkar.app;

import android.app.Activity;
import android.graphics.Rect;
import android.os.Build;

import java.lang.reflect.Method;
import java.util.List;
import java.util.function.Consumer;

/* Where a folding phone bends, and whether it stands half open. The phone's maker answers through its own window library
   (androidx.window.extensions, declared as optional in the manifest), which is asked here by name, so nothing is added
   to the app and a phone that does not fold is never troubled. */
final class Fold {
    private Fold() {}

    /* what is told: the bend's place in the window, in pixels, and whether it is held half open; null when there is none */
    static final class Seam {
        final Rect at; final boolean half, gap;
        Seam(Rect at, boolean half, boolean gap) { this.at = at; this.half = half; this.gap = gap; }
    }

    static void watch(Activity a, Consumer<Seam> tell) {
        if (Build.VERSION.SDK_INT < 30) return;
        try {
            Object ext = Class.forName("androidx.window.extensions.WindowExtensionsProvider").getMethod("getWindowExtensions").invoke(null);
            Object layout = Class.forName("androidx.window.extensions.WindowExtensions").getMethod("getWindowLayoutComponent").invoke(ext);
            if (layout == null) return;
            Method add = Class.forName("androidx.window.extensions.layout.WindowLayoutComponent")
                    .getMethod("addWindowLayoutInfoListener", Activity.class, Consumer.class);
            Consumer<Object> hear = info -> {
                Seam s = null;
                try { s = read(info); } catch (Throwable t) { /* told as no bend */ }
                final Seam seam = s;
                a.runOnUiThread(() -> tell.accept(seam));
            };
            add.invoke(layout, a, hear);
        } catch (Throwable t) { /* no such library: a phone that does not fold */ }
    }

    private static Seam read(Object info) throws Exception {
        List<?> all = (List<?>) Class.forName("androidx.window.extensions.layout.WindowLayoutInfo").getMethod("getDisplayFeatures").invoke(info);
        Class<?> folding = Class.forName("androidx.window.extensions.layout.FoldingFeature");
        for (Object f : all) {
            if (!folding.isInstance(f)) continue;
            Rect r = (Rect) folding.getMethod("getBounds").invoke(f);
            int type = (Integer) folding.getMethod("getType").invoke(f), state = (Integer) folding.getMethod("getState").invoke(f);
            /* type 2 is a hinge between two screens, state 2 is half open */
            if (r != null) return new Seam(new Rect(r), state == 2, type == 2 && Math.min(r.width(), r.height()) > 0);
        }
        return null;
    }
}
