/* The sun and the moon as they truly stand over a place: how much of the moon is lit, which way its lit side leans, how
   high it is, and when it rises and sets. Pure sums, no state: the app draws with them, the tests check them against
   published values, and MoonCalc.java repeats them for the widgets. Keep the two in step.
   The moon's place follows Meeus, Astronomical Algorithms, ch. 47 (the larger terms: within a few hundredths of a
   degree), the sun's ch. 25. Only the picture of the sky comes from here. A Hijri month begins by sighting, never by
   this calculation. */
(function (root) {
  'use strict';
  var R = Math.PI / 180,
    DAY = 86400000,
    sin = function (d) {
      return Math.sin(d * R);
    },
    cos = function (d) {
      return Math.cos(d * R);
    },
    atan2 = function (y, x) {
      return Math.atan2(y, x) / R;
    },
    asin = function (x) {
      return Math.asin(Math.max(-1, Math.min(1, x))) / R;
    },
    fix = function (a) {
      a %= 360;
      return a < 0 ? a + 360 : a;
    };
  /* D, M, M', F, then the longitude (millionths of a degree) and the distance (metres) */
  var LR = [
      [0, 0, 1, 0, 6288774, -20905355],
      [2, 0, -1, 0, 1274027, -3699111],
      [2, 0, 0, 0, 658314, -2955968],
      [0, 0, 2, 0, 213618, -569925],
      [0, 1, 0, 0, -185116, 48888],
      [0, 0, 0, 2, -114332, -3149],
      [2, 0, -2, 0, 58793, 246158],
      [2, -1, -1, 0, 57066, -152138],
      [2, 0, 1, 0, 53322, -170733],
      [2, -1, 0, 0, 45758, -204586],
      [0, 1, -1, 0, -40923, -129620],
      [1, 0, 0, 0, -34720, 108743],
      [0, 1, 1, 0, -30383, 104755],
      [2, 0, 0, -2, 15327, 10321],
      [0, 0, 1, 2, -12528, 0],
      [0, 0, 1, -2, 10980, 79661],
      [4, 0, -1, 0, 10675, -34782],
      [0, 0, 3, 0, 10034, -23210],
      [4, 0, -2, 0, 8548, -21636],
      [2, 1, -1, 0, -7888, 24208],
      [2, 1, 0, 0, -6766, 30824],
      [1, 0, -1, 0, -5163, -8379],
      [1, 1, 0, 0, 4987, -16675],
      [2, -1, 1, 0, 4036, -12831],
      [2, 0, 2, 0, 3994, -10445],
      [4, 0, 0, 0, 3861, -11650],
      [2, 0, -3, 0, 3665, 14403]
    ],
    B = [
      [0, 0, 0, 1, 5128122],
      [0, 0, 1, 1, 280602],
      [0, 0, 1, -1, 277693],
      [2, 0, 0, -1, 173237],
      [2, 0, -1, 1, 55413],
      [2, 0, -1, -1, 46271],
      [2, 0, 0, 1, 32573],
      [0, 0, 2, 1, 17198],
      [2, 0, 1, -1, 9266],
      [0, 0, 2, -1, 8822],
      [2, -1, 0, -1, 8216],
      [2, 0, -2, -1, 4324],
      [2, 0, 1, 1, 4200]
    ];
  /* centuries from J2000, with the 69 seconds by which the clock trails dynamical time */
  function century(ms) {
    return (ms / DAY + 2440587.5 + 69 / 86400 - 2451545) / 36525;
  }
  function equatorial(lon, lat, T) {
    var e = 23.439291 - 0.0130042 * T;
    return {
      ra: fix(atan2(sin(lon) * cos(e) - Math.tan(lat * R) * sin(e), cos(lon))),
      dec: asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon))
    };
  }
  function sun(ms) {
    var T = century(ms),
      L = 280.46646 + 36000.76983 * T,
      M = 357.52911 + 35999.05029 * T,
      lon = L + (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M),
      q = equatorial(lon, 0, T);
    q.lon = fix(lon);
    q.km = 149597871 * (1.00014 - 0.01671 * cos(M) - 0.00014 * cos(2 * M));
    return q;
  }
  function moon(ms) {
    var T = century(ms),
      L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T,
      D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T,
      M = 357.5291092 + 35999.0502909 * T,
      m = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T,
      F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T,
      E = 1 - 0.002516 * T,
      l = 0,
      r = 0,
      b = 0;
    LR.forEach(function (t) {
      var a = t[0] * D + t[1] * M + t[2] * m + t[3] * F,
        e = t[1] ? E : 1;
      l += e * t[4] * sin(a);
      r += e * t[5] * cos(a);
    });
    B.forEach(function (t) {
      b += (t[1] ? E : 1) * t[4] * sin(t[0] * D + t[1] * M + t[2] * m + t[3] * F);
    });
    var a1 = 119.75 + 131.849 * T,
      a3 = 313.45 + 481266.484 * T;
    l += 3958 * sin(a1) + 1962 * sin(L - F);
    b += -2235 * sin(L) + 382 * sin(a3) + 175 * sin(a1 - F) + 175 * sin(a1 + F) + 127 * sin(L - m) - 115 * sin(L + m);
    var lon = fix(L + l / 1e6),
      lat = b / 1e6,
      q = equatorial(lon, lat, T);
    q.lon = lon;
    q.lat = lat;
    q.km = 385000.56 + r / 1000;
    return q;
  }
  /* seen from a place: altitude and azimuth, with the parallax that lowers the near moon by up to a degree */
  function horizon(q, ms, lat, lng) {
    var d = ms / DAY + 2440587.5 - 2451545,
      H = fix(280.46061837 + 360.98564736629 * d + lng - q.ra),
      alt = asin(sin(lat) * sin(q.dec) + cos(lat) * cos(q.dec) * cos(H)),
      az = fix(atan2(sin(H), cos(H) * sin(lat) - Math.tan(q.dec * R) * cos(lat)) + 180);
    return {
      alt: alt - asin((6378.14 / q.km) * cos(alt)),
      az: az,
      /* the lean of the celestial north from the zenith there */
      tilt: atan2(sin(H), Math.tan(lat * R) * cos(q.dec) - sin(q.dec) * cos(H))
    };
  }
  /* the moon now: lit 0..1, age in days since it was new, waxing or not; chi is where its lit limb points */
  function phase(ms) {
    var s = sun(ms),
      m = moon(ms),
      cp = sin(s.dec) * sin(m.dec) + cos(s.dec) * cos(m.dec) * cos(s.ra - m.ra),
      psi = Math.acos(Math.max(-1, Math.min(1, cp))) / R,
      i = atan2(s.km * sin(psi), m.km - s.km * cp),
      turn = fix(m.lon - s.lon);
    return {
      lit: (1 + cos(i)) / 2,
      turn: turn,
      waxing: turn < 180,
      age: (turn / 360) * 29.530589,
      chi: fix(
        atan2(cos(s.dec) * sin(s.ra - m.ra), sin(s.dec) * cos(m.dec) - cos(s.dec) * sin(m.dec) * cos(s.ra - m.ra))
      ),
      body: m
    };
  }
  function at(ms, lat, lng) {
    var p = phase(ms),
      h = horizon(p.body, ms, lat, lng);
    return {
      lit: p.lit,
      turn: p.turn,
      waxing: p.waxing,
      age: p.age,
      km: p.body.km,
      alt: h.alt,
      az: h.az,
      /* both as SVG turns, clockwise: the picture of the moon, and its shadow */
      north: h.tilt,
      shade: h.tilt - p.chi - 90
    };
  }
  /* The time nearest before and after ms at which a body crosses the horizon. Where it neither rises nor sets within a
     day and a half (near the poles), from or to is null and up tells which. */
  var EDGE = { moon: -0.83, sun: -0.833 };
  function height(which, ms, lat, lng) {
    return horizon(which === 'sun' ? sun(ms) : moon(ms), ms, lat, lng).alt - EDGE[which];
  }
  function cross(which, ms, dir, lat, lng) {
    var step = 15 * 60000 * dir,
      a = ms,
      va = height(which, a, lat, lng);
    for (var i = 0; i < 150; i++) {
      var b = a + step,
        vb = height(which, b, lat, lng);
      if (va > 0 !== vb > 0) {
        for (var k = 0; k < 14; k++) {
          var c = (a + b) / 2;
          if (height(which, c, lat, lng) > 0 === va > 0) a = c;
          else b = c;
        }
        return Math.round((a + b) / 2);
      }
      a = b;
      va = vb;
    }
    return null;
  }
  function pass(which, ms, lat, lng) {
    var up = height(which, ms, lat, lng) > 0,
      from = cross(which, ms, -1, lat, lng),
      to = cross(which, ms, 1, lat, lng),
      peak = null;
    if (up && from && to) {
      peak = -90;
      for (var i = 1; i < 12; i++) peak = Math.max(peak, height(which, from + ((to - from) * i) / 12, lat, lng));
    }
    return { up: up, from: from, to: to, peak: peak };
  }
  /* the next time the moon reaches this turn from the sun: 0 new, 90 first quarter, 180 full, 270 last quarter */
  function next(ms, turn) {
    var gap = fix(turn - phase(ms).turn),
      t = ms + (gap / 360) * 29.530589 * DAY;
    for (var i = 0; i < 6; i++) {
      var d = phase(t).turn - turn;
      d -= 360 * Math.round(d / 360);
      t -= (d / 360) * 29.530589 * DAY;
    }
    return t < ms ? next(ms + 2 * DAY, turn) : Math.round(t);
  }
  root.Moon = { sun: sun, moon: moon, phase: phase, at: at, horizon: horizon, pass: pass, next: next };
})(typeof window !== 'undefined' ? window : globalThis);
