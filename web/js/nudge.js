/* A gentle on-screen dhikr: every few minutes while the app is open, a short remembrance appears near the top of the screen (on a computer, in
   a lower corner clear of the next-prayer pill).
   On a phone or tablet it grows out of the camera like an island while the status bar steps aside. It follows the
   finger: upwards sends it back, sideways brings another dhikr until the counting begins. Tap to pause or continue a paced
   round, or count once in manual mode. Hold the ring for the Tracker; × or time lets it go. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon;
  var ORDER = [
    'subhanallah',
    'alhamdulillah',
    'allahuakbar',
    'lailaha',
    'astaghfirullah',
    'subhanbihamdih',
    'salawat',
    'hawqala'
  ];
  /* a set of tasbīḥ, as after the prayer */
  var SET = 33;
  var el = null,
    hideT = 0,
    islandOffT = 0,
    firstDue = 0,
    quietUntil = 0,
    lastShown = 0,
    turn = 0;
  /* when the island last showed and its turn through the phrases outlive the page, so reopening the app neither
     brings one straight back nor repeats the last phrase; kept apart from the saved state, which they would churn */
  var CLOCK = 'adhkar.nudgeClock';
  try {
    var kept = JSON.parse(localStorage.getItem(CLOCK) || 'null');
    if (kept && kept.last > 0 && kept.last <= Date.now()) lastShown = kept.last;
    if (kept && kept.quietUntil > Date.now() && kept.quietUntil <= Date.now() + 3600000) quietUntil = +kept.quietUntil;
    if (kept && kept.turn > 0) turn = kept.turn | 0;
  } catch (e) {}
  function keepClock() {
    try {
      localStorage.setItem(CLOCK, JSON.stringify({ last: lastShown, turn: turn, quietUntil: quietUntil }));
    } catch (e) {}
  }

  A.trkAddPhrase =
    A.trkAddPhrase ||
    function (id, n, key) {
      var tr = S.tasbih,
        k = key || A.today();
      tr.total = (tr.total || 0) + n;
      tr.days[k] = (tr.days[k] || 0) + n;
      tr.per = tr.per || {};
      tr.per[id] = (tr.per[id] || 0) + n;
      tr.pd = tr.pd || {};
      tr.pd[k] = tr.pd[k] || {};
      tr.pd[k][id] = (tr.pd[k][id] || 0) + n;
      A.save();
    };
  function motionOn() {
    return (
      !!S.prefs.motion &&
      !document.documentElement.classList.contains('calm') &&
      !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  }
  function phrase() {
    var list = (window.DATA.tasbih || []).filter(function (t) {
      return ORDER.indexOf(t.id) >= 0;
    });
    list.sort(function (a, b) {
      return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
    });
    return list[turn++ % list.length];
  }
  function blocked() {
    var h = location.hash || '#/';
    return (
      document.hidden ||
      document.documentElement.classList.contains('typing') ||
      (window.ADHKAR_DESKTOP && !document.hasFocus()) ||
      !S.profile.onboarded ||
      /^#\/(r\/|q\/|kahf|counting|desk\/print|welcome|tracker|tasbih|learn|purity|settings|qibla)/.test(h) ||
      document.querySelector('.sheet, .drop') ||
      (A.readerOpen && A.readerOpen())
    );
  }
  /* soft: the island closing on its own, after a finished set or a quiet while, settles back into the camera more
     slowly than when it is flicked away or closed, the words softening first */
  function hide(soft) {
    clearTimeout(hideT);
    clearTimeout(islandOffT);
    islandOffT = 0;
    if (el) {
      var wasIsland = el.classList.contains('dn-island');
      var settle =
        soft === true &&
        wasIsland &&
        !document.documentElement.classList.contains('calm') &&
        !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (el.dispose) el.dispose();
      if (settle) el.classList.add('settle');
      el.classList.remove('in', 'drag');
      el.inert = true;
      var e = el;
      el = null;
      /* Wait until the island has dissolved before restoring the status bar and removing the node,
         so neither the status bar nor the particle layer flashes during collapse. */
      if (wasIsland) {
        islandOffT = setTimeout(
          function () {
            islandOffT = 0;
            if (!el) A.N.call('island', false);
          },
          settle ? 660 : 320
        );
      }
      setTimeout(
        function () {
          if (e.light) e.light.stop();
          e.remove();
        },
        settle ? 780 : 440
      );
    }
  }
  function show() {
    if (blocked()) return;
    /* on Windows the program draws it, in its chosen light, over the app as over your work */
    if (window.Desk && Desk.nativeNudge && Desk.nativeNudge()) {
      shown();
      Desk.nudgePreview(true);
      return;
    }
    var p = phrase(),
      previous = document.activeElement;
    if (!p) return;
    hide();
    /* on a phone or tablet it is an island: it grows out of the camera, with the status bar stepping aside for it */
    var island = !window.ADHKAR_DESKTOP && (A.N.has || navigator.maxTouchPoints > 0);
    el = document.createElement('div');
    el.className = 'dnudge' + (island ? ' dn-island' : '');
    /* on a computer the nudge sits in the bottom corner; when the next-prayer pill lives there, it takes the top */
    if (window.ADHKAR_DESKTOP && S.prefs.pill && S.prefs.pill.place === 'corner') el.classList.add('dn-alt');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', A.T('On-screen dhikr'));
    /* the island never counts before you do: it asks, and the first tap begins (or counts one, in tap-only mode) */
    var auto = island && S.prefs.nudge.auto !== false,
      ask = A.T(auto ? 'Tap to begin' : 'Tap to count');
    function lines(p) {
      var en = p.en ? String(p.en).replace(/\.$/, '') : '',
        tr = A.showTr() ? p.tr : '';
      return {
        sub: A.ar()
          ? island
            ? A.T(auto ? 'Tap to pause' : 'Tap to count')
            : ''
          : tr
            ? island && en && (tr + en).length <= 34
              ? tr + ' · ' + en
              : tr
            : en,
        wait: island ? (A.ar() || !tr ? ask : tr + ' · ' + ask) : '',
        short: A.ar() ? (island ? A.T(auto ? 'Tap to pause' : 'Tap to count') : '') : tr || en,
        label: auto
          ? (A.ar() ? p.ar : tr || p.ar) + ' · ' + ask
          : A.ar()
            ? 'عُدّ ' + p.ar + ' مرة واحدة'
            : 'Count ' + (tr || p.ar) + ' once'
      };
    }
    var say = lines(p),
      sub = say.sub,
      wait = say.wait;
    if (island) {
      el.classList.add('waiting');
      if (auto) el.classList.add('auto');
    }
    el.innerHTML =
      '<button type="button" class="dn-main" aria-label="' +
      esc(say.label) +
      '"><span class="dn-ar ar" lang="ar" dir="rtl">' +
      esc(p.ar) +
      '</span>' +
      (sub
        ? '<span class="dn-tr" data-short="' +
          esc(say.short) +
          '" data-full="' +
          esc(sub) +
          '" data-wait="' +
          esc(wait) +
          '" data-ask="' +
          esc(ask) +
          '">' +
          esc(wait || sub) +
          '</span>'
        : '') +
      '<span class="dn-action" aria-live="polite">' +
      esc(ask) +
      '</span></button><button type="button" class="dn-go" aria-label="' +
      esc(auto ? (A.ar() ? 'عُدّ ٣٣ على مهلك' : 'Count 33 at your pace') : island ? ask : A.T('Open the Tracker')) +
      '">' +
      (island
        ? '<svg class="dn-progress" viewBox="0 0 40 40" aria-hidden="true">' +
          '<circle cx="20" cy="20" r="17.4"/><circle class="dn-fill" cx="20" cy="20" r="17.4" pathLength="1"/>' +
          '<path class="dn-ok" d="M14.4 20.6l3.9 3.9 7.6-8.6" pathLength="1"/></svg>' +
          ic('tracker', 's') +
          '<b class="dn-n" aria-hidden="true"><i></i></b><span class="dn-state" aria-hidden="true"></span>'
        : ic('right', 's')) +
      '</button><button type="button" class="dn-x" aria-label="' +
      esc(A.T('Dismiss')) +
      '">' +
      ic('close', 'xs') +
      '</button>';
    document.body.appendChild(el);
    if (A.localize) A.localize(el);
    var mine = el,
      n = 0;
    mine.light = A.weave(mine);
    if (island) {
      clearTimeout(islandOffT);
      islandOffT = 0;
      place();
      A.N.call('island', true);
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (el === mine) mine.classList.add('in');
      });
    });
    function dismiss(soft) {
      if (el !== mine) return;
      var restore = mine.contains(document.activeElement);
      hide(soft === true);
      if (restore && previous && previous.isConnected) previous.focus({ preventScroll: true });
    }
    var main = mine.querySelector('.dn-main');
    /* every tap counts one more, up to a set of 33: the ring fills as you go and shows how many, the island stays
       while you keep counting, and at the end of the set it glows once and folds away */
    var go = mine.querySelector('.dn-go'),
      num = mine.querySelector('.dn-n'),
      digits = num && num.firstChild,
      ring = mine.querySelector('.dn-fill'),
      action = mine.querySelector('.dn-action');
    /* the first tap begins a round at the dhikr's own pace, as on the computer: one each turn, another tap pauses it
       and the next carries on. In tap-only mode each tap counts one. Holding the ring opens the Tracker */
    var pacing = 0,
      beatT = 0,
      it = (window.DATA.tasbih || []).find(function (t) {
        return t.id === p.id;
      }),
      rep = A.pace && it ? A.pace.rep(it) : 2000;
    var due = 0,
      remaining = rep,
      holdT = 0;
    mine.dispose = function () {
      clearTimeout(beatT);
      clearTimeout(holdT);
      clearTimeout(swapT);
    };
    function schedule(delay) {
      due = performance.now() + delay;
      beatT = setTimeout(beat, delay);
    }
    /* each is timed from the one before it, so a late timer never slows the round */
    function following() {
      due = Math.max(performance.now(), due + rep);
      beatT = setTimeout(beat, due - performance.now());
    }
    function beat() {
      if (pacing !== 1 || el !== mine || n >= SET) return;
      if (blocked()) return hide();
      step();
      if (pacing === 1 && n < SET) following();
    }
    function describe() {
      var tally = A.fmtN(n) + ' / ' + A.fmtN(SET);
      var label = A.T(pacing === 2 ? 'Continue' : 'Pause') + ' · ' + tally;
      main.setAttribute('aria-label', p.ar + ' · ' + label);
      go.setAttribute('aria-label', label);
      action.textContent = pacing === 2 ? A.T('Paused') + ' · ' + A.T('Continue') : tally;
    }
    /* the number rolls on: the last one leaves upwards as the next arrives from beneath */
    function roll(n) {
      if (!num) return;
      num.dataset.was = digits.textContent;
      digits.textContent = A.fmtN(n);
      num.classList.remove('roll');
      void num.offsetWidth;
      num.classList.add('roll');
    }
    /* sideways, before the counting begins: another dhikr takes its place */
    var swapT = 0;
    function undrag() {
      main.style.removeProperty('--dx');
      main.style.removeProperty('--fade');
    }
    function another(dir, carried) {
      if (el !== mine || !island || n || pacing || swapT) return;
      var next = phrase();
      if (!next) return;
      A.N.haptic('tick');
      clearTimeout(hideT);
      mine.style.setProperty('--dir', String(dir));
      mine.classList.add('out');
      var quick = !motionOn();
      swapT = setTimeout(
        function () {
          swapT = 0;
          if (el !== mine) return;
          undrag();
          p = next;
          it = p;
          rep = A.pace ? A.pace.rep(it) : 2000;
          remaining = rep;
          var say = lines(p),
            tr = main.querySelector('.dn-tr');
          main.setAttribute('aria-label', say.label);
          main.querySelector('.dn-ar').textContent = p.ar;
          if (tr) {
            tr.dataset.short = say.short;
            tr.dataset.full = say.sub;
            tr.dataset.wait = say.wait;
          }
          mine.classList.add('fit');
          place();
          mine.classList.add('from');
          mine.classList.remove('out');
          void main.offsetWidth;
          mine.classList.remove('from');
          setTimeout(function () {
            mine.classList.remove('fit');
          }, 260);
          release();
          shown();
        },
        /* a finger has already carried the old words off */
        quick || carried ? 0 : 55
      );
    }
    /* the first tap: the prompt gives its place back to the words */
    function begin() {
      if (!mine.classList.contains('waiting')) return;
      mine.classList.remove('waiting');
      A.placeNudge();
    }
    function toggle() {
      if (swapT) return;
      begin();
      clearTimeout(beatT);
      clearTimeout(hideT);
      if (pacing === 1) {
        remaining = Math.max(160, Math.min(rep, due - performance.now()));
        pacing = 2;
      } else {
        pacing = 1;
        schedule(remaining);
      }
      mine.classList.add('counting', 'pacing');
      mine.classList.toggle('paused', pacing === 2);
      digits.textContent = A.fmtN(n);
      if (mine.light && mine.light.pause) mine.light.pause(pacing === 2);
      describe();
    }
    function confirmRound(adjust) {
      if (el !== mine || swiped || pacing !== 3) return;
      pacing = 0;
      dismiss(true);
      if (!adjust) {
        A.trkAddPhrase(p.id, n);
        A.flushState();
        return;
      }
      const review = A.sheet(
        A.ar() ? 'العدد الذي أتممته' : 'How many did you complete?',
        '<form class="dn-review"><label>' +
          esc(p.ar) +
          '<input class="input" type="number" inputmode="numeric" required min="1" max="' +
          n +
          '" value="' +
          n +
          '"></label><button class="btn pri" type="submit">' +
          (A.ar() ? 'حفظ' : 'Save') +
          '</button></form>'
      );
      const form = review.el.querySelector('form');
      form.onsubmit = (e) => {
        e.preventDefault();
        const count = form.elements[0].valueAsNumber;
        if (!review.closed && Number.isInteger(count) && count >= 1 && count <= n) {
          review.close();
          A.trkAddPhrase(p.id, count);
          A.flushState();
        }
      };
    }
    main.addEventListener('click', function () {
      if (pacing === 3) return confirmRound(true);
      if (n >= SET || el !== mine || swiped) return;
      if (pacing || auto) return toggle();
      step();
    });
    function step() {
      if (swapT) return;
      begin();
      n++;
      var full = n >= SET;
      if (!pacing) A.trkAddPhrase(p.id, 1);

      A.nudgeTouch(full ? 33 : n);
      if (A.fx && A.fx.click) A.fx.click();
      mine.classList.add('counting');
      mine.classList.toggle('done', full && !pacing);
      if (mine.light) mine.light.beat(n);
      if (ring) ring.style.strokeDashoffset = String(1 - n / SET);
      roll(n);
      action.textContent = full && !pacing ? A.T('Counted') + ' · ' + A.fmtN(n) : A.fmtN(n) + ' / ' + A.fmtN(SET);
      if (pacing && !full) describe();
      else if (!island) go.setAttribute('aria-label', A.T('Open the Tracker') + ' · ' + A.fmtN(n));
      if (full && pacing) {
        pacing = 3;
        clearTimeout(beatT);
        clearTimeout(hideT);
        const label = A.ar() ? 'تأكيد ' + A.fmtN(n) : 'Confirm ' + A.fmtN(n);
        action.textContent = label;
        main.setAttribute('aria-label', label);
        go.setAttribute('aria-label', label);
        const line = main.querySelector('.dn-tr');
        const adjust = A.ar() ? 'تعديل العدد' : 'Adjust count';
        main.setAttribute('aria-label', adjust);
        if (line) line.textContent = adjust;
        else {
          const sub = document.createElement('span');
          sub.className = 'dn-tr';
          sub.textContent = adjust;
          main.appendChild(sub);
        }
        mine.classList.add('review');
        mine.classList.remove('pacing', 'paused');
        hideT = setTimeout(() => dismiss(true), 60000);
        return;
      }
      if (full) {
        /* in Arabic the line beneath is what a tap does, and now it does nothing more */
        var line = island && A.ar() && main.querySelector('.dn-tr');
        if (line) line.textContent = A.T('Counted');
        main.setAttribute('aria-disabled', 'true');
        if (island) {
          go.setAttribute('aria-disabled', 'true');
          go.setAttribute('aria-label', action.textContent);
          main.setAttribute('aria-label', p.ar + ' · ' + action.textContent);
        }
        pacing = 0;
        clearTimeout(beatT);
      }
      clearTimeout(hideT);
      if (full || !pacing)
        hideT = setTimeout(
          function () {
            dismiss(true);
          },
          full ? (mine.classList.contains('pacing') ? 2400 : 1400) : 8000
        );
    }
    function tracker() {
      if (el !== mine || swiped) return;
      clearTimeout(beatT);
      hide();
      A.go('#/tracker');
    }
    go.addEventListener('click', function () {
      if (pacing === 3) return confirmRound();
      if (!island) return tracker();
      if (el !== mine || swiped || n >= SET) return;
      if (!pacing && !auto) return step();
      if (!pacing) A.N.haptic('tick');
      toggle();
    });
    if (island) {
      go.addEventListener('pointerdown', function (event) {
        if (!event.isPrimary || n >= SET) return;
        clearTimeout(holdT);
        holdT = setTimeout(function () {
          tracker();
        }, 550);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
        go.addEventListener(t, function () {
          clearTimeout(holdT);
        });
      });
      go.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    }
    mine.querySelector('.dn-x').addEventListener('click', dismiss);
    mine.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        dismiss();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (n || pacing || !island) return;
        event.preventDefault();
        another(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    /* it goes with the finger: upwards it narrows towards the camera, and far enough, or fast enough, it goes; let go
       before then it springs back. Sideways the words go with it, and another dhikr comes. */
    var from = null,
      axis = '',
      swiped = false;
    function drop() {
      var was = axis;
      from = null;
      axis = '';
      mine.classList.remove('drag');
      /* on its way out it keeps going from where the finger left it */
      if (el !== mine) return;
      ['--dy', '--sq'].forEach(function (k) {
        mine.style.removeProperty(k);
      });
      if (was !== 'x') undrag();
      setTimeout(function () {
        swiped = false;
      }, 0);
    }
    mine.addEventListener('pointerdown', function (e) {
      if (!island || !e.isPrimary) return;
      from = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      axis = '';
      swiped = false;
    });
    mine.addEventListener('pointermove', function (e) {
      if (!from || !e.isPrimary) return;
      var dx = e.clientX - from.x,
        dy = e.clientY - from.y;
      if (!axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        clearTimeout(holdT);
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        swiped = true;
        mine.classList.add('drag');
        try {
          mine.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
      if (axis === 'y') {
        /* down it gives a little and no more */
        mine.style.setProperty('--dy', (dy < 0 ? dy * 0.55 : 9 * (1 - Math.exp(-dy / 46))).toFixed(1) + 'px');
        mine.style.setProperty('--sq', Math.min(1, Math.max(0, -dy) / 90).toFixed(3));
        if (dy < -72) {
          from = null;
          dismiss();
        }
      } else if (!n && !pacing) {
        main.style.setProperty('--dx', (dx * 0.7).toFixed(1) + 'px');
        main.style.setProperty('--fade', Math.max(0.12, 1 - Math.abs(dx) / 110).toFixed(2));
      }
    });
    mine.addEventListener('pointerup', function (e) {
      if (!from) return drop();
      var dx = e.clientX - from.x,
        dy = e.clientY - from.y,
        ms = Math.max(1, e.timeStamp - from.t),
        was = axis;
      if (was === 'y' && (dy < -34 || (dy < -14 && -dy / ms > 0.4))) dismiss();
      drop();
      if (el !== mine) return;
      if (was === 'x' && !n && !pacing && (Math.abs(dx) > 46 || (Math.abs(dx) > 18 && Math.abs(dx) / ms > 0.4)))
        return another(dx < 0 ? -1 : 1, true);
      undrag();
    });
    mine.addEventListener('pointercancel', function () {
      axis = '';
      drop();
    });
    function release() {
      /* a round at your pace keeps it until the round ends or is paused */
      if (el !== mine || n >= SET || pacing) return;
      clearTimeout(hideT);
      if (!mine.matches(':hover, :focus-within'))
        hideT = setTimeout(
          function () {
            hide(true);
          },
          n ? 8000 : 14000
        );
    }
    mine.addEventListener('focusin', function () {
      if (n < SET) clearTimeout(hideT);
    });
    mine.addEventListener('focusout', function () {
      requestAnimationFrame(release);
    });
    mine.addEventListener('pointerenter', function (event) {
      if (n < SET && event.pointerType !== 'touch') clearTimeout(hideT);
    });
    mine.addEventListener('pointerleave', release);
    hideT = setTimeout(function () {
      hide(true);
    }, 14000);
    shown();
  }
  /* the island in the app and the one over other apps keep one clock and one turn through the phrases: the phone hears
     when this one showed, so leaving the app just after it never brings another at once */
  function shown() {
    lastShown = Date.now();
    keepClock();
    if (A.N.has && A.N.sync) A.N.sync();
  }
  /* Device-local. Pausing these popouts must never change prayer or adhkār alarms. */
  /* as firm as it was asked to be: at its lightest a tick on each, a click on the eleventh, and a double at the end */
  A.nudgeTouch = function (n) {
    var t = { light: ['tick', 'click'], medium: ['click', 'heavy'], strong: ['heavy', 'heavy'] }[
      S.prefs.nudge.touch || 'light'
    ];
    if (t) A.N.haptic(n >= 33 ? 'success' : t[n % 11 ? 0 : 1]);
  };
  A.nudgeQuiet = function () {
    return quietUntil > Date.now() ? quietUntil : 0;
  };
  A.quietNudges = function (until) {
    quietUntil = until > Date.now() ? Math.min(until, Date.now() + 3600000) : 0;
    if (quietUntil) hide();
    keepClock();
    if (A.N.sync) A.N.sync(true);
    if (window.Desk && Desk.nudge) Desk.nudge();
    if (A.refreshReminders) A.refreshReminders();
  };
  A.nudgeClock = function () {
    return { last: lastShown, turn: turn };
  };
  /* the island is centred on the camera (or the top of the screen without one), kept clear of the screen's edges and
     corners, and its first light is a bead at the camera itself */
  function place() {
    if (!el || !el.classList.contains('dn-island')) return;
    el.style.width = '';
    var tr = el.querySelector('.dn-tr'),
      ar = el.querySelector('.dn-ar');
    if (tr) {
      tr.textContent = tr.dataset.full;
      tr.style.fontSize = '';
      tr.style.whiteSpace = '';
      tr.style.minHeight = '';
    }
    ar.style.fontSize = '';
    ar.style.whiteSpace = '';
    var cs = getComputedStyle(document.documentElement),
      px = function (n, d) {
        var v = parseFloat(cs.getPropertyValue(n));
        return isFinite(v) ? v : d;
      },
      vw = document.documentElement.clientWidth,
      sat = px('--sat', 0),
      sal = px('--sal', 0),
      sar = px('--sar', 0),
      cx = px('--cut-x', vw / 2),
      cy = px('--cut-y', sat / 2),
      waiting = el.classList.contains('waiting'),
      w = el.offsetWidth;
    var left = Math.max(sal + 8, Math.min(vw - sar - 8 - w, cx - w / 2)),
      /* The bead starts at the cutout but no text or control may sit underneath the lens. */
      top = Math.max(8, sat + 2, Math.round(cy * 2 + 2));
    /* its width is kept as it opened, so "Counted" in place of the words never makes it jump */
    el.style.width = w + 'px';
    el.style.left = Math.round(left) + 'px';
    el.style.top = top + 'px';
    el.style.setProperty('--bx', Math.round(Math.max(18, Math.min(w - 18, cx - left))) + 'px');
    /* where the meaning leaves no room, the transliteration keeps its size and the meaning steps out first */
    if (tr && tr.scrollWidth > tr.clientWidth + 0.5) tr.textContent = tr.dataset.short;
    fit(ar, 14);
    if (ar.scrollWidth > ar.clientWidth + 1) ar.style.whiteSpace = 'normal';
    fit(tr, 10);
    if (tr && tr.scrollWidth > tr.clientWidth + 1) tr.style.whiteSpace = 'normal';
    /* The prompt is set smaller to fit the words' own line, which keeps its height; the words take their full size back
       as counting begins. The island is never wider or taller for it. */
    if (tr && waiting && tr.dataset.wait) {
      tr.style.minHeight = tr.offsetHeight + 'px';
      tr.style.whiteSpace = '';
      tr.textContent = tr.dataset.wait;
      fit(tr, 9);
      if (tr.scrollWidth > tr.clientWidth + 1) {
        tr.textContent = tr.dataset.ask;
        fit(tr, 9);
      }
    }
  }
  /* one line, whole: a line wider than its room is set smaller, half a pixel at a time, down to a readable floor */
  function fit(e, floor) {
    if (!e) return;
    e.style.fontSize = '';
    var size = parseFloat(getComputedStyle(e).fontSize);
    while (e.scrollWidth > e.clientWidth + 0.5 && size > floor) {
      size -= 0.5;
      e.style.fontSize = size + 'px';
    }
  }
  var frame = 0;
  A.placeNudge = function () {
    if (!el || frame) return;
    frame = requestAnimationFrame(function () {
      frame = 0;
      place();
    });
  };
  window.addEventListener('resize', A.placeNudge);
  function tick() {
    var n = S.prefs.nudge;
    if (quietUntil && Date.now() >= quietUntil) {
      quietUntil = 0;
      keepClock();
      if (A.refreshReminders) A.refreshReminders();
    }
    if (!el && (!n.on || quietUntil)) return;
    if (blocked()) {
      if (el) hide();
      return;
    }
    var now = Date.now();
    if (!n.on || now < quietUntil) return;
    if (!firstDue) firstDue = now + 90000;
    if (!el && now >= (lastShown ? lastShown + n.every * 60000 : firstDue)) show();
  }
  var tickTimer = document.hidden ? null : setInterval(tick, 15000);
  document.addEventListener('visibilitychange', function () {
    clearInterval(tickTimer);
    if (document.hidden) hide();
    else {
      tickTimer = setInterval(tick, 15000);
      if (!lastShown) firstDue = Date.now() + 90000;
      if (quietUntil && Date.now() >= quietUntil) tick();
    }
  });
  A.hushNudge = function () {
    if (blocked()) hide();
  };
  window.addEventListener('hashchange', A.hushNudge);
  /* The island over other apps wears the app's dress too. Android cannot read our CSS, so the colours are read here,
     in each light and for each season, and handed over with the times each season holds: Ramaḍān from the sunset that
     begins it, and Jumuʿah from Thursday's Maghrib to Friday's. The styles are read with transitions held, so nothing
     on screen moves while they are. */
  var dressMemo = null;
  function rgb(c, cx) {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = '#000';
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    var d = cx.getImageData(0, 0, 1, 1).data;
    return '#' + ((1 << 24) | (d[0] << 16) | (d[1] << 8) | d[2]).toString(16).slice(1);
  }
  function palettes() {
    var r = document.documentElement,
      sig = [S.prefs.accent || 'gold', S.prefs.calm ? 1 : 0].join();
    if (dressMemo && dressMemo.sig === sig) return dressMemo.pal;
    var names = ['data-theme', 'data-friday', 'data-season', 'data-page', 'data-accent', 'data-calm'],
      keep = {},
      hold = null,
      probe = null,
      out = {};
    names.forEach(function (n) {
      keep[n] = r.getAttribute(n);
    });
    try {
      var cv = document.createElement('canvas'),
        cx;
      cv.width = cv.height = 1;
      cx = cv.getContext('2d', { willReadFrequently: true });
      if (!cx) throw new Error('no canvas');
      hold = document.createElement('style');
      hold.textContent = '*,*::before,*::after{transition:none!important}';
      document.head.appendChild(hold);
      probe = document.createElement('i');
      probe.style.cssText = 'position:fixed;width:0;height:0;visibility:hidden';
      document.body.appendChild(probe);
      r.setAttribute('data-accent', S.prefs.accent || 'gold');
      if (S.prefs.calm) r.setAttribute('data-calm', '1');
      else r.removeAttribute('data-calm');
      ['plain', 'friday', 'ramadan'].forEach(function (dress) {
        out[dress] = {};
        ['dark', 'light'].forEach(function (light) {
          r.setAttribute('data-theme', light);
          r.setAttribute('data-page', 'today');
          if (dress === 'friday') r.setAttribute('data-friday', '');
          else r.removeAttribute('data-friday');
          if (dress === 'ramadan') r.setAttribute('data-season', 'ramadan');
          else r.removeAttribute('data-season');
          out[dress][light] = ['--s1', '--s2', '--s1b', '--page', '--t1', '--t2'].map(function (v) {
            probe.style.color = 'var(' + v + ')';
            return rgb(getComputedStyle(probe).color, cx);
          });
        });
      });
    } catch (e) {
      out = null;
    } finally {
      names.forEach(function (n) {
        if (keep[n] == null) r.removeAttribute(n);
        else r.setAttribute(n, keep[n]);
      });
      try {
        void getComputedStyle(r).color;
      } catch (e) {}
      if (probe && probe.parentNode) probe.parentNode.removeChild(probe);
      if (hold && hold.parentNode) hold.parentNode.removeChild(hold);
    }
    if (!out) return null;
    dressMemo = { sig: sig, pal: out };
    return out;
  }
  var seasonMemo = null,
    dressLater = 0;
  A.islandDress = function () {
    if (!A.N.has || (!S.prefs.nudge.over && !(S.jumuah && S.jumuah.overlay))) return null;
    /* never in the way of the app opening: the first time, the colours are read a few seconds later and sent then;
       the island over other apps only shows once the app has left the screen, long after */
    if (!dressMemo) {
      if (!dressLater)
        dressLater = setTimeout(function () {
          dressLater = 0;
          if (palettes() && A.N.sync) A.N.sync();
        }, 4000);
      return null;
    }
    var pal = palettes();
    if (!pal) return null;
    var key = A.today(),
      sig = [key, S.prefs.hijriAdj | 0, S.prefs.hijriFrom, A.calcSig ? A.calcSig() : ''].join();
    if (seasonMemo && seasonMemo.sig === sig)
      return { theme: S.prefs.theme, pal: pal, ram: seasonMemo.ram, fri: seasonMemo.fri };
    var eve = function (k) {
        var t = A.pday(k);
        return t ? t.sunset : 0;
      },
      ram = null,
      fri = null;
    if (A.isRamadan) {
      for (var i = -31; i <= 31 && !ram; i++) {
        var k = A.shift(key, i);
        if (A.isRamadan(k) && !A.isRamadan(A.shift(k, -1))) {
          var j = 0;
          while (j < 31 && A.isRamadan(A.shift(k, j + 1))) j++;
          var to = eve(A.shift(k, j));
          if (to && to > Date.now()) ram = [eve(A.shift(k, -1)), to];
        }
      }
    }
    var J = A.jumuah ? A.jumuah() : null,
      fk = J && (J.on ? J.key : J.next);
    fri = [];
    for (var wk = 0; fk && wk < 8; wk++) {
      var fd = A.shift(fk, wk * 7);
      if (eve(fd)) fri.push([eve(A.shift(fd, -1)), eve(fd)]);
    }
    seasonMemo = { sig: sig, ram: ram, fri: fri };
    return { theme: S.prefs.theme, pal: pal, ram: ram, fri: fri };
  };
  A.scatterNudge = function () {
    if (el && el.light && el.light.scatter) el.light.scatter();
  };
  /* the phone's own sense of the hand (IslandShake.java): m/s² across and down the screen, and how firm a flick */
  A.stirNudge = function (x, y, flick) {
    if (el && el.light && el.light.stir) el.light.stir(x, y, flick);
  };
  A.hideNudge = hide;
  A.nudgeNow = show;
  /* dhikr counted from the floating reminder while the app was closed. Each count comes with the minute it was made
     and the day it was then where the person was ("id|ms|day"), so a set counted before midnight joins that day even
     when the app opens the next, or after a journey; a tally kept by an older version has the phrase alone and joins
     today. "@last" and "@turn" bring the phone's clock and turn back. The phone hands counts over in batches
     ("@batch") and keeps each until the app's own copy on disk holds its id; the app never counts a batch twice. */
  A.takeNudges = function () {
    var tr = S.tasbih,
      r = A.N.call('takeNudgeTally'),
      o;
    try {
      o = JSON.parse(r || '{}');
    } catch (e) {
      o = {};
    }
    /* a batch already saved (the phone has not heard yet) is not counted twice; its clock and turn still come back */
    var batch = o['@batch'] ? String(o['@batch']).slice(0, 79) : '',
      again = !!batch && tr.nudgeSeen.indexOf(batch) >= 0;
    if (batch && !again) {
      tr.nudgeSeen.push(batch);
      if (tr.nudgeSeen.length > 20) tr.nudgeSeen.splice(0, tr.nudgeSeen.length - 20);
    }
    var n = 0;
    Object.keys(o).forEach(function (k) {
      var v = +o[k];
      if (k === '@last') {
        if (v > lastShown && v <= Date.now()) lastShown = v;
        return;
      }
      if (k === '@turn') {
        if (v > turn) turn = v | 0;
        return;
      }
      if (again || k.charAt(0) === '@' || !(v > 0)) return;
      var parts = k.split('|'),
        id = parts[0],
        at = +parts[1] || 0,
        real = at > 0 && at <= Date.now() + 60000,
        day = real && /^\d{4}-\d{2}-\d{2}$/.test(parts[2] || '') ? parts[2] : null,
        key = day || (real ? A.keyAt(at) : null);
      if (ORDER.indexOf(id) < 0) return;
      A.trkAddPhrase(id, v, key);
      n += v;
    });
    keepClock();
    /* written at once with its receipt (again, if the phone still holds a batch it has: its copy on disk lags) */
    if (batch) A.save(true);
    if (n) {
      A.toast('+' + A.fmtN(n) + ' from the reminder', 'check');
      A.rerender();
    }
  };
  /* the phrases in the island's own order, for the phone to take its turn through the same list */
  A.nudgePhrases = function () {
    var list = window.DATA.tasbih || [];
    return ORDER.map(function (id) {
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }).filter(Boolean);
  };
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && A.N.has) A.takeNudges();
  });
  setTimeout(function () {
    if (A.N.has) A.takeNudges();
  }, 1200);
})();
