/* Recited audio: optional downloads of the Ḥiṣn al-Muslim recordings and Qurʾān verses (Mishary al-ʿAfāsī),
   a listen bar in the reader, and Learn mode: it recites, then pauses for you to repeat, three times. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon;
  var pad = function (n) {
    return ('00' + n).slice(-3);
  };

  function files(it) {
    var a = it && it.au;
    if (!a) return [];
    if (a.own)
      return [
        {
          n:
            'o' +
            a.own
              .replace(/\.mp3$/, '')
              .replace(/[^a-z0-9]/g, '')
              .slice(0, 20) +
            '.mp3',
          u: 'asset:audio/' + a.own
        }
      ];
    /* some of these say more than the dhikr: what it is for, or how many times. t is the part that is the dhikr itself,
       from and to in seconds (tools/src/audio-cuts.json), and only that part is played. */
    if (a.h)
      return [
        {
          n: 'h' + a.h + '.mp3',
          u: 'https://www.hisnmuslim.com/audio/ar/' + a.h + '.mp3',
          t: a.t
        }
      ];
    return a.q.map(function (x) {
      var k = pad(x[0]) + pad(x[1]);
      return { n: 'q' + k + '.mp3', u: 'https://everyayah.com/data/Alafasy_128kbps/' + k + '.mp3' };
    });
  }
  /* the name a player is given: the file, and the part of it to play */
  function cue(f) {
    return f.n + (f.t ? '@' + Math.round(f.t[0] * 1000) + '-' + Math.round(f.t[1] * 1000) : '');
  }
  function have(list) {
    if (!A.N.has) return [];
    var r = A.N.call(
      'audioHave',
      JSON.stringify(
        list.map(function (f) {
          return f.n;
        })
      )
    );
    try {
      return JSON.parse(r || '[]');
    } catch (e) {
      return [];
    }
  }
  /* in a browser (the standalone page), recitations stream straight from the two sources; the app downloads them */
  var WEB = !A.N.has && !!window.ADHKAR_WEB_AUDIO && typeof window.Audio === 'function';
  var AU = (A.audio = {
    files: files,
    cue: cue,
    ok: function () {
      return WEB || !!(A.N.has && window.AndroidBridge && typeof window.AndroidBridge.audioPlay === 'function');
    },
    web: WEB,
    ready: function (it) {
      var f = files(it);
      return f.length > 0 && (WEB || have(f).length === f.length);
    },
    collection: function (cid) {
      var seen = new Set(),
        out = [];
      (cid === 'salah' ? A.PRAYERS : [undefined]).forEach(function (p) {
        A.items(cid, p).forEach(function (it) {
          files(it).forEach(function (f) {
            if (seen.has(f.n)) return;
            seen.add(f.n);
            out.push(f);
          });
        });
      });
      return out;
    },
    usage: function () {
      return +(A.N.call('audioUsage') || 0);
    },
    all: function () {
      var seen = {},
        out = [];
      window.DATA.collections.forEach(function (c) {
        AU.collection(c.id).forEach(function (f) {
          if (!seen[f.n]) {
            seen[f.n] = 1;
            out.push(f);
          }
        });
      });
      return out;
    },
    bytes: function (list) {
      var z = (window.DATA.meta && window.DATA.meta.ausz) || {};
      return list.reduce(function (s, f) {
        return s + (z[f.n] || 350000);
      }, 0);
    },
    mb: function (b) {
      return A.fmtN(Math.max(1, Math.round(b / 1048576))) + (A.ar() ? ' ميغابايت' : ' MB');
    },
    missing: function () {
      if (WEB) return [];
      if (missingCache) return missingCache;
      var l = AU.all(),
        h = have(l);
      missingCache = l.filter(function (f) {
        return h.indexOf(f.n) < 0;
      });
      return missingCache;
    }
  });
  var missingCache = null;
  AU.invalidate = function () {
    missingCache = null;
  };
  function collectionMissing(cid) {
    if (WEB || !AU.ok()) return [];
    var names = new Set(
      AU.collection(cid).map(function (f) {
        return f.n;
      })
    );
    return AU.missing().filter(function (f) {
      return names.has(f.n);
    });
  }
  AU.missingFor = collectionMissing;
  AU.collectionButton = function (cid, look) {
    var list = collectionMissing(cid);
    if (!list.length) return '';
    return (
      '<button type="button" class="btn ' +
      (look || 'ghost sm') +
      '" data-a="au-get-collection" data-c="' +
      esc(cid) +
      '">' +
      ic('download', 's') +
      esc(A.T('Download this collection')) +
      ' · ' +
      esc(AU.mb(AU.bytes(list))) +
      '</button>'
    );
  };
  A.acts['au-get-collection'] = function (el) {
    var cid = el.dataset.c,
      list = collectionMissing(cid),
      tag = 'collection-' + cid;
    if (!list.length || Object.prototype.hasOwnProperty.call(jobs, tag)) return;
    A.confirm(
      'Download this collection',
      A.plural(list.length, 'recording') + ' · ' + AU.mb(AU.bytes(list)),
      'Download',
      function () {
        el.disabled = true;
        AU.download(list, tag, function (ok) {
          el.disabled = false;
          if (ok) A.toast('Recitations downloaded', 'check');
          if (A.route().name === 'c') A.rerender();
        });
      }
    );
  };
  /* the bar on screen redraws itself whenever a download lands, so it never shows Download for audio you have */
  var items = {};
  function itemKey(it) {
    return (it && (it.uid || it.id)) || '';
  }
  function activeBar() {
    if (P.bar && P.bar.isConnected) return P.bar;
    var k = itemKey(P.it);
    return (
      (k && document.querySelector('.au[data-au-id="' + k.replace(/"/g, '') + '"]')) || document.getElementById('aubar')
    );
  }
  AU.refresh = function () {
    Array.prototype.forEach.call(document.querySelectorAll('.au[data-au-id], #aubar'), function (b) {
      var it = (b.dataset.auId && items[b.dataset.auId]) || P.it;
      if (!it) return;
      if (b.classList.contains('rd-guided-bar')) return;
      if (b === activeBar() && (P.playing || P.round || b.dataset.state === 'paused')) return;
      b.outerHTML = AU.bar(it, b.dataset.cid || '', !b.id);
    });
  };

  /* ---------- downloads ---------- */
  var jobs = {};
  AU.download = function (list, tag, cb) {
    if (!list.length) {
      cb && cb(true);
      return;
    }
    const json = JSON.stringify(list),
      active = jobs[tag];
    if (active) {
      if (active.json === json) {
        if (cb) active.listeners.push(cb);
      } else active.next.push(() => AU.download(list, tag, cb));
      return;
    }
    jobs[tag] = { json, listeners: cb ? [cb] : [], next: [] };
    A.N.call('audioDownload', json, tag);
  };
  window.__native = window.__native || {};
  window.__native.onAudio = function (json) {
    var r;
    try {
      r = JSON.parse(json);
    } catch (e) {
      return;
    }
    /* a tag may stand in several places: the pages before and after the one in view wait for the same download */
    [].forEach.call(document.querySelectorAll('[data-au-tag="' + r.tag + '"]'), function (bar) {
      var p = bar.querySelector('.au-dl i');
      if (p) p.style.width = (r.total ? (r.done / r.total) * 100 : 0) + '%';
      var t = bar.querySelector('.au-dl-t');
      if (t && r.state === 'progress')
        t.textContent = A.T('Downloading') + ' ' + A.fmtN(r.done) + ' / ' + A.fmtN(r.total);
    });
    var all = document.querySelector('[data-au-all]');
    if (all && r.tag === 'all') {
      var pi = all.querySelector('i');
      if (pi) pi.style.width = (r.total ? (r.done / r.total) * 100 : 0) + '%';
      var tt = document.querySelector('[data-au-all-t]');
      if (tt)
        tt.textContent =
          r.state === 'progress' ? A.T('Downloading') + ' ' + A.fmtN(r.done) + ' / ' + A.fmtN(r.total) : '';
    }
    if (r.state === 'progress') return;
    missingCache = null;
    const job = jobs[r.tag];
    delete jobs[r.tag];
    if (!job) return;
    const cb = job.listeners.length ? (ok) => job.listeners.forEach((fn) => fn(ok)) : null;
    if (job.next.length) Promise.resolve().then(() => job.next.forEach((run) => run()));
    if (/^quran-au/.test(r.tag)) return cb && cb(r.state === 'done');
    if (r.state === 'error') A.toast('Could not download. Check your connection and try again.', 'info');
    if (r.state === 'partial')
      A.toast(A.fmtN(r.done) + ' of ' + A.fmtN(r.total) + ' downloaded. Try again for the rest.', 'info');
    AU.refresh();
    if (r.tag !== 'say' && A.recite && A.recite.on()) {
      A.N.sync();
      if (location.hash === '#/settings/recite') A.rerender();
    }
    if (cb) cb(r.state === 'done');
    else A.rerender();
  };

  /* ---------- playback ---------- */
  var RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
  function savedRate() {
    var r = S.prefs && +S.prefs.auRate;
    return RATES.indexOf(r) >= 0 ? r : 1;
  }
  var P = { it: null, bar: null, rate: savedRate(), learn: false, round: 0, playing: false, wait: 0, timer: 0 };
  var rpop = null,
    rpopBtn = null;
  function closeRatePop() {
    if (!rpop) return;
    var el = rpop,
      btn = rpopBtn;
    rpop = null;
    rpopBtn = null;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    el.classList.remove('open');
    document.removeEventListener('pointerdown', onRateOut, true);
    document.removeEventListener('keydown', onRateKey, true);
    setTimeout(function () {
      if (el !== rpop && el.parentNode) el.remove();
    }, 170);
  }
  function onRateOut(e) {
    if (!rpop) return;
    if (rpop.contains(e.target) || (rpopBtn && rpopBtn.contains(e.target))) return;
    closeRatePop();
  }
  function onRateKey(e) {
    if (!rpop) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      var b = rpopBtn;
      closeRatePop();
      if (b) b.focus();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      var opts = Array.prototype.slice.call(rpop.querySelectorAll('[data-a="au-rate-pick"]'));
      var idx = opts.indexOf(document.activeElement);
      if (!opts.length) return;
      e.preventDefault();
      var next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? opts.length - 1
            : idx < 0
              ? 0
              : (idx + (e.key === 'ArrowRight' ? 1 : -1) + opts.length) % opts.length;
      opts[next].focus();
    }
  }
  function applyRate(r) {
    if (RATES.indexOf(r) < 0) r = 1;
    P.rate = r;
    if (S.prefs) {
      S.prefs.auRate = P.rate;
      A.save();
    }
    var txt = A.fmtN(P.rate) + '×';
    Array.prototype.forEach.call(document.querySelectorAll('.au .au-rate'), function (x) {
      var v = x.querySelector('.au-rv');
      if (v) v.textContent = txt;
      else x.textContent = txt;
      x.classList.toggle('on', P.rate !== 1);
      x.setAttribute('aria-label', A.T('Playback speed') + ' ' + txt);
    });
    if (WEB) {
      if (W.el) W.el.playbackRate = P.rate;
    } else A.N.call('audioRate', P.rate);
  }
  AU.setRate = applyRate;
  var G = { on: false, onStepDone: null, onNav: null, onStop: null, rep: 0, beat: null, held: 0 };
  function endTurn() {
    clearInterval(P.timer);
    P.turnEnd = 0;
    G.beat = null;
  }
  /* with the screen off the page's own timers are slowed, so the phone keeps the beat of a hands-free session */
  window.__native.onSessionBeat = function () {
    if (G.on && G.beat) G.beat();
  };
  AU.beat = function (fn) {
    G.beat = fn;
  };
  /* held: a pause asked for (or a phone call) between two recitations, when there is no sound to pause */
  AU.held = function () {
    return !!G.held;
  };
  function holdTurn(on) {
    if (!!G.held === on) return;
    if (on) G.held = Date.now();
    else {
      if (P.turnEnd) P.turnEnd += Date.now() - G.held;
      G.held = 0;
    }
    var st = on ? 'paused' : P.turnEnd ? 'turn' : 'read';
    if (P.turnEnd) setBar(st);
    guidedStatus(st);
  }
  /* Hands-free is recited on and on to the end, for you to say along with it. Whoever would rather repeat after it
     can ask for a pause, and then each time up to ten is followed by one; a longer count still runs on. */
  var ALONG = 10;
  function along(it) {
    return !S.prefs.hfWait || (it.target || 1) > ALONG;
  }
  function rounds(it) {
    return along(it) ? 1 : Math.max(1, it.target || 1);
  }
  function playlist(it) {
    var f = files(it),
      n = G.on && along(it) ? Math.max(1, it.target || 1) : 1,
      out = [];
    while (n--) out = out.concat(f);
    return out;
  }
  AU.guided = function () {
    return G.on;
  };
  AU.setGuided = function (on, cbs) {
    armPauseStop(false);
    if (G.on !== !!on) A.N.call('audioSession', !!on);
    G.on = !!on;
    G.rep = G.held = 0;
    G.onStepDone = (cbs && cbs.onStepDone) || null;
    G.onNav = (cbs && cbs.onNav) || null;
    G.onStop = (cbs && cbs.onStop) || null;
    if (!G.on) {
      endTurn();
      if (P.playing) AU.stop();
    }
  };
  AU.playCurrent = function () {
    if (!P.it || !AU.ready(P.it)) return false;
    P.round = G.rep = 0;
    playIt();
    return true;
  };
  function setTime(b, value) {
    var time = b && b.querySelector('[data-au-time]');
    if (time && time.textContent !== value) time.textContent = value;
  }
  function setBar(state, frac, refresh) {
    var b = activeBar();
    if (!b) return;
    var r = b.querySelector('.au-ring circle.v');
    /* Pausing (including from a headset) has no new position. Keep the ring
       where it is. A position tick should not rewrite the accessible label. */
    if (r && frac != null) r.style.strokeDashoffset = (1 - A.clamp(frac, 0, 1)) * 100.5;
    if (state === 'idle') setTime(b, '');
    if (b.dataset.state === state && !refresh) return;
    b.dataset.state = state;
    var toggle = b.querySelector('[data-a="au-toggle"]');
    if (toggle)
      toggle.setAttribute(
        'aria-label',
        A.T(
          state === 'play'
            ? 'Pause recitation'
            : state === 'paused'
              ? 'Resume recitation'
              : state === 'turn'
                ? 'Your turn · tap when you have said it'
                : 'Play recitation'
        )
      );
    var l = b.querySelector('.au-lbl');
    if (l)
      l.textContent =
        state === 'turn'
          ? A.T('Your turn · tap when you have said it')
          : state === 'play'
            ? P.learn
              ? A.T('Listen') + ' · ' + A.T('round') + ' ' + A.fmtN(P.round + 1) + ' / ' + A.fmtN(3)
              : A.T('Reciting')
            : state === 'paused'
              ? A.T('Paused')
              : A.T('Listen');
    b.classList.toggle('turn', state === 'turn');
    if (G.on && state !== 'turn') guidedStatus(state);
  }
  /* the hands-free bar: the phase is announced once when it changes; the seconds tick beside it, unannounced */
  function guidedStatus(state, left) {
    var g = document.querySelector('.reader .rd-guided-bar');
    if (!g) return;
    if (g.dataset.state !== state) g.dataset.state = state;
    var e = g.querySelector('[data-gb-st]'),
      sx = g.querySelector('[data-gb-s]'),
      txt =
        state === 'turn'
          ? g.classList.contains('au')
            ? A.T('Your turn')
            : A.T('Your turn · recite it')
          : state === 'play'
            ? A.T(P.it && !along(P.it) ? 'Listening' : 'Recite along')
            : state === 'paused'
              ? A.T('Paused')
              : AU.hfLine(),
      sec = state === 'turn' && left ? (sx ? ' · ' : '') + A.fmtN(Math.ceil(left / 1000)) + (A.ar() ? ' ث' : ' s') : '';
    if (e && e.textContent !== txt) e.textContent = txt;
    if (sx && sx.textContent !== sec) sx.textContent = sec;
    if (!sx && state === 'turn') setTime(g, sec);
  }
  AU.guidedStatus = guidedStatus;
  AU.hfLine = function () {
    return A.T(S.prefs.hfWait ? 'Listen, then recite in the pause' : 'Recite along');
  };
  /* the recordings that come inside the app are put in their place once, quietly */
  AU.unpack = function () {
    if (WEB || !AU.ok()) return;
    var own = AU.missing().filter(function (f) {
      return f.u.indexOf('asset:') === 0;
    });
    if (own.length) AU.download(own, 'own', function () {});
  };
  /* hands-free: you have said it, so the pause ends now */
  AU.skipTurn = function () {
    if (G.on && P.turnEnd && P.turnEnd > Date.now()) {
      if (G.held) {
        holdTurn(false);
        A.N.call('audioResume');
      }
      P.turnEnd = Date.now();
      return true;
    }
    return false;
  };
  AU.busy = function (tag) {
    return Object.prototype.hasOwnProperty.call(jobs, tag);
  };
  function hold(on) {
    A.N.call('audioHold', !!on);
  }
  var W = { el: null, list: [], i: 0, t: 0 };
  function webUrl(f) {
    return f.u.indexOf('asset:') === 0 ? f.u.slice(6) : f.u;
  }
  function webPlay(list, rate) {
    webStop();
    W.list = list;
    W.i = 0;
    webNext(rate);
  }
  function webNext(rate) {
    if (W.i >= W.list.length) {
      webStop();
      window.__native.onAudioEnd();
      return;
    }
    var a = (W.el = new window.Audio(webUrl(W.list[W.i])));
    a.playbackRate = rate || 1;
    a.preload = 'auto';
    var cut = W.list[W.i].t || [0, 0],
      done = false;
    var seekCut = function () {
      if (cut[0] && W.el === a) {
        try {
          a.currentTime = cut[0];
        } catch (e) {}
      }
    };
    if (cut[0]) {
      if (a.readyState >= 1) seekCut();
      else a.addEventListener('loadedmetadata', seekCut, { once: true });
    }
    var finish = function () {
      if (done || W.el !== a) return;
      done = true;
      a.onended = null;
      try {
        a.pause();
      } catch (e) {}
      W.i++;
      webNext(P.rate);
    };
    a.onended = finish;
    a.onerror = function () {
      webStop();
      A.toast('Could not play. Check your connection and try again.', 'info');
      P.playing = false;
      hold(false);
      setBar('idle', 0);
    };
    startWebAudio(a);
    clearInterval(W.t);
    var rested = false;
    W.t = setInterval(function () {
      if (!W.el || W.el !== a || !W.el.duration) return;
      /* a pause is told once */
      if (W.el.paused && rested) return;
      rested = W.el.paused;
      if (cut[1] && W.el.currentTime >= cut[1]) return finish();
      window.__native.onAudioPos(
        W.i,
        W.list.length,
        Math.max(0, W.el.currentTime - cut[0]) * 1000,
        ((cut[1] || W.el.duration) - cut[0]) * 1000,
        !W.el.paused
      );
    }, 80);
  }
  function startWebAudio(a) {
    a.play().catch(function (error) {
      /* A quick pause rejects a pending play(), as does replacing the item. */
      if (W.el !== a || !P.playing || (error && error.name === 'AbortError' && !a.paused)) return;
      webStop();
      window.__native.onAudioError();
    });
  }
  function webStop() {
    clearInterval(W.t);
    if (W.el) {
      W.el.onended = null;
      try {
        W.el.pause();
      } catch (e) {}
      W.el.onended = null;
      W.el.onerror = null;
      W.el = null;
    }
  }
  AU.active = function () {
    return P.playing || G.on || !!P.turnEnd;
  };
  function playIt() {
    if (A.recite) A.recite.interrupt();
    if (A.quran.hush) A.quran.hush();
    endTurn(); /* a pause still counting from before must never advance over this recitation */
    A.pace.pause();
    hold(true);
    P.playing = true;
    G.held = 0;
    P.bar = activeBar();
    setBar('play', 0);
    if (A.N.audioMeta && P.it)
      A.N.audioMeta(A.T(P.it.title || 'Adhkār'), G.on ? A.T('Hands-free session') : A.T('Recitation'));
    if (WEB) webPlay(playlist(P.it), P.rate);
    else A.N.call('audioPlay', JSON.stringify(playlist(P.it).map(cue)), P.rate);
  }
  AU.stop = function () {
    closeRatePop();
    hold(false);
    endTurn();
    P.playing = false;
    P.round = 0;
    if (WEB) webStop();
    else A.N.call('audioStop');
    setBar('idle', 0);
    P.bar = null;
  };
  var lastDur = 0,
    lastQ = [0, 1];
  window.__native.onAudioPos = function (qi, qn, pos, dur, playing) {
    if (!P.playing || P.turnEnd || !dur) return;
    lastDur = dur;
    lastQ = [qi, qn];
    setBar('play', (qi + pos / dur) / qn);
    var bar = activeBar();
    setTime(
      bar,
      G.on
        ? repText(qi, qn) || '\u2212' + mmss(dur - pos)
        : qn > 1
          ? A.T('Āyah') + ' ' + A.fmtN(qi + 1) + ' / ' + A.fmtN(qn)
          : mmss(pos) + ' / ' + mmss(dur)
    );
  };
  function stepDone() {
    endTurn();
    G.rep = 0;
    P.playing = false;
    setBar('idle', 0);
    if (G.onStepDone) G.onStepDone();
  }
  /* which time this is, of how many: 2 / 3 */
  function repText(qi, qn) {
    var t = Math.max(1, (P.it && P.it.target) || 1);
    if (t < 2) return qn > 1 ? A.fmtN(qi + 1) + '/' + A.fmtN(qn) : '';
    return A.fmtN((along(P.it) ? Math.floor(qi / (qn / t)) : G.rep) + 1) + '/' + A.fmtN(t);
  }
  window.__native.onAudioEnd = function () {
    if (!P.playing || P.turnEnd) return;
    if (G.on) {
      /* hands-free: a calm pause to say it, then the next time or the next dhikr. Nothing is counted here: the reader
         asks at the end */
      if (along(P.it)) return stepDone();
      var baseG = A.pace ? A.pace.rep(P.it) / Math.max(1, P.rate) : (lastDur * lastQ[1]) / P.rate,
        waitG = Math.max(1800 / Math.max(1, A.pace.x() * Math.max(1, P.rate)), Math.min(90000, baseG * 1.1)),
        gt0 = Date.now();
      A.N.haptic('tick');
      setBar('turn', 1);
      endTurn();
      P.turnEnd = gt0 + waitG;
      guidedStatus('turn', waitG);
      var turn = function () {
        if (!P.turnEnd || G.held) return;
        var left = P.turnEnd - Date.now();
        if (left <= 0) {
          endTurn();
          if (++G.rep < rounds(P.it)) playIt();
          else stepDone();
          return;
        }
        setBar('turn', left / waitG);
        guidedStatus('turn', left);
      };
      P.timer = setInterval(turn, 100);
      G.beat = turn;
      return;
    }
    if (P.learn && P.round < 2) {
      /* your turn: as long as you take to say it (your pace for this dhikr), counting down; tap to go on sooner */
      var baseL = A.pace ? A.pace.rep(P.it) / Math.max(1, P.rate) : (lastDur * lastQ[1]) / P.rate,
        wait = Math.max(1800 / Math.max(1, A.pace.x() * Math.max(1, P.rate)), Math.min(90000, baseL * 1.12)),
        t0 = Date.now();
      A.N.haptic('tick');
      setBar('turn', 1);
      endTurn();
      P.turnEnd = t0 + wait;
      P.timer = setInterval(function () {
        var left = P.turnEnd - Date.now(),
          f = left / wait;
        if (left <= 0) {
          nextRound();
          return;
        }
        setBar('turn', f);
        setTime(activeBar(), A.fmtN(Math.ceil(left / 1000)) + (A.ar() ? ' ث' : ' s'));
      }, 100);
      return;
    }
    if (P.learn) {
      A.toast(A.T('Three rounds. Mā shāʾ Allāh'), 'check');
      A.N.haptic('success');
    }
    P.playing = false;
    P.round = 0;
    hold(false);
    setBar('idle', 0);
  };
  window.__native.onAudioError = function () {
    endTurn();
    P.playing = false;
    P.round = 0;
    hold(false);
    setBar('idle', 0);
    if (A.kahfMedia) A.kahfMedia('sync-stopped');
    if (A.toast) A.toast(A.T('Playback interrupted'), 'info');
  };
  var pauseT = 0;
  function armPauseStop(on) {
    clearTimeout(pauseT);
    pauseT = 0;
    if (on && G.on) {
      pauseT = setTimeout(function () {
        pauseT = 0;
        if (G.on && (!P.playing || G.held)) {
          var stopCb = G.onStop;
          AU.setGuided(false);
          if (stopCb) stopCb();
        }
      }, 12 * 60000);
    }
  }
  window.__native.onAudioState = function (st) {
    if (A.quran.sounding && A.quran.sounding()) return A.kahfMedia('sync-' + st);
    if (st === 'paused') {
      armPauseStop(true);
      if (G.on && !P.playing && !P.turnEnd && (activeBar() || {}).dataset && activeBar().dataset.state === 'paused')
        return;
      if (G.on && (P.turnEnd || !P.playing)) {
        /* between two recitations: the pause waits where it is */
        holdTurn(true);
        return;
      }
      endTurn();
      if (P.playing) {
        P.playing = false;
        setBar('paused');
      }
      if (A.kahfMedia) A.kahfMedia('sync-paused');
    } else if (st === 'playing') {
      armPauseStop(false);
      if (G.held) {
        holdTurn(false);
        return;
      }
      if (P.it && activeBar()) {
        P.playing = true;
        setBar('play');
      }
      if (A.kahfMedia) A.kahfMedia('sync-playing');
    } else if (st === 'stopped') {
      endTurn();
      P.playing = false;
      setBar('idle', 0);
      if (A.kahfMedia) A.kahfMedia('sync-stopped');
    }
  };
  function nextRound() {
    endTurn();
    P.round++;
    setTime(activeBar(), '');
    A.N.haptic('tick');
    playIt();
  }

  function mmss(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return A.fmtN(Math.floor(s / 60)) + ':' + (s % 60 < 10 ? (A.ar() ? '٠' : '0') : '') + A.fmtN(s % 60);
  }
  /* ---------- the bar in the reader ---------- */
  AU.bar = function (it, cid, multi, knownReady) {
    if (!AU.ok()) return '';
    var k = itemKey(it);
    if (k) items[k] = it;
    var idAttr = multi ? '' : ' id="aubar"';
    /* no separate recording of these exact words: say so quietly rather than play something else */
    if (!files(it).length)
      return it.kind === 'flag'
        ? ''
        : '<div class="au au-none"' +
            idAttr +
            '><span class="au-none-ic">' +
            ic('vol', 'xs') +
            '</span><span>' +
            A.T('No separate recording of these exact words') +
            '</span></div>';
    var ready = knownReady || AU.ready(it),
      credit = it.au.q ? 'Mishary al-ʿAfāsī' : it.au.own && !it.au.r ? 'Generated voice' : 'Ḥiṣn al-Muslim recording';
    var ring =
      '<svg class="au-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/><circle class="v" cx="18" cy="18" r="16"/></svg>';
    if (!ready)
      return (
        '<div class="au"' +
        idAttr +
        ' data-au-id="' +
        esc(k) +
        '" data-cid="' +
        esc(cid || '') +
        '" data-state="dl" data-au-tag="one-' +
        esc(k) +
        '"><button type="button" class="au-play" data-a="au-get" aria-label="Download and play the recitation">' +
        ring +
        ic('download', 's') +
        '</button><div class="grow"><div class="au-lbl au-dl-t">Download</div><div class="au-s">' +
        credit +
        '</div><div class="au-dl"><i></i></div></div><button type="button" class="chip" data-a="au-get-all" data-c="' +
        esc(cid) +
        '">Download all</button></div>'
      );
    return (
      '<div class="au"' +
      idAttr +
      ' data-au-id="' +
      esc(k) +
      '" data-cid="' +
      esc(cid || '') +
      '" data-state="idle"><button type="button" class="au-play" data-a="au-toggle" aria-label="Play recitation">' +
      ring +
      '<span class="pi">' +
      ic('play', 's') +
      '</span><span class="pa">' +
      ic('pause', 's') +
      '</span><span class="au-next">' +
      ic('check', 's') +
      '</span></button><div class="grow"><div class="au-lbl">Listen</div><div class="au-s">' +
      credit +
      ' <span class="au-time" dir="auto" data-au-time></span></div></div>' +
      '<button type="button" class="chip au-rate' +
      (P.rate !== 1 ? ' on' : '') +
      '" data-a="au-rate" aria-haspopup="listbox" aria-expanded="false" aria-label="' +
      A.T('Playback speed') +
      ' ' +
      A.fmtN(P.rate) +
      '×"><span class="au-ri" aria-hidden="true">' +
      ic('speed', 'xs') +
      '</span><span class="au-rv">' +
      A.fmtN(P.rate) +
      '×</span></button><button type="button" class="chip au-learn' +
      (P.learn ? ' on' : '') +
      '" data-a="au-learn" aria-pressed="' +
      P.learn +
      '">' +
      ic('repeat', 'xs') +
      'Learn</button></div>'
    );
  };
  AU.attach = function (it) {
    if (P.it && P.it !== it) AU.stop();
    P.it = it;
    var k = itemKey(it);
    if (k) items[k] = it;
  };
  A.acts['au-toggle'] = function (el) {
    var b = (el && el.closest && el.closest('.au')) || activeBar(),
      it = (b && b.dataset.auId && items[b.dataset.auId]) || P.it;
    if (it && (it !== P.it || (P.bar && b && P.bar !== b))) {
      AU.stop();
      P.it = it;
    }
    P.bar = b;
    if (G.on && G.held) {
      holdTurn(false);
      A.N.call('audioResume');
      return;
    }
    var st = b && b.dataset.state;
    if (st === 'play') {
      if (WEB) {
        if (W.el) W.el.pause();
      } else A.N.call('audioPause');
      P.playing = false;
      hold(false);
      setBar('paused');
      return;
    }
    if (st === 'paused') {
      A.pace.pause();
      hold(true);
      P.playing = true;
      setBar('play');
      if (WEB) {
        if (W.el) startWebAudio(W.el);
      } else A.N.call('audioResume');
      return;
    }
    if (st === 'turn') {
      if (G.on) AU.skipTurn(); /* hands-free: you have said it, so on to the next */
      else nextRound();
      return;
    } /* you have said it: listen again */
    P.round = 0;
    playIt();
  };
  A.acts['au-rate'] = function (el) {
    var btn = (el && el.closest && el.closest('.au-rate')) || document.querySelector('.au .au-rate');
    var bar = (btn && btn.closest && btn.closest('.au')) || activeBar();
    if (!bar) {
      applyRate(RATES[(RATES.indexOf(P.rate) + 1) % RATES.length]);
      A.N.haptic('tick');
      return;
    }
    if (rpop && rpop.parentNode === bar) {
      closeRatePop();
      return;
    }
    closeRatePop();
    var pop = document.createElement('div');
    pop.className = 'au-rpop';
    pop.setAttribute('role', 'listbox');
    pop.setAttribute('aria-label', A.T('Playback speed'));
    pop.innerHTML = RATES.map(function (v) {
      var on = v === P.rate;
      return (
        '<button type="button" role="option" data-a="au-rate-pick" data-v="' +
        v +
        '" aria-selected="' +
        on +
        '">' +
        A.fmtN(v) +
        '×</button>'
      );
    }).join('');
    var rect = bar.getBoundingClientRect();
    if (rect.top > 0 && rect.top < 64) pop.classList.add('below');
    bar.appendChild(pop);
    rpop = pop;
    rpopBtn = btn;
    if (btn) btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () {
      if (rpop === pop) pop.classList.add('open');
    });
    document.addEventListener('pointerdown', onRateOut, true);
    document.addEventListener('keydown', onRateKey, true);
    A.N.haptic('tick');
  };
  A.acts['au-rate-pick'] = function (el) {
    var r = +(el && el.dataset && el.dataset.v);
    applyRate(r);
    A.N.haptic('tick');
    var b = rpopBtn;
    closeRatePop();
    if (b && !A.phoneLayout()) b.focus();
  };
  A.acts['au-learn'] = function () {
    P.learn = !P.learn;
    if (P.playing && !P.turnEnd) setBar('play', null, true);
    Array.prototype.forEach.call(document.querySelectorAll('.au .au-learn'), function (x) {
      x.classList.toggle('on', P.learn);
      x.setAttribute('aria-pressed', P.learn);
    });
    A.N.haptic('tick');
    A.toast(P.learn ? 'Learn mode: listen, then repeat in the pause. Three rounds.' : 'Learn mode off', 'repeat');
  };
  A.acts['au-get'] = function (el) {
    var b0 = (el && el.closest && el.closest('.au')) || activeBar(),
      it = (b0 && b0.dataset.auId && items[b0.dataset.auId]) || P.it;
    if (!it) return;
    if (it !== P.it) {
      AU.stop();
      P.it = it;
    }
    P.bar = b0;
    el.disabled = true;
    /* each item downloads under its own tag; if you have moved on by the time it lands, nothing plays */
    var k = itemKey(it);
    AU.download(files(it), 'one-' + k, function (ok) {
      if (P.it !== it) return;
      if (ok) {
        var b =
          document.querySelector('.au[data-au-id="' + k.replace(/"/g, '') + '"]') || document.getElementById('aubar');
        if (b) {
          var multi = !b.id,
            cid = b.dataset.cid || '';
          b.outerHTML = AU.bar(it, cid, multi);
          P.bar =
            document.querySelector('.au[data-au-id="' + k.replace(/"/g, '') + '"]') || document.getElementById('aubar');
        }
        playIt();
      } else el.disabled = false;
    });
  };
  AU.getAll = function (done) {
    var list = AU.missing();
    if (!list.length) {
      A.toast(
        window.ADHKAR_DESKTOP ? 'Every recitation is on this computer' : 'Every recitation is on your phone',
        'check'
      );
      if (done) done(true);
      return;
    }
    var b = document.getElementById('aubar');
    if (b) b.dataset.auTag = 'all';
    AU.download(list, 'all', function (ok) {
      if (ok) A.toast('Recitations downloaded', 'check');
      if (done) done(ok);
      else A.rerender();
    });
  };
  A.acts['au-get-all'] = function () {
    var list = AU.missing();
    if (!list.length) {
      A.toast(
        window.ADHKAR_DESKTOP ? 'Every recitation is on this computer' : 'Every recitation is on your phone',
        'check'
      );
      return;
    }
    A.confirm(
      'Download every recitation?',
      A.plural(list.length, 'recording') + ' · ' + AU.mb(AU.bytes(list)) + ' · ' + A.T('they then play offline'),
      'Download',
      function () {
        AU.getAll();
      }
    );
  };
  /* lock-screen, Bluetooth headphone, car steering-wheel & smartwatch media controls */
  window.__native.onMediaCmd = function (cmd) {
    if (A.quran.sounding && A.quran.sounding()) return A.kahfMedia(cmd);
    /* the phone's own controls during a pause between recitations: hold it, or carry on */
    if (G.on && (P.turnEnd || !P.playing) && /^(play|pause|toggle)$/.test(cmd)) {
      var mb = activeBar(),
        mid = mb && mb.dataset.state === 'paused' && !G.held;
      if (!mid) {
        var on = cmd === 'toggle' ? !G.held : cmd === 'pause';
        holdTurn(on);
        A.N.call(on ? 'audioPause' : 'audioResume');
        return;
      }
    }
    if (cmd === 'pause') {
      var b = activeBar();
      if (b && b.dataset.state === 'play') A.acts['au-toggle'](b);
      else if (A.kahfMedia) A.kahfMedia('pause');
    } else if (cmd === 'play') {
      var b2 = activeBar();
      if (b2 && (b2.dataset.state === 'paused' || b2.dataset.state === 'idle')) A.acts['au-toggle'](b2);
      else if (A.kahfMedia) A.kahfMedia('play');
    } else if (cmd === 'toggle') {
      var b3 = activeBar();
      if (b3) A.acts['au-toggle'](b3);
      else if (A.kahfMedia) A.kahfMedia('toggle');
    } else if (cmd === 'stop') {
      var onStop = G.onStop;
      AU.setGuided(false);
      AU.stop();
      if (onStop) onStop();
      if (A.kahfMedia) A.kahfMedia('stop');
    } else if (cmd === 'next') {
      if (A.kahfMedia && A.kahfMedia('next')) return;
      if (G.onNav) G.onNav(1);
      else if (A.acts['rd-next']) A.acts['rd-next']();
    } else if (cmd === 'prev') {
      if (A.kahfMedia && A.kahfMedia('prev')) return;
      if (G.onNav) G.onNav(-1);
      else if (A.acts['rd-prev']) A.acts['rd-prev']();
    }
  };
  window.addEventListener('hashchange', function () {
    if (P.playing || P.round || W.el || document.querySelector('.au[data-state="paused"]')) {
      if (!/^#\/r\//.test(location.hash)) {
        AU.setGuided(false);
        AU.stop();
      }
    }
  });
  A.acts['au-clear'] = function () {
    A.confirm(
      'Remove downloaded recitations?',
      'They can be downloaded again at any time.',
      'Remove',
      function () {
        AU.stop();
        if (A.recite) A.recite.interrupt();
        A.N.call('audioDeleteAll');
        ['morning', 'evening', 'sleep'].forEach(function (id) {
          if (S.prefs.recite[id].mode === 'auto') S.prefs.recite[id].mode = 'off';
        });
        A.save(true);
        missingCache = null;
        A.rerender();
      },
      true
    );
  };
})();
