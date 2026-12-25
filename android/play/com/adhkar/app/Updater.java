package com.adhkar.app;

import android.app.Activity;

/**
 * Google Play edition: Play updates its own installs, so this one asks nothing, downloads nothing and installs nothing.
 * It only tells the page which edition it is in.
 */
final class Updater {
    interface Sink { void send(String js); }

    Updater(Activity a, Sink sink) { }

    String can() { return "store"; }

    void onResume() { }

    void check() { }

    void get() { }
}
