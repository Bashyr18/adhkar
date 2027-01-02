/* The days worth sharing: a card for each (the hadith verbatim, from tools/build_hadith.py), the reminder that brings it
   on its morning, and the small picture the phone shows with it. Ramaḍān's own thirty are in v-ramadan.js. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    ic = A.icon,
    esc = A.esc;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  /* k: the hadith, t: its title, d: the day it belongs to, r: its reference, h: its light */
  var CARDS = {
    muharram: {
      k: 'muslim:1163',
      t: ['Fast in Muḥarram', 'صم من المحرم'],
      d: ['Muḥarram', 'شهر الله المحرم'],
      r: ['Ṣaḥīḥ Muslim 1163', 'صحيح مسلم ١١٦٣'],
      h: 'teal'
    },
    ashura: {
      k: 'muslim:1162#2',
      t: ['The fast of ʿĀshūrāʾ', 'صيام عاشوراء'],
      d: ['ʿĀshūrāʾ', 'عاشوراء'],
      r: ['Ṣaḥīḥ Muslim 1162', 'صحيح مسلم ١١٦٢'],
      h: 'teal'
    },
    shaban: {
      k: 'bukhari:1969',
      t: ['Fast often in Shaʿbān', 'أكثر الصيام في شعبان'],
      d: ['Shaʿbān', 'شعبان'],
      r: ['Ṣaḥīḥ al-Bukhārī 1969', 'صحيح البخاري ١٩٦٩'],
      h: 'indigo'
    },
    ten: {
      k: 'muslim:1977',
      t: ['Before you sacrifice', 'لمن أراد أن يضحي'],
      d: ['First ten of Dhū al-Ḥijjah', 'عشر ذي الحجة'],
      r: ['Ṣaḥīḥ Muslim 1977', 'صحيح مسلم ١٩٧٧'],
      h: 'goldh'
    },
    arafahEve: {
      k: 'muslim:1162#1',
      t: ['Fast the Day of ʿArafah', 'صم يوم عرفة'],
      d: ['Tomorrow is ʿArafah', 'غدًا يوم عرفة'],
      r: ['Ṣaḥīḥ Muslim 1162', 'صحيح مسلم ١١٦٢'],
      h: 'goldh'
    },
    arafah: {
      k: 'muslim:1348',
      t: ['The day most are freed from the Fire', 'أكثر الأيام عتقًا من النار'],
      d: ['Day of ʿArafah', 'يوم عرفة'],
      r: ['Ṣaḥīḥ Muslim 1348', 'صحيح مسلم ١٣٤٨'],
      h: 'goldh'
    },
    adha: {
      k: 'muslim:1961',
      t: ['Pray, then sacrifice', 'الصلاة ثم النحر'],
      d: ['ʿĪd al-Aḍḥā', 'عيد الأضحى'],
      r: ['Ṣaḥīḥ Muslim 1961', 'صحيح مسلم ١٩٦١'],
      h: 'rose'
    },
    tashriq: {
      k: 'muslim:1141',
      t: ['Days of eating and drinking', 'أيام أكل وشرب'],
      d: ['Days of Tashrīq', 'أيام التشريق'],
      r: ['Ṣaḥīḥ Muslim 1141', 'صحيح مسلم ١١٤١'],
      h: 'rose'
    },
    three: {
      k: 'bukhari:1981',
      t: ['Three fasts a month', 'ثلاثة أيام من كل شهر'],
      d: ['The white days', 'الأيام البيض'],
      r: ['Ṣaḥīḥ al-Bukhārī 1981', 'صحيح البخاري ١٩٨١'],
      h: 'sand'
    }
  };
  /* which card a day brings: 'rm-3' is the third of Ramaḍān's own */
  A.dayCard = function (key) {
    var h = A.hijri(key),
      m = h.m,
      d = h.d;
    if (m === 9) return 'rm-' + (d - 1);
    if (m === 10 && d === 1) return 'rm-30';
    if (m === 10 && d === 2) return 'rm-31';
    if (m === 12)
      return d === 1
        ? 'ten'
        : d === 8
          ? 'arafahEve'
          : d === 9
            ? 'arafah'
            : d === 10
              ? 'adha'
              : d === 11
                ? 'tashriq'
                : '';
    if (m === 1 && d === 1) return 'muharram';
    if (m === 1 && d === 8) return 'ashura';
    if (m === 8 && d === 1) return 'shaban';
    return d === 12 ? 'three' : '';
  };
  /* everything the sheet, the reminder and the picture need, from one place */
  var DEED_HUE = {
    Remembrance: 'goldh',
    Qurʾān: 'jade',
    Prayer: 'jade',
    Fasting: 'teal',
    Family: 'rose',
    Character: 'sand'
  };
  var DEED_POOL = [
    'dhikr_jihad',
    'parents_jihad',
    'jamaah',
    'parents_mother',
    'kinship',
    'charity_forgive',
    'morning_adad',
    'twowords',
    'tahlil100',
    'wudu',
    'rawatib',
    'duha',
    'salawat',
    'ikhlas',
    'smile',
    'path',
    'subhan100',
    'small'
  ];
  var remShift = 0;
  function deedById(did) {
    var list = A.DEEDS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === did) return list[i];
    return null;
  }
  function deedHadithKey(d) {
    var u = d && d.refs && d.refs[0] && d.refs[0].u;
    var m = u && /sunnah\.com\/([^?]+)/.exec(u);
    return m ? m[1] : '';
  }
  function pickDailyDeed(key) {
    var list = DEED_POOL.filter(function (id) {
      var d = deedById(id),
        hk = deedHadithKey(d);
      return !!(d && hk && window.HADITH && window.HADITH[hk]);
    });
    if (!list.length) return null;
    var p = String(key || A.today())
      .split('-')
      .map(Number);
    var seed = (p[0] || 2026) * 372 + (p[1] || 1) * 31 + (p[2] || 1) + remShift;
    return deedById(list[((seed % list.length) + list.length) % list.length]);
  }
  function fmtDeedRef(dd, dH) {
    var refL = dd && dd.refs && dd.refs[0] ? dd.refs[0].l : '',
      trRef = A.T(refL),
      hasG = /Ṣaḥīḥ|Ḥasan|صحيح|حسن/.test(trRef),
      trG = !hasG && dH && dH.g ? A.T(dH.g) : '';
    return trG ? trRef + ' · ' + trG : trRef;
  }
  /* any narration the app holds: 'h-' and its key. The place it is shared from gives the title and the light */
  function saidCard(id, day, title, hue) {
    var k = id.slice(2),
      H = window.HADITH && window.HADITH[k];
    if (!H || /^(quran|say):/.test(k)) return null;
    var nameOf = function () {
        return title ? A.T(title) : L('Hadith', 'حديث');
      },
      refOf = function () {
        var g = H.g ? A.T(H.g) : '';
        return A.T(A.refLabel(k)) + (g ? ' · ' + g : '');
      },
      self = {
        id: id,
        title: nameOf,
        hue: hue || 'goldh',
        head: nameOf(),
        arabic: H.ar,
        text: function () {
          return A.withAppLink([nameOf(), H.ar, A.ar() ? '' : '“' + H.en + '”', refOf()].filter(Boolean).join('\n\n'));
        },
        draw: function (fmt, k2, opts) {
          return A.shareCard(
            { ar: H.ar, en: H.en, refs: [{ l: refOf() }], day: day },
            nameOf(),
            self.hue,
            fmt,
            k2,
            opts
          );
        },
        open: function () {
          A.openCardSheet(self);
        }
      };
    return self;
  }
  /* the quiet mark that shares a card from its top or its foot, without a scroll to the button */
  A.shareMark = function (id, title, hue, act) {
    if (/^h-/.test(id) && !saidCard(id)) return '';
    return (
      '<button type="button" class="sh-mk" data-a="' +
      (act || 'day-card') +
      '" data-id="' +
      esc(id) +
      '"' +
      (title ? ' data-t="' + esc(title) + '"' : '') +
      (hue ? ' data-h="' + esc(hue) + '"' : '') +
      ' aria-label="' +
      esc(A.T('Share card')) +
      '" title="' +
      esc(A.T('Share card')) +
      '">' +
      ic('share', 'xs') +
      '</button>'
    );
  };
  A.cardFor = function (id, day, title, hue) {
    if (/^h-/.test(id || '')) return saidCard(id, day, title, hue);
    if (/^g-/.test(id || '')) return A.greetCard(id.slice(2));
    if (/^deed-/.test(id || '')) {
      var dd = deedById(id.slice(5)),
        dk = deedHadithKey(dd),
        dH = dk && window.HADITH && window.HADITH[dk];
      if (!dd || !dH) return null;
      var dTitleOf = function () {
          return A.T(dd.t);
        },
        dRefOf = function () {
          return fmtDeedRef(dd, dH);
        },
        dHue = DEED_HUE[dd.g] || 'goldh',
        dSelf = {
          id: id,
          title: dTitleOf,
          hue: dHue,
          head: L('Reminder of the day', 'تذكير اليوم'),
          arabic: dH.ar,
          text: function () {
            return A.withAppLink(
              [dTitleOf(), dH.ar, A.ar() ? '' : '“' + dH.en + '”', dRefOf()].filter(Boolean).join('\n\n')
            );
          },
          draw: function (fmt, k, opts) {
            return A.shareCard(
              { ar: dH.ar, en: dH.en, refs: [{ l: dRefOf() }], day: day },
              dTitleOf(),
              dHue,
              fmt,
              k,
              opts
            );
          },
          open: function () {
            A.openCardSheet(dSelf);
          }
        };
      return dSelf;
    }
    var rm = /^rm-(\d+)$/.exec(id || '');
    if (rm) {
      var i = +rm[1],
        e = A.ramadanDayEntry(i);
      return {
        id: id,
        title: e.title,
        hue: 'night',
        head: A.ramadanLabel(i),
        text: function () {
          return A.ramadanShareText(i);
        },
        draw: function (fmt, k, opts) {
          return A.ramadanShareCard(i, fmt, k, opts);
        },
        open: function () {
          A.openRamadanShare(i);
        }
      };
    }
    var c = Object.prototype.hasOwnProperty.call(CARDS, id) && CARDS[id],
      H = c && window.HADITH[c.k];
    if (!H) return null;
    var titleOf = function () {
        return L(c.t[0], c.t[1]);
      },
      refOf = function () {
        return L(c.r[0], c.r[1]);
      },
      self = {
        id: id,
        title: titleOf,
        hue: c.h,
        head: L(c.d[0], c.d[1]),
        arabic: H.ar,
        text: function () {
          return A.withAppLink([titleOf(), H.ar, A.ar() ? '' : '“' + H.en + '”', refOf()].filter(Boolean).join('\n\n'));
        },
        draw: function (fmt, k, opts) {
          return A.shareCard({ ar: H.ar, en: H.en, refs: [{ l: refOf() }], day: day }, titleOf(), c.h, fmt, k, opts);
        },
        open: function () {
          A.openCardSheet(self);
        }
      };
    return self;
  };
  A.openDayCard = function (id) {
    var c = A.cardFor(id);
    if (c) c.open();
  };
  A.acts['day-card'] = function (el, e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    var d = el.dataset,
      c = A.cardFor(d.id, '', d.t, d.h);
    if (!c) return;
    /* a mark shares; the greeting's own picture goes straight to its card */
    if (el.classList.contains('sh-mk')) A.openCardSheet(c);
    else c.open();
  };
  A.acts['rem-next'] = function (el) {
    remShift++;
    A.N.haptic('tick');
    var box = el && el.closest && el.closest('.rem-card');
    if (box) {
      var fresh = A.deedReminderCard(A.today(), box.classList.contains('in-deeds'));
      if (fresh) {
        var tmp = document.createElement('div');
        tmp.innerHTML = fresh;
        var nextEl = tmp.firstElementChild;
        if (nextEl) {
          box.replaceWith(nextEl);
          if (A.localize) A.localize(nextEl);
          nextEl.querySelector('[data-a="rem-next"]').focus({ preventScroll: true });
          return;
        }
      }
    }
    A.rerender();
  };
  /* Calm, shareable daily reminder centered on verified high-reward small deeds */
  A.deedReminderCard = function (key, inDeeds) {
    var dd = pickDailyDeed(key);
    if (!dd) return '';
    var dk = deedHadithKey(dd),
      dH = window.HADITH && window.HADITH[dk];
    if (!dH) return '';
    return (
      '<article class="card rem-card' +
      (inDeeds ? ' in-deeds' : '') +
      ' h-' +
      (DEED_HUE[dd.g] || 'goldh') +
      '"><div class="rem-head"><span class="eyebrow grow">' +
      esc(A.T('Reminder of the day')) +
      '</span><button type="button" class="rem-ib" data-a="rem-next" aria-label="' +
      esc(A.T('Next reminder')) +
      '">' +
      ic('swap', 's') +
      '</button>' +
      A.shareMark('deed-' + dd.id) +
      '</div>' +
      (inDeeds
        ? '<div class="rem-title no-tr">' + esc(A.T(dd.t)) + '</div>'
        : '<a class="rem-title no-tr" href="#/deeds">' + esc(A.T(dd.t)) + '</a>') +
      A.saidFold(dk) +
      '<a class="rem-ref no-tr" href="' +
      esc(dd.refs[0].u) +
      '" data-a="ext">' +
      esc(fmtDeedRef(dd, dH)) +
      '</a></article>'
    );
  };
  /* on Today: the day's name, its card's title, and the card one press away */
  A.dayCardRow = function (key) {
    var id = A.dayCard(key),
      c = id && !/^rm-/.test(id) && A.cardFor(id);
    return c
      ? '<button type="button" class="occ slim press day-truth h-' +
          CARDS[id].h +
          '" data-a="day-card" data-id="' +
          id +
          '"><span class="badge b-s">' +
          ic(/^(adha|tashriq|ten)$/.test(id) ? 'cal' : 'fast', 's') +
          '</span><span class="grow no-tr"><span class="t">' +
          esc(c.head) +
          '</span><span class="d">' +
          esc(c.title) +
          '</span></span><span class="gold" aria-label="' +
          esc(A.T('Share card')) +
          '">' +
          ic('share', 's') +
          '</span></button>'
      : '';
  };

  /* ---------- the reminder ----------
     Ten in the morning, or an hour after Fajr on an ʿĪd. From the twenty-first night of Ramaḍān the card comes with the
     night itself, after Maghrib. The phone holds five weeks of them, so a month goes on with the app closed. */
  A.cardRing = function (k, t, words) {
    var id = A.dayCard(k),
      next = A.hijri(A.shift(k, 1)),
      now = A.hijri(k),
      ten = id && A.civilMs(k, 10, 0),
      out = [];
    function add(kind, card, at) {
      var c = isFinite(at) && A.cardFor(card, k);
      if (c)
        out.push({
          id: kind + '-' + k,
          c: card,
          at: at,
          t: c.head,
          b: c.title,
          r: '#/share/' + card,
          x: words ? c.text() : undefined
        });
    }
    /* a great day greets first, and its card goes with the greeting */
    var g = A.greetDay(k);
    if (g && g !== 'jumuah') {
      add('sg', 'g-' + g, t.fajr + 3600000);
      out[0].t = A.greetTitle(g);
      out[0].b = L(A.greetWords(g).en, A.greetWords(g).ar);
      out[0].r = '#/greet/' + g;
    } else if (id && !(now.m === 9 && now.d > 20)) add('sc', id, ten < t.sunrise ? t.sunrise + 3600000 : ten);
    if (next.m === 9 && next.d > 20) add('sn', 'rm-' + (next.d - 1), t.maghrib + 45 * 60000);
    return out;
  };
  A.cardsOn = function () {
    var c = S.notif.cards;
    return !!(c && c.on);
  };
  A.cardRings = function (days) {
    var out = [];
    if (!S.loc || !A.cardsOn()) return out;
    for (var i = 0; i < days; i++) {
      var k = A.shift(A.today(), i),
        t = (A.dayCard(k) || A.hijri(A.shift(k, 1)).m === 9) && A.pday(k),
        r = t && A.cardRing(k, t, true);
      if (r) out = out.concat(r);
    }
    return out;
  };

  /* ---------- its picture ----------
     The phone draws nothing itself: the next few cards are drawn here in a quiet moment and handed over, one to send
     and one, wide, to show in the notice. */
  function wide(cv, c) {
    var W = 1080,
      H = 540,
      g = A.cardPage(W, H, 1);
    if (!g) return null;
    var ar = A.ar(),
      bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a0d1b');
    bg.addColorStop(1, '#1a1533');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    var h = 484,
      w = (h * cv.width) / cv.height,
      x = ar ? 36 : W - w - 36,
      y = (H - h) / 2;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 40;
    g.drawImage(cv, x, y, w, h);
    g.restore();
    var left = ar ? x + w + 44 : 56,
      room = W - w - 36 - 56 - 44,
      edge = ar ? left + room : left,
      face = ar ? 'Amiri, serif' : 'Quicksand, sans-serif',
      size = ar ? 78 : 68,
      lines;
    g.direction = ar ? 'rtl' : 'ltr';
    g.textAlign = ar ? 'right' : 'left';
    for (; size > 34; size -= 2) {
      g.font = '700 ' + size + 'px ' + face;
      lines = A.wrapText(g, c.title, room);
      if (lines.length <= 3) break;
    }
    var lh = size * (ar ? 1.5 : 1.2),
      top = H / 2 - (lines.length * lh) / 2 + 24;
    g.fillStyle = '#f1d59e';
    g.font = '700 ' + (ar ? 36 : 31) + 'px ' + face;
    g.fillText(c.head, edge, top - 18, room);
    g.fillStyle = '#faf5eb';
    g.font = '700 ' + size + 'px ' + face;
    lines.forEach(function (l, i) {
      g.fillText(l, edge, top + size * 0.95 + i * lh);
    });
    return g.canvas;
  }
  A.cardWide = wide;
  function data(cv) {
    var s = cv.toDataURL('image/jpeg', 0.88);
    cv.width = cv.height = 0;
    return s.slice(s.indexOf(',') + 1);
  }
  /* the letters and, where the card has one, its picture */
  function ready(c, then) {
    /* a face that no page has used yet is not fetched by writing with it on a canvas: each is asked for by name */
    var faces = [
      '700 50px Amiri',
      '400 50px Amiri',
      '400 50px "Amiri Quran"',
      '600 50px "Rubik Arabic"',
      '700 50px "Rubik Arabic"'
    ].map(function (f) {
      return [f, 'ا'];
    });
    ['500', '600', '700'].forEach(function (w) {
      faces.push([w + ' 50px Quicksand', 'aā']);
    });
    var go = function () {
      A.cardArt(c && c.hue).then(function () {
        if (c && c.ready) c.ready(then);
        else then();
      });
    };
    if (document.fonts && document.fonts.load)
      Promise.all(
        faces.map(function (f) {
          return document.fonts.load(f[0], f[1]).catch(function () {});
        })
      ).then(go);
    else go();
  }
  A.cardReady = ready;
  A.cardPictures = function () {
    if (!A.N.has || window.ADHKAR_DESKTOP || window.ADHKAR_IOS || !S.notif.enabled || !A.cardsOn()) return;
    var lang = A.ar() ? 'ar' : 'en',
      todo = A.cardRings(35)
        .slice(0, 3)
        .concat(S.notif.friday.on ? { c: 'g-jumuah', id: '' } : [])
        .filter(function (r) {
          return A.N.call('cardHas', r.c + '-' + lang) === false;
        });
    (function next() {
      var r = todo.shift();
      if (!r) return;
      (window.requestIdleCallback || setTimeout)(function () {
        var c = A.cardFor(r.c, r.id.slice(3) || A.today());
        ready(c, function () {
          var cv = c && c.draw('post', 1),
            w = cv && (c.wide ? c.wide() : wide(cv, c));
          if (w) A.N.call('cardSave', r.c + '-' + lang, data(cv), data(w));
          setTimeout(next, 1500);
        });
      });
    })();
  };
})();
