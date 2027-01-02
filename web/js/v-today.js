/* Today — the living dashboard. Every block reacts to the time of day and to progress. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    esc = A.esc,
    ic = A.icon;
  var MIN = 60000;

  /* busy hands: the same adhkār, recited one after another */
  function handsFree(href) {
    var m = /^#\/r\/([^/]+)\/(\d+)(?:\/(.+))?$/.exec(href || '');
    if (!m || !A.canHandsFree(m[1], m[3])) return '';
    return A.handsFreeRow(m[1], m[2], m[3]);
  }
  /* What deserves attention right now — in priority order. */
  A.suggest = function (n) {
    var k = n.key,
      out = [];
    function sess(cid, prayer, why) {
      var day = A.sessionDay(cid),
        p = A.progress(day, cid, prayer),
        c = A.col(cid);
      if (p.complete) return;
      out.push({
        t: prayer ? 'After ' + P.NAMES[prayer] : c.title + (cid === 'sleep' || cid === 'waking' ? '' : ' adhkār'),
        sub:
          why ||
          (p.started
            ? p.done + ' of ' + p.total + ' · continue where you left off'
            : A.plural(p.total, 'remembrance') + ' · about ' + A.estimate(cid, prayer) + ' min'),
        href: '#/r/' + cid + '/' + A.firstOpen(day, cid, prayer) + (prayer ? '/' + prayer : ''),
        hue: c.hue,
        icon: c.icon,
        frac: p.frac
      });
    }
    if (!n.t) {
      sess(A.parts().h < 12 ? 'morning' : 'evening');
      return out[0] || null;
    }
    var t = n.t,
      now = n.now,
      starts = A.sessionStarts(t);
    if (
      !A.prayerExcused(k, n.cur) &&
      n.cur &&
      n.prev.key === k &&
      now - t[n.cur] < 40 * MIN &&
      now - t[n.cur] > 4 * MIN
    )
      sess('salah', n.cur, 'The remembrance after the obligatory prayer');
    if (now >= starts.morning && now < t.dhuhr)
      sess('morning', null, now < t.sunrise ? 'The best time is now, before sunrise at ' + A.fmtTxt(t.sunrise) : null);
    if (now >= t.duhaStart && now < t.duhaEnd && !S.duha[k])
      out.push({
        t: 'Ṣalāt al-Ḍuḥā',
        sub: 'Open until ' + A.fmtTxt(t.duhaEnd) + ' · two rakʿahs or more',
        href: '#/duha',
        hue: 'gold',
        icon: 'sun',
        frac: 0
      });
    if ((now >= starts.evening && now < t.isha + 90 * MIN) || A.sessionDay('evening') !== k)
      /* the evening's own window (A.adhkarGate) */
      sess(
        'evening',
        null,
        now >= starts.evening && now < t.maghrib ? 'Before sunset, ' + A.fmtDur(t.maghrib - now, true) + ' left' : null
      );
    var nk = n.nightKey,
      nn = n.night;
    if (nn && now >= nn.lastThird && now < nn.nextFajr && !(S.nights[nk] && S.nights[nk].dhikr))
      out.push({
        t: 'The last third of the night',
        sub: 'Our Lord descends and asks: who is calling upon Me?',
        href: '#/night',
        hue: 'night',
        icon: 'moon',
        frac: 0
      });
    if (now >= t.isha + 30 * MIN || now < t.fajr - 60 * MIN) sess('sleep', null, 'Close the day with remembrance');
    return out[0] || null;
  };

  /* between the times of remembrance: what opens next, so Today always has one clear lead */
  function upNext(n) {
    var t = n.t,
      now = n.now,
      k = n.key;
    if (!t) return null;
    var open = function (cid, at, hue, icon, href) {
      var p = A.progress(k, cid);
      if (p.complete) return null;
      var c = A.col(cid);
      return {
        t: c.title + (cid === 'sleep' ? '' : ' adhkār'),
        sub: A.T('From') + ' ' + A.fmtTxt(at) + ' · ' + A.T('in') + ' ' + A.fmtDur(at - now, true),
        hue: hue,
        icon: icon,
        href: href || '#/c/' + cid
      };
    };
    var starts = A.sessionStarts(t);
    if (now >= t.dhuhr && now < starts.evening) return open('evening', starts.evening, 'dusk', 'sunset');
    if (now >= t.isha && now < t.isha + 30 * MIN) return open('sleep', t.isha + 30 * MIN, 'night', 'bed');
    if (now < starts.morning && now >= t.fajr - 60 * MIN) return open('morning', starts.morning, 'dawn', 'sunrise');
    return null;
  }

  function journey(k, n) {
    var d = A.dayDone(k),
      pr = A.progress,
      m = pr(k, 'morning'),
      e = pr(k, 'evening'),
      sl = pr(k, 'sleep');
    var sal = d.salahN,
      lastP = n.cur && A.PRAYERS.indexOf(n.cur) >= 0 && n.prev.key === k ? n.cur : 'fajr';
    var pct = function (p) {
      return p.complete ? ic('check', 's') : Math.round(p.frac * 100) + '%';
    };
    var ring = function (href, hue, frac, inner, label, done) {
      return (
        '<a class="jr h-' +
        hue +
        (done ? ' done' : '') +
        '" href="' +
        href +
        '">' +
        A.ring(frac, 46, inner, null, 3.4) +
        '<span>' +
        label +
        '</span></a>'
      );
    };
    var tog = function (href, hue, on, icon, label) {
      return (
        '<a class="jp h-' +
        hue +
        (on ? ' done' : '') +
        '" href="' +
        href +
        '">' +
        ic(on ? 'check' : icon, 's') +
        '<span>' +
        label +
        '</span></a>'
      );
    };
    var rings = [ring('#/c/morning', 'dawn', m.frac, pct(m), 'Morning', m.complete)],
      activeP = A.PRAYERS.filter(function (p) {
        return !A.prayerExcused(k, p);
      });
    if (activeP.length) {
      var activeSal = activeP.filter(function (p) {
        return d.salah[p];
      }).length;
      rings.push(
        ring(
          '#/c/salah/' + lastP,
          'jade',
          activeSal / activeP.length,
          activeSal === activeP.length ? ic('check', 's') : activeSal + '/' + activeP.length,
          'After ṣalāh',
          activeSal === activeP.length
        )
      );
    }
    rings.push(
      ring('#/c/evening', 'dusk', e.frac, pct(e), 'Evening', e.complete),
      ring('#/c/sleep', 'indigo', sl.frac, pct(sl), 'Sleep', sl.complete)
    );
    /* each is offered when it can be done: Ḍuḥā once its time is in, Witr and the night prayer from ʿIshāʾ to Fajr,
       a fast on no day it is forbidden, and none of the prayers while prayers are excused. What is done stays. */
    var t = n.t,
      at = n.now,
      free = !A.prayerExcused(k, 'isha'),
      night = !t || at >= t.isha || at < t.fajr,
      nd = A.dayDone(n.nightKey),
      fajrFree = !A.prayerExcused(k, 'fajr'),
      duhaFree = !A.prayerExcused(k, 'dhuhr'),
      fastFree = !A.fastExcused(k),
      togs = [
        (d.fajrSunnah || (fajrFree && (!t || at >= t.fajr))) &&
          tog('#/fajr-sunnah', 'dawn', d.fajrSunnah, 'sunrise', A.T('Fajr Sunnah')),
        (d.duha || (duhaFree && (!t || at >= t.duhaStart))) && tog('#/duha', 'gold', d.duha, 'sun', 'Ḍuḥā'),
        (nd.witr || (free && night)) && tog('#/witr', 'indigo', nd.witr, 'moonstar', A.T('Witr')),
        (nd.night || (free && night)) && tog('#/night', 'night', nd.night, 'mat', 'Qiyām'),
        (S.fasts[k] || (!A.noFastDay(A.hijri(k)) && fastFree)) &&
          tog('#/calendar', 'sand', !!S.fasts[k], 'fast', 'Fasting')
      ].filter(Boolean);
    return (
      '<div class="card journey2"><div class="jg" style="--n:' +
      rings.length +
      '">' +
      rings.join('') +
      '</div>' +
      (togs.length ? '<div class="jt" data-n="' + togs.length + '">' + togs.join('') + '</div>' : '') +
      '</div>'
    );
  }

  /* One Android checklist. A feature switched off deliberately is not unfinished setup. */
  function overCard() {
    if (!A.N.has || window.ADHKAR_DESKTOP || window.ADHKAR_IOS || !S.profile.onboarded) return '';
    var missing = A.phoneMissing().filter(function (x) {
      if (x.id === 'over') return !S.hints.overCard;
      return (
        S.notif.enabled ||
        x.id === 'quiet' ||
        (x.id !== 'notifications' && (S.silence.on || (S.prefs.nudge.on && S.prefs.nudge.over)))
      );
    });
    /* put away, the checklist alone stays away */
    if (missing.length && !S.hints.phoneSetup)
      return (
        '<div class="card over-card phone-setup" data-phone><details><summary class="row">' +
        ic('bell', 's') +
        '<span class="grow">' +
        A.T('Finish setting up') +
        ' · ' +
        A.fmtN(missing.length) +
        '</span>' +
        ic('down', 's') +
        '</summary>' +
        A.phoneRows(missing).join('') +
        '</details><button type="button" class="ib" data-a="over-later" aria-label="' +
        A.T('Not now') +
        '">' +
        ic('close', 's') +
        '</button></div>'
      );
    if (A.overNoteDue && A.overNoteDue())
      return (
        '<div class="card col over-card"><div class="row"><span class="badge b-s">' +
        ic('bell', 's') +
        '</span><div class="grow"><div style="font-weight:700">' +
        A.T('Stop Android’s own notice') +
        '</div><div class="faint small">' +
        A.T('Turn it off once. The reminder carries on.') +
        '</div></div></div><div class="grid2"><button type="button" class="btn ghost sm" data-a="over-note-later">' +
        A.T('Not now') +
        '</button><button type="button" class="btn pri sm" data-a="over-note">' +
        A.T('Turn it off') +
        '</button></div></div>'
      );
    return '';
  }
  /* Gentle local backup reminder: appears only once a person has an established record (14+ days logged,
     30+ days since oldest log) and has not backed up or snoozed in the last 30 days. */
  function backupCard(tot) {
    var set = {};
    var add = function (k) {
      if (/^\d{4}-\d{2}-\d{2}/.test(k)) set[k.slice(0, 10)] = 1;
    };
    Object.keys((tot && tot.byDay) || {}).forEach(add);
    Object.keys(S.prayed || {}).forEach(add);
    Object.keys(S.done || {}).forEach(add);
    Object.keys(S.fajrSunnah || {}).forEach(add);
    Object.keys(S.duha || {}).forEach(add);
    Object.keys(S.nights || {}).forEach(add);
    Object.keys(S.fasts || {}).forEach(add);
    var days = Object.keys(set);
    if (days.length < 14) return '';
    var now = Date.now(),
      month = 30 * 86400000;
    if (S.hints.lastBackupAt && now - S.hints.lastBackupAt < month) return '';
    if (S.hints.backupSnoozeUntil && now < S.hints.backupSnoozeUntil) return '';
    days.sort();
    var oldest = Date.parse(days[0] + 'T00:00:00');
    if (!oldest || now - oldest < month) return '';
    return (
      '<div class="card col backup-card"><div class="row"><span class="badge b-s">' +
      ic('archive', 's') +
      '</span><div class="grow"><div style="font-weight:700">' +
      A.T('Keep your remembrance safe') +
      '</div><div class="faint small">' +
      A.T('Save a copy in case you change phones.') +
      '</div></div></div><div class="grid2"><button type="button" class="btn ghost sm" data-a="backup-later">' +
      A.T('Not now') +
      '</button><a class="btn pri sm" href="#/settings/data">' +
      A.T('Save backup') +
      '</a></div></div>'
    );
  }
  /* The waṣiyyah, spoken of at the right time only (A.will.ask): to begin it, to go on with it, or to read it over once a
     year. Later is thirty days; the small cross turns it off. */
  function wasiyyahCard() {
    var at = A.will ? A.will.ask() : '';
    if (!at) return '';
    var n = at === 'go' ? A.will.count(A.will.read()) : 0;
    return (
      '<div class="card col wasiyyah-card h-gold" data-at="' +
      at +
      '"><div class="row"><span class="badge b-s">' +
      ic('notebook', 's') +
      '</span><div class="grow"><div style="font-weight:700">' +
      A.T(
        at === 'still' ? 'Is your waṣiyyah still true?' : at === 'go' ? 'Finish your waṣiyyah' : 'Write your waṣiyyah'
      ) +
      '</div><div class="faint small">' +
      (at === 'go'
        ? A.fmtN(n) + ' / ' + A.fmtN(A.will.PARTS.length)
        : A.T(at === 'still' ? 'A year since you last read it' : 'What you owe, whom you trust, what you wish')) +
      '</div></div><button type="button" class="wasiyyah-x" data-a="wasiyyah-off" aria-label="' +
      A.T('Turn off') +
      '">' +
      ic('close', 's') +
      '</button></div><div class="grid2"><button type="button" class="btn ghost sm" data-a="wasiyyah-later">' +
      A.T(at === 'still' ? 'Still true' : 'Later') +
      '</button><button type="button" class="btn pri sm" data-a="wasiyyah-open">' +
      A.T(at === 'still' ? 'Read it' : at === 'go' ? 'Continue' : 'Begin') +
      '</button></div></div>'
    );
  }
  function wasiyyahGone(el) {
    A.N.haptic('tick');
    var card = el && el.closest && el.closest('.wasiyyah-card');
    if (card) card.remove();
  }
  A.acts['wasiyyah-open'] = function () {
    A.N.haptic('tick');
    A.go('#/wasiyyah');
  };
  A.acts['wasiyyah-later'] = function (el) {
    var card = el && el.closest && el.closest('.wasiyyah-card');
    if (card && card.dataset.at === 'still') {
      /* written again as it is: read today */
      A.will.write(A.will.read());
    } else {
      S.hints.willLater = A.today();
      A.save();
    }
    wasiyyahGone(el);
  };
  A.acts['wasiyyah-off'] = function (el) {
    S.prefs.wasiyyahReminder = false;
    A.save();
    wasiyyahGone(el);
    A.toast(A.T('Turned off. It is under Settings, Notifications.'), 'notebook');
  };
  function cycleNudge() {
    if (S.profile.gender !== 'f' || S.excused.on) return '';
    var c = A.cycle();
    if (!c.due) return '';
    return (
      '<div class="card col h-rose cyc-nudge"><div class="row"><span class="badge b-s">' +
      ic('moonstar', 's') +
      '</span><div class="grow"><div style="font-weight:700">' +
      (c.inDays > 0
        ? 'Your days may begin tomorrow'
        : c.inDays === 0
          ? 'Your days may begin today'
          : 'Your days may have begun') +
      '</div><div class="faint small">When they do, note it here</div></div></div><div class="grid2"><button type="button" class="btn ghost sm" data-a="cyc-later">Not yet</button><button type="button" class="btn pri sm" data-a="break-on">They have begun</button></div></div>'
    );
  }
  function breakCard() {
    if (!S.excused.on) return '';
    var d = A.excusedDay(),
      c = A.cycle();
    if (c.nifas)
      return (
        '<div class="card col h-rose glowcard"><div class="row" style="align-items:flex-start"><span class="badge">' +
        ic('heart') +
        '</span><div class="grow"><div class="eyebrow" style="color:var(--h)">After childbirth · day ' +
        c.day +
        '</div><div style="font-weight:700;font-size:16px;margin-top:4px">' +
        (c.usualDone ? 'Forty days have passed' : 'Your remembrance continues') +
        '</div>' +
        (c.usualDone
          ? '<div class="muted small" style="margin-top:3px">If bleeding continues, ask a trusted scholar when to resume prayer.</div><a href="#/purity/ghusl" class="gold small">Learn ghusl</a>'
          : '') +
        A.said('abudawud:311', '', true) +
        '</div></div>' +
        A.sisterRows() +
        '<div class="grid2"><a class="btn sec sm" href="#/answered">Times of duʿāʾ</a><button type="button" class="btn pri sm" data-a="break-off">I am pure</button></div></div>'
      );
    if (c.usualDone && S.excused.snooze !== A.today())
      return (
        '<div class="card col h-rose glowcard"><div class="row" style="align-items:flex-start"><span class="badge">' +
        ic('moonstar') +
        '</span><div class="grow"><div class="eyebrow" style="color:var(--h)">Day ' +
        d +
        ' · your usual is ' +
        c.len +
        '</div><div style="font-weight:700;font-size:16px;margin-top:4px">Look for the signs of purity</div><div class="muted small" style="margin-top:3px">' +
        (c.long
          ? 'Bleeding well past your habit may be istiḥāḍah, when prayer continues. Ask a scholar.'
          : 'When you see them, take ghusl and pray the prayer whose time you are in.') +
        '</div><a href="#/purity/ghusl" class="gold small">Learn ghusl</a></div></div>' +
        A.sisterRows() +
        '<div class="grid2"><button type="button" class="btn sec sm" data-a="cyc-later">Not yet</button><button type="button" class="btn pri sm" data-a="break-off">I am pure</button></div></div>'
      );
    /* the days of her usual, as a row of beads: the ones passed filled, today alight (capped to prevent overflow) */
    var beads = '';
    if (c.len) {
      var total = Math.max(c.len, d),
        cap = Math.min(c.len + 5, 14),
        shown = Math.min(total, cap),
        extra = total > cap ? total - cap : 0;
      for (var i = 1; i <= shown; i++)
        beads += '<i class="' + (i < d ? 'on' : i === d ? 'now' : '') + '" style="--i:' + i + '"></i>';
      if (extra) beads += '<span class="chip sm" style="flex:none">+' + A.fmtN(extra) + '</span>';
    }
    return (
      '<div class="card col brk-card"><div class="row" style="align-items:flex-start"><span class="badge">' +
      ic('moonstar') +
      '</span><div class="grow"><div class="eyebrow">Excused from ṣalāh · day ' +
      d +
      '</div><div class="brk-t">Your remembrance continues</div><div class="muted small" style="margin-top:3px">Adhkār, duʿāʾ and dhikr are still yours.</div></div></div>' +
      (beads ? '<div class="brk-beads" aria-hidden="true">' + beads + '</div>' : '') +
      '<div class="brk-chips"><span class="brk-chip">' +
      ic('check', 'xs') +
      'Streak protected</span><span class="brk-chip">' +
      ic('bell', 'xs') +
      'Reminders paused</span><span class="brk-chip">' +
      ic('spark', 'xs') +
      (c.learned ? A.T('Usually') + ' ' + A.plural(c.len, 'day') : 'Learning your cycle') +
      '</span></div>' +
      A.sisterRows() +
      '<div class="grid2"><a class="btn sec sm" href="' +
      (A.isRamadan && A.isRamadan(A.today()) ? '#/women/ramadan' : '#/women/purity') +
      '">' +
      (A.ar() ? 'فقه المرأة والعبادة' : 'Fiqh &amp; worship') +
      '</a><button type="button" class="btn pri sm" data-a="break-off">I am pure</button></div></div>'
    );
  }
  function stat(href, icon, text) {
    return '<a class="st" href="' + href + '">' + ic(icon, 's') + '<span>' + text + '</span></a>';
  }
  /* One panel: today's progress ring, tap-to-log prayers, and the day's key numbers. */
  /* the Qurʾān on Today, as the reader chose it (quran.js, K.line) */
  function quranLine() {
    var x = A.quran && A.quran.line();
    return x
      ? '<a class="occ slim press h-gold qline" href="' +
          x.href +
          '"><div class="badge b-s">' +
          ic('quran', 's') +
          '</div><div class="grow"><div class="t">' +
          esc(x.t) +
          '</div><small>' +
          esc(x.s) +
          '</small></div>' +
          ic('right', 's') +
          (x.f ? '<i style="width:' + Math.round(x.f * 100) + '%"></i>' : '') +
          '</a>'
      : '';
  }
  function dash(k, n, st) {
    var d = A.dayDone(k),
      activeP = A.PRAYERS.filter(function (p) {
        return !A.prayerExcused(k, p);
      }),
      exc = !activeP.length,
      pr = S.prayed[k] || {};
    var goals = [d.morning, d.evening, d.sleep].concat(
      activeP.map(function (p) {
        return d.salah[p];
      })
    );
    var done = goals.filter(Boolean).length,
      trk = S.tasbih.days[k] || 0;
    var track = S.loc && S.prefs.trackPrayers && !exc,
      np = activeP.filter(function (p) {
        return pr[p];
      }).length,
      after = '';
    var h =
      '<section class="card pday' +
      (track && np === activeP.length ? ' full' : '') +
      '" id="dash"><div class="dash">' +
      (track
        ? A.ring(
            np / activeP.length,
            86,
            '<b>' + np + '<i>/' + activeP.length + '</i></b><small>prayed</small>',
            'var(--gold)',
            5
          )
        : A.ring(
            done / goals.length,
            86,
            '<b>' + done + '<i>/' + goals.length + '</i></b><small>today</small>',
            'var(--gold)',
            5
          )) +
      '<div class="pd-main">';
    if (track) {
      h +=
        '<div class="eyebrow"><span>Today’s prayers</span>' +
        A.logAllButton(k) +
        '</div><div class="pdots">' +
        activeP
          .map(function (p) {
            var due = n.t && n.t[p] <= n.now,
              on = !!pr[p],
              name = A.pName(p, k);
            return (
              '<button type="button" class="pdot' +
              (on ? ' on' : due ? ' due' : ' later') +
              '" data-a="dash-pray" data-p="' +
              p +
              '" aria-pressed="' +
              on +
              '" aria-label="' +
              esc(name) +
              '"><b>' +
              ic('check', 'xs') +
              '</b><span' +
              (name.indexOf(' ') > 0 ? ' class="two"' : '') +
              '>' +
              esc(name) +
              '</span></button>'
            );
          })
          .join('') +
        '</div>';
      var recent = activeP.reduce(function (latest, p) {
        return (pr[p] || 0) > (pr[latest] || 0) ? p : latest;
      }, '');
      if (recent && n.now >= pr[recent] && n.now - pr[recent] < 20 * MIN && !d.salah[recent])
        after = stat(
          '#/r/salah/' + A.firstOpen(k, 'salah', recent) + '/' + recent,
          'beads',
          esc(A.T('Start after-prayer adhkār'))
        );
    } else {
      h +=
        '<div style="font-weight:700;font-size:16px">' +
        (done === goals.length ? 'All done today' : 'Today’s sessions') +
        '</div><div class="muted small">' +
        (exc ? 'Prayer tracking is paused while you are excused.' : 'Morning, evening and sleep adhkār.') +
        '</div>';
    }
    /* only figures that mean something yet */
    var stats = [
      trk ? stat('#/tracker', 'bars', '<b>' + A.fmtN(trk) + '</b> counted') : '',
      st.cur
        ? stat('#/insights', 'flame', '<b>' + A.fmtN(st.cur) + '</b> ' + (A.ar() ? A.runWords(st.cur) : 'day streak'))
        : '',
      S.loc
        ? stat('#/qibla', 'qibla', 'Qibla <b dir="ltr">' + A.fmtN(Math.round(P.qibla(S.loc.lat, S.loc.lng))) + '°</b>')
        : ''
    ]
      .filter(Boolean)
      .join('<i class="sep"></i>');
    h +=
      '</div>' +
      (after || stats ? '<div class="meta' + (after ? ' after' : '') + '">' + (after || stats) + '</div>' : '') +
      '</div></section>';
    return h;
  }
  A.acts['dod-share'] = function () {
    var x = A.dailyDhikr(A.today());
    if (x) A.openShare(x.it, { title: 'Dhikr of the day', hue: x.c.hue });
  };
  A.acts['dash-pray'] = function (el) {
    var k = A.today(),
      p = el.dataset.p;
    if (A.prayerExcused(k, p)) {
      A.notYet(k, p);
      return;
    }
    if (!(S.prayed[k] || {})[p] && !A.canLog(k, p)) {
      A.notYet(k, p);
      return;
    }
    var o = (S.prayed[k] = S.prayed[k] || {});
    if (o[p]) {
      delete o[p];
      if (A.markPrayedRemoved) A.markPrayedRemoved(k, p, true);
    } else {
      o[p] = Date.now();
      if (A.markPrayedRemoved) A.markPrayedRemoved(k, p, false);
    }
    var on = !!o[p];
    if (!Object.keys(o).length) delete S.prayed[k];
    A.save();
    A.N.haptic(on ? 'success' : 'tick');
    if (on) A.fx.click();
    var box = document.getElementById('dash');
    if (box) {
      box.outerHTML = dash(k, A.now(), A.streaks());
      if (A.localize) A.localize(document.getElementById('dash'));
    } else {
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
    }
  };
  /* The first of the four tiles follows the hour: what is open now and easily missed, and the lessons when nothing is.
     Each is left once it has been done. */
  /* reading the Qurʾān: its ring, all the year and through Ramaḍān */
  function reading() {
    var b = A.quran.brief();
    return [
      '#/quran/progress',
      'quran',
      'gold',
      A.ar() ? 'القرآن' : 'Qurʾān',
      b.s,
      '',
      '<i class="ic qa-rg' +
        (b.done ? ' full' : '') +
        '">' +
        A.quran.dial(b.f) +
        ic(b.done ? 'check' : 'quran') +
        '</i>'
    ];
  }
  function present(n, skipFast, hasQuran) {
    var L = function (en, ar) {
        return A.ar() ? ar : en;
      },
      until = function (ms) {
        return L('until ', 'حتى ') + A.fmtTxt(ms);
      },
      learn =
        !hasQuran && A.quran && (S.quran.khatm.on || A.quran.everRead())
          ? reading()
          : ['#/learn', 'mosque', 'jade', L('Learn', 'تعلّم'), L('Lessons, quiz', 'دروس واختبار')];
    if (!n.t) return learn;
    var k = A.today(),
      /* a break that ended in the night or the morning leaves what comes after it open to her */
      noNight = A.prayerExcused(k, n.now < n.t.fajr ? 'fajr' : 'isha'),
      night = n.now < n.t.fajr ? A.pday(A.shift(k, -1)) : n.t,
      tomorrow = A.shift(k, 1),
      j = A.jumuah ? A.jumuah() : { on: false };
    if (!noNight && n.now >= night.lastThird && n.now < night.nextFajr)
      return ['#/night', 'moonstar', 'night', L('Night prayer', 'قيام الليل'), until(night.nextFajr)];
    if (j.on && !(j.rec && j.rec.kahf))
      return ['#/kahf', 'quran', 'jade', L('Al-Kahf', 'الكهف'), L('Friday', 'الجمعة')];
    if (!A.prayerExcused(k, 'dhuhr') && !S.duha[k] && n.now >= n.t.duhaStart && n.now < n.t.duhaEnd)
      return ['#/duha', 'sun', 'gold', 'Ḍuḥā', until(n.t.duhaEnd)];
    if (!skipFast && n.now >= n.t.maghrib && sunnahFast(tomorrow))
      return ['#/calendar', 'fast', 'sand', L('Fasting', 'الصيام'), L('tomorrow', 'غدًا')];
    return learn;
  }
  /* a day whose fast is from the Sunnah, or one already planned */
  function sunnahFast(k) {
    var date = A.hijri(k);
    if (date.m === 9 || A.noFastDay(date) || S.fasts[k] || S.excused.on || A.fastExcused(k)) return false;
    if (S.fastPlan[k]) return true;
    // A general suggestion should not override the guidance for the days of doubt.
    if (A.beforeRamadan(k, date)) return false;
    return A.dayOcc(k).some(function (o) {
      return o.fast;
    });
  }
  /* The fourth slot stays in the same place. A daily pick is stable across
     repaints and app restarts, and never asks for a permission to choose it. */
  // Preference, label, icon, hue, destination and optional sheet action.
  var choices = [
    ['deeds', 'Small deeds', 'heart', 'rose', '#/deeds'],
    ['fast', 'Next fast', 'cal', 'sand', '', 'next-fast'],
    ['reminders', 'Reminders', 'bell', 'gold', '', 'reminders'],
    ['moments', 'Daily moments', 'spark', 'jade', '', 'moments'],
    ['explore', 'Explore', 'widget', 'teal', '#/explore'],
    ['days', 'Sunnah reminders', 'star', 'teal', '', 'day-list'],
    ['quran', 'Qurʾān progress', 'quran', 'gold', '#/quran/progress'],
    ['daily', 'Daily pick'],
    ['smart', 'Smart'],
    ['discover', 'Discover']
  ];
  var rotating = choices.filter(function (o) {
    return o[4] !== undefined && o[0] !== 'fast';
  });
  function selected() {
    return (
      choices.find(function (o) {
        return o[0] === S.prefs.todayShortcut;
      }) || choices[0]
    );
  }
  A.shortcutLabel = function () {
    return A.T(selected()[1]);
  };
  A.acts['today-shortcut'] = function () {
    var hints = {
      daily: 'Changes each day',
      smart: 'Adapts to today',
      discover: 'Surfaces a feature daily'
    };
    A.options(
      'Today shortcut',
      choices.map(function (o) {
        return { v: o[0], t: A.T(o[1]), s: hints[o[0]] ? A.T(hints[o[0]]) : '' };
      }),
      selected()[0],
      function (id) {
        S.prefs.todayShortcut = id;
        A.save();
        A.rerender();
      }
    );
  };
  function nextFast(k) {
    if (S.excused.on || A.isRamadan(k)) return '';
    for (var i = 1; i <= 7; i++) {
      var d = A.shift(k, i);
      if (sunnahFast(d)) return d;
    }
    return '';
  }
  A.acts['next-fast'] = function () {
    var d = nextFast(A.today());
    if (d) A.openCalendarDay(d);
    else A.go('#/calendar/today');
  };
  function shortcut(n) {
    var o = selected(),
      k = n.key,
      ar = A.ar(),
      sub,
      label;
    /* in her days off prayer, and just after them, this place answers what is asked then */
    var ask = A.sisterAsks()[0];
    if (ask) return [ask.href, 'heart', 'rose', ar ? 'فقه المرأة' : 'Sisters’ fiqh', ask.s];
    if (o[0] === 'discover') o = rotating[Math.floor(Date.parse(k) / 86400000) % rotating.length];
    if (o[0] === 'smart') {
      var next = A.shift(k, 1);
      if (!S.fastPlan[next] && !S.excused.on && !A.isRamadan(k) && sunnahFast(next)) o = choices[1];
      else if (new Date(k + 'T12:00:00').getDay() === 5) o = ['kahf', 'Al-Kahf', 'quran', 'jade', '#/kahf'];
      else o = choices[3];
    }
    if (o[0] === 'daily') {
      var tomorrow = A.shift(k, 1);
      if (!S.fastPlan[tomorrow] && !S.excused.on && !A.isRamadan(k) && sunnahFast(tomorrow)) o = choices[1];
      else o = rotating[Math.floor(Date.parse(k) / 86400000) % rotating.length];
    }
    if (o[0] === 'quran') return reading();
    label = A.T(o[1]);
    switch (o[0]) {
      case 'kahf':
        sub = A.ar() ? 'الجمعة' : 'Friday';
        break;
      case 'fast':
        var d = nextFast(k);
        if (!d) label = A.T('Calendar');
        sub = !d ? A.T('Plan ahead') : d === A.shift(k, 1) ? A.T('Tomorrow') : A.fmtDate(d).split(/[,،]/)[0];
        break;
      case 'reminders':
        sub = A.T('Your alerts');
        break;
      case 'moments':
        label = A.T('Moments');
        sub = A.T('Daily adhkār');
        break;
      case 'explore':
        sub = A.T('All features');
        break;
      case 'days':
        label = A.T('Sunnah');
        sub = A.T('Key dates');
        break;
      default:
        var deeds = Object.keys((S.deeds || {})[k] || {}).length;
        sub = deeds ? A.fmtN(deeds) + (ar ? ' اليوم' : ' today') : ar ? 'ابدأ بواحد' : 'try one';
    }
    return [o[4], o[2], o[3], label, sub, o[5]];
  }
  function tilePair(n) {
    var last = shortcut(n);
    return { first: present(n, last[5] === 'next-fast', last[0] === '#/quran/progress'), last: last };
  }
  function tiles(n, pair) {
    var ans = A.answered(n.now),
      ar = A.ar();
    return [
      pair.first,
      [
        '#/answered',
        'hands',
        'night',
        'Duʿāʾ times',
        ans.open.length
          ? ar
            ? 'الآن'
            : 'open now'
          : ans.next
            ? (ar ? 'القادم ' : 'next ') + A.fmtTxt(ans.next.from)
            : ''
      ],
      [
        S.loc ? '' : '#/location',
        'compass',
        'sand',
        ar ? 'السفر' : 'Travel',
        A.travelToday() ? (ar ? 'حتى الفجر' : 'until Fajr') : ar ? 'القصر والجمع' : 'shorten, join',
        'journey'
      ],
      pair.last
    ]
      .map(function (x) {
        return (
          (x[0] ? '<a href="' + x[0] + '"' : '<button type="button" data-a="' + x[5] + '"') +
          ' class="h-' +
          x[2] +
          '">' +
          (x[6] || ic(x[1])) +
          '<span>' +
          esc(x[3]) +
          '</span><small>' +
          esc(x[4]) +
          '</small>' +
          (x[0] ? '</a>' : '</button>')
        );
      })
      .join('');
  }
  /* looked at twice a minute, and drawn again only when one of them has changed */
  var shown = '';
  function tilesTick(el, n) {
    var box = el.querySelector('.desk-row .qa'),
      now = box && tiles(n, tilePair(n));
    if (!box || now === shown) return;
    shown = now;
    box.innerHTML = now;
    if (A.localize) A.localize(box);
  }
  /* the notebook on its desk, and beside it four places that are not already on the page or in the bar below */
  function quick(n, pair) {
    shown = tiles(n, pair);
    return (
      '<div class="desk-wrap"><div class="desk-row"><a class="nk press no-tr" href="#/notebook"><img src="' +
      A.notebookArt(n) +
      '" alt="" decoding="async" draggable="false"><span class="nk-t">' +
      ic('notebook') +
      '<b>' +
      (A.ar() ? 'دفتري' : 'Notebook') +
      '</b><small>' +
      (A.ar() ? 'الوصية · العادات' : 'Waṣiyyah · Habits') +
      '<i>' +
      (A.ar() ? ' · التأملات' : ' · Reflections') +
      '</i></small></span><span class="nk-go" aria-hidden="true">' +
      ic('right', 's') +
      '</span></a><div class="qa">' +
      shown +
      '</div></div></div>'
    );
  }

  A.dailyCard = function (k) {
    var x = A.dailyDhikr(k);
    if (!x) return '';
    return (
      '<div class="card dod h-' +
      x.c.hue +
      '"><div class="spread"><div class="eyebrow" style="color:var(--h)">Dhikr of the day</div><span class="faint small">' +
      esc(x.c.id === 'morning' ? 'Morning & evening' : x.c.title) +
      '</span></div>' +
      (x.it.qs ? A.mushaf(x.it.qs, false) : '<div class="ar" lang="ar">' + esc(x.it.ar) + '</div>') +
      (A.ar() ? '' : '<div class="en tx-t">' + A.txLines(x.it.en || '') + '</div>') +
      '<div class="foot"><span class="faint small clamp1" style="flex:1">' +
      esc(x.it.refs && x.it.refs[0] ? x.it.refs[0].l : '') +
      '</span><button type="button" class="ib ghost sm" data-a="dod-share" aria-label="Share">' +
      ic('share', 's') +
      '</button><a class="btn sec sm" href="#/r/' +
      x.c.id +
      '/' +
      x.i +
      (x.c.perPrayer ? '/fajr' : '') +
      '">Read' +
      ic('right', 'xs') +
      '</a></div></div>'
    );
  };

  // Keep the gesture on this view, including when it is restored from the tab cache.
  // Nothing is persisted. Four separate strokes, never four scroll or momentum events.
  var exploreUnlocked = false;
  function watchExplore(view) {
    if (!view) return;
    var start,
      count = 0,
      last = 0,
      edge = '';
    function begin(e) {
      start = null;
      if (e.touches.length !== 1 || e.target.closest('input,textarea,select,[data-sky]')) return;
      var p = e.touches[0],
        y = window.scrollY;
      if (y > 8 && y + innerHeight < document.documentElement.scrollHeight - 40) return;
      start = { x: p.clientX, y: p.clientY, t: e.timeStamp, top: y <= 8 };
    }
    function end(e) {
      var a = start;
      start = null;
      if (!a || e.touches.length || !e.changedTouches.length || e.timeStamp - a.t > 650) return;
      var p = e.changedTouches[0],
        dy = p.clientY - a.y;
      if (Math.abs(dy) < 48 || Math.abs(dy) < 1.6 * Math.abs(p.clientX - a.x) || (a.top && dy < 0)) return;
      var dir = a.top ? 'top' : dy < 0 ? 'up' : 'down';
      count = dir === edge && e.timeStamp - last < 1150 ? count + 1 : 1;
      last = e.timeStamp;
      edge = dir;
      if (count < 4) return;
      exploreUnlocked = true;
      view.removeEventListener('touchstart', begin);
      view.removeEventListener('touchend', end);
      var target = view.querySelector('.dk-two > .dk-cb') || view;
      target.insertAdjacentHTML('beforeend', A.exploreLink());
      A.N.haptic('success');
      target.lastElementChild.scrollIntoView({
        block: 'nearest',
        behavior:
          S.prefs.motion && !S.prefs.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto'
      });
    }
    view.addEventListener('touchstart', begin, { passive: true });
    view.addEventListener('touchend', end, { passive: true });
  }

  A.V.today = function () {
    var n = A.now(),
      tileMinute = Math.floor(n.now / 30000),
      k = n.key,
      st = A.streaks(),
      tot = A.totals(),
      sug = A.suggest(n),
      occ = A.occasion(k, !!(n.t && n.now >= n.t.maghrib && n.now < n.t.nextFajr && n.key === k));
    var name = (S.profile.name || '').split(' ')[0];
    var rm = A.ramadanInfo ? A.ramadanInfo() : { on: false },
      eid = A.isEidFitr ? A.isEidFitr(k) : false,
      fr = !rm.on && !eid && A.jumuah ? A.jumuah() : { on: false };
    var h =
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      (rm.on ? 'Ramaḍān Mubārak' : A.season(k) === 'eid' ? 'ʿĪd Mubārak' : 'As-salāmu ʿalaykum') +
      '</div><h1 class="' +
      /* a long greeting sets smaller, and a single name never breaks inside itself */
      (name ? 'no-tr one' : '') +
      ((name || 'Welcome back').length > 8 ? ' long' : '') +
      '">' +
      (name
        ? esc(name)
        : S.profile.since === A.today() /* the first day: no one has come back yet */
          ? A.T('Welcome')
          : A.ar()
            ? A.T('Welcome back')
            : 'Welcome <em>back</em>') +
      '</h1></div><div class="acts"><span class="up-chip-slot">' +
      (A.upd ? A.upd.chip() : '') +
      '</span><a class="ib ghost" href="#/search" aria-label="Search">' +
      ic('search', 's') +
      '</a><a class="ib ghost" href="#/settings" aria-label="' +
      A.T('Settings') +
      '">' +
      ic('gear', 's') +
      '</a>' +
      A.meButton() +
      '</div></header>';
    if (rm.on) {
      h += A.ramadanCard() + A.ramadanNow() + A.rmRows([A.sightingRow(), A.gapsRow(), A.fitrRow()]);
      var frR = A.jumuah ? A.jumuah() : { on: false };
      if (frR.on)
        h +=
          '<a class="occ slim press h-jade" href="#/jumuah"><div class="badge b-s">' +
          ic('mosque', 's') +
          '</div><div class="grow"><div class="t">' +
          A.T(frR.phase === 'night' ? 'The night of Jumuʿah' : 'Yawm al-Jumuʿah') +
          '</div></div><span class="faint">' +
          ic('right', 's') +
          '</span></a>';
    } else if (eid) {
      h += A.rmRows([A.sightingRow(), A.fitrRow()]);
      if (A.ramadanDailyCard) h += A.ramadanDailyCard(false);
    } else if (fr.on) h += A.fridayCard();
    var fasting = rm.on || eid ? null : A.fastDay();
    if (fasting) h += A.fastCard();
    h += A.skyHTML(n);
    /* Ṣalāh owns the distance prompt. The Travel tile remains available by choice. */
    h += A.wx.rainCard();
    var nx = sug ? null : upNext(n);
    if (nx)
      h +=
        '<a class="card focus soon press h-' +
        nx.hue +
        '" href="' +
        nx.href +
        '"><span class="badge b-s">' +
        ic(nx.icon, 's') +
        '</span><div class="grow"><div class="eyebrow" style="color:var(--h)">Next</div><div class="ttl">' +
        esc(nx.t) +
        '</div><div class="sub">' +
        esc(nx.sub) +
        '</div></div>' +
        ic('right', 's') +
        '</a>';
    var hf = sug ? handsFree(sug.href) : '';
    if (sug)
      h +=
        (hf ? '<div class="duo h-' + sug.hue + '">' : '') +
        '<a class="card focus press h-' +
        sug.hue +
        '" href="' +
        sug.href +
        '">' +
        A.ring(sug.frac, 52, ic(sug.icon, 's'), 'var(--h)', 3.6) +
        '<div class="grow"><div class="eyebrow" style="color:var(--h)">Now</div><div class="ttl">' +
        esc(sug.t) +
        '</div><div class="sub">' +
        esc(sug.sub) +
        '</div></div><span class="go">' +
        ic('play', 's fill') +
        '</span></a>' +
        (hf ? hf + '</div>' : '');
    /* in Ramaḍān the day's narration comes after what there is to do now */
    if (rm.on && A.ramadanDailyCard) h += A.ramadanDailyCard(false);
    h += breakCard();
    const recentReading = S.quran.at.p && Date.now() - S.quran.at.t < 12 * 36e5;
    if (recentReading) h += quranLine();
    var ll = S.learn && S.learn.last;
    if (ll && ll.i > 0 && Date.now() - ll.at < 12 * 3600000)
      h +=
        '<a class="occ slim press h-gold" href="#/learn/' +
        esc(ll.p) +
        '"><div class="badge b-s">' +
        ic('mosque', 's') +
        '</div><div class="grow"><div class="t">' +
        esc(A.T('Continue learning the prayer')) +
        '</div><div class="d">' +
        esc(A.T('Step ' + (ll.i + 1) + ' of ' + ll.n)) +
        '</div></div>' +
        ic('right', 's') +
        '</a>';
    if (!rm.on && A.ramadanCard)
      h += A.rmRows([A.ramadanCard(), eid ? '' : A.sightingRow(), eid ? '' : A.gapsRow(), A.qadaRow(), A.sixRow()]);
    h += (recentReading ? '' : quranLine()) + A.logRow(n) + dash(k, n, st);
    var pair = tilePair(n);
    h += quick(n, pair);
    h += A.answeredCard ? A.answeredCard() : '';
    h += overCard() || A.wx.askCard(st.days);
    h += backupCard(tot);
    h += wasiyyahCard();
    /* in her days off, the tile and the break card already lead there */
    if (S.profile.gender === 'f' && !A.sisterAsks().length)
      h +=
        '<a class="occ slim press h-rose" href="' +
        (rm.on ? '#/women/ramadan' : '#/women') +
        '"><div class="badge b-s">' +
        ic('book', 's') +
        '</div><div class="grow no-tr"><div class="t">' +
        (A.ar() ? 'فقه المرأة' : 'Sisters’ fiqh') +
        '</div><div class="d">' +
        (rm.on
          ? A.ar()
            ? 'أعمال العبادة في رمضان · الصيام · الطهارة'
            : 'Ramaḍān worship · Ṣiyām · Purity &amp; Ṣalāh'
          : A.ar()
            ? 'الصلاة · الصيام · الطهارة · عبادة رمضان'
            : 'Ṣalāh · Ṣiyām · Purity · Ramaḍān worship') +
        '</div></div><span class="faint">' +
        ic('right', 's') +
        '</span></a>';
    h += '<div class="sec"><h2>Remembrance</h2><a href="#/adhkar">Library</a></div>' + journey(k, n);
    if (A.deedReminderCard) h += A.deedReminderCard(k);
    A.hint('today', 'Tap a prayer once you have prayed it', 'mosque');
    h += cycleNudge();
    /* said already by the tile above */
    var date = A.hijri(k),
      wd = !S.excused.on && date.m !== 9 && date.d >= 11 && date.d <= 12 && A.whiteDays(),
      soon = !!wd && wd.in <= 2 && !wd.planned;
    var truth = A.dayTruthRow(k, n.t && n.now >= n.t.maghrib);
    if (truth) h += truth;
    var card = truth ? '' : A.dayCardRow(k);
    h += card;
    if (soon) h += '<div class="today-white">' + A.whiteRow() + '</div>';
    else if (
      !truth &&
      !card &&
      occ.length &&
      !/^Ramaḍān · day/.test(occ[0].t) &&
      !(fasting && occ[0].ic === 'fast') &&
      !(/^Tomorrow is/.test(occ[0].t) && (S.excused.on || pair.first[1] === 'fast' || pair.last[5] === 'next-fast'))
    )
      h +=
        '<a class="occ slim press h-' +
        occ[0].h +
        '" href="#/calendar"><div class="badge b-s" style="--h:var(--' +
        occ[0].h +
        ')">' +
        ic(occ[0].ic, 's') +
        '</div><div class="grow"><div class="t">' +
        esc(occ[0].t) +
        '</div><div class="d">' +
        esc(occ[0].d) +
        '</div></div><span class="faint">' +
        ic('right', 's') +
        '</span></a>';
    h += A.othersDayRow(k);
    if (exploreUnlocked) h += A.exploreLink();
    return {
      html: h,
      title: 'Today',
      tab: 0,
      mount: function (el) {
        if (!exploreUnlocked) watchExplore(el.querySelector('.view'));
        /* the callout yields to the day's card, and returns once it has been scrolled away */
        var lead = el.querySelector('.fr-hero, .rm-hero');
        if (lead && window.IntersectionObserver) {
          var seen = new IntersectionObserver(function () {
            if (A.live(lead)) A.answerCountdownTick(el);
            else seen.disconnect();
          });
          seen.observe(lead);
        }
        /* lit at once, before the page is first painted */
        A.skyTick(el, A.now());
        A.answerCountdownTick(el);
      },
      tick: function (el) {
        A.answerCountdownTick(el);
        var nn = A.now();
        A.skyTick(el, nn);
        if (rm.on && A.ramadanTick) A.ramadanTick(el);
        if (A.fridayTick) A.fridayTick(el);
        A.fastTick(el);
        var bucket = Math.floor(nn.now / 30000);
        if (bucket !== tileMinute) {
          tileMinute = bucket;
          tilesTick(el, nn);
        }
        if (n.t && nn.next.at !== n.next.at) A.rerender();
      }
    };
  };
})();
