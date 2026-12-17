/* Updates. Nobody should have to go looking for one: once a day the app asks GitHub for the number of the latest
   release, and when it is newer a sheet offers it, at a quiet moment and no more than once every three days.
   A copy from the release page (the Android APK, the Windows app) then downloads the file for this device, checks it
   against the release's SHA-256 list and installs it: Android through its own installer (which refuses anything not
   signed with the app's key), Windows by swapping the app's file and starting again. A copy from Google Play is sent
   to its page there; Play does the rest. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon;
  var DAY = 864e5,
    RETRY = 6 * 36e5,
    /* a release reaches Google Play after its review, so a copy from there waits before it is offered */
    PLAY_LAG = 3 * DAY,
    PLAY = 'https://play.google.com/store/apps/details?id=com.b3labs.adhkar';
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
    /* 'yes' where this copy can update itself; 'store' when a store updates it; '' in a browser */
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
      var c = U.can();
      if (!S.upd.v || !newer(S.upd.v, cur())) return false;
      return c === 'yes' || (c === 'store' && Date.now() - (S.upd.out || Infinity) >= PLAY_LAG);
    },
    check: function (manual) {
      if (!/^(yes|store)$/.test(U.can()) || U.busy) return;
      U.manual = !!manual;
      S.upd.attempt = Date.now();
      A.save(true);
      U.busy = 'check';
      repaint();
      A.N.call('updateCheck');
    },
    get: function () {
      if (U.can() !== 'yes' || U.busy === 'get') return;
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
      if (r.state === 'found') {
        S.upd.v = r.v;
        S.upd.out = Date.parse(r.at) || S.upd.out || Date.now();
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
    var store = U.can() === 'store';
    var going = U.busy === 'get' || U.busy === 'verifying' || U.busy === 'installing' || U.busy === 'restart';
    /* the release notes as plain lines: links become their words, addresses and download lines are left out */
    var notes = (S.upd.notes || '')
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
      esc(L('Adhkār ', 'أذكار ')) +
      esc(S.upd.v) +
      '</div><div class="faint small">' +
      esc(L('You have ', 'لديك ') + cur()) +
      (S.upd.size ? ' · ' + esc(mb(S.upd.size)) : '') +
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
        : store
          ? '<a class="btn pri wide" href="' +
            PLAY +
            '" data-a="ext">' +
            ic('download', 's') +
            esc(L('Update on Google Play', 'حدّث من Google Play')) +
            '</a>'
          : '<button type="button" class="btn pri wide" data-a="upd-get">' +
            ic('download', 's') +
            esc(
              window.ADHKAR_DESKTOP
                ? L('Download and restart', 'نزّل وأعد التشغيل')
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
      esc(L('Update to ', 'حدّث إلى ') + S.upd.v) +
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
    var f = document.activeElement;
    if (
      !U.ready() ||
      U.busy ||
      !S.profile.onboarded ||
      document.hidden ||
      A.readerOpen() ||
      document.querySelector('.sheet') ||
      (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) ||
      /^(notebook|learn|kahf|welcome)$/.test(A.route().name) ||
      (S.upd.asked === S.upd.v && Date.now() - (S.upd.askedAt || 0) < 3 * DAY)
    )
      return;
    S.upd.asked = S.upd.v;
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
    if (/^(yes|store)$/.test(U.can()) && past(S.upd.at, DAY) && past(S.upd.attempt, RETRY)) U.check(false);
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
