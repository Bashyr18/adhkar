/* Times when duʿāʾ is answered (live, from prayer times) and small deeds with great rewards (daily log).
   Narrations are paraphrased; each links to its source. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    esc = A.esc,
    ic = A.icon;
  var MIN = 60000;
  function sn(l, p) {
    return { l: l, u: 'https://sunnah.com/' + p };
  }
  /* The Prophet's ﷺ words, verbatim: Arabic from the hadith collections and the sunnah.com English (tools/build_hadith.py).
     compact: the translation alone (or the Arabic alone in Arabic). */
  A.said = function (key, fallback, compact) {
    var H = window.HADITH && window.HADITH[key];
    if (!H) return fallback ? '<p class="hd-en">' + esc(fallback) + '</p>' : '';
    var cls = 'hd-ar' + (key.indexOf('quran:') === 0 ? ' hd-quran' : '');
    var note = H.x
      ? '<div class="hd-note">' +
        (A.ar && A.ar() ? '<span lang="ar">' + esc(H.xa) + '</span>' : '<b>Explanation</b> ' + esc(H.x)) +
        '</div>'
      : '';
    if (A.ar && A.ar()) return '<p class="' + cls + '" lang="ar">' + esc(H.ar) + '</p>' + note;
    return (
      (compact ? '' : '<p class="' + cls + '" lang="ar">' + esc(H.ar) + '</p>') +
      '<p class="hd-en no-tr">' +
      esc(H.en) +
      '</p>' +
      note
    );
  };
  A.saidFold = function (key, fallback) {
    var H = window.HADITH && window.HADITH[key];
    if (!H || (A.ar && A.ar())) return A.said(key, fallback, true);
    return (
      '<p class="hd-en no-tr">' +
      esc(H.en) +
      '</p>' +
      (H.x ? '<div class="hd-note"><b>Explanation</b> ' + esc(H.x) + '</div>' : '') +
      '<details class="hd-fold"><summary>Arabic</summary><p class="hd-ar' +
      (key.indexOf('quran:') === 0 ? ' hd-quran' : '') +
      '" lang="ar">' +
      esc(H.ar) +
      '</p></details>'
    );
  };
  /* the reward in a line, with the hadith itself folded beneath it (long narrations no longer fill the screen) */
  A.saidMore = function (key, summary) {
    var H = window.HADITH && window.HADITH[key];
    if (!H || (A.ar && A.ar())) return A.said(key, summary, true);
    return (
      '<p class="deed-r">' +
      esc(summary) +
      '</p><details class="hd-fold more"><summary>' +
      A.T('The hadith') +
      '</summary>' +
      A.said(key, '', true) +
      '<p class="hd-ar' +
      (key.indexOf('quran:') === 0 ? ' hd-quran' : '') +
      '" lang="ar">' +
      esc(H.ar) +
      '</p></details>'
    );
  };
  A.grade = function (key) {
    var H = window.HADITH && window.HADITH[key];
    return H && H.g ? H.g : '';
  };
  function keyOf(x) {
    var r = x.refs && x.refs[0];
    return r && r.u ? r.u.replace('https://sunnah.com/', '') : '';
  }

  /* ---------- answered times ---------- */
  var TIMED = [
    {
      id: 'third',
      t: 'The last third of the night',
      d: 'Our Lord descends to the nearest heaven and asks who is calling upon Him, that He may answer.',
      ic: 'moon',
      h: 'night',
      refs: [sn('Bukhārī 1145', 'bukhari:1145')]
    },
    {
      id: 'iqamah',
      t: 'Between the adhān and the iqāmah',
      d: 'A duʿāʾ made between the call and the iqāmah is not turned away.',
      ic: 'bell',
      h: 'teal',
      refs: [sn('Abū Dāwūd 521', 'abudawud:521'), sn('Tirmidhī 212', 'tirmidhi:212')]
    },
    {
      id: 'after',
      t: 'Near the end of ṣalāh',
      d: 'Make duʿāʾ near the end of ṣalāh, before salām.',
      ic: 'mat',
      h: 'jade',
      refs: [sn('Tirmidhī 3499', 'tirmidhi:3499')]
    },
    {
      id: 'friday',
      t: 'The final hour of Friday',
      d: 'On Friday there is an hour in which a Muslim asks Allah for good and is given it. Seek it in the last hour after ʿAṣr.',
      ic: 'hourglass',
      h: 'gold',
      refs: [sn('Abū Dāwūd 1048', 'abudawud:1048'), sn('Bukhārī 935', 'bukhari:935')]
    },
    {
      id: 'fasting',
      t: 'While you are fasting',
      d: 'Three supplications are answered: of the fasting person, the oppressed and the traveller.',
      ic: 'fast',
      h: 'sand',
      refs: [{ l: 'al-Bayhaqī, graded ṣaḥīḥ by al-Albānī', u: '' }]
    },
    {
      id: 'arafah',
      t: 'The Day of ʿArafah',
      d: 'The best duʿāʾ is the duʿāʾ on the Day of ʿArafah.',
      ic: 'sun',
      h: 'goldh',
      refs: [sn('Tirmidhī 3585', 'tirmidhi:3585')]
    },
    {
      id: 'qadr',
      t: 'Laylat al-Qadr',
      d: 'Better than a thousand months. Seek it in the odd nights of the last ten of Ramaḍān and ask: Allāhumma innaka ʿafuwwun tuḥibbul-ʿafwa faʿfu ʿannī.',
      ic: 'moonstar',
      h: 'indigo',
      refs: [{ l: 'Qurʾān 97', u: 'https://quran.com/97' }, sn('Tirmidhī 3513', 'tirmidhi:3513')]
    }
  ];
  var ANYTIME = [
    {
      t: 'In prostration',
      d: 'The servant is closest to his Lord while prostrating, so make plenty of duʿāʾ.',
      ic: 'mat',
      refs: [sn('Muslim 482', 'muslim:482')]
    },
    {
      t: 'For a brother in his absence',
      d: 'An angel replies: and for you the same.',
      ic: 'heart',
      refs: [sn('Muslim 2732', 'muslim:2732')]
    },
    {
      t: 'The oppressed, the traveller, a parent for a child',
      d: 'Three duʿāʾs are answered without doubt.',
      ic: 'shield',
      refs: [sn('Abū Dāwūd 1536', 'abudawud:1536')]
    },
    {
      t: 'On waking in the night',
      d: 'Whoever wakes, says the remembrance of the night and then asks, is answered.',
      ic: 'spark',
      refs: [sn('Bukhārī 1154', 'bukhari:1154')],
      href: '#/r/night/0'
    },
    {
      t: 'At the call to prayer',
      d: 'Two are seldom rejected: duʿāʾ at the call to prayer and in the thick of battle.',
      ic: 'bell',
      refs: [sn('Abū Dāwūd 2540', 'abudawud:2540')],
      href: '#/r/adhan/0'
    }
  ];
  /* The dial and the live countdown ask every second. Keep only nearby days,
     never the live answer: the opening and closing instants are still exact. */
  var windowDays = new Map(),
    windowRevision = -1;
  function windowsFor(key) {
    if (windowRevision !== A.rev || windowDays.size > 8) {
      windowDays.clear();
      windowRevision = A.rev;
    }
    var t = A.pday(key);
    if (!t) return [];
    var cached = windowDays.get(key),
      prefs = S.prefs;
    var stamp = [
      prefs.hijriAdj,
      prefs.hijriPrev,
      prefs.hijriFrom,
      !!S.fasts[key],
      A.fastExcused(key),
      !!(S.ramadan && S.ramadan.skip && S.ramadan.skip[key]),
      JSON.stringify(S.iqama)
    ].join('|');
    if (cached && cached.day === t && cached.stamp === stamp) return cached.rows;
    var rows = buildWindows(key, t);
    windowDays.set(key, { day: t, stamp: stamp, rows: rows });
    return rows;
  }
  function buildWindows(key, t) {
    var out = [],
      h = A.hijri(key),
      dow = A.dow(key);
    out.push({ id: 'third', from: A.pday(A.shift(key, -1)).lastThird, to: t.fajr });
    if (S.iqama && S.iqama.on)
      A.PRAYERS.forEach(function (p) {
        var end = A.iqamaTime(key, p, t);
        if (end > t[p]) out.push({ id: 'iqamah', from: t[p], to: end, p: p });
      });
    if (dow === 5) out.push({ id: 'friday', from: t.fridayStart, to: t.sunset });
    var ramFasting = h.m === 9 && !A.fastExcused(key) && !(S.ramadan && S.ramadan.skip && S.ramadan.skip[key]);
    if (S.fasts[key] || ramFasting) out.push({ id: 'fasting', from: t.fajr, to: t.maghrib });
    if (h.m === 12 && h.d === 9) out.push({ id: 'arafah', from: t.fajr, to: t.maghrib });
    var hn = A.hijri(A.shift(key, 1));
    if (hn.m === 9 && hn.d >= 21 && hn.d % 2 === 1) out.push({ id: 'qadr', from: t.sunset, to: t.nextFajr });
    return out.filter(function (w) {
      return isFinite(w.from) && isFinite(w.to) && w.from < w.to;
    });
  }
  A.answered = function (now) {
    now = now || Date.now();
    if (!S.loc) return { open: [], next: null };
    var k = A.keyAt(now),
      all = windowsFor(A.shift(k, -1)).concat(windowsFor(k), windowsFor(A.shift(k, 1)));
    var open = all.filter(function (w) {
      return w.from <= now && now < w.to;
    });
    open.sort(function (a, b) {
      return a.to - b.to;
    });
    var seen = {};
    open = open.filter(function (w) {
      var id = w.id + (w.p || '');
      if (seen[id]) return false;
      seen[id] = 1;
      return true;
    });
    var next = null;
    all.forEach(function (w) {
      if (w.from > now && (!next || w.from < next.from)) next = w;
    });
    if (!(S.iqama && S.iqama.on)) {
      [-1, 0, 1].forEach(function (d) {
        var t = A.pday(A.shift(k, d));
        if (!t) return;
        A.PRAYERS.forEach(function (p) {
          var at = t[p];
          if (isFinite(at) && at > now && (!next || at < next.from)) {
            next = { id: 'iqamah', p: p, from: at, to: at + 20 * 60000, est: true };
          }
        });
      });
    }
    return { open: open, next: next };
  };
  A.answeredInfo = function (id) {
    return TIMED.filter(function (x) {
      return x.id === id;
    })[0];
  };
  function label(w) {
    var i = A.answeredInfo(w.id);
    return i.t + (w.p ? ' · ' + P.NAMES[w.p] : '');
  }

  var dismissedWindow = '';
  A.answerRoute = function (w) {
    return 'answered/' + w.id + ':' + (w.f0 == null ? w.from : w.f0);
  };
  A.answerCountdown = function (now) {
    return A.answered(now).open.filter(function (w) {
      return w.id === 'third' || w.id === 'friday' || w.id === 'iqamah';
    });
  };
  A.answerCountdownTitle = function (w) {
    return w.id === 'friday'
      ? L('Friday duʿāʾ', 'دعاء الجمعة')
      : w.id === 'third'
        ? L('Last third', 'الثلث الأخير')
        : A.T(P.NAMES[w.p]) + ' · ' + L('iqāmah', 'الإقامة');
  };
  /* Today's callout: a time that is passing, with its own mark. The ring empties as it goes; on Friday the mark is the
     sun itself, going down to the horizon by sunset. */
  var CALL = {
    friday: ['', 'gold'],
    third: ['moonstar', 'indigo'],
    iqamah: ['hands', 'jade'],
    iftar: ['dates', 'sand']
  };
  /* the last minutes of a fast join the times that count down inside the app */
  function calls(now) {
    var list = A.answerCountdown(now),
      k = A.today(),
      t = A.pday(k),
      kept = S.fasts[k] || (S.fastPlan || {})[k] || (A.isRamadan(k) && !(S.ramadan.skip || {})[k]);
    if (kept && !A.fastExcused(k) && now >= t.maghrib - 20 * MIN && now < t.maghrib)
      list = [{ id: 'iftar', from: t.maghrib - 20 * MIN, to: t.maghrib }].concat(list);
    return list;
  }
  function callRoute(w) {
    return w.id === 'iftar' ? 'r/ramadan/1' : A.answerRoute(w);
  }
  function callMark(id) {
    var m = CALL[id];
    return id === 'friday'
      ? '<svg class="af-sun" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="afs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f74"/><stop offset=".55" stop-color="#b8637a"/><stop offset="1" stop-color="#f3b265"/></linearGradient><clipPath id="afc"><path d="M4 27a16 16 0 1 1 32 0z"/></clipPath></defs><circle cx="20" cy="20" r="16" fill="#1b2140"/><g clip-path="url(#afc)"><rect x="4" y="4" width="32" height="23.5" fill="url(#afs)"/><circle data-af-sun cx="20" cy="12" r="5" fill="#fff0c4"/></g><path class="af-sea" d="M6 27.6h28M12 31h16"/></svg>'
      : ic(m[0], 's');
  }
  A.answeredCard = function () {
    if (!S.loc || (window.ADHKAR_DESKTOP && window.DeskBridge && window.DeskBridge.deskPill)) return '';
    return (
      '<div class="ans-float" data-ans-float hidden aria-hidden="true"><a class="press" data-ans-link href="#/answered">' +
      '<span class="af-mark"><svg class="af-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5"/><circle data-af-left cx="22" cy="22" r="20.5" pathLength="100"/></svg><i data-af-ic></i></span>' +
      '<span class="grow"><b data-ans-title></b><small class="num" data-ans-time dir="auto"></small></span>' +
      ic('right', 'xs') +
      '</a><button type="button" class="ib ghost" data-a="answer-dismiss" aria-label="' +
      esc(L('Dismiss countdown', 'إخفاء العد التنازلي')) +
      '">' +
      ic('close', 'xs') +
      '</button></div>'
    );
  };
  A.answerCountdownTick = function (el) {
    var box = $('[data-ans-float]', el);
    if (!box) return;
    var now = Date.now(),
      active = calls(now),
      w = active[0],
      route = w && callRoute(w);
    var hide = !w || route === dismissedWindow;
    if (box.hidden !== hide) {
      box.hidden = hide;
      if (hide) box.setAttribute('aria-hidden', 'true');
      else box.removeAttribute('aria-hidden');
    }
    if (hide) return;
    /* the day's own card already counts this down while it is in view */
    var lead = (w.id === 'friday' || w.id === 'iftar') && $('.fr-hero, .rm-hero', el);
    box.classList.toggle('hush', !!lead && lead.getBoundingClientRect().bottom > 96);
    var link = $('[data-ans-link]', box),
      title = $('[data-ans-title]', box),
      time = $('[data-ans-time]', box),
      f = A.clamp((now - w.from) / (w.to - w.from), 0, 1);
    if (box.dataset.call !== w.id) {
      box.dataset.call = w.id;
      box.className = 'ans-float h-' + CALL[w.id][1];
      $('[data-af-ic]', box).innerHTML = callMark(w.id);
    }
    if (link.getAttribute('href') !== '#/' + route) link.setAttribute('href', '#/' + route);
    var name =
      (w.id === 'iftar' ? A.T('Ifṭār') : A.answerCountdownTitle(w)) +
      (active.length > 1 ? ' · +' + A.fmtN(active.length - 1) : '');
    var left = L('until ', 'حتى ') + A.fmtTxt(w.to) + ' · ' + cd(w.to - now);
    if (title.textContent !== name) title.textContent = name;
    if (time.textContent !== left) time.textContent = left;
    $('[data-af-left]', box).style.strokeDashoffset = (f * 100).toFixed(1);
    box.classList.toggle('last', w.to - now < 10 * MIN);
    var sun = $('[data-af-sun]', box);
    if (sun) sun.setAttribute('cy', (10 + f * 20).toFixed(1));
  };
  var activityRoute = '';
  A.answerActivitySync = function (refresh) {
    if (!window.ADHKAR_IOS || !A.N.liveActivity || document.hidden) return;
    var w = S.prefs.duaLive && S.profile.onboarded && A.answerCountdown(Date.now())[0];
    var route = w ? A.answerRoute(w) : '';
    var signature = w ? route + '|' + w.to + '|' + A.ar() : '';
    if (signature === activityRoute && !refresh) return;
    activityRoute = signature;
    A.N.liveActivity(
      JSON.stringify(
        w
          ? {
              action: 'start',
              kind: w.id,
              title: A.answerCountdownTitle(w),
              subtitle: L('Until ', 'حتى ') + A.fmtTxt(w.to),
              endAt: w.to,
              route: route
            }
          : { action: 'end' }
      )
    );
  };
  A.acts['answer-live-activity'] = function () {
    S.prefs.duaLive = !S.prefs.duaLive;
    A.save();
    A.answerActivitySync(true);
    A.rerender();
  };
  A.acts['answer-dismiss'] = function (el) {
    var box = el.closest('[data-ans-float]');
    dismissedWindow = $('[data-ans-link]', box).getAttribute('href').slice(2);
    box.hidden = true;
    box.setAttribute('aria-hidden', 'true');
  };

  /* ---------- the day as a dial: midnight at the top, today's answered times lit around it, a hand at now ----------
     It lives without redrawing the page: the hand, a seconds bead and the countdowns move each second (each minute
     at rest). Hovering, focusing or tapping a time glows its arc, glides a golden halo round to it, and the centre
     and the panel beside it speak of that time; a tap holds it, and away again the dial returns to now. */
  A.answerWindows = windowsFor;
  var DC = 170,
    DR = 100,
    ORB = DR + 9 /* the astrolabe ring, between the track and the names */,
    HAND0 = DR - 24; /* the hand starts here: the centre's words stay well inside it */
  var SHORT = {
    third: 'Last third',
    friday: 'The last hour',
    fasting: 'While fasting',
    arafah: 'Day of ʿArafah',
    qadr: 'Seek Laylat al-Qadr'
  };
  var KIND = { iqamah: 'Adhān to iqāmah', after: 'After the prayer', friday: 'Friday' };
  var dlRoute = '';
  var dlPin = null; /* the time held by a tap ("id:from"), kept when the page is drawn again */
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function hourOf(ms) {
    var p = A.parts(ms);
    return p.h + p.min / 60;
  }
  function dpt(hr, r) {
    var a = (hr / 24) * Math.PI * 2 - Math.PI / 2;
    return [DC + r * Math.cos(a), DC + r * Math.sin(a)];
  }
  /* an open window split at the hand: what has passed (nothing until it is long enough to read) and what is left */
  function nowH(now) {
    return hourOf(now) + (now % 60000) / 3600000;
  }
  function spentArc(h0, now, r) {
    return (nowH(now) - h0 + 24) % 24 < 0.12 ? '' : darc(h0, nowH(now), r);
  }
  function leftArc(now, h1, r) {
    return darc(nowH(now), h1, r);
  }
  function darc(h0, h1, r) {
    if (h1 < h0) h1 += 24;
    var span = Math.max(h1 - h0, 0.12),
      p = dpt(h0, r),
      q = dpt(h0 + span, r);
    return (
      'M' +
      p[0].toFixed(1) +
      ' ' +
      p[1].toFixed(1) +
      'A' +
      r +
      ' ' +
      r +
      ' 0 ' +
      (span > 12 ? 1 : 0) +
      ' 1 ' +
      q[0].toFixed(1) +
      ' ' +
      q[1].toFixed(1)
    );
  }
  /* a label outside the ring leans away from it, so nothing runs off the card */
  function dlabel(hr, txt, cls, more, wi) {
    var p = dpt(hr, DR + 17 + (more || 0)),
      side = p[0] > DC + 8 ? 'start' : p[0] < DC - 8 ? 'end' : 'middle';
    return (
      '<text' +
      (wi == null ? '' : ' data-w="' + wi + '"') +
      ' x="' +
      p[0].toFixed(1) +
      '" y="' +
      (p[1] + 4).toFixed(1) +
      '" text-anchor="' +
      side +
      '" class="dl-pn' +
      (cls ? ' ' + cls : '') +
      '">' +
      esc(txt) +
      '</text>'
    );
  }
  function wkey(w) {
    return w.id + ':' + w.f0;
  }
  function shortT(w) {
    return w.p ? A.T(P.NAMES[w.p]) : A.T(SHORT[w.id] || A.answeredInfo(w.id).t);
  }
  function fullT(w) {
    return (
      (w.id === 'qadr' ? L('Seek Laylat al-Qadr', 'تحرَّ ليلة القدر') : A.T(A.answeredInfo(w.id).t)) +
      (w.p ? ' · ' + A.T(P.NAMES[w.p]) : '')
    );
  }
  function span(w) {
    if (w.est) return L('Adhān ', 'الأذان ') + A.fmtTxt(w.f0) + ' · ' + L('until the iqāmah', 'حتى الإقامة');
    return A.fmtTxt(w.f0) + ' ' + L('to', 'إلى') + ' ' + A.fmtTxt(w.t0);
  }
  /* under ten minutes the seconds show too, so a time about to open is seen to come */
  function cd(ms) {
    var value = ms < 10 * MIN ? A.fmtCountdown(Math.ceil(ms / 1000) * 1000) : A.fmtDur(ms);
    return A.ar() ? A.arDigits(value.replace(/h/g, ' س').replace(/m/g, ' د').replace(/s/g, ' ث')) : value;
  }
  /* where a time stands against now: the centre's eyebrow and line, and a short word for the lists */
  function state(w, now, next) {
    if (w.est && w.f0 <= now && now < w.t0)
      return {
        k: 'open',
        eb: A.T('Open now'),
        line: L('Adhān at ', 'أُذِّن ') + A.fmtTxt(w.f0),
        rel: L('Until the iqāmah', 'حتى الإقامة')
      };
    if (w.f0 <= now && now < w.t0)
      return {
        k: 'open',
        eb: A.T('Open now'),
        line: L('until ', 'حتى ') + A.fmtTxt(w.t0) + ' · ' + L(cd(w.t0 - now) + ' left', 'بقي ' + cd(w.t0 - now)),
        rel: L(cd(w.t0 - now) + ' left', 'بقي ' + cd(w.t0 - now))
      };
    if (w.f0 > now)
      return {
        k: 'next',
        eb: next ? A.T('Next') : A.keyAt(w.f0) === A.today() ? A.T('Later today') : A.T('Tomorrow'),
        line: A.fmtTxt(w.f0) + ' · ' + L('in ' + cd(w.f0 - now), 'بعد ' + cd(w.f0 - now)),
        rel: L('in ' + cd(w.f0 - now), 'بعد ' + cd(w.f0 - now))
      };
    return { k: 'past', eb: L('Window ended', 'انتهى الوقت'), line: span(w), rel: A.T('Passed') };
  }
  /* the dial is a 24-hour face read forward from now: each kind of time appears once, at its open or next
     occurrence, so every arc on the ring is one still to be met (an ended window returns only when a late link
     asks for it, held in place of its next occurrence). A window reaching past the face is drawn up to its edge. */
  function dayWindows(now, extra) {
    var k = A.keyAt(now),
      lim = now + 86400000,
      seen = {},
      all = [],
      keyOf2 = function (w) {
        return w.id + (w.p || '');
      };
    [-1, 0, 1, 2].forEach(function (d) {
      all = all.concat(windowsFor(A.shift(k, d)));
    });
    /* without an iqāmah schedule each prayer still has its time between the call and the iqāmah: it opens at the
       adhān, and its close is drawn about twenty minutes on and never spoken of as a time */
    if (!(S.iqama && S.iqama.on))
      [-1, 0, 1, 2].forEach(function (d) {
        var t = A.pday(A.shift(k, d));
        if (t)
          A.PRAYERS.forEach(function (p) {
            if (isFinite(t[p])) all.push({ id: 'iqamah', p: p, from: t[p], to: t[p] + 20 * MIN, est: true });
          });
      });
    all.sort(function (x, y) {
      return x.from - y.from;
    });
    if (extra && extra.to <= now) seen[keyOf2(extra)] = 1;
    var out = all
      .filter(function (w) {
        if (w.to <= now || w.from >= lim || seen[keyOf2(w)]) return false;
        seen[keyOf2(w)] = 1;
        return true;
      })
      .map(function (w) {
        return { id: w.id, p: w.p, est: w.est, from: w.from, to: Math.min(w.to, lim - 60000), f0: w.from, t0: w.to };
      });
    if (extra && extra.to <= now)
      out.push({ id: extra.id, p: extra.p, from: extra.from, to: extra.to, f0: extra.from, t0: extra.to });
    return out.sort(function (x, y) {
      return x.from - y.from;
    });
  }
  /* the time the dial rests on: the open one closing soonest, or else the next to open */
  function restIdx(ws, now) {
    var best = -1,
      i;
    for (i = 0; i < ws.length; i++)
      if (ws[i].f0 <= now && now < ws[i].t0 && (best < 0 || ws[i].t0 < ws[best].t0)) best = i;
    if (best >= 0) return best;
    for (i = 0; i < ws.length; i++) if (ws[i].f0 > now && (best < 0 || ws[i].f0 < ws[best].f0)) best = i;
    return best;
  }
  /* when nothing is open or still to come today, the panel holds the next time (tomorrow's), so it never vanishes */
  function ahead(now) {
    var n = A.answered(now).next;
    return n ? { id: n.id, p: n.p, from: n.from, to: n.to, f0: n.from, t0: n.to } : null;
  }
  function nextIdx(ws, now) {
    var best = -1;
    for (var i = 0; i < ws.length; i++) if (ws[i].f0 > now && (best < 0 || ws[i].f0 < ws[best].f0)) best = i;
    return best;
  }
  function refsHTML(i) {
    return i.refs
      .map(function (r, n) {
        var g = n === 0 ? A.grade(keyOf(i)) : '';
        return r.u
          ? '<a href="' +
              esc(r.u) +
              '" data-a="ext">' +
              ic('link', 'xs') +
              esc(r.l) +
              (g ? ' · ' + esc(g) : '') +
              '</a>'
          : '<a>' + esc(r.l) + '</a>';
      })
      .join('');
  }
  /* the centre: an eyebrow, a short name, what kind of time, and when; one line each, never reaching the hand */
  function centreHTML(w, now, next, fb) {
    var st = w ? state(w, now, next) : null;
    if (!w && fb)
      st = {
        eb: A.T('Next'),
        line: A.fmtTxt(fb.from) + ' · ' + L('in ' + cd(fb.from - now), 'بعد ' + cd(fb.from - now))
      };
    if (!st) return '';
    return (
      '<div class="dl-eb" data-k="eb">' +
      esc(st.eb) +
      '</div><div class="dl-t" data-k="t">' +
      esc(w ? shortT(w) : shortT(fb)) +
      '</div><div class="dl-k" data-k="k">' +
      esc(w && KIND[w.id] ? A.T(KIND[w.id]) : '') +
      '</div><div class="dl-s" data-k="s">' +
      esc(w && st.k === 'open' ? st.rel : st.line) +
      '</div>'
    );
  }
  /* the panel beside the dial: the time in full, its hours, and the Sunnah it comes from */
  function detHTML(w, now, next) {
    var i = A.answeredInfo(w.id),
      st = state(w, now, next);
    return (
      '<span class="badge b-s" style="--h:var(--' +
      i.h +
      ')">' +
      ic(i.ic, 's') +
      '</span><div class="grow"><div class="eyebrow" data-k="deb">' +
      esc(st.eb) +
      '</div><div class="dl-dt" aria-live="polite">' +
      esc(fullT(w)) +
      '</div><div class="dl-dm"><span>' +
      esc(span(w)) +
      '</span> · <span data-k="drel">' +
      esc(st.rel) +
      '</span></div>' +
      ddText(i) +
      '<div class="refs">' +
      refsHTML(i) +
      '</div></div>'
    );
  }
  /* the line under a time: in Arabic, the Prophet's ﷺ own words from the verified collection rather than a summary */
  function ddText(i) {
    var hk = '';
    (i.refs || []).some(function (r) {
      var key = r && r.u ? r.u.replace('https://sunnah.com/', '') : '';
      if (key && window.HADITH && window.HADITH[key]) hk = key;
      return !!hk;
    });
    var H = A.ar() && hk && window.HADITH[hk];
    if (H && H.ar) return '<p class="dl-dd" lang="ar">' + esc(H.ar) + '</p>';
    return '<p class="dl-dd">' + esc(A.T(i.d)) + '</p>';
  }
  /* what the hand carries round the ring: the sun by day, a crescent by night */
  function isDay(t, now) {
    return !!(t && now >= t.sunrise && now < t.maghrib);
  }
  function tip(t, now) {
    var y = DC - DR,
      rays = '';
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4,
        c = Math.cos(a),
        n = Math.sin(a);
      rays +=
        'M' +
        (DC + c * 6.1).toFixed(2) +
        ' ' +
        (y + n * 6.1).toFixed(2) +
        'L' +
        (DC + c * 7.9).toFixed(2) +
        ' ' +
        (y + n * 7.9).toFixed(2);
    }
    return (
      '<circle cx="' +
      DC +
      '" cy="' +
      y +
      '" r="10.5" class="dl-seat"/><g class="dl-tip ' +
      (isDay(t, now) ? 'sun' : 'moon') +
      '" data-dl-tip><path class="dl-rays" d="' +
      rays +
      '"/><circle class="dl-disc" cx="' +
      DC +
      '" cy="' +
      y +
      '" r="4.4"/><path class="dl-cres" d="M' +
      (DC + 2.2) +
      ' ' +
      (y - 5.6) +
      'a6 6 0 1 0 3.6 7.9a5 5 0 1 1 -3.6 -7.9z"/></g>'
    );
  }
  function dial(k, now, a, extra) {
    var ws = dayWindows(now, extra),
      rest = restIdx(ws, now),
      nx = nextIdx(ws, now),
      s =
        '<g aria-hidden="true"><circle cx="' +
        DC +
        '" cy="' +
        DC +
        '" r="' +
        DR +
        '" class="dl-trk"/><circle cx="' +
        DC +
        '" cy="' +
        DC +
        '" r="' +
        (DR - 18) +
        '" class="dl-in"/>';
    /* the ring itself is the day: warm from sunrise to Maghrib, night for the rest */
    var td = A.pday(k);
    if (td && isFinite(td.sunrise) && isFinite(td.maghrib))
      s +=
        '<path d="' +
        darc(hourOf(td.maghrib), hourOf(td.sunrise), DR) +
        '" class="dl-sky night"/><path d="' +
        darc(hourOf(td.sunrise), hourOf(td.maghrib), DR) +
        '" class="dl-sky"/>';
    for (var hr = 0; hr < 24; hr++) {
      var big = hr % 6 === 0,
        p = dpt(hr, DR - 11),
        q = dpt(hr, DR - (big ? 18 : 15));
      s +=
        '<line x1="' +
        p[0].toFixed(1) +
        '" y1="' +
        p[1].toFixed(1) +
        '" x2="' +
        q[0].toFixed(1) +
        '" y2="' +
        q[1].toFixed(1) +
        '" class="dl-tk' +
        (big ? ' big' : '') +
        '"/>';
    }
    /* midnight and noon are named; the quarter ticks mark 06 and 18, leaving the centre's words room */
    [
      [0, '00'],
      [12, '12']
    ].forEach(function (l) {
      var p = dpt(l[0], DR - 29);
      s +=
        '<text x="' +
        p[0].toFixed(1) +
        '" y="' +
        (p[1] + 4).toFixed(1) +
        '" class="dl-hr">' +
        (A.ar() ? A.arDigits(l[1]) : l[1]) +
        '</text>';
    });
    /* the astrolabe ring turns slowly; the glow and the halo glide to the time spoken of */
    s += '<g class="dl-orbit"><circle cx="' + DC + '" cy="' + DC + '" r="' + ORB + '" class="dl-orb-r"/>';
    for (var si = 0; si < 8; si++) {
      var sp = dpt(si * 3 + 1.5, ORB);
      s +=
        '<circle cx="' +
        sp[0].toFixed(1) +
        '" cy="' +
        sp[1].toFixed(1) +
        '" r="' +
        (si % 2 ? 0.9 : 1.5) +
        '" class="dl-star"/>';
    }
    s +=
      '</g><circle cx="' +
      DC +
      '" cy="' +
      DC +
      '" r="' +
      DR +
      '" class="dl-glow" data-dl-glow/><circle cx="' +
      DC +
      '" cy="' +
      DC +
      '" r="' +
      ORB +
      '" class="dl-halo" data-dl-halo/></g>';
    /* each prayer keeps its place on the ring: a capsule at its time with a soft trail after it. They only mark the
       prayers; they are not windows of their own, so nothing counts down to them or lists them. With an iqāmah
       schedule the real adhān-to-iqāmah window is drawn in the capsule's place. */
    var labs = [],
      pt = A.pday(k);
    if (pt)
      A.PRAYERS.forEach(function (p, j) {
        if (!isFinite(pt[p])) return;
        var iq = ws.filter(function (w) {
            return w.id === 'iqamah' && w.p === p;
          })[0],
          h0 = hourOf(pt[p]),
          h1 = iq ? hourOf(iq.to) : h0 + 1 / 3;
        s +=
          '<g aria-hidden="true" class="dl-mk"><path d="' +
          darc(h1, h1 + 5 / 12, DR) +
          '" class="dl-w after" style="--i:' +
          j +
          '" pathLength="100"/>' +
          (iq ? '' : '<path d="' + darc(h0, h1, DR) + '" class="dl-w mark" style="--i:' + j + '" pathLength="100"/>') +
          '</g>';
        if (!iq) labs.push([h0 + 0.15, A.T(P.NAMES[p]), '', null]);
      });
    /* fasting and Laylat al-Qadr lie on an inner band; the shorter windows on the ring itself. Each is a button. */
    ws.forEach(function (w, i) {
      var inner = w.id === 'fasting' || w.id === 'qadr' || w.id === 'arafah',
        r = inner ? DR - 18 : DR,
        open = a.open.some(function (o) {
          return o.id === w.id && o.from === w.f0;
        }),
        h0 = hourOf(w.from),
        h1 = hourOf(w.to),
        /* a long window's rounded ends are drawn inside its own time, so they never run into the next one */
        cap = ((inner ? 2.5 : 6) / r) * (24 / (2 * Math.PI)),
        len = (h1 - h0 + 24) % 24;
      if (len > cap * 3) {
        h0 += cap;
        h1 -= cap;
      }
      var d = darc(h0, h1, r),
        /* an open window burns down like a fuse: lit from the hand to its end, a faint thread where it has been */
        live = w.from <= now && now < w.to;
      s +=
        '<g class="dl-win' +
        (i === rest ? ' sel' : '') +
        '" role="button" tabindex="0" aria-pressed="false" data-w="' +
        i +
        '" aria-label="' +
        esc(fullT(w) + ', ' + span(w)) +
        '"><path d="' +
        d +
        '" class="dl-hit"/>' +
        (live
          ? '<path d="' +
            spentArc(h0, now, r) +
            '" class="dl-w spent ' +
            w.id +
            (inner ? ' inner' : '') +
            '" data-spent="' +
            h0.toFixed(4) +
            '" data-r="' +
            r +
            '" style="--i:' +
            i +
            '" pathLength="100"/>'
          : '') +
        '<path d="' +
        (live ? leftArc(now, h1, r) : d) +
        '" class="dl-w ' +
        w.id +
        (inner ? ' inner' : '') +
        (open ? ' open' : '') +
        '"' +
        (live ? ' data-left="' + h1.toFixed(4) + '" data-r="' + r + '"' : '') +
        ' style="--i:' +
        i +
        '" pathLength="100"/>' +
        '</g>';
      if (w.id === 'iqamah') labs.push([hourOf(w.from) + 0.15, A.T(P.NAMES[w.p]), '', i]);
      if (w.id === 'third' && w.to - w.from > 40 * 60000)
        labs.push([(hourOf(w.from) + hourOf(w.to)) / 2, A.T('Last third'), 'third', i]);
    });
    /* labels closer than an hour and a half step out to a second ring, so far north and far south they never collide */
    labs.sort(function (x, y) {
      return x[0] - y[0];
    });
    var lastH = -9,
      lastOut = false,
      lt = '';
    labs.forEach(function (l) {
      var out = l[0] - lastH < 1.5 && !lastOut;
      lt += dlabel(l[0], l[1], l[2] + (l[3] === rest ? ' sel' : ''), out ? 17 : 0, l[3]);
      lastH = l[0];
      lastOut = out;
    });
    s += '<g aria-hidden="true">' + lt + '<path class="dl-wait" data-dl-wait/>';
    /* the golden bead marks the time spoken of; the small one counts the seconds; the hand marks now on the ring */
    s +=
      '<g class="dl-bead" data-dl-bead><circle cx="' +
      DC +
      '" cy="' +
      (DC - ORB) +
      '" r="3.4"/></g><g class="dl-sec" data-dl-sec><circle cx="' +
      DC +
      '" cy="' +
      (DC - ORB) +
      '" r="1.7"/></g><g class="dl-hand" data-dl-hand style="transform:rotate(' +
      ((hourOf(now) / 24) * 360).toFixed(2) +
      'deg)"><line x1="' +
      DC +
      '" y1="' +
      (DC - HAND0) +
      '" x2="' +
      DC +
      '" y2="' +
      (DC - DR + 11) +
      '"/>' +
      tip(td, now) +
      '</g></g>';
    var w0 = rest >= 0 ? ws[rest] : null,
      rows = ws
        .map(function (w, i) {
          if (w.id === 'after') return '';
          var st = state(w, now, i === nx);
          return (
            '<button type="button" class="dl-row ' +
            st.k +
            (i === rest ? ' sel' : '') +
            '" data-w="' +
            i +
            '" aria-pressed="false"><i class="dot ' +
            w.id +
            '"></i><span class="n">' +
            esc(shortT(w)) +
            '</span><span class="m">' +
            esc(span(w)) +
            '</span><span class="r" data-r>' +
            esc(st.rel) +
            '</span></button>'
          );
        })
        .join('');
    return (
      '<div class="card ans-dial dk-span" data-dl><div class="dl-grid"><div class="dl-stage"><div class="dl-wrap"><svg viewBox="0 0 ' +
      DC * 2 +
      ' ' +
      DC * 2 +
      '" role="group" aria-label="' +
      esc(
        L(
          'Times of acceptance over the next 24 hours, as a dial',
          'أوقات الإجابة في الساعات الأربع والعشرين القادمة على هيئة مؤشر'
        )
      ) +
      '">' +
      s +
      '</svg><div class="dl-c" data-dl-c>' +
      centreHTML(w0, now, rest === nx, a.next) +
      '</div></div></div><div class="dl-side">' +
      (w0 || ahead(now)
        ? '<div class="dl-det h-' +
          A.answeredInfo((w0 || ahead(now)).id).h +
          '" data-dl-det>' +
          detHTML(w0 || ahead(now), now, w0 ? rest === nx : true) +
          '</div>'
        : '<div class="dl-det" data-dl-det hidden></div>') +
      (rows
        ? '<div class="dl-list" role="group" aria-label="' +
          esc(L('The next 24 hours', 'الساعات الأربع والعشرون القادمة')) +
          '"><div class="eyebrow">' +
          esc(L('The next 24 hours', 'الساعات الأربع والعشرون القادمة')) +
          '</div>' +
          rows +
          '</div>'
        : '') +
      '<div class="dl-leg"><span><i class="iq"></i>' +
      A.T('Between the adhān and the iqāmah') +
      '</span><span><i class="th"></i>' +
      A.T('The last third of the night') +
      '</span>' +
      [
        ['friday', 'fr', 'The final hour of Friday'],
        ['fasting', 'fa', 'While you are fasting'],
        ['arafah', 'fa', 'The Day of ʿArafah'],
        ['qadr', 'qd', 'Laylat al-Qadr']
      ]
        .filter(function (x) {
          return ws.some(function (w) {
            return w.id === x[0];
          });
        })
        .map(function (x) {
          return '<span><i class="' + x[1] + '"></i>' + A.T(x[2]) + '</span>';
        })
        .join('') +
      '</div></div></div></div>'
    );
  }
  var tallKey = '',
    tallPx = '';
  /* the dial, alive: built once per drawing of the page, then moved by the clock and by the hand that explores it */
  function bindDial(root, extra) {
    var ws = dayWindows(Date.now(), extra),
      q = function (s) {
        return root.querySelector(s);
      },
      all = function (s) {
        return Array.prototype.slice.call(root.querySelectorAll(s));
      },
      hand = q('[data-dl-hand]'),
      sec = q('[data-dl-sec]'),
      halo = q('[data-dl-halo]'),
      glow = q('[data-dl-glow]'),
      bead = q('[data-dl-bead]'),
      cEl = q('[data-dl-c]'),
      tipEl = q('[data-dl-tip]'),
      wait = q('[data-dl-wait]'),
      det = q('[data-dl-det]'),
      wins = all('.dl-win'),
      marks = all('[data-w]'),
      spent = all('[data-spent]'),
      left = all('[data-left]'),
      rows = all('.dl-row'),
      hover = null,
      shown = -2,
      shownNext = null,
      shownPin = -2,
      lastMin = -1,
      leaveT = 0,
      ang = {},
      CO = 2 * Math.PI * ORB,
      CR = 2 * Math.PI * DR;
    if (!hand || !cEl) return { live: function () {} };
    /* the panel holds the height of its tallest time, so moving across the dial changes only its words, never the
       page beneath it; measured on hidden copies at the panel's own width, all in one layout, and again whenever that
       width changes */
    var sideW = -1;
    function steady() {
      if (!det || !det.parentNode) return;
      var wd = det.parentNode.clientWidth;
      if (!wd || wd === sideW) return;
      sideW = wd;
      /* a redraw of the same page has the same tallest panel */
      var html = document.documentElement,
        known = [
          wd,
          html.lang,
          html.className,
          html.getAttribute('style'),
          A.today(),
          ws
            .map(function (w) {
              return w.id + (w.p || '');
            })
            .join()
        ].join('|');
      if (known === tallKey) {
        det.style.minHeight = tallPx;
        return;
      }
      var box = document.createElement('div'),
        now = Date.now(),
        seen = {};
      box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:' + wd + 'px';
      ws.concat(ahead(now) || []).forEach(function (w) {
        var k = w.id + '|' + (w.p || '');
        if (seen[k]) return;
        seen[k] = 1;
        var m = det.cloneNode(false);
        m.removeAttribute('data-dl-det');
        m.hidden = false;
        m.style.cssText = 'min-height:0';
        m.className = 'dl-det h-' + A.answeredInfo(w.id).h;
        m.innerHTML = detHTML(w, now, true);
        box.appendChild(m);
      });
      det.parentNode.appendChild(box);
      var mx = [].reduce.call(
        box.children,
        function (n, m) {
          return Math.max(n, m.offsetHeight);
        },
        0
      );
      box.remove();
      if (!mx) return;
      det.style.minHeight = tallPx = mx + 'px';
      tallKey = known;
    }
    steady();
    var ro = null;
    if (det && window.ResizeObserver) {
      ro = new ResizeObserver(steady);
      ro.observe(det.parentNode);
    }
    /* turn to the nearest equal angle (monotonically forward for seconds); snap silently on big jumps (e.g. tab wake-up) */
    function spin(el, name, deg) {
      if (!el) return;
      var last = ang[name];
      if (last != null) {
        if (name === 'sec') {
          while (deg < last) deg += 360;
          if (deg - last > 30) {
            el.style.transition = 'none';
            ang[name] = deg % 360;
            el.style.transform = 'rotate(' + ang[name].toFixed(3) + 'deg)';
            void el.offsetWidth;
            el.style.transition = '';
            return;
          }
        } else {
          deg += 360 * Math.round((last - deg) / 360);
        }
      }
      if (last != null && Math.abs(last - deg) < 0.001) return;
      ang[name] = deg;
      el.style.transform = 'rotate(' + deg.toFixed(3) + 'deg)';
    }
    function arcTo(el, name, w, C) {
      if (!el) return;
      var h0 = hourOf(w.from),
        len = (hourOf(w.to) - h0 + 24) % 24 || 0.12;
      el.style.strokeDasharray = Math.max((len / 24) * C, 3).toFixed(2) + ' ' + C.toFixed(2);
      spin(el, name, (h0 / 24) * 360 - 90);
    }
    function text(el, v) {
      if (el && el.textContent !== v) el.textContent = v;
    }
    function pinIdx() {
      if (!dlPin) return null;
      for (var i = 0; i < ws.length; i++) if (wkey(ws[i]) === dlPin) return i;
      return null;
    }
    function paint(now, force) {
      var min = Math.floor(now / 60000),
        resting = document.documentElement.classList.contains('rest');
      if (resting && !force && min === lastMin) return;
      lastMin = min;
      spent.forEach(function (g) {
        var d = spentArc(+g.getAttribute('data-spent'), now, +g.getAttribute('data-r'));
        if (g.getAttribute('d') !== d) g.setAttribute('d', d);
      });
      left.forEach(function (g) {
        var d = leftArc(now, +g.getAttribute('data-left'), +g.getAttribute('data-r'));
        if (g.getAttribute('d') !== d) g.setAttribute('d', d);
      });
      var rest = restIdx(ws, now),
        nx = nextIdx(ws, now),
        pin = pinIdx(),
        sel = hover != null ? hover : pin != null ? pin : rest,
        w = sel >= 0 ? ws[sel] : null;
      spin(hand, 'hand', ((hourOf(now) + (now % 60000) / 3600000) / 24) * 360);
      spin(sec, 'sec', ((now % 60000) / 60000) * 360);
      if (tipEl) {
        var sun = isDay(A.pday(A.today()), now);
        tipEl.classList.toggle('sun', sun);
        tipEl.classList.toggle('moon', !sun);
      }
      /* the wait: a thread of points from the hand to the time spoken of, while that is still to come */
      if (wait) {
        var gap = w && w.f0 > now ? (hourOf(w.from) - nowH(now) + 24) % 24 : 0,
          wd = gap > 0.7 && gap < 23 ? darc(nowH(now) + 0.42, hourOf(w.from) - 0.25, DR) : '';
        if (wait.getAttribute('d') !== wd) wait.setAttribute('d', wd);
        /* where the hand already stands, the bead has nothing to point at */
        var far = w
          ? Math.abs(((hourOf(w.from) + ((hourOf(w.to) - hourOf(w.from) + 24) % 24) / 2 - nowH(now) + 36) % 24) - 12)
          : 9;
        root.classList.toggle('dl-near', far < 1.1);
      }
      if (pin !== shownPin) {
        shownPin = pin;
        marks.forEach(function (m) {
          var i = +m.getAttribute('data-w');
          if (m.hasAttribute('aria-pressed')) m.setAttribute('aria-pressed', String(i === pin));
        });
        root.classList.toggle('dl-held', pin != null);
      }
      if (sel !== shown || (sel === nx) !== shownNext) {
        var swap = sel !== shown && shown !== -2;
        shown = sel;
        shownNext = sel === nx;
        marks.forEach(function (m) {
          var i = +m.getAttribute('data-w');
          m.classList.toggle('sel', i === sel);
        });
        root.classList.toggle('dl-none', !w);
        if (w) {
          var wh = A.answeredInfo(w.id).h;
          root.style.setProperty('--dl-h', 'var(--' + wh + ', var(--gold2))');
          arcTo(halo, 'halo', w, CO);
          arcTo(glow, 'glow', w, CR);
          var h0 = hourOf(w.from),
            mid = h0 + ((hourOf(w.to) - h0 + 24) % 24) / 2;
          spin(bead, 'bead', (mid / 24) * 360);
          cEl.innerHTML = centreHTML(w, now, sel === nx);
          if (swap) {
            cEl.classList.remove('swap');
            void cEl.offsetWidth;
            cEl.classList.add('swap');
            if (wait) {
              wait.classList.remove('go');
              void root.offsetWidth;
              wait.classList.add('go');
            }
          }
          root.classList.toggle('dl-open', w.from <= now && now < w.to);
          if (det) {
            det.hidden = false;
            det.className = 'dl-det h-' + wh + (swap ? ' swap' : '');
            det.innerHTML = detHTML(w, now, sel === nx);
          }
        } else {
          root.style.removeProperty('--dl-h');
          cEl.innerHTML = centreHTML(null, now, false, A.answered(now).next);
          var aw = ahead(now);
          if (det && aw) {
            det.hidden = false;
            det.className = 'dl-det h-' + A.answeredInfo(aw.id).h + (swap ? ' swap' : '');
            det.innerHTML = detHTML(aw, now, true);
          } else if (det) det.hidden = true;
        }
      }
      /* the words that change with the clock */
      if (w) {
        var st = state(w, now, sel === nx);
        text(cEl.querySelector('[data-k="eb"]'), st.eb);
        text(cEl.querySelector('[data-k="s"]'), st.k === 'open' ? st.rel : st.line);
        if (det) {
          text(det.querySelector('[data-k="deb"]'), st.eb);
          text(det.querySelector('[data-k="drel"]'), st.rel);
        }
      } else {
        var fb = A.answered(now).next;
        if (fb && det) text(det.querySelector('[data-k="drel"]'), state(ahead(now), now, true).rel);
        if (fb)
          text(
            cEl.querySelector('[data-k="s"]'),
            A.fmtTxt(fb.from) + ' · ' + L('in ' + cd(fb.from - now), 'بعد ' + cd(fb.from - now))
          );
      }
      rows.forEach(function (r) {
        var i = +r.getAttribute('data-w'),
          s2 = state(ws[i], now, i === nx);
        text(r.querySelector('[data-r]'), s2.rel);
        r.classList.toggle('open', s2.k === 'open');
        r.classList.toggle('past', s2.k === 'past');
      });
    }
    function idxOf(t) {
      var m = t && t.closest && t.closest('[data-w]');
      return m && root.contains(m) ? +m.getAttribute('data-w') : null;
    }
    function look(i) {
      clearTimeout(leaveT);
      if (hover === i) return;
      hover = i;
      paint(Date.now(), true);
    }
    /* away from every time: a moment's grace, so crossing from one arc to the next does not flicker home */
    function away() {
      clearTimeout(leaveT);
      leaveT = setTimeout(function () {
        if (hover == null) return;
        hover = null;
        paint(Date.now(), true);
      }, 160);
    }
    function hold(i) {
      var pin = pinIdx();
      dlPin = i == null || pin === i ? null : wkey(ws[i]);
      if (!dlPin) hover = null;
      paint(Date.now(), true);
    }
    root.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var i = idxOf(e.target);
      if (i != null) look(i);
    });
    root.addEventListener('pointerout', function (e) {
      if (e.pointerType === 'touch' || idxOf(e.target) == null || idxOf(e.relatedTarget) != null) return;
      away();
    });
    root.addEventListener('focusin', function (e) {
      var i = idxOf(e.target);
      if (i != null) look(i);
    });
    root.addEventListener('focusout', function (e) {
      if (idxOf(e.relatedTarget) == null) away();
    });
    root.addEventListener('click', function (e) {
      var i = idxOf(e.target);
      if (i != null) hold(i);
      else if (e.target.closest && e.target.closest('.dl-wrap') && dlPin) hold(null);
    });
    root.addEventListener('keydown', function (e) {
      var t = e.target,
        i = idxOf(t);
      if (e.key === 'Escape' && dlPin) {
        hold(null);
        return;
      }
      if (i == null || !t.classList.contains('dl-win')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        hold(i);
      } else if (/^Arrow/.test(e.key)) {
        /* the arrows walk round the day; in Arabic the sideways ones follow the reading direction */
        var fwd = e.key === 'ArrowDown' || e.key === (A.ar() ? 'ArrowLeft' : 'ArrowRight'),
          back = e.key === 'ArrowUp' || e.key === (A.ar() ? 'ArrowRight' : 'ArrowLeft');
        if (!fwd && !back) return;
        e.preventDefault();
        var n = wins[(wins.indexOf(t) + (fwd ? 1 : -1) + wins.length) % wins.length];
        if (n) n.focus();
      }
    });
    paint(Date.now(), true);
    /* glides only once the dial stands where it should, so it never spins in from midnight */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.classList.add('dl-ready');
      });
    });
    return {
      live: function (t) {
        paint(t);
      },
      destroy: function () {
        clearTimeout(leaveT);
        if (ro) {
          ro.disconnect();
          ro = null;
        }
      }
    };
  }

  A.V.answered = function (params) {
    var a = A.answered(),
      now = Date.now(),
      k = A.today(),
      pin = params && /^([a-z]+):([0-9]{1,15})$/.exec(params[0] || ''),
      selected = null;
    if (pin && S.loc && isFinite(new Date(+pin[2]).getTime())) {
      var day = A.keyAt(+pin[2]);
      selected = windowsFor(day)
        .concat(windowsFor(A.shift(day, 1)), windowsFor(A.shift(day, -1)))
        .find(function (w) {
          return A.answerRoute(w) === 'answered/' + pin[0];
        });
    }
    if ((pin ? pin[0] : '') !== dlRoute) {
      dlRoute = pin ? pin[0] : '';
      dlPin = selected ? dlRoute : null;
    }
    var h =
      A.back('Today', '#/') +
      '<header class="top"><div class="tt"><div class="eyebrow">From the Sunnah</div><h1 class="no-tr">' +
      (A.ar() ? 'أوقات يُرجى فيها <em>إجابة الدعاء</em>' : 'Times to <em>make duʿāʾ</em>') +
      '</h1></div></header>';
    if (!S.loc)
      h +=
        '<div class="card col"><p class="muted small">Set your location to see these times live.</p><a class="btn pri sm" href="#/location">Set location</a></div>';
    else {
      h += dial(k, now, a, selected);
      if (pin && !selected)
        h +=
          '<p class="muted small">' +
          L('That window is unavailable for your current timetable.', 'هذا الوقت غير متاح في جدولك الحالي.') +
          '</p>';
      if (!(S.iqama && S.iqama.on))
        h +=
          '<a class="moon-note" href="#/settings/prayer">' +
          L('Set your masjid’s iqāmah times', 'اضبط أوقات الإقامة في مسجدك') +
          '</a>';
      if (window.ADHKAR_IOS)
        h +=
          '<div class="card set"><div class="grow"><b>' +
          L('Live Activity', 'نشاط مباشر') +
          '</b><div class="s">' +
          L(
            'Show active windows on the Lock Screen when iOS allows it.',
            'أظهر الأوقات الجارية على شاشة القفل عندما يسمح iOS.'
          ) +
          '</div></div>' +
          A.sw(!!S.prefs.duaLive, 'answer-live-activity') +
          '</div>';
      var overlay = A.answerOverlaySettings();
      if (overlay) h += '<div class="card">' + overlay + '</div>';
      if (A.pday(A.today()).polar)
        h +=
          '<p class="muted small">' +
          L('Sunset and dawn are estimated for this location.', 'الغروب والفجر تقديريان لهذا الموقع.') +
          '</p>';
    }
    if (a.open.length)
      h +=
        '<div class="sec"><h2>Open now</h2></div><div class="col">' +
        a.open
          .map(function (w) {
            var i = A.answeredInfo(w.id);
            return card(i, '<span class="chip on">' + ic('clock', 'xs') + 'until ' + A.fmtTxt(w.to) + '</span>', true);
          })
          .join('') +
        '</div>';
    /* what is said of each stays folded under its name: a list to look over, not a wall to scroll past */
    var yearly = TIMED.filter(function (i) {
      return !a.open.some(function (w) {
        return w.id === i.id;
      });
    });
    h += folds('Times through the year', yearly) + folds('At any moment', ANYTIME);
    /* the dial's own times, those open and those ahead: when one opens, closes or comes onto the face, all is drawn again */
    var openKey = function (t) {
        return (
          A.answered(t)
            .open.map(function (w) {
              return w.id + w.from;
            })
            .join() +
          '|' +
          dayWindows(t, selected)
            .map(function (w) {
              return w.id + (w.p || '') + w.f0 + (w.f0 <= t ? 'o' : '');
            })
            .join()
        );
      },
      key0 = openKey(now),
      live = function (el) {
        var d = el.querySelector('[data-dl]');
        if (!d) return null;
        if (!d._dl) d._dl = bindDial(d, selected);
        return d._dl;
      };
    return {
      html: h,
      title: 'Answered duʿāʾ',
      tab: 0,
      mount: function (el) {
        live(el);
      },
      unmount: function (el) {
        var d = el && el.querySelector('[data-dl]');
        if (d && d._dl && d._dl.destroy) d._dl.destroy();
      },
      /* the dial moves with the clock in place; only when a time opens or closes is the page drawn again */
      tick: function (el) {
        var t = Date.now();
        /* a time opened or closed: the dial and Open now are drawn again together */
        if (openKey(t) !== key0) {
          var focused = document.activeElement;
          var targetIndex = focused && focused.matches('.dl-win, .dl-row') ? focused.getAttribute('data-w') : null;
          var targetClass = focused && focused.classList.contains('dl-row') ? '.dl-row' : '.dl-win';
          A.rerender();
          if (targetIndex != null) {
            var target = el.querySelector(targetClass + '[data-w="' + targetIndex + '"]');
            if (target) target.focus({ preventScroll: true });
          }
          return;
        }
        var d = live(el);
        if (d) d.live(t);
      }
    };
  };
  function folds(title, list) {
    return (
      '<div class="sec"><h2>' +
      title +
      '</h2></div><div class="card pad0 ans-folds">' +
      list
        .map(function (i) {
          return (
            '<details class="h-' +
            (i.h || 'gold') +
            '"><summary class="li"><span class="badge b-s">' +
            ic(i.ic, 's') +
            '</span><b class="grow">' +
            esc(i.t) +
            '</b>' +
            ic('down', 's') +
            '</summary><div class="af-b">' +
            A.said(keyOf(i), i.d) +
            '<div class="refs">' +
            (i.href
              ? '<a class="chip on" href="' + i.href + '">Open the remembrance' + ic('right', 'xs') + '</a>'
              : '') +
            refsHTML(i) +
            '</div></div></details>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function card(i, extra, live) {
    return (
      '<div class="card col h-' +
      (i.h || 'gold') +
      (live ? ' glowcard' : '') +
      '"><div class="row" style="align-items:flex-start"><span class="badge b-s">' +
      ic(i.ic, 's') +
      '</span><div class="grow"><div style="font-weight:700;font-size:15px">' +
      esc(i.t) +
      '</div>' +
      A.saidFold(keyOf(i), i.d) +
      '</div></div>' +
      (extra ? '<div class="refs">' + extra + '</div>' : '') +
      '<div class="refs">' +
      refsHTML(i) +
      '</div></div>'
    );
  }

  /* ---------- small deeds, big rewards ---------- */
  var DEEDS = [
    {
      id: 'dhikr_jihad',
      g: 'Remembrance',
      t: 'Remembrance of Allah, better than gold and jihād',
      r: 'Better than spending gold and silver, and better than meeting your enemy in battle.',
      refs: [sn('Tirmidhī 3377 · Ṣaḥīḥ', 'tirmidhi:3377')],
      go: '#/tracker'
    },
    {
      id: 'morning_adad',
      g: 'Remembrance',
      t: 'Four phrases three times after Fajr',
      r: 'Subḥānallāhi wa bi-ḥamdihī ʿadada khalqih… outweighs a whole morning of remembrance.',
      refs: [sn('Muslim 2726', 'muslim:2726')],
      go: '#/c/morning'
    },
    {
      id: 'subhan100',
      g: 'Remembrance',
      t: 'Subḥānallāhi wa biḥamdih, 100 times',
      r: 'Sins are wiped away, even if they are like the foam of the sea.',
      refs: [sn('Bukhārī 6405', 'bukhari:6405')],
      go: '#/tracker'
    },
    {
      id: 'tahlil100',
      g: 'Remembrance',
      t: 'Lā ilāha illallāhu waḥdah… 100 times',
      r: 'Like freeing ten slaves, a hundred good deeds written, a hundred sins erased, and protection from Shayṭān until evening.',
      refs: [sn('Bukhārī 6403', 'bukhari:6403')],
      go: '#/r/quick/2'
    },
    {
      id: 'tasbih100',
      g: 'Remembrance',
      t: 'Subḥānallāh, 100 times',
      r: 'A thousand good deeds are written or a thousand sins removed.',
      refs: [sn('Muslim 2698', 'muslim:2698')],
      go: '#/tracker'
    },
    {
      id: 'twowords',
      g: 'Remembrance',
      t: 'Two words light on the tongue',
      r: 'Subḥānallāhi wa biḥamdih, subḥānallāhil-ʿaẓīm: heavy on the scale and beloved to the Most Merciful.',
      refs: [sn('Bukhārī 6406', 'bukhari:6406')],
      go: '#/r/quick/0'
    },
    {
      id: 'salawat',
      g: 'Remembrance',
      t: 'Send ṣalawāt on the Prophet ﷺ',
      r: 'Whoever sends one, Allah sends ten upon him.',
      refs: [sn('Muslim 408', 'muslim:408')],
      go: '#/tracker'
    },
    {
      id: 'ikhlas',
      g: 'Qurʾān',
      t: 'Recite Sūrat al-Ikhlāṣ',
      r: 'It is equal to a third of the Qurʾān.',
      refs: [sn('Bukhārī 5013', 'bukhari:5013')]
    },
    {
      id: 'kursi',
      g: 'Qurʾān',
      t: 'Āyat al-Kursī before sleep',
      r: 'A guardian from Allah stays with you and no devil comes near until morning.',
      refs: [sn('Bukhārī 2311', 'bukhari:2311')],
      go: '#/r/sleep/1'
    },
    {
      id: 'wudu',
      g: 'Prayer',
      t: 'The testimony after wuḍūʾ',
      r: 'The eight gates of Paradise are opened; enter by whichever you wish.',
      refs: [sn('Muslim 234', 'muslim:234')],
      go: '#/r/daily/1'
    },
    {
      id: 'rawatib',
      g: 'Prayer',
      t: 'Twelve voluntary rakʿahs a day',
      r: 'A house is built for you in Paradise.',
      refs: [sn('Muslim 728', 'muslim:728')]
    },
    {
      id: 'jamaah',
      g: 'Prayer',
      t: 'ʿIshāʾ and Fajr in congregation',
      r: 'ʿIshāʾ is like praying half the night; with Fajr, like praying the whole night.',
      refs: [sn('Muslim 656', 'muslim:656')]
    },
    {
      id: 'duha',
      g: 'Prayer',
      t: 'Two rakʿahs of Ḍuḥā',
      r: 'They suffice for the charity due on every joint of your body.',
      refs: [sn('Muslim 720', 'muslim:720')],
      go: '#/duha'
    },
    {
      id: 'adhan',
      g: 'Prayer',
      t: 'The duʿāʾ after the adhān',
      r: 'The Prophet’s ﷺ intercession becomes due for you.',
      refs: [sn('Bukhārī 614', 'bukhari:614')],
      go: '#/r/adhan/3'
    },
    {
      id: 'three',
      g: 'Fasting',
      t: 'Fast three days each month',
      r: 'Like fasting the whole year.',
      refs: [sn('Bukhārī 1981', 'bukhari:1981')],
      go: '#/calendar'
    },
    {
      id: 'parents_jihad',
      g: 'Family',
      t: 'Serve your parents, your jihād is in them',
      r: 'A man asked permission for jihād. The Prophet ﷺ asked: “Are your parents alive?” He said yes. He said: “Then strive in their service.”',
      refs: [sn('Bukhārī 3004', 'bukhari:3004')]
    },
    {
      id: 'parents_mother',
      g: 'Family',
      t: 'Honour your mother, then your father',
      r: '“Who is most deserving of my good companionship?” He ﷺ said “Your mother” three times, then “Your father.”',
      refs: [sn('Bukhārī 5971', 'bukhari:5971')]
    },
    {
      id: 'kinship',
      g: 'Family',
      t: 'Keep ties of kinship',
      r: 'Whoever loves to have his provision expanded and his lifespan extended, let him uphold the ties of kinship.',
      refs: [sn('Bukhārī 5986', 'bukhari:5986')]
    },
    {
      id: 'charity_forgive',
      g: 'Character',
      t: 'Give, forgive, and be humble for Allah',
      r: 'Charity never decreases wealth, forgiveness only increases honour, and humility for Allah only raises one’s rank.',
      refs: [sn('Muslim 2588', 'muslim:2588')]
    },
    {
      id: 'smile',
      g: 'Character',
      t: 'Smile at your brother or sister',
      r: 'Your smile is charity.',
      refs: [sn('Tirmidhī 1956', 'tirmidhi:1956')]
    },
    {
      id: 'path',
      g: 'Character',
      t: 'Remove something harmful from the path',
      r: 'A man was forgiven for moving a thorny branch off the road.',
      refs: [sn('Bukhārī 652', 'bukhari:652')]
    },
    {
      id: 'sick',
      g: 'Character',
      t: 'Visit someone who is ill',
      r: 'You remain in the harvest of Paradise until you return.',
      refs: [sn('Muslim 2568', 'muslim:2568')]
    },
    {
      id: 'date',
      g: 'Character',
      t: 'Give charity, even half a date',
      r: 'Shield yourself from the Fire, even with half a date.',
      refs: [sn('Bukhārī 1417', 'bukhari:1417')]
    },
    {
      id: 'small',
      g: 'Character',
      t: 'Never belittle a good deed',
      r: 'Even meeting your brother with a cheerful face.',
      refs: [sn('Muslim 2626', 'muslim:2626')]
    }
  ];
  A.DEEDS = DEEDS;
  function doneToday() {
    return (S.deeds || {})[A.today()] || {};
  }
  A.V.deeds = function () {
    S.deeds = S.deeds || {};
    var d = doneToday(),
      n = Object.keys(d).length,
      groups = [],
      last = '';
    var streak = 0,
      k = A.today();
    if (!S.deeds[k]) k = A.shift(k, -1);
    while (S.deeds[k] && streak < 999) {
      streak++;
      k = A.shift(k, -1);
    }
    var h =
      A.back('Adhkār', '#/adhkar') +
      '<header class="top"><div class="tt"><div class="eyebrow">Little deeds, great rewards</div><h1 class="no-tr">' +
      (A.ar() ? 'أعمال <em>يسيرة</em>' : 'Small <em>deeds</em>') +
      '</h1></div></header>';
    h +=
      '<div class="card row h-rose" style="gap:16px">' +
      A.ring(n / DEEDS.length, 64, '<b style="font-size:16px;color:var(--t1)">' + n + '</b>', 'var(--rose)', 4) +
      '<div class="grow"><div style="font-weight:700;font-size:16px">' +
      (n ? n + ' done today' : 'Begin with one') +
      '</div>' +
      (streak > 1 ? '<div class="muted small">' + streak + ' days in a row</div>' : '') +
      '</div></div>';
    if (A.deedReminderCard) h += A.deedReminderCard(A.today(), true);
    DEEDS.forEach(function (x) {
      if (x.g !== last) {
        groups.push('<div class="sec"><h2>' + esc(x.g) + '</h2></div><div class="card pad0"><div class="list">');
        last = x.g;
      }
      groups[groups.length - 1] += deedRow(x, !!d[x.id]);
    });
    h += groups
      .map(function (g) {
        return g + '</div></div>';
      })
      .join('');
    h +=
      '<div class="card col hd-card">' +
      A.said('bukhari:6464') +
      '<div class="refs"><a href="https://sunnah.com/bukhari:6464" data-a="ext">' +
      ic('link', 'xs') +
      'Bukhārī 6464 · Ṣaḥīḥ</a></div></div>';
    return {
      html: h,
      title: 'Small deeds',
      tab: 1,
      mount: function (el) {
        A.$$('.deed-d', el).forEach(function (d) {
          d.addEventListener('toggle', function () {
            opened[d.dataset.id] = d.open;
          });
        });
      }
    };
  };
  /* a line for each deed: its tick, what it is and its reward, and the way to do it. A press opens the hadith, the source
     and the card to share; those left open stay open when a tick redraws the page. */
  var opened = {};
  function deedRow(x, on) {
    return (
      '<div class="li deed"><button type="button" class="chk' +
      (on ? ' on' : '') +
      '" data-a="deed" data-id="' +
      x.id +
      '" aria-pressed="' +
      on +
      '" aria-label="Mark ' +
      esc(x.t) +
      ' done">' +
      ic('check', 'xs') +
      '</button><details class="hd-fold more deed-d"' +
      (opened[x.id] ? ' open' : '') +
      ' data-id="' +
      x.id +
      '"><summary><span class="grow"><span class="t">' +
      esc(x.t) +
      '</span>' +
      (A.ar() ? '' : '<span class="deed-r">' + esc(x.r) + '</span>') +
      '</span></summary><div class="deed-b">' +
      (hasHadith(x) ? A.said(keyOf(x), '', !A.ar()) : '<p class="deed-r">' + esc(x.r) + '</p>') +
      (hasHadith(x) && !A.ar() ? '<p class="hd-ar" lang="ar">' + esc(window.HADITH[keyOf(x)].ar) + '</p>' : '') +
      '<div class="refs">' +
      x.refs
        .map(function (r) {
          return '<a href="' + esc(r.u) + '" data-a="ext">' + esc(r.l) + '</a>';
        })
        .join('') +
      (hasHadith(x)
        ? '<button type="button" class="deed-sh" data-a="day-card" data-id="deed-' +
          x.id +
          '" aria-label="Share card">' +
          ic('share', 'xs') +
          '</button>'
        : '') +
      '</div></div></details>' +
      (x.go ? '<a class="deed-go" href="' + x.go + '" aria-label="Do it now">' + ic('right', 'xs') + '</a>' : '') +
      '</div>'
    );
  }
  function hasHadith(x) {
    return !!(window.HADITH && window.HADITH[keyOf(x)]);
  }
  A.acts.deed = function (el) {
    S.deeds = S.deeds || {};
    var k = A.today(),
      o = (S.deeds[k] = S.deeds[k] || {}),
      id = el.dataset.id;
    if (o[id]) delete o[id];
    else o[id] = Date.now();
    if (!Object.keys(o).length) delete S.deeds[k];
    A.save();
    A.N.haptic(o[id] ? 'success' : 'tick');
    A.rerender();
  };
})();
