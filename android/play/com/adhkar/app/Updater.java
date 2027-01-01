package com.adhkar.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Google Play edition: Play says whether this phone can have a newer version, and Play installs it on its own page,
 * once the person presses Update. The app itself downloads and installs nothing.
 */
final class Updater {
    interface Sink { void send(String js); }

    private static final int ASK = 7141;
    private final Activity act;
    private final Sink sink;
    private AppUpdateManager play;

    Updater(Activity a, Sink sink) {
        act = a;
        this.sink = sink;
        try { play = AppUpdateManagerFactory.create(a.getApplicationContext()); } catch (Throwable t) { play = null; }
    }

    String can() { return play == null ? "store" : "play"; }

    /** An update that was under way when the app was left is taken up again. */
    void onResume() {
        if (play == null) return;
        try {
            play.getAppUpdateInfo().addOnSuccessListener(i -> {
                if (i.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) start(i);
            });
        } catch (Throwable ignored) { }
    }

    void check() {
        if (play == null) { say("{\"state\":\"error\",\"step\":\"check\"}"); return; }
        try {
            play.getAppUpdateInfo()
                .addOnSuccessListener(i -> say(there(i)
                    ? "{\"state\":\"found\",\"code\":\"" + i.availableVersionCode() + "\"}" : "{\"state\":\"none\"}"))
                .addOnFailureListener(e -> say("{\"state\":\"error\",\"step\":\"check\"}"));
        } catch (Throwable t) { say("{\"state\":\"error\",\"step\":\"check\"}"); }
    }

    /** Play's answer serves one press only, so it is asked afresh. */
    void get() {
        if (play == null) { page(); return; }
        try {
            play.getAppUpdateInfo().addOnSuccessListener(i -> {
                if (there(i) && i.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) start(i); else page();
            }).addOnFailureListener(e -> page());
        } catch (Throwable t) { page(); }
    }

    private static boolean there(AppUpdateInfo i) {
        int a = i.updateAvailability();
        return a == UpdateAvailability.UPDATE_AVAILABLE || a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
    }

    private void start(AppUpdateInfo i) {
        if (act.isFinishing() || act.isDestroyed()) return;
        try { play.startUpdateFlowForResult(i, act, AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE), ASK); }
        catch (Throwable t) { page(); }
    }

    /** The app's own page in Play, where its Update button is. */
    private void page() {
        act.runOnUiThread(() -> {
            try {
                act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + act.getPackageName()))
                    .setPackage("com.android.vending"));
            } catch (Throwable t) { say("{\"state\":\"error\",\"step\":\"get\"}"); }
        });
    }

    private void say(String json) {
        sink.send("__native.onUpdate&&__native.onUpdate(" + org.json.JSONObject.quote(json) + ")");
    }
}
