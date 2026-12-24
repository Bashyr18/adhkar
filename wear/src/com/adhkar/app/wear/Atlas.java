package com.adhkar.app.wear;

import java.io.BufferedReader;
import java.io.IOException;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The phone app's own 34,000 cities, read from assets/cities.txt (tools/watch-cities.js) a line at a time, so
 * the watch never holds the whole list. Plain Java, for the unit tests.
 */
public final class Atlas {
    public static final class Land {
        public final String cc, en, ar, method, asr;
        Land(String[] f) { cc = f[0]; en = f[1]; ar = f[2]; method = f[3]; asr = f[4]; }
        public String name(boolean arabic) { return arabic ? ar : en; }
    }
    public static final class Place {
        public final String en, ar, tz;
        public final Land land;
        public final double lat, lng;
        Place(String en, String ar, Land land, double lat, double lng, String tz) {
            this.en = en; this.ar = ar; this.land = land; this.lat = lat; this.lng = lng; this.tz = tz;
        }
        public String name(boolean arabic) { return arabic && !ar.isEmpty() ? ar : en; }
    }
    /** Opens the file afresh for each reading. */
    public interface Source { BufferedReader open() throws IOException; }

    private final Source source;
    private String[] zones;
    private Land[] lands;

    public Atlas(Source source) { this.source = source; }

    private void head(BufferedReader in) throws IOException {
        String z = in.readLine(), l = in.readLine();
        if (zones != null) return;
        String[] rows = l.split("\t");
        Land[] all = new Land[rows.length];
        for (int i = 0; i < rows.length; i++) all[i] = new Land(rows[i].split("\\|", -1));
        lands = all;
        zones = z.split("\t");
    }

    public List<Land> lands(boolean arabic) throws IOException {
        try (BufferedReader in = source.open()) { head(in); }
        List<Land> out = new ArrayList<>();
        for (Land l : lands) out.add(l);
        java.text.Collator by = java.text.Collator.getInstance(arabic ? new Locale("ar") : Locale.ENGLISH);
        out.sort((a, b) -> by.compare(a.name(arabic), b.name(arabic)));
        return out;
    }

    public Land land(String cc) throws IOException {
        try (BufferedReader in = source.open()) { head(in); }
        for (Land l : lands) if (l.cc.equalsIgnoreCase(cc)) return l;
        return null;
    }

    private Place place(String[] f) {
        return new Place(f[0], f[1], lands[Integer.parseInt(f[2])], Double.parseDouble(f[3]), Double.parseDouble(f[4]), zones[Integer.parseInt(f[5])]);
    }

    /** The best known cities of a country, largest first. */
    public List<Place> in(Land land, int max) throws IOException {
        List<Place> out = new ArrayList<>();
        try (BufferedReader in = source.open()) {
            head(in);
            for (String s; out.size() < max && (s = in.readLine()) != null; ) {
                String[] f = s.split("\\|", -1);
                if (lands[Integer.parseInt(f[2])].cc.equals(land.cc)) out.add(place(f));
            }
        }
        return out;
    }

    /** Whole names first, then beginnings, then anywhere in the name; larger cities lead within each. */
    public List<Place> search(String query, int max) throws IOException {
        String q = fold(query.trim());
        List<List<Place>> found = new ArrayList<>();
        for (int i = 0; i < 3; i++) found.add(new ArrayList<>());
        if (q.isEmpty()) return found.get(0);
        try (BufferedReader in = source.open()) {
            head(in);
            for (String s; (s = in.readLine()) != null; ) {
                int a = s.indexOf('|'), b = s.indexOf('|', a + 1);
                int score = Math.min(score(s.substring(0, a), q), score(s.substring(a + 1, b), q));
                if (score > 0) score = Math.min(score, score(s.substring(s.lastIndexOf('|') + 1), q));
                if (score < 3 && found.get(score).size() < max) found.get(score).add(place(s.split("\\|", -1)));
            }
        }
        List<Place> out = found.get(0);
        for (int i = 1; i < 3; i++) for (Place p : found.get(i)) if (out.size() < max) out.add(p);
        return out;
    }

    private static int score(String name, String q) {
        if (name.length() < q.length()) return 3;
        String n = fold(name);
        return n.equals(q) ? 0 : n.startsWith(q) ? 1 : n.contains(q) ? 2 : 3;
    }

    /** One spelling for accents, ʿayn marks and the Arabic letters people type interchangeably. */
    static String fold(String s) {
        boolean plain = true;
        for (int i = 0; i < s.length() && plain; i++) { char c = s.charAt(i); plain = c < 128 && c != '\'' && c != '-' && c != '`'; }
        if (plain) return s.toLowerCase(Locale.ROOT);
        String n = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        StringBuilder out = new StringBuilder(n.length());
        for (int i = 0; i < n.length(); i++) {
            char c = n.charAt(i);
            if (Character.getType(c) == Character.NON_SPACING_MARK || "ʿʾ'’‘-`".indexOf(c) >= 0) continue;
            out.append(c == 'ة' ? 'ه' : c == 'ى' ? 'ي' : c == 'ٱ' ? 'ا' : c == 'ı' ? 'i' : c);
        }
        return out.toString();
    }

    /** One line that keeps a chosen place among the recent ones. */
    public static String pack(Place p) {
        return p.en + '|' + p.ar + '|' + p.land.cc + '|' + p.lat + '|' + p.lng + '|' + p.tz + '|' + p.land.method + '|' + p.land.asr;
    }
    public static Place unpack(String s) {
        String[] f = s.split("\\|", -1);
        if (f.length != 8) return null;
        try { return new Place(f[0], f[1], new Land(new String[]{f[2], "", "", f[6], f[7]}), Double.parseDouble(f[3]), Double.parseDouble(f[4]), f[5]); }
        catch (NumberFormatException e) { return null; }
    }
    public static String recent(String old, Place p) {
        StringBuilder out = new StringBuilder(pack(p));
        int kept = 1;
        for (String s : old.split("\n")) {
            Place q = unpack(s);
            if (q != null && kept < WearMigration.MAX_RECENT && !(q.en.equals(p.en) && q.land.cc.equals(p.land.cc))) { out.append('\n').append(s); kept++; }
        }
        return out.toString();
    }
}
