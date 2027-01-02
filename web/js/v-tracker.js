/* Tracker: free remembrance through the day. Each phrase carries its own number from the Sunnah where one is
   established (subḥānallāh, subḥānallāhi wa biḥamdih and istighfār: a hundred a day), with the hadith; other phrases
   have no set number and are simply counted. By default you count on your fingers while the circle keeps the pace;
   tapping to count remains a choice. The day's total is a figure, not a goal.
   State lives in S.tasbih: per-day totals (days), per-phrase per-day (pd), all-time per phrase (per). */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon;
  var TARGETS = [33, 99, 100, 1000, 0];
  function T() {
    return S.tasbih;
  }

  function phrases() {
    return window.DATA.tasbih.concat(T().custom || []);
  }
  function label(p) {
    return A.ar() ? p.ar || p.tr : p.tr;
  }
  /* the numbers the Sunnah sets, with the evidence; a phrase without one has no daily goal */
  var SUNNAH = {
    subhanallah: { goal: 100, key: 'muslim:2698', d: 'A hundred a day: a thousand good deeds written' },
    subhanbihamdih: { goal: 100, key: 'bukhari:6405', d: 'A hundred a day: sins wiped away' },
    astaghfirullah: { goal: 100, key: 'muslim:2702', d: 'The Prophet ﷺ sought forgiveness a hundred times a day' },
    alhamdulillah: { after: 33, key: 'muslim:597', d: 'Thirty-three after each prayer' },
    allahuakbar: { after: 33, key: 'muslim:597', d: 'Thirty-three after each prayer' },
    salawat: { key: 'muslim:408', d: 'Allah blesses you ten times for each' }
  };
  A.trkSunnah = SUNNAH;
  function todayOf(id) {
    var d = (T().pd || {})[A.today()];
    return (d && d[id]) || 0;
  }
  function byId(id) {
    var l = phrases();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  /* a round on the fingers: for a phrase with a daily number, a target that divides it (or it divides), else the number itself */
  function roundOf(p) {
    var sn = SUNNAH[p.id],
      t = T().target;
    if (sn && sn.goal) return t && (sn.goal % t === 0 || t % sn.goal === 0) ? t : sn.goal;
    return t || (sn && sn.after) || 33;
  }
  A.trkPhrase = function () {
    var l = phrases();
    for (var i = 0; i < l.length; i++) if (l[i].id === T().cur) return l[i];
    return l[0];
  };
  function paint(el) {
    var p = A.trkPhrase(),
      k = A.today(),
      today = T().days[k] || 0;
    var all = $('[data-all]', el),
      th = $('[data-this]', el);
    if (all) all.textContent = A.fmtN(T().total || 0);
    if (th) th.textContent = A.fmtN((T().per || {})[p.id] || 0);
    var td = $('[data-today]', el);
    if (td) td.textContent = A.fmtN(today);
    var tp = $('[data-tp]', el);
    if (tp) tp.textContent = A.fmtN(todayOf(p.id));
  }
  function nextTs(tr) {
    var ts = Date.now(),
      log = tr.log || [];
    for (var i = 0; i < log.length; i++) if (log[i].t >= ts) ts = log[i].t + 1;
    return ts;
  }
  /* close the running session into the history log */
  function logSession() {
    var tr = T();
    if (!tr.live) return;
    var ts = nextTs(tr),
      entry = { t: ts, id: tr.cur, n: tr.live },
      by = tr.liveBy && Object.keys(tr.liveBy).length ? tr.liveBy : null;
    if (by) {
      var keys = Object.keys(by);
      if (keys.length > 1 || keys[0] !== A.keyAt(ts)) entry.d = Object.assign({}, by);
    }
    tr.log = (tr.log || []).concat([entry]).slice(-200);
    tr.liveBy = {};
  }
  /* count n of a phrase on a day: the day, the phrase, the phrase on that day, all time */
  function credit(id, n, k) {
    var tr = T(),
      p = byId(id),
      sn = SUNNAH[id],
      today = k === A.today(),
      before = today ? todayOf(id) : 0;
    tr.total = (tr.total || 0) + n;
    tr.days[k] = (tr.days[k] || 0) + n;
    tr.per = tr.per || {};
    tr.per[id] = (tr.per[id] || 0) + n;
    tr.pd = tr.pd || {};
    var newDay = !tr.pd[k];
    var d = (tr.pd[k] = tr.pd[k] || {});
    d[id] = (d[id] || 0) + n;
    /* keep sixty days of the per-phrase record */
    var keys = newDay && Object.keys(tr.pd);
    if (keys && keys.length > 60)
      keys
        .sort()
        .slice(0, keys.length - 60)
        .forEach(function (x) {
          delete tr.pd[x];
        });
    if (S.prefs.progressNotices && today && p && sn && sn.goal && before < sn.goal && d[id] >= sn.goal) {
      A.toast(label(p) + ' · ' + A.fmtN(d[id]), 'check');
      A.N.haptic('success');
    }
  }
  function add(n) {
    var tr = T(),
      k = A.today();
    credit(A.trkPhrase().id, n, k);
    tr.liveBy = tr.liveBy || {};
    tr.liveBy[k] = (tr.liveBy[k] || 0) + n;
    A.save();
  }
  /* inverse of credit: take back a round or session recorded by mistake; returns the exact counts removed */
  function debit(id, n, k, byDay) {
    var tr = T(),
      taken = { total: 0, per: 0, days: {}, pd: {} };
    var beforeTot = tr.total || 0;
    taken.total = Math.min(beforeTot, n);
    tr.total = beforeTot - taken.total;
    if (tr.per && tr.per[id] != null) {
      taken.per = Math.min(tr.per[id], n);
      tr.per[id] -= taken.per;
      if (!tr.per[id]) delete tr.per[id];
    }
    function takeDay(dk, want) {
      if (want <= 0) return 0;
      var pdRow = tr.pd && tr.pd[dk],
        pdHave = pdRow && pdRow[id] != null ? pdRow[id] : 0,
        dayHave = tr.days && tr.days[dk] != null ? tr.days[dk] : 0,
        gotPd = Math.min(pdHave, want),
        dayAvail = dayHave;
      /* when per-phrase records exist for this day without this phrase, never debit counts belonging to other phrases */
      if (!pdHave && pdRow) {
        var other = 0;
        Object.keys(pdRow).forEach(function (k2) {
          other += pdRow[k2] || 0;
        });
        dayAvail = Math.max(0, dayHave - other);
      }
      var gotDay = Math.min(dayAvail, pdHave ? gotPd : want);
      if (gotDay > 0 && tr.days && tr.days[dk] != null) {
        tr.days[dk] -= gotDay;
        taken.days[dk] = (taken.days[dk] || 0) + gotDay;
        if (!tr.days[dk]) delete tr.days[dk];
      }
      if (gotPd > 0 && tr.pd && tr.pd[dk] && tr.pd[dk][id] != null) {
        tr.pd[dk][id] -= gotPd;
        taken.pd[dk] = (taken.pd[dk] || 0) + gotPd;
        if (!tr.pd[dk][id]) delete tr.pd[dk][id];
        if (!Object.keys(tr.pd[dk]).length) delete tr.pd[dk];
      }
      return Math.max(gotDay, gotPd);
    }
    if (byDay && Object.keys(byDay).length) {
      Object.keys(byDay).forEach(function (dk) {
        takeDay(dk, byDay[dk]);
      });
    } else {
      var left = n - takeDay(k, n);
      /* legacy cross-midnight session: counted the day before, closed after midnight */
      if (left > 0 && A.shift) takeDay(A.shift(k, -1), left);
    }
    return taken;
  }
  function restoreTaken(id, taken) {
    var tr = T();
    if (!taken) return;
    if (taken.total) tr.total = (tr.total || 0) + taken.total;
    if (taken.per) {
      tr.per = tr.per || {};
      tr.per[id] = (tr.per[id] || 0) + taken.per;
    }
    Object.keys(taken.days || {}).forEach(function (dk) {
      if (!taken.days[dk]) return;
      tr.days = tr.days || {};
      tr.days[dk] = (tr.days[dk] || 0) + taken.days[dk];
    });
    Object.keys(taken.pd || {}).forEach(function (dk) {
      if (!taken.pd[dk]) return;
      tr.pd = tr.pd || {};
      var row = (tr.pd[dk] = tr.pd[dk] || {});
      row[id] = (row[id] || 0) + taken.pd[dk];
    });
  }
  /* what the home-screen widget did while the app was closed: taps continue the same round as the app, a reset
     closes it, and a round finished on the fingers is logged as a session. Each event names its phrase and day. */
  A.trkWidget = function (ev) {
    var tr = T(),
      k = A.today(),
      got = 0;
    (ev || []).forEach(function (e) {
      if (!e) return;
      if (e.k === 'reset') {
        logSession();
        tr.live = 0;
        tr.liveBy = {};
        return;
      }
      if (e.k === 'pick') return void pick(e.id);
      if (e.k === 'target') {
        if (TARGETS.indexOf(+e.n) >= 0) tr.target = +e.n;
        return;
      }
      var n = Math.max(0, Math.min(10000, Math.round(+e.n || 0)));
      if (!n || !byId(e.id)) return;
      var dk = /^\d{4}-\d\d-\d\d$/.test(e.d || '') ? e.d : k;
      credit(e.id, n, dk);
      if (e.k === 'tap') {
        if (e.id === tr.cur) {
          tr.live = (tr.live || 0) + n;
          tr.liveBy = tr.liveBy || {};
          tr.liveBy[dk] = (tr.liveBy[dk] || 0) + n;
        }
      } else {
        var ts = +e.t || nextTs(tr);
        if (
          (tr.log || []).some(function (x) {
            return x.t === ts;
          })
        )
          ts = nextTs(tr);
        var entry = { t: ts, id: e.id, n: n };
        if (dk !== A.keyAt(ts)) entry.d = { [dk]: n };
        tr.log = (tr.log || []).concat([entry]).slice(-200);
      }
      got += n;
    });
    A.save();
    if (got) A.toast('+' + A.fmtN(got) + ' from your widget', 'widget');
    return got;
  };
  /* what the widget needs to show the same tracker as the app */
  A.trkSync = function () {
    var p = A.trkPhrase(),
      tr = T(),
      sn = SUNNAH[p.id] || {};
    return {
      id: p.id,
      ar: p.ar || '',
      tr: A.showTr() ? p.tr : '',
      target: tr.target || 0,
      round: roundOf(p),
      live: tr.live || 0,
      day: A.today(),
      today: todayOf(p.id),
      goal: sn.goal || 0,
      after: sn.after || 0,
      fingers: true,
      /* every phrase, so that the widget changes from one to the next by itself */
      all: phrases().map(function (x) {
        var s = SUNNAH[x.id] || {};
        return {
          id: x.id,
          ar: x.ar || '',
          tr: A.showTr() ? x.tr : '',
          n: todayOf(x.id),
          goal: s.goal || 0,
          after: s.after || 0,
          target: s.goal || s.after || (TARGETS.indexOf(x.n) >= 0 ? x.n : tr.target || 0),
          round: roundOf(x)
        };
      }),
      targets: TARGETS,
      goals: Object.keys(SUNNAH)
        .filter(function (id) {
          return SUNNAH[id].goal && byId(id);
        })
        .map(function (id) {
          var x = byId(id);
          return { id: id, tr: A.showTr() ? x.tr : '', ar: x.ar || '', n: todayOf(id), g: SUNNAH[id].goal };
        })
    };
  };
  function recent() {
    var log = (T().log || []).slice(-4).reverse(),
      names = {};
    phrases().forEach(function (p) {
      names[p.id] = label(p);
    });
    if (!log.length) return '';
    return (
      '<div class="sec"><h2>Recent sessions</h2></div><div class="card pad0"><div class="list">' +
      log
        .map(function (s) {
          var d = new Date(s.t),
            k = A.keyAt(s.t),
            when = (k === A.today() ? 'Today' : A.fmtDate(k, 'short')) + ' · ' + A.fmtTxt(s.t);
          void d;
          return (
            '<div class="li"><span class="badge b-s h-teal">' +
            ic('tracker', 's') +
            '</span><div class="grow"><div class="t clamp1">' +
            esc(names[s.id] || 'Custom') +
            '</div><div class="s">' +
            esc(when) +
            '</div></div><span class="x num">' +
            A.fmtN(s.n) +
            '</span><button type="button" class="ib ghost" style="width:44px;height:44px" data-a="trk-del-log" data-t="' +
            s.t +
            '" data-id="' +
            esc(s.id) +
            '" data-n="' +
            s.n +
            '" aria-label="' +
            esc(A.T('Remove') + ' ' + (names[s.id] || A.T('Custom'))) +
            '">' +
            ic('close', 'xs') +
            '</button></div>'
          );
        })
        .join('') +
      '</div></div>'
    );
  }

  A.V.tasbih = function () {
    return { redirect: '#/tracker' };
  };
  /* #/tracker/<phrase> (from a widget) opens the tracker on that phrase */
  function pick(id) {
    var tr = T();
    if (tr.cur === id || !byId(id)) return false;
    logSession();
    tr.cur = id;
    tr.live = 0;
    tr.liveBy = {};
    var p = A.trkPhrase(),
      sn = SUNNAH[p.id];
    if (sn && sn.goal) tr.target = sn.goal;
    else if (sn && sn.after) tr.target = sn.after;
    else if (p.n && TARGETS.indexOf(p.n) >= 0) tr.target = p.n;
    A.save();
    return true;
  }
  A.V.tracker = function (a) {
    if (a && a[0]) {
      pick(a[0]);
      return { redirect: '#/tracker' };
    }
    var p = A.trkPhrase(),
      tr = T(),
      sn = SUNNAH[p.id],
      round = roundOf(p),
      td = todayOf(p.id);
    var h =
      '<header class="top"><div class="tt"><div class="eyebrow">Remembrance through the day</div><h1>Tracker</h1></div><div class="acts"><button type="button" class="ib" data-a="trk-stats" aria-label="Tracker history">' +
      ic('insights', 's') +
      '</button>' +
      A.meButton() +
      '</div></header>';
    h += '<div class="trk">';
    h +=
      '<div class="trk-chips" role="group" aria-label="Phrase">' +
      phrases()
        .map(function (x) {
          var g = SUNNAH[x.id] && SUNNAH[x.id].goal,
            met = g && todayOf(x.id) >= g;
          return (
            '<button type="button" class="chip' +
            (x.id === tr.cur ? ' on' : '') +
            (met ? ' met' : '') +
            '" data-a="trk-pick" data-id="' +
            esc(x.id) +
            '" aria-pressed="' +
            (x.id === tr.cur) +
            '">' +
            (met ? ic('check', 'xs') : '') +
            esc(label(x)) +
            '</button>'
          );
        })
        .join('') +
      '<button type="button" class="chip" data-a="trk-custom" aria-label="Your own phrase">' +
      ic('plus', 'xs') +
      '</button></div>';
    h +=
      '<div class="trk-phrase">' +
      (p.ar ? '<div class="ar" lang="ar">' + esc(p.ar) + '</div>' : '') +
      /* in Arabic the phrase itself is the meaning */
      (A.ar() ? '' : p.en || (A.showTr() && p.tr) ? '<div class="tr">' + esc(p.en || p.tr) + '</div>' : '') +
      '<div class="trk-sn">' +
      (sn
        ? '<span class="lp-tag ' +
          (sn.goal ? 'k-r' : 'k-s') +
          '">' +
          (sn.goal
            ? A.T('Sunnah') + ' · ' + A.fmtN(sn.goal) + ' ' + A.T('a day')
            : sn.after
              ? A.T('After each prayer') + ' · ' + A.fmtN(sn.after)
              : A.T('No set number')) +
          '</span><button type="button" class="linkbtn" data-a="trk-why" data-k="' +
          sn.key +
          '">' +
          esc(sn.d) +
          ' ' +
          ic('info', 'xs') +
          '</button>'
        : '<span class="lp-tag k-s">' + A.T('No set number') + '</span>') +
      '</div></div>';
    h +=
      '<div class="trk-pace">' +
      A.pace.button(
        { lt: p.lt || (p.ar ? p.ar.replace(/[^ء-ي]/g, '').length : 12), ar: p.ar, uid: 'trk:' + p.id },
        round,
        false,
        'big'
      ) +
      '</div>';
    h +=
      '<div class="trk-tools"><button type="button" class="chip on" data-a="trk-target" style="min-height:44px;padding:0 16px;font-size:13px">' +
      ic('target', 'xs') +
      A.T('Round') +
      ' ' +
      A.fmtN(round) +
      '</button></div>';
    h += S.hints.countTut
      ? '<p class="faint small trk-how"><button type="button" class="linkbtn" data-a="count-tour">' +
        A.T('How counting works') +
        '</button></p>'
      : '<button type="button" class="ct-banner" data-a="count-tour"><span class="badge b-s">' +
        ic('fingers', 's') +
        '</span><span class="grow"><b>' +
        A.T('New to counting on your fingers?') +
        '</b><span>' +
        A.T('A short practice, under a minute') +
        '</span></span>' +
        ic('right', 's') +
        '</button>';
    h += '</div>';
    /* today: the numbers the Sunnah sets, each on its own, and the day's total as a figure */
    var goals = Object.keys(SUNNAH).filter(function (id) {
      return (
        SUNNAH[id].goal &&
        phrases().some(function (x) {
          return x.id === id;
        })
      );
    });
    var names = {};
    phrases().forEach(function (x) {
      names[x.id] = label(x);
    });
    h +=
      '<div class="sec"><h2>Today</h2><span class="aside">' +
      A.fmtN(T().days[A.today()] || 0) +
      ' ' +
      A.T('in all') +
      '</span></div><div class="card pad0 trk-day">' +
      goals
        .map(function (id) {
          var n = todayOf(id),
            g = SUNNAH[id].goal,
            f = Math.min(1, n / g);
          return (
            '<button type="button" class="set trk-goal' +
            (n >= g ? ' met' : '') +
            (id === tr.cur ? ' cur' : '') +
            '" data-a="trk-pick" data-id="' +
            id +
            '"><span class="trk-gr" style="--f:' +
            f.toFixed(3) +
            '">' +
            (n >= g ? ic('check', 'xs') : '') +
            '</span><div class="grow"><div class="t">' +
            esc(names[id]) +
            '</div><div class="s">' +
            A.fmtN(Math.min(n, g)) +
            ' ' +
            A.T('of') +
            ' ' +
            A.fmtN(g) +
            (n > g ? ' · +' + A.fmtN(n - g) : '') +
            '</div></div><span class="faint">' +
            ic('right', 's') +
            '</span></button>'
          );
        })
        .join('') +
      (sn && sn.goal
        ? ''
        : '<div class="set trk-this"><div class="grow"><div class="t">' +
          esc(label(p)) +
          '</div><div class="s">' +
          A.T('This phrase today') +
          '</div></div><b class="num" data-tp>' +
          A.fmtN(td) +
          '</b></div>') +
      '</div>';
    h +=
      '<div class="grid2"><div class="card stat h-teal">' +
      ic('tracker', 's') +
      '<div class="v" data-this>0</div><div class="k">This phrase, all time</div></div><div class="card stat h-gold">' +
      ic('star', 's') +
      '<div class="v" data-all>0</div><div class="k">All phrases, all time</div></div></div>';
    h +=
      '<div class="card col hd-card">' +
      A.saidFold('abudawud:1502', '') +
      '<div class="refs"><a href="https://sunnah.com/abudawud:1502" data-a="ext">' +
      ic('link', 'xs') +
      'Abū Dāwūd 1502 · ' +
      esc(A.grade('abudawud:1502')) +
      '</a>' +
      A.shareMark('h-abudawud:1502', 'Counting on your fingers') +
      '</div></div>';
    h += recent();
    if (A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS && S.prefs.widgets)
      h +=
        '<button type="button" class="card coll press h-teal" data-a="pin-widget" data-w="tasbih"><div class="badge">' +
        ic('widget') +
        '</div><div class="grow"><div class="t">Add the tracker widget</div><div class="s">' +
        'Your Sunnah numbers for today, on your home screen' +
        '</div></div>' +
        ic('right', 's') +
        '</button>';
    return {
      html: h,
      title: 'Tracker',
      tab: 3,
      reactivate: function () {
        if (S.prefs.wake) A.N.keepAwake(true);
      },
      mount: function (el) {
        paint(el);
        var pb = $('.trk-pace .pace', el);
        if (pb) {
          A.pace.bind(pb, {
            it: { lt: p.lt || (p.ar ? p.ar.replace(/[^ء-ي]/g, '').length : 12), ar: p.ar, uid: 'trk:' + p.id },
            n: round,
            onDone: function () {
              var t2 = T();
              logSession();
              t2.live = round;
              add(round);
              logSession();
              var lastEntry = (t2.log || [])[t2.log.length - 1];
              t2.live = 0;
              A.save();
              A.fx.done();
              lastTrkUndo = lastEntry ? { mode: 'round', entry: lastEntry, k: A.today() } : null;
              A.toast(
                A.fmtN(round) + ' · ' + label(p),
                'check',
                lastTrkUndo
                  ? '<button type="button" class="btn sec sm" data-a="trk-undo">' + A.T('Undo') + '</button>'
                  : ''
              );
              A.rerender();
            }
          });
          A.pace.longPress(pb);
          A.knob(pb);
        }
        if (S.prefs.wake) A.N.keepAwake(true);
      },
      unmount: function () {
        A.pace.stop();
        A.N.keepAwake(false);
      }
    };
  };
  A.acts['trk-why'] = function (el) {
    var k = el.dataset.k,
      hd = window.HADITH[k];
    if (!hd) return;
    A.sheet(
      'The evidence',
      A.said(k, '', true) +
        '<div class="refs" style="margin-top:12px"><a href="https://sunnah.com/' +
        k +
        '" data-a="ext">' +
        ic('link', 'xs') +
        esc(A.refLabel(k)) +
        (hd.g ? ' · ' + esc(hd.g) : '') +
        '</a></div>',
      { head: A.shareMark('h-' + k) }
    );
  };
  A.acts['trk-pick'] = function (el) {
    if (pick(el.dataset.id)) {
      A.N.haptic('click');
      A.rerender();
    }
  };
  A.acts['trk-target'] = function () {
    /* counted on the fingers, a phrase with its own daily number keeps rounds that fit it: only those are offered */
    var sn = SUNNAH[A.trkPhrase().id],
      fit =
        sn && sn.goal
          ? TARGETS.filter(function (t) {
              return t && (sn.goal % t === 0 || t % sn.goal === 0);
            })
          : TARGETS;
    A.options(
      'Target',
      fit.map(function (t) {
        return {
          v: t,
          t: t ? 'Count to ' + A.fmtN(t) : 'No target',
          s: t === 33 ? 'After-prayer remembrance' : t === 100 ? 'A hundred times' : t === 0 ? 'Free counting' : ''
        };
      }),
      T().target,
      function (v) {
        var tr = T();
        logSession();
        tr.target = +v;
        tr.live = 0;
        A.save();
        A.rerender();
      }
    );
  };
  A.acts['trk-custom'] = function () {
    var tr = T(),
      ar = A.ar();
    A.sheet(
      'Your own phrase',
      (ar
        ? '<div class="field"><label for="cAr">الذكر</label><input class="input ar" id="cAr" maxlength="200" dir="rtl" lang="ar" placeholder="مثال: يا حي يا قيوم"></div><div class="field"><label for="cEn">Meaning (optional)</label><input class="input" id="cEn" maxlength="120"></div>'
        : '<div class="field"><label for="cTr">Name or transliteration</label><input class="input" id="cTr" maxlength="60" placeholder="e.g. Yā Ḥayyu yā Qayyūm"></div><div class="field"><label for="cAr">Arabic (optional)</label><input class="input ar" id="cAr" maxlength="200" dir="rtl" lang="ar"></div><div class="field"><label for="cEn">Meaning (optional)</label><input class="input" id="cEn" maxlength="120"></div>') +
        '<button type="button" class="btn pri wide" id="cOk">Add phrase</button>' +
        ((tr.custom || []).length
          ? '<div class="divider"></div><div class="eyebrow">Your phrases</div>' +
            tr.custom
              .map(function (c) {
                var nm = label(c);
                return (
                  '<div class="set" style="padding:8px 0"><div class="grow"><div class="t">' +
                  esc(nm) +
                  '</div></div><button type="button" class="ib ghost" data-del="' +
                  esc(c.id) +
                  '" aria-label="Delete ' +
                  esc(nm) +
                  '">' +
                  ic('trash', 's') +
                  '</button></div>'
                );
              })
              .join('')
          : ''),
      {
        mount: function (el, o) {
          $('#cOk', el).addEventListener('click', function () {
            var arVal = $('#cAr', el).value.trim(),
              trn = ar ? arVal : $('#cTr', el).value.trim();
            if (!trn) {
              $(ar ? '#cAr' : '#cTr', el).focus();
              return;
            }
            var id = 'c' + Date.now().toString(36);
            logSession();
            tr.custom = (tr.custom || []).concat([
              { id: id, tr: trn, ar: arVal, en: $('#cEn', el).value.trim(), n: 0 }
            ]);
            tr.cur = id;
            tr.live = 0;
            A.save();
            o.close();
            A.rerender();
          });
          el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-del]');
            if (!b) return;
            var delId = b.dataset.del,
              item = (tr.custom || []).filter(function (c) {
                return c.id === delId;
              })[0];
            if (!item) return;
            o.close();
            A.confirm(
              'Delete this phrase?',
              label(item) + ' · ' + A.T('Past counts stay in your history.'),
              'Delete',
              function () {
                /* what was counted stays with the phrase it was said for */
                if (tr.cur === delId) pick('subhanallah');
                tr.custom = (tr.custom || []).filter(function (c) {
                  return c.id !== delId;
                });
                tr.removedCustom = tr.removedCustom || {};
                tr.removedCustom[delId] = Date.now();
                A.save();
                A.rerender();
              },
              true
            );
          });
        }
      }
    );
  };
  var lastTrkUndo = null;
  function logKey(x) {
    return x.t + '|' + x.id + '|' + x.n;
  }
  A.acts['trk-undo'] = function () {
    if (!lastTrkUndo) return;
    var u = lastTrkUndo,
      tr = T();
    lastTrkUndo = null;
    if (u.mode === 'round') {
      var idx = (tr.log || []).lastIndexOf(u.entry);
      if (idx < 0)
        idx = (tr.log || []).findIndex(function (x) {
          return x.t === u.entry.t && x.id === u.entry.id && x.n === u.entry.n;
        });
      if (idx >= 0) tr.log.splice(idx, 1);
      tr.removedLog = tr.removedLog || {};
      tr.removedLog[logKey(u.entry)] = Date.now();
      debit(u.entry.id, u.entry.n, u.k, u.entry.d);
    } else if (u.mode === 'restore') {
      tr.log = (tr.log || []).concat([u.entry]).sort(function (a, b) {
        return a.t - b.t;
      });
      if (tr.removedLog) delete tr.removedLog[logKey(u.entry)];
      restoreTaken(u.entry.id, u.taken);
    }
    A.save();
    $('#toast').classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['trk-del-log'] = function (el) {
    var ts = +el.dataset.t,
      sid = el.dataset.id,
      sn = +el.dataset.n,
      tr = T(),
      idx = (tr.log || []).findIndex(function (x) {
        return x.t === ts && (!sid || x.id === sid) && (!sn || x.n === sn);
      });
    if (idx < 0)
      idx = (tr.log || []).findIndex(function (x) {
        return x.t === ts;
      });
    if (idx < 0) return;
    var s = tr.log[idx],
      p = byId(s.id),
      nm = p ? label(p) : A.T('Custom');
    A.confirm(
      'Remove this session?',
      nm + ' · ' + A.fmtN(s.n),
      'Remove',
      function () {
        var i = (tr.log || []).indexOf(s);
        if (i < 0) return;
        tr.log.splice(i, 1);
        tr.removedLog = tr.removedLog || {};
        tr.removedLog[logKey(s)] = Date.now();
        var dayKey = A.keyAt(s.t),
          taken = debit(s.id, s.n, dayKey, s.d);
        A.save();
        lastTrkUndo = { mode: 'restore', entry: s, k: dayKey, taken: taken };
        A.N.haptic('tick');
        A.rerender();
        A.toast(
          'Session removed',
          'check',
          '<button type="button" class="btn sec sm" data-a="trk-undo">' + A.T('Undo') + '</button>'
        );
      },
      true
    );
  };
  A.acts['trk-stats'] = function () {
    A.go('#/insights/tracker');
  };
  A.acts['w-theme'] = function (el) {
    S.prefs.wTheme = el.dataset.v;
    A.$$('[data-a="w-theme"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    A.N.haptic('tick');
    A.save(true);
  };
  A.acts['pin-widget'] = function (el) {
    if (!S.prefs.widgets || window.ADHKAR_DESKTOP || window.ADHKAR_IOS) return;
    if (!A.N.pinWidget(el.dataset.w)) A.toast('Long-press your home screen → Widgets → Adhkār');
  };
})();
