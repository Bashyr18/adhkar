package com.adhkar.app.wear;

import java.util.ArrayList;
import java.util.List;

/**
 * Pure Wear OS upgrade migration, recent-city list, and GPS freshness rules.
 * Kept free of Android framework dependencies so host unit tests exercise the exact production logic.
 */
public final class WearMigration {
    public static final int NEEDS_CONFIRM = Integer.MIN_VALUE;
    public static final float MAX_ACCURACY_METERS = 10_000f;
    public static final long MAX_AGE_NANOS = 300_000_000_000L; // 5 minutes
    public static final int MAX_RECENT = 3;

    /**
     * Resolves a saved watch city preference safely across upgrades.
     *
     * Builds <= 75 (8 cities) and build 76 (24 reordered cities) both persisted a bare integer key ("city"):
     *   - Indices 0 (Makkah) and 1 (Madīnah) were identical across both schemas -> safe to migrate.
     *   - Indices 2..7 shifted meaning on com.adhkar.app.wear (e.g. Lagos 3 -> Dubai 3) -> NEEDS_CONFIRM.
     *   - Indices 8..23 or com.b3labs.adhkar (first shipped on the 24-city schema) -> unambiguous, safe to migrate.
     *   - Index -1 (GPS) -> safe when coordinates exist, else Makkah (0).
     *
     * @return city index (-1 for GPS, 0..cityKeys.length-1 for curated city) or NEEDS_CONFIRM when ambiguous.
     */
    public static int resolveSavedPlace(
            String placeId,
            boolean hasLegacyCity,
            int legacyCityIndex,
            boolean hasGpsCoords,
            String packageName,
            String[] cityKeys
    ) {
        if (placeId != null && !placeId.isEmpty()) {
            if ("gps".equals(placeId)) return hasGpsCoords ? -1 : 0;
            for (int i = 0; i < cityKeys.length; i++) {
                if (placeId.equals(cityKeys[i])) return i;
            }
            return 0;
        }
        if (!hasLegacyCity) return NEEDS_CONFIRM;
        if (legacyCityIndex == -1) return hasGpsCoords ? -1 : 0;
        if (legacyCityIndex < 0 || legacyCityIndex >= cityKeys.length) return NEEDS_CONFIRM;
        boolean playPackage = "com.b3labs.adhkar".equals(packageName);
        if (legacyCityIndex < 2 || legacyCityIndex >= 8 || playPackage) {
            return legacyCityIndex;
        }
        return NEEDS_CONFIRM;
    }

    /** Returns true only when a location fix has bounded accuracy and is recent (<= 5 min). */
    public static boolean isUsableFix(boolean hasAccuracy, float accuracyMeters, long ageNanos) {
        if (!hasAccuracy || accuracyMeters <= 0f || accuracyMeters > MAX_ACCURACY_METERS) return false;
        return ageNanos >= 0L && ageNanos <= MAX_AGE_NANOS;
    }

    /** Prepends a stable city key to a deduplicated CSV recent list capped at MAX_RECENT. */
    public static String recordRecent(String existingCsv, String cityKey) {
        if (cityKey == null || cityKey.isEmpty() || "gps".equals(cityKey)) return existingCsv == null ? "" : existingCsv;
        List<String> out = new ArrayList<>();
        out.add(cityKey);
        if (existingCsv != null && !existingCsv.isEmpty()) {
            for (String part : existingCsv.split("\\|")) {
                if (!part.isEmpty() && !part.equals(cityKey) && out.size() < MAX_RECENT) out.add(part);
            }
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < out.size(); i++) {
            if (i > 0) sb.append('|');
            sb.append(out.get(i));
        }
        return sb.toString();
    }

    /** Parses recent city keys into valid indices into cityKeys (preserving MRU order). */
    public static int[] parseRecentIndices(String existingCsv, String[] cityKeys) {
        if (existingCsv == null || existingCsv.isEmpty()) return new int[0];
        List<Integer> list = new ArrayList<>();
        for (String part : existingCsv.split("\\|")) {
            for (int i = 0; i < cityKeys.length; i++) {
                if (part.equals(cityKeys[i]) && !list.contains(i)) {
                    list.add(i);
                    break;
                }
            }
            if (list.size() >= MAX_RECENT) break;
        }
        int[] arr = new int[list.size()];
        for (int i = 0; i < list.size(); i++) arr[i] = list.get(i);
        return arr;
    }
}
