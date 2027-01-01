/* Updates. Nobody should have to go looking for one: once a day the app asks GitHub for the number of the latest
   release, and when it is newer a sheet offers it, at a quiet moment and no more than once every three days.
   A copy from the release page (the Android APK, the Windows app) then downloads the file for this device, checks it
   against the release's SHA-256 list and installs it: Android through its own installer (which refuses anything not
   signed with the app's key), Windows by swapping the app's file and starting again. A copy from Google Play never asks
   GitHub, whose newest release may still be waiting for Play's review: it asks Play itself, on the phone, whether this
   phone can have a newer one, and Play installs it. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon;
  var DAY = 864e5,
    RETRY = 6 * 36e5;
  var L = function (en, ar) {
    return A.ar && A.ar() ? ar : en;
  };
  function cur() {
    return A.N.has ? String(A.N.version() || '') : '';
  }
  /* 13.10 is newer than 13.9: compared part by part, as numbers */
  function newer(a, b) {
    var x = String(a || '')
        .replace(/^v/, '')
        .split('.'),
      y = String(b || '')
        .replace(/^v/, '')
        .split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var p = +x[i] || 0,
        q = +y[i] || 0;
      if (p !== q) return p > q;
    }
    return false;
  }
  var U = (A.upd = {
    newer: newer,
    /* 'yes' where this copy can update itself; 'play' where Google Play can be asked; 'store' when a store updates it and
       cannot be asked; '' in a browser */
    can: function () {
      if (!A.N.has) return '';
      try {
        return String(A.N.call('updateCan') || '');
      } catch (e) {
        return '';
      }
    },
    /* a newer version is known */
    ready: function () {
      var can = U.can();
      /* Play's answer is for this phone and this moment, so it is not kept: it is asked again at each launch */
      if (can === 'play') return !!U.play;
      return !!S.upd.v && can === 'yes' && newer(S.upd.v, cur());
    },
    check: function (manual) {
      if (!/^(yes|play)$/.test(U.can()) || U.busy) return;
      U.manual = !!manual;
      U.askedPlay = Date.now();
      S.upd.attempt = Date.now();
      A.save(true);
      U.busy = 'check';
      repaint();
      A.N.call('updateCheck');
    },
    get: function () {
      if (!/^(yes|play)$/.test(U.can()) || U.busy === 'get') return;
      if (U.can() === 'play') {
        /* Play's own page comes up over the app and does the rest */
        if (U.sh && !U.sh.closed) U.sh.close(true);
        A.N.call('updateGet');
        return;
      }
      U.busy = 'get';
      U.got = 0;
      repaint();
      A.N.call('updateGet');
    }
  });

  window.__native = window.__native || {};
  window.__native.onUpdate = function (json) {
    var r;
    try {
      r = JSON.parse(json);
    } catch (e) {
      return;
    }
    var manual = U.manual;
    if (r.state === 'found' || r.state === 'none') {
      U.busy = null;
      S.upd.at = Date.now();
      if (U.can() === 'play') {
        U.play = r.state === 'found' ? String(r.code || '1') : '';
        if (U.play && manual) U.open();
        else if (U.play) U.offer();
        else if (manual) A.toast(L('You have the latest version', 'لديك أحدث إصدار'), 'check');
      } else if (r.state === 'found') {
        S.upd.v = r.v;
        S.upd.size = +r.size || 0;
        S.upd.notes = String(r.notes || '').slice(0, 600);
        A.save();
        if (manual) U.open();
        else U.offer();
      } else {
        S.upd.v = '';
        A.save();
        if (manual) A.toast(L('You have the latest version', 'لديك أحدث إصدار'), 'check');
      }
    } else if (r.state === 'progress') {
      U.got = r.total ? r.got / r.total : 0;
    } else if (r.state === 'verifying' || r.state === 'installing') {
      U.busy = r.state;
    } else if (r.state === 'permission') {
      U.busy = null;
      A.toast(
        L(
          'Allow Adhkār to install apps, then tap Install again',
          'اسمح لأذكار بتثبيت التطبيقات، ثم اضغط تثبيت مرة أخرى'
        ),
        'shield'
      );
    } else if (r.state === 'done') {
      U.busy = 'restart';
    } else if (r.state === 'error') {
      U.busy = null;
      if (manual || r.step === 'get')
        A.toast(
          r.step === 'get'
            ? L('The update could not be installed. Nothing was changed.', 'تعذّر تثبيت التحديث، ولم يتغيّر شيء.')
            : L('Could not check for updates. Try again later.', 'تعذّر التحقق من التحديثات. حاول لاحقًا.'),
          'info'
        );
    }
    repaint();
  };

  /* ---------- what you see ---------- */
  function mb(b) {
    return b ? (b / 1048576).toFixed(1) + (A.ar && A.ar() ? ' ميغابايت' : ' MB') : '';
  }
  function bar() {
    var label =
      U.busy === 'get'
        ? L('Downloading', 'جارٍ التنزيل') + ' · ' + Math.round((U.got || 0) * 100) + '%'
        : U.busy === 'verifying'
          ? L('Checking the file', 'جارٍ التحقق من الملف')
          : U.busy === 'installing'
            ? L('Installing', 'جارٍ التثبيت')
            : U.busy === 'restart'
              ? L('Starting the new version', 'جارٍ تشغيل الإصدار الجديد')
              : '';
    return (
      '<div class="up-prog"><i style="width:' +
      Math.round((U.busy === 'get' ? U.got || 0 : 1) * 100) +
      '%"></i></div><div class="up-lbl">' +
      esc(label) +
      '</div>'
    );
  }
  function sheetBody() {
    var going = U.busy === 'get' || U.busy === 'verifying' || U.busy === 'installing' || U.busy === 'restart';
    /* the release notes as plain lines: links become their words, addresses and download lines are left out */
    var play = U.can() === 'play',
      notes = (play ? '' : S.upd.notes || '')
        .split(/\r?\n/)
        .map(function (l) {
          return l
            .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
            .replace(/https?:\/\/\S+/g, '')
            .replace(/[*_`>#]+/g, '')
            .replace(/^[\s\-•·]+/, '')
            .replace(/\s+/g, ' ')
            .trim();
        })
        .filter(function (l) {
          /* each language reads its own lines */
          return (
            l.length > 2 &&
            /[\u0600-\u06ff]/.test(l) === !!(A.ar && A.ar()) &&
            !/^(download|the guide|android|windows)\b/i.test(l) &&
            !/^[\s·:()\-]+$/.test(l)
          );
        })
        .slice(0, 4);
    return (
      '<div class="up-sheet"><div class="up-v">' +
      A.rosette(56) +
      '<div><div class="eyebrow">' +
      esc(L('A new version', 'إصدار جديد')) +
      '</div><div class="up-n">' +
      esc(play ? L('Adhkār', 'أذكار') : L('Adhkār ', 'أذكار ') + S.upd.v) +
      '</div><div class="faint small">' +
      esc(L('You have ', 'لديك ') + cur()) +
      (S.upd.size && !play ? ' · ' + esc(mb(S.upd.size)) : '') +
      '</div></div></div>' +
      (notes.length
        ? '<ul class="up-notes">' +
          notes
            .map(function (n) {
              return '<li>' + esc(n) + '</li>';
            })
            .join('') +
          '</ul>'
        : '') +
      (going
        ? bar()
        : '<button type="button" class="btn pri wide" data-a="upd-get">' +
          ic('download', 's') +
          esc(
            window.ADHKAR_DESKTOP
              ? L('Download and restart', 'نزّل وأعد التشغيل')
              : play
                ? L('Update', 'تحديث')
                : L('Download and install', 'نزّل وثبّت')
          ) +
          '</button>') +
      (going
        ? ''
        : '<button type="button" class="btn ghost wide" data-a="upd-later">' + esc(L('Later', 'لاحقًا')) + '</button>') +
      '</div>'
    );
  }
  U.open = function () {
    if (!U.ready() && !U.busy) return U.check(true);
    if (U.sh && !U.sh.closed) return;
    U.sh = A.sheet(L('Update Adhkār', 'تحديث أذكار'), sheetBody());
  };
  /* the small key shown where you will see it: the Today header on a phone, the rail on a computer */
  U.chip = function () {
    if (!U.ready()) return '';
    return (
      '<button type="button" class="up-chip" data-a="upd-open" aria-label="' +
      esc(U.can() === 'play' ? L('Update Adhkār', 'تحديث أذكار') : L('Update to ', 'حدّث إلى ') + S.upd.v) +
      '">' +
      ic('download', 'xs') +
      '<span>' +
      esc(L('Update', 'تحديث')) +
      '</span></button>'
    );
  };
  /* a new version offers itself: never over the reader, another sheet or someone typing, and not again for three days
     once it has been seen */
  U.offer = function () {
    var f = document.activeElement,
      which = U.can() === 'play' ? 'play ' + U.play : S.upd.v;
    if (
      !U.ready() ||
      U.busy ||
      !S.profile.onboarded ||
      document.hidden ||
      A.readerOpen() ||
      document.querySelector('.sheet') ||
      (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) ||
      /^(notebook|learn|q|kahf|welcome)$/.test(A.route().name) ||
      (S.upd.asked === which && Date.now() - (S.upd.askedAt || 0) < 3 * DAY)
    )
      return;
    S.upd.asked = which;
    S.upd.askedAt = Date.now();
    A.save();
    U.open();
  };
  function repaint() {
    if (U.sh && !U.sh.closed) {
      var b = U.sh.el.querySelector('.sh-b');
      if (b) b.innerHTML = sheetBody();
    }
    [].slice.call(document.querySelectorAll('.up-chip-slot')).forEach(function (el) {
      el.innerHTML = U.chip();
    });
  }
  U.repaint = repaint;

  A.acts['upd-open'] = function () {
    U.open();
  };
  A.acts['upd-check'] = function () {
    U.check(true);
  };
  A.acts['upd-get'] = function () {
    U.get();
  };
  A.acts['upd-later'] = function () {
    if (U.sh && !U.sh.closed) U.sh.close();
  };

  /* Asked on launch, when the app is opened again, and through the day where it stays open */
  U.autoCheck = function () {
    var now = Date.now(),
      past = function (at, wait) {
        return !at || now < at || now - at >= wait;
      };
    if (!S.profile.onboarded || !S.upd.auto) return;
    if (
      U.can() === 'play'
        ? past(U.askedPlay, RETRY)
        : U.can() === 'yes' && past(S.upd.at, DAY) && past(S.upd.attempt, RETRY)
    )
      U.check(false);
    else {
      repaint();
      U.offer();
    }
  };
  setTimeout(U.autoCheck, 8000);
  setInterval(U.autoCheck, 36e5);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(U.autoCheck, 4000);
  });
})();
