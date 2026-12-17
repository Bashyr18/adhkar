package com.adhkar.app;

import android.content.Context;
import android.webkit.WebView;

/** The app's page. A hidden page is slowed at once and stopped after five minutes; during a hands-free session it leads
    the recitation, so until the session ends it is not told that the screen went off. */
final class PageView extends WebView {
    private boolean kept;
    private int real = VISIBLE;

    PageView(Context c) { super(c); }

    void keep(boolean on) {
        if (kept == on) return;
        kept = on;
        super.onWindowVisibilityChanged(on ? VISIBLE : real);
    }

    @Override protected void onWindowVisibilityChanged(int v) {
        real = v;
        super.onWindowVisibilityChanged(kept ? VISIBLE : v);
    }
}
