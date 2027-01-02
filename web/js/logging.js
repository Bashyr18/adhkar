/* Prayers and fasts that were kept and never written down. The app never says that one was missed: it asks, in one quiet
   place at a time, and takes one tap. In the evening after ʿIshāʾ (Scheduler.java and desk.js); on Today the next morning,
   until Dhuhr; and the adhkār after a prayer, once said, write that prayer down by themselves. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function names(d, list) {
    var n = list.map(function (p) {
      return A.ar() ? A.T(A.pName(p, d)) : A.pName(p, d);
    });
    return A.ar() ? n.join(' و') : n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }
  /* the prayers of a day that could be written down and are not: never those of a break, nor one whose time is still to come */
  A.unlogged = function (d) {
    if (S.prefs.trackPrayers === false || !S.loc || (S.profile.since && d < S.profile.since)) return [];
    var pr = S.prayed[d] || {};
    return A.PRAYERS.filter(function (p) {
      return !pr[p] && A.canLog(d, p);
    });
  };
  /* those one tap may write down together: a prayer whose time has only just come in is left for its own tap */
  function together(d) {
    var t = A.pday(d);
    return A.unlogged(d).filter(function (p) {
      return !(t[p] > Date.now() - 20 * 60000);
    });
  }
  /* the last day with a prayer written down */
  A.lastLogged = function () {
    var t = A.today(),
      last = '';
    for (var d in S.prayed) if (d > last && d <= t) last = d;
    return last;
  };
  /* whether to ask this evening. Left unanswered for three days it asks on Fridays alone, and after five of those not at
     all, until a prayer is written down again (AlarmPlan.asks is the same rule on the phone) */
  A.logAsks = function (d) {
    var last = A.lastLogged() || S.profile.since || d,
      gap = A.daysBetween(last, d);
    return gap <= 3 || (gap <= 35 && A.dow(d) === 5);
  };
  /* the evening's question, for the computer; the phone writes its own */
  A.logAsk = function (d) {
    var left = A.unlogged(d),
      name = (S.profile.name || '').split(' ')[0];
    if (S.notif.log.on === false || !left.length || !A.logAsks(d)) return null;
    return {
      t:
        (left.length > 1 ? L('Prayed them all', 'هل صلّيتها كلها') : L('Prayed ', 'هل صلّيت ') + names(d, left)) +
        (name ? L(', ', '، ') + name : '') +
        L('?', '؟'),
      b: L('Not logged yet: ', 'لم تُسجَّل بعد: ') + names(d, left) + L('. One tap is enough.', '. لمسة واحدة تكفي.')
    };
  };
  function write(d, list) {
    var o = (S.prayed[d] = S.prayed[d] || {});
    list.forEach(function (p) {
      o[p] = Date.now();
    });
  }
  var last = null;
  A.acts['log-all'] = function (el) {
    var d = el.dataset.d,
      list = together(d);
    if (!list.length) return;
    write(d, list);
    last = { d: d, list: list };
    A.save();
    A.N.haptic('success');
    A.rerender();
    A.toast(
      L('Logged. May Allah accept it.', 'سُجّلت. تقبّل الله.'),
      'check',
      '<button type="button" data-a="log-undo">' + L('Undo', 'تراجع') + '</button>'
    );
  };
  A.acts['log-undo'] = function () {
    var o = last && S.prayed[last.d];
    if (o) {
      last.list.forEach(function (p) {
        delete o[p];
        if (A.markPrayedRemoved) A.markPrayedRemoved(last.d, p, true);
      });
      if (!Object.keys(o).length) delete S.prayed[last.d];
      A.save();
    }
    last = null;
    document.getElementById('toast').classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['log-later'] = function () {
    S.hints.logRow = A.today();
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  /* the adhkār after a prayer have just been finished: the prayer before them is written down (A.setCnt) */
  A.logBySaying = function (d, p) {
    if (S.prefs.trackPrayers === false || (S.prayed[d] || {})[p] || !A.canLog(d, p)) return;
    write(d, [p]);
    last = { d: d, list: [p] };
    setTimeout(function () {
      if (!last || last.list[0] !== p) return;
      A.toast(
        L(A.pName(p, d) + ' logged too', 'سُجّلت صلاة ' + A.T(A.pName(p, d)) + ' أيضًا'),
        'check',
        '<button type="button" data-a="log-undo">' + L('Undo', 'تراجع') + '</button>'
      );
    }, 1500);
  };
  /* Today, from the morning until Dhuhr: what yesterday left open, for those who do write their prayers down */
  A.logRow = function (n) {
    var t = A.today(),
      y = A.shift(t, -1),
      left = A.unlogged(y),
      kept = A.lastLogged();
    if (!left.length || !kept || A.daysBetween(kept, t) > 7 || S.hints.logRow === t) return '';
    if (!n.t || n.now < n.t.fajr || n.now >= n.t.dhuhr || S.excused.on) return '';
    return (
      '<div class="occ slim h-gold log-row' +
      (S.profile.gender === 'f' && left.length > 2 ? ' two' : '') +
      '"><a class="grow" href="#/salah/' +
      y +
      '"><div class="t">' +
      esc(left.length === 5 ? L('Yesterday’s prayers', 'صلوات أمس') : L('Yesterday: ', 'أمس: ') + names(y, left)) +
      '</div><div class="d">' +
      L('Not logged yet', 'لم تُسجَّل بعد') +
      '</div></a>' +
      (S.profile.gender === 'f' && left.length > 2
        ? '<button type="button" class="btn ghost sm" data-a="break-on">' + L('Excused', 'في عذر') + '</button>'
        : '') +
      '<button type="button" class="btn sec sm" data-a="log-all" data-d="' +
      y +
      '">' +
      L('Prayed', 'صلّيت') +
      '</button><button type="button" class="ib ghost log-x" data-a="log-later" aria-label="' +
      L('Not now', 'ليس الآن') +
      '">' +
      ic('close', 's') +
      '</button></div>'
    );
  };
  /* two or more of today's prayers are open: one tap for them together */
  A.logAllButton = function (d) {
    var left = together(d);
    return left.length > 1
      ? '<button type="button" class="pd-all press" data-a="log-all" data-d="' +
          d +
          '" aria-label="' +
          esc(L('Log ', 'سجّل ') + names(d, left)) +
          '">' +
          ic('check', 'xs') +
          L('All', 'الكل') +
          '</button>'
      : '';
  };
})();
