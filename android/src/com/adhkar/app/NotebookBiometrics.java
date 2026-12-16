package com.adhkar.app;

import android.annotation.TargetApi;
import android.app.Activity;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.CancellationSignal;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.function.BiConsumer;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.spec.GCMParameterSpec;

/** API 30+ only. Each encryption and decryption needs a new Class 3 biometric.
 * The file contains only the nonce and authenticated ciphertext of the derived notebook key. */
@TargetApi(30)
final class NotebookBiometrics {
    private static final int STRONG = BiometricManager.Authenticators.BIOMETRIC_STRONG;
    private static final String STORE = "AndroidKeyStore", ALIAS = "adhkar.private.v1";
    private static final Executor IO = Executors.newSingleThreadExecutor();
    private final Activity activity;
    private final BiConsumer<String, String> reply;
    private final File file;
    private CancellationSignal active;

    NotebookBiometrics(Activity activity, BiConsumer<String, String> reply) {
        this.activity = activity;
        this.reply = reply;
        file = new File(activity.getNoBackupFilesDir(), "notebook-key-v1");
    }

    static boolean available(Activity activity) {
        try {
            return activity.getSystemService(BiometricManager.class).canAuthenticate(STRONG)
                    == BiometricManager.BIOMETRIC_SUCCESS;
        } catch (RuntimeException unavailable) { return false; }
    }

    void cancel() {
        CancellationSignal previous = active;
        active = null;
        if (previous != null) previous.cancel();
    }

    private static KeyStore store() throws Exception {
        KeyStore ks = KeyStore.getInstance(STORE);
        ks.load(null);
        return ks;
    }

    void clear(String id) {
        cancel();
        IO.execute(() -> {
            boolean removed = !file.exists() || file.delete();
            try { store().deleteEntry(ALIAS); } catch (Exception e) { removed = false; }
            String status = removed ? "ok" : "";
            if (id != null && id.matches("[a-f0-9]{16}"))
                activity.runOnUiThread(() -> reply.accept(id, status));
        });
    }

    void request(String action, String id, String salt, String key, boolean ar) {
        boolean enable = "enable".equals(action);
        if (id == null || !id.matches("[a-f0-9]{16}")) return;
        if (!available(activity) || active != null || salt == null || salt.length() != 24 ||
                key == null || (enable ? key.length() != 44 : !"unlock".equals(action) || !key.isEmpty())) {
            reply.accept(id, "");
            return;
        }
        CancellationSignal signal = new CancellationSignal();
        active = signal;
        IO.execute(() -> {
            try {
                if (signal.isCanceled()) return;
                byte[] aad = Base64.decode(salt, Base64.NO_WRAP);
                if (aad.length != 16) throw new IllegalArgumentException();
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                byte[] input;
                if (enable) {
                    KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
                    gen.init(new KeyGenParameterSpec.Builder(ALIAS,
                            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                            .setUserAuthenticationRequired(true)
                            .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
                            .setInvalidatedByBiometricEnrollment(true).build());
                    cipher.init(Cipher.ENCRYPT_MODE, gen.generateKey());
                    input = Base64.decode(key, Base64.NO_WRAP);
                    if (input.length != 32) throw new IllegalArgumentException();
                } else {
                    byte[] iv = new byte[12];
                    input = new byte[48];
                    try (DataInputStream in = new DataInputStream(new FileInputStream(file))) {
                        in.readFully(iv);
                        in.readFully(input);
                        if (in.read() != -1) throw new IllegalArgumentException();
                    }
                    cipher.init(Cipher.DECRYPT_MODE, store().getKey(ALIAS, null), new GCMParameterSpec(128, iv));
                }
                activity.runOnUiThread(() -> prompt(signal, id, enable, ar, input, aad, cipher));
            } catch (Exception failed) {
                activity.runOnUiThread(() -> finish(signal, id, ""));
            }
        });
    }

    private void finish(CancellationSignal signal, String id, String value) {
        if (active != signal) return;
        active = null;
        reply.accept(id, value);
    }

    private void prompt(CancellationSignal signal, String id, boolean enable, boolean ar,
                        byte[] input, byte[] aad, Cipher cipher) {
        if (active != signal) { Arrays.fill(input, (byte) 0); return; }
        Runnable fail = () -> { Arrays.fill(input, (byte) 0); finish(signal, id, ""); };
        try {
            String title = enable ? (ar ? "تفعيل البصمة للدفتر" : "Enable notebook biometrics")
                                  : (ar ? "فتح الدفتر الخاص" : "Unlock private notebook");
            BiometricPrompt prompt = new BiometricPrompt.Builder(activity)
                    .setTitle(title).setAllowedAuthenticators(STRONG)
                    .setNegativeButton(ar ? "إلغاء" : "Cancel", activity.getMainExecutor(), (d, which) -> fail.run())
                    .build();
            prompt.authenticate(new BiometricPrompt.CryptoObject(cipher), signal, activity.getMainExecutor(),
                    new BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationError(int error, CharSequence message) { fail.run(); }
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    if (active != signal || result.getCryptoObject() == null ||
                            result.getCryptoObject().getCipher() != cipher) { fail.run(); return; }
                    IO.execute(() -> {
                        String status = "";
                        try {
                            if (signal.isCanceled()) return;
                            cipher.updateAAD(aad);
                            byte[] data = cipher.doFinal(input);
                            if (enable) {
                                if (signal.isCanceled() || cipher.getIV().length != 12 || data.length != 48)
                                    throw new IllegalStateException();
                                try (FileOutputStream out = new FileOutputStream(file)) {
                                    out.write(cipher.getIV());
                                    out.write(data);
                                }
                                status = "ok";
                            } else if (data.length == 32) {
                                status = Base64.encodeToString(data, Base64.NO_WRAP);
                                Arrays.fill(data, (byte) 0);
                            }
                        } catch (Exception failed) { /* stay locked */ }
                        finally { Arrays.fill(input, (byte) 0); }
                        String value = status;
                        activity.runOnUiThread(() -> finish(signal, id, value));
                    });
                }
            });
        } catch (RuntimeException failed) { fail.run(); }
    }
}
