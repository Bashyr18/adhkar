/* The adhkār at their time, by ear. Each of the three sessions can come as a notification, as a voice that says it is
   time, or as the adhkār themselves reciting so you say them along. On the phone Recital.java does this with the app
   closed; on a computer the page does it while Adhkār is open or in the tray. Off until it is chosen. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon,
    AU = A.audio,
    IDS = ['morning', 'evening', 'sleep'];

  function pref() {
    return S.prefs.recite;
  }
  function own() {
    return !!(
      !window.ADHKAR_DESKTOP &&
      !window.ADHKAR_IOS &&
      A.N.has &&
      window.AndroidBridge &&
      typeof window.AndroidBridge.reciteStart === 'function'
    );
  }
  /* an iPhone does not let an app begin to play by itself, so there only the notification stays */
  function here() {
    return !!(A.N.has && AU.ok() && !window.ADHKAR_IOS);
  }
  function say(id) {
    var f = 'say-' + id + (A.ar() ? '-ar' : '-en');
    return { n: 'o' + f.replace(/-/g, '') + '.mp3', u: 'asset:audio/' + f + '.mp3' };
  }

  /* ---------- what is recited ---------- */
  function ready(id) {
    var off = {};
    AU.missing().forEach(function (f) {
      off[f.n] = 1;
    });
    var all = A.items(id).filter(function (it) {
      return it.kind !== 'open';
    });
    return {
      all: all,
      list: all.filter(function (it) {
        var f = AU.files(it);
        return (
          f.length &&
          !f.some(function (x) {
            return off[x.n];
          })
        );
      })
    };
  }
  function plan(id) {
    var once = pref()[id].times === 'once',
      r = ready(id);
    // Do not arm an incomplete playlist or shift the reader's item numbers.
    if (r.list.length !== r.all.length) return [];
    return r.list.map(function (it) {
      return {
        t: it.title,
        a: A.ar() ? A.T(it.title) : '',
        f: AU.files(it).map(AU.cue),
        n: once ? 1 : Math.max(1, it.target || 1)
      };
    });
  }
  function minutes(id) {
    var once = pref()[id].times === 'once',
      s = 0;
    ready(id).list.forEach(function (it) {
      var one = A.pace ? A.pace.rep(it) / 1000 : 6;
      s += (one + 0.6) * (once ? 1 : Math.max(1, it.target || 1));
    });
    return Math.max(1, Math.round(s / 60));
  }

  A.recite = {
    here: here,
    interrupt: stop,
    on: function () {
      return (
        here() &&
        IDS.some(function (id) {
          return pref()[id].mode !== 'off';
        })
      );
    },
    /* for the phone's own scheduler (Recital.java) */
    config: function () {
      if (!A.recite.on()) return null;
      var r = pref(),
        o = { route: r.route, vol: r.vol, silent: !!r.silent };
      IDS.forEach(function (id) {
        o[id] = {
          full: r[id].times === 'full',
          mode: r[id].mode,
          lead: [say(id).n],
          list: r[id].mode === 'auto' ? plan(id) : []
        };
      });
      return o;
    },
    /* for the computer's reminders (desk.js): what a reminder brings with it */
    kind: function (id) {
      return here() && !own() ? pref()[id].mode : 'off';
    },
    due: function (id) {
      if (IDS.indexOf(id) < 0 || !here() || own() || busy() || !S.notif.enabled || !S.notif[id].on) return;
      if (S.notif.smart && A.dayDone(A.today())[id]) return;
      if (pref()[id].mode === 'auto') run(id, true);
      else if (pref()[id].mode === 'voice') run(id, true, true);
    }
  };
  /* reading, or listening to something else: nothing begins over it */
  function busy() {
    var v = document.querySelector('.reader, .kahf, #notebook, .nb-shell, .nb-gate');
    return !!W || AU.active() || !!v || document.documentElement.classList.contains('au-on');
  }

  /* ---------- the page's own player, for a computer ---------- */
  var W = null;
  function run(id, lead, only) {
    if (AU.active()) return false;
    stop();
    var l = only ? [] : plan(id);
    if (!only && !l.length) return false;
    W = { key: A.today(), whole: pref()[id].times === 'full', id: id, list: l, i: lead ? -1 : 0, r: 0, playing: true };
    step();
    return true;
  }
  function step() {
    if (!W) return;
    if (W.i >= W.list.length) {
      var id = W.id,
        heard = W.list.length && W.whole && W.key === A.today();
      stop();
      if (heard) ask(id);
      return;
    }
    var it = W.i < 0 ? null : W.list[W.i];
    A.N.audioMeta(it ? A.T(it.t) : A.T(NAME[W.id]), it ? A.T(NAME[W.id]) : '');
    A.N.call('audioPlay', JSON.stringify(it ? it.f : [say(W.id).n]), 1);
    W.playing = true;
    show();
  }
  function stop() {
    if (!W) return;
    W = null;
    A.N.call('audioStop');
    show();
  }
  function cmd(c) {
    if (own()) return A.N.call('reciteCmd', c);
    if (!W) return;
    if (c === 'stop' || c === 'later') return stop();
    if (c === 'next' || c === 'prev') {
      W.whole = false;
      W.i = Math.max(0, W.i + (c === 'next' ? 1 : -1));
      W.r = 0;
      return step();
    }
    var play = c === 'play' || (c === 'toggle' && !W.playing);
    W.playing = play;
    A.N.call(play ? 'audioResume' : 'audioPause');
    show();
  }
  var nat = (window.__native = window.__native || {});
  function over(name, fn) {
    var was = nat[name];
    nat[name] = function () {
      if (W) return fn.apply(null, arguments);
      return was && was.apply(this, arguments);
    };
  }
  over('onAudioEnd', function () {
    advance();
  });
  function advance() {
    if (!W) return;
    if (W.i >= 0 && ++W.r < W.list[W.i].n) return step();
    W.i++;
    W.r = 0;
    step();
  }
  over('onAudioError', stop);
  over('onAudioPos', function () {});
  over('onAudioState', function (st) {
    W.playing = st === 'playing';
    show();
  });
  over('onMediaCmd', cmd);

  /* ---------- the bar that shows it, above the tabs ---------- */
  var NAME = { morning: 'Morning adhkār', evening: 'Evening adhkār', sleep: 'Before you sleep' },
    last = null;
  function state() {
    if (!W) return { on: false };
    var it = W.list[Math.max(0, W.i)];
    return { on: true, id: W.id, i: Math.max(0, W.i), n: W.list.length, t: it ? it.t : NAME[W.id], playing: W.playing };
  }
  function show(st) {
    st = st || state();
    last = st;
    var el = document.getElementById('recital');
    document.documentElement.classList.toggle('reciting', !!st.on);
    if (!st.on) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'recital';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', A.T('Adhkār reciting'));
      el.innerHTML =
        '<a class="rc-t"><i class="rc-w" aria-hidden="true"><b></b><b></b><b></b></i><span><b data-rc="t"></b><small data-rc="s"></small></span></a>' +
        '<button type="button" class="ib ghost" data-a="rc" data-c="toggle"></button>' +
        '<button type="button" class="ib ghost" data-a="rc" data-c="next" aria-label="' +
        esc(A.T('Next')) +
        '">' +
        ic('right', 's') +
        '</button><button type="button" class="ib ghost" data-a="rc" data-c="stop" aria-label="' +
        esc(A.T('Stop')) +
        '">' +
        ic('close', 's') +
        '</button>';
      document.body.appendChild(el);
    }
    el.classList.toggle('held', !st.playing);
    el.querySelector('.rc-t').setAttribute('href', '#/r/' + st.id + '/' + st.i);
    el.querySelector('[data-rc=t]').textContent = A.T(st.t || NAME[st.id]);
    el.querySelector('[data-rc=s]').textContent =
      A.T(NAME[st.id]) + (st.n ? ' · ' + A.fmtN(st.i + 1) + ' / ' + A.fmtN(st.n) : '');
    var b = el.querySelector('[data-c=toggle]');
    if (b.dataset.p !== String(!!st.playing)) {
      b.dataset.p = !!st.playing;
      b.innerHTML = ic(st.playing ? 'pause' : 'play', 's');
      b.setAttribute('aria-label', A.T(st.playing ? 'Pause' : 'Play'));
    }
  }
  nat.onRecital = show;
  A.acts.rc = function (el) {
    A.N.haptic('tick');
    cmd(el.dataset.c);
  };
  /* the app tells the phone when something is being read, so nothing begins over it */
  var told = null;
  function reading() {
    var r = !!document.querySelector('body > .reader, .kahf, #notebook, .nb-shell, .nb-gate');
    if (own() && r !== told) A.N.call('reciteReading', (told = r));
  }
  window.addEventListener('hashchange', function () {
    setTimeout(reading, 400);
  });

  /* ---------- afterwards ---------- */
  /* hearing is not saying: it asks, and counts only what you say you said */
  function ask(id) {
    var key = A.today();
    if (A.dayDone(key)[id]) return;
    A.confirm(
      'Did you say them too?',
      A.T('Count what was recited in this session as said today.'),
      'Yes, count them',
      function () {
        if (key !== A.today()) return;
        A.items(id).forEach(function (it) {
          if (it.kind !== 'open')
            A.setCnt(key, A.colKey(id), it.id, Math.max(A.cnt(key, A.colKey(id), it.id), it.target || 1));
        });
        A.N.haptic('success');
        A.toast('Counted', 'check');
        A.rerender();
      },
      false,
      'Not all of them'
    );
  }
  A.V.recited = function (a) {
    var id = IDS.indexOf(a[0]) >= 0 ? a[0] : 'morning';
    setTimeout(function () {
      A.go('#/c/' + id, true);
      if (a[1] === A.today())
        setTimeout(function () {
          if (A.today() === a[1] && location.hash === '#/c/' + id) ask(id);
        }, 500);
    }, 0);
    return { html: '', title: '', tab: 1 };
  };

  /* ---------- settings ---------- */
  function seg(act, val, opts, data) {
    return (
      '<div class="seg sm">' +
      opts
        .map(function (o) {
          return (
            '<button type="button" data-a="' +
            act +
            '"' +
            (data || '') +
            ' data-v="' +
            o[0] +
            '" aria-pressed="' +
            (String(val) === String(o[0])) +
            '">' +
            o[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function when(id) {
    var n = S.notif[id];
    if (!S.notif.enabled || !n.on) return A.T('Its reminder is off');
    if (id === 'sleep') {
      var hm = String(n.at || '').split(':'),
        hh = +hm[0],
        mm = +hm[1];
      var lbl =
        isFinite(hh) && isFinite(mm) && A.fmtTxt
          ? A.fmtTxt(Date.UTC(2000, 0, 1, hh, mm) + new Date(Date.UTC(2000, 0, 1, hh, mm)).getTimezoneOffset() * 60000)
          : A.fmtN(n.at);
      return A.T('At') + ' ' + esc(lbl);
    }
    var from =
      id === 'morning' ? (n.from === 'sunrise' ? 'sunrise' : 'Fajr') : n.from === 'maghrib' ? 'Maghrib' : 'ʿAṣr';
    var t = S.loc && A.pday(A.today()),
      at = t && A.sessionStarts(t)[id];
    return (
      (isFinite(at) && at ? A.fmtTxt(at + n.after * 60000) + ' · ' : '') +
      (A.ar() ? 'بعد ' + A.T(from) + ' بـ ' + A.fmtN(n.after) + ' د' : n.after + ' min after ' + from)
    );
  }
  function card(id) {
    var p = pref()[id],
      h =
        '<div class="card rc-card"><div class="rc-h"><span class="badge s">' +
        ic(id === 'morning' ? 'sunrise' : id === 'evening' ? 'sunset' : 'moon', 's') +
        '</span><div class="grow"><b>' +
        A.T(NAME[id]) +
        '</b><small>' +
        when(id) +
        '</small></div></div>' +
        seg(
          'rc-mode',
          p.mode,
          [
            ['off', ic('bell', 's') + '<span>' + A.T('Notification') + '</span>'],
            ['voice', ic('vol', 's') + '<span>' + A.T('Voice') + '</span>'],
            ['auto', ic('play', 's') + '<span>' + A.T('Recite') + '</span>']
          ],
          ' data-k="' + id + '"'
        );
    if (p.mode === 'off') h += '<p class="rc-say">' + A.T('You get a notification.') + '</p>';
    if (p.mode === 'voice')
      h +=
        '<div class="rc-x"><span class="rc-say">' +
        A.T('A short voice says it is time.') +
        '</span><button type="button" class="btn ghost sm" data-a="rc-hear" data-k="' +
        id +
        '">' +
        ic('play', 's') +
        'Hear it</button></div>';
    if (p.mode === 'auto') {
      var r = ready(id),
        miss = AU.missingFor(id);
      h +=
        '<p class="rc-say">' +
        A.T('The adhkār begin by themselves. Say them along.') +
        '</p><div class="rc-x"><span>' +
        A.T('Say each dhikr') +
        '</span>' +
        seg(
          'rc-times',
          p.times,
          [
            ['full', 'Its full count'],
            ['once', 'Once']
          ],
          ' data-k="' + id + '"'
        ) +
        '</div><div class="rc-x"><span>' +
        (r.list.length
          ? A.fmtN(r.list.length) +
            (r.list.length < r.all.length ? ' / ' + A.fmtN(r.all.length) : '') +
            ' ' +
            A.T('adhkār') +
            ' · ≈ ' +
            A.fmtN(minutes(id)) +
            (A.ar() ? ' د' : ' min')
          : A.T('Needs its recordings first')) +
        '</span>' +
        (!miss.length && r.list.length
          ? '<button type="button" class="btn ghost sm" data-a="rc-try" data-k="' +
            id +
            '">' +
            ic('play', 's') +
            'Try it now</button>'
          : '') +
        '</div>' +
        (miss.length ? '<div class="rc-get">' + AU.collectionButton(id, 'sec') + '</div>' : '');
    }
    return h + '</div>';
  }
  function check(ok, t, act, data) {
    return (
      '<div class="set rc-ck' +
      (ok ? ' ok' : '') +
      '"><span class="rc-dot">' +
      ic(ok ? 'check' : 'info', 's') +
      '</span><div class="grow"><div class="t">' +
      A.T(t) +
      '</div></div>' +
      (ok
        ? ''
        : '<div class="ctl"><button type="button" class="btn sec sm" data-a="' +
          act +
          '"' +
          (data || '') +
          '>Fix</button></div>') +
      '</div>'
    );
  }
  A.settingSections.recite = function () {
    var U = A.settingsUI,
      r = pref(),
      auto = IDS.some(function (id) {
        return r[id].mode === 'auto';
      });
    if (!here())
      return [
        'Voice and recitation',
        '<p class="card muted">' +
          A.T(
            window.ADHKAR_IOS ? 'On iPhone, tap the reminder, then Hands-free.' : 'Available in the installed apps.'
          ) +
          '</p>'
      ];
    var ns = A.N.notifState() || {},
      h =
        '<p class="rc-lead">' +
        A.T('Choose what happens at the time of each.') +
        '</p>' +
        IDS.map(card).join('') +
        '<a class="btn ghost wide" href="#/settings/notifications">' +
        ic('clock', 's') +
        'Change reminder times</a>';
    if (auto) {
      h +=
        U.group('How it plays', [
          own()
            ? U.row(
                'Plays through',
                '',
                seg('rc-route', r.route, [
                  ['any', 'Device audio'],
                  ['headphones', 'Headphones only']
                ])
              )
            : '',
          own()
            ? U.row(
                'Loudness',
                'Begins softly and rises',
                seg('rc-vol', r.vol, [
                  [0.4, 'Soft'],
                  [0.7, 'Medium'],
                  [1, 'Full']
                ])
              )
            : '',
          own() ? U.row('Also when my phone is on silent', '', A.sw(r.silent, 'rc-silent')) : '',
          U.row('Skip if already done', '', A.sw(S.notif.smart, 'notif-smart'))
        ]) +
        '<p class="faint rc-note">' +
        A.T(
          own() ? 'Waits while you are on a call, praying or listening.' : 'Plays while Adhkār is open or in the tray.'
        ) +
        '</p>';
    }
    if (A.recite.on() && own())
      h += U.group('Ready on this phone', [
        check(
          S.notif.enabled && ns.granted !== false,
          'Reminders are on',
          ns.granted === false ? 'os-settings' : 'notif-master',
          ' data-w="notifications"'
        ),
        check(ns.exact !== false, 'Exact alarms allowed', 'os-settings', ' data-w="exact"'),
        check(A.N.call('batteryOk') !== false, 'Battery optimisation off', 'ob-battery')
      ]);
    return ['Voice and recitation', h];
  };
  function saved() {
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
  }
  A.acts['rc-mode'] = function (el) {
    var id = el.dataset.k,
      mode = el.dataset.v;
    if (mode === 'off') {
      pref()[id].mode = mode;
      if (last && last.on && last.id === id) cmd('stop');
      return saved();
    }
    var go = function (allowed) {
      if (allowed === false) return A.rerender();
      pref()[id].mode = mode;
      S.notif[id].on = true;
      if (!AU.busy('say')) AU.download(IDS.map(say), 'say', function () {});
      AU.unpack();
      saved();
    };
    if ((!S.notif.enabled || (A.N.notifState() || {}).granted === false) && A.enableNotifs) A.enableNotifs(go);
    else go();
  };
  A.acts['rc-times'] = function (el) {
    pref()[el.dataset.k].times = el.dataset.v;
    saved();
  };
  A.acts['rc-route'] = function (el) {
    pref().route = el.dataset.v;
    saved();
  };
  A.acts['rc-vol'] = function (el) {
    pref().vol = +el.dataset.v;
    saved();
  };
  A.acts['rc-silent'] = function (el) {
    pref().silent = !pref().silent;
    A.save(true);
    A.N.haptic('tick');
    el.setAttribute('aria-checked', pref().silent);
  };
  A.acts['rc-hear'] = function (el) {
    if (own()) A.N.call('reciteSay', el.dataset.k);
    else run(el.dataset.k, true, true);
  };
  A.acts['rc-try'] = function (el) {
    var id = el.dataset.k;
    if (own()) {
      A.save(true);
      /* the phone reads its plan from what was just handed over */
      if (A.N.call('reciteStart', id) === false) A.toast('It could not begin. Try again.', 'info');
    } else run(id, true);
  };

  /* a route the phone opens from a reminder (Recital.java) and the state when the app comes back */
  setTimeout(function () {
    if (own()) {
      try {
        show(JSON.parse(A.N.call('reciteState') || '{}'));
      } catch (e) {}
      reading();
    }
    if (A.recite.on()) AU.download(IDS.map(say), 'say', function () {});
  }, 2500);
})();
