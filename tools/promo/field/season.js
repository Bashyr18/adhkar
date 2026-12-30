/* One person's season, for The Field (tools/promo/FILM-PLAN.md): 18 weeks of use, from the sowing at the end of December to
   the harvest in early May. The film's 126 plots are read from the app's own Consistency chart with this in it, so the plain and
   the chart are the same days. It begins thinly, grows, misses some days, and rests a few times. */
function season(end) {
  const iso = (d) =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const done = {},
    prayed = {},
    days = {},
    P = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let r = 29,
    total = 0;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 126; i++) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    d.setHours(6, 10, 0, 0);
    const k = iso(d),
      at = d.getTime(),
      age = 1 - i / 125,
      /* how much of it is done on a day: more as the weeks go by, never every day */
      hold = Math.min(0.96, 0.28 + 0.8 * age),
      missed = rnd() > 0.72 + 0.24 * age;
    if (missed) continue;
    if (rnd() < hold) done[k + '|morning'] = at;
    if (rnd() < hold * 0.9) done[k + '|evening'] = at + 11 * 3600e3;
    if (rnd() < hold * 0.6) done[k + '|sleep'] = at + 16 * 3600e3;
    prayed[k] = {};
    P.forEach((p, j) => {
      if (rnd() < 0.9) {
        prayed[k][p] = 1;
        if (rnd() < hold * 0.8) done[k + '|salah-' + p] = at + j * 3 * 3600e3;
      }
    });
    const n = Math.round((30 + rnd() * 180) * (0.4 + age));
    days[k] = n;
    total += n;
  }
  return {
    v: 10,
    profile: { name: 'Bashir', hue: 'gold', since: iso(new Date(end - 126 * 864e5)), onboarded: true, gender: 'm' },
    loc: {
      lat: 34.0331,
      lng: -5.0003,
      name: 'Fez',
      city: 'Fez',
      country: 'Morocco',
      cc: 'MA',
      src: 'city',
      tz: 'Africa/Casablanca'
    },
    prefs: { theme: 'dark', lang: 'en', count: 'fingers', nudge: { on: false } },
    hints: {
      counting: 1,
      tracker: 1,
      reader: 1,
      today: 1,
      'pace-tap': 1,
      fingers: 1,
      wasiyyahSeen: 1,
      trackPrayers: 1,
      prayed: 1,
      lastBackupAt: +end
    },
    saved: [],
    done,
    prayed,
    tasbih: {
      cur: 'subhanallah',
      target: 33,
      days,
      total,
      per: {
        subhanallah: Math.round(total * 0.4),
        alhamdulillah: Math.round(total * 0.35),
        allahuakbar: Math.round(total * 0.25)
      }
    }
  };
}
module.exports = { season };
