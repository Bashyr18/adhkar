package com.adhkar.app.wear;

import android.icu.util.Calendar;
import android.icu.util.IslamicCalendar;
import com.adhkar.app.PrayerCalc;

/** The Hijri date (Umm al-Qurā, with the phone's adjustment), as the app and the watch-face date both show it. */
final class Month {
    private static final String[] EN = {"Muḥarram", "Ṣafar", "Rabīʿ al-Awwal", "Rabīʿ al-Ākhir", "Jumādā al-Ūlā", "Jumādā al-Ākhirah", "Rajab", "Shaʿbān", "Ramaḍān", "Shawwāl", "Dhū al-Qaʿdah", "Dhū al-Ḥijjah"};
    private static final String[] AR = {"محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"};
    final int day, month, year, length;
    /** Days from today to the next white day that can be fasted: none in Ramaḍān, nor on the 13th of Dhū al-Ḥijjah. */
    final int white;

    Month(long now, PrayerCalc.Opts o, PrayerCalc.Day today, int adjust) {
        IslamicCalendar h = new IslamicCalendar();
        h.setCalculationType(IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
        h.setTimeZone(android.icu.util.TimeZone.getTimeZone(PrayerCalc.zone(o).getID()));
        h.setTimeInMillis(now);
        h.add(Calendar.DATE, adjust);
        boolean night = now >= today.maghrib;
        int wait = 0;
        IslamicCalendar w = (IslamicCalendar) h.clone();
        for (int i = 0; i < 80; i++, w.add(Calendar.DATE, 1)) {
            if ((i > 0 || !night) && white(w.get(Calendar.MONTH) + 1, w.get(Calendar.DAY_OF_MONTH))) { wait = i; break; }
        }
        white = wait;
        // The Hijri day begins at sunset.
        if (night) h.add(Calendar.DATE, 1);
        day = h.get(Calendar.DAY_OF_MONTH);
        month = h.get(Calendar.MONTH) + 1;
        year = h.get(Calendar.YEAR);
        length = h.getActualMaximum(Calendar.DAY_OF_MONTH);
    }

    static boolean white(int month, int day) {
        return day >= 13 && day <= 15 && month != 9 && !(month == 12 && day == 13);
    }

    String name(boolean ar) { return (ar ? AR : EN)[month - 1]; }
}
