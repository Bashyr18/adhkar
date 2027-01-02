/* Fiqh answers (#/answers): does it break wuḍūʾ, ghusl or the fast, prayer, sisters' questions, other people's festivals,
   and the principles behind the rulings. Every answer comes from tools/src/answers with the page it was read on; nothing is
   worded here. The page is a question with one word to change, its answers gathered by what happened to you, a mark on each.
   One press opens an answer: the verdict, why, who holds what, the narration, the sources, the principle under it, and what
   is asked near it. What is not here is said to be not here. #/answers/<topic>/<answer> opens on one from any page. */
(function () {
  'use strict';
  var A = window.A,
    $ = A.$,
    esc = A.esc,
    ic = A.icon,
    K = A.quran,
    DB = window.ANSWERS,
    byId = {},
    ruleId = {};
  DB.items.forEach(function (x) {
    byId[x.id] = x;
  });
  DB.rules.forEach(function (x) {
    ruleId[x.id] = x;
  });
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function P(x) {
    return esc(A.ar() ? A.arDigits(x[1]) : x[0]);
  }
  /* its name, its icon, the question the page asks, what one might type, and its words for a plain no and a plain yes */
  var TOPICS = {
    wudu: {
      n: ['Wuḍūʾ', 'الوضوء'],
      ic: 'wudu',
      q: ['Does it break <em>wuḍūʾ</em>?', 'هل ينقض <em>الوضوء</em>؟'],
      eg: ['Camel milk, nosebleed…', 'لبن الإبل، الرعاف، النعاس…'],
      no: ['Breaks it', 'ينقض'],
      ok: ['Does not', 'لا ينقض']
    },
    ghusl: {
      n: ['Ghusl', 'الغسل'],
      ic: 'shower',
      q: ['Does it need <em>ghusl</em>?', 'هل يوجب <em>الغسل</em>؟'],
      eg: ['A dream, braids, a missed spot…', 'الاحتلام، الضفائر، موضع لم يُغسل…'],
      no: ['Needs ghusl', 'يوجب الغسل'],
      ok: ['Does not', 'لا يوجبه']
    },
    fast: {
      n: ['Fasting', 'الصيام'],
      ic: 'fast',
      q: ['Does it break the <em>fast</em>?', 'هل يُفطر <em>الصائم</em>؟'],
      eg: ['Inhaler, toothpaste, eye drops…', 'البخاخ، المعجون، قطرة العين…'],
      no: ['Breaks it', 'يُفطر'],
      ok: ['Does not', 'لا يُفطر']
    },
    prayer: {
      n: ['Prayer', 'الصلاة'],
      ic: 'mat',
      q: ['Questions in <em>prayer</em>', 'أسئلة في <em>الصلاة</em>'],
      eg: ['Nosebleed, a doubt, laughing…', 'الرعاف، الشك، الضحك…'],
      no: ['Avoid', 'يُجتنب'],
      ok: ['Fine', 'لا بأس']
    },
    sisters: {
      n: ['Sisters', 'النساء'],
      ic: 'heart',
      q: ['Sisters <em>ask</em>', 'أسئلة <em>النساء</em>'],
      eg: ['Nursing, brown discharge, braids…', 'الرضاعة، الكدرة، الضفائر…'],
      no: ['Avoid', 'يُجتنب'],
      ok: ['Fine', 'لا بأس']
    },
    festivals: {
      n: ['Festivals', 'الأعياد'],
      ic: 'cal',
      q: ['On other people’s <em>festivals</em>', 'في <em>أعياد</em> غير المسلمين'],
      eg: ['A gift, a greeting, a dinner…', 'هدية، تهنئة، طعام…'],
      no: ['Leave it', 'يُترك'],
      ok: ['Fine', 'لا بأس']
    },
    principles: {
      n: ['Principles', 'القواعد'],
      ic: 'book',
      q: ['Why scholars <em>say so</em>', 'قواعد <em>الفقه</em>'],
      eg: ['Doubt, hardship, custom…', 'الشك، المشقة، العادة…']
    }
  };
  var ORDER = Object.keys(TOPICS);
  /* what happened: the questions of a topic are gathered under these, in this order */
  var GROUPS = {
    body: ['What leaves the body', 'ما يخرج من البدن', 'drop'],
    sleep: ['Sleep and awareness', 'النوم والإغماء', 'bed'],
    food: ['Food and drink', 'الطعام والشراب', 'dates'],
    mouth: ['Mouth, nose and eyes', 'الفم والأنف والعين', 'face'],
    touch: ['Touch', 'اللمس', 'tap'],
    intimacy: ['Husband and wife', 'بين الزوجين', 'heart'],
    health: ['Health and treatment', 'الصحة والعلاج', 'shield'],
    care: ['Nails, hair and clothes', 'الأظفار والشعر واللباس', 'garment'],
    water: ['Washing', 'الغسل والماء', 'shower'],
    doubt: ['Doubt', 'الشك', 'compass'],
    time: ['Time and forgetting', 'الوقت والنسيان', 'clock'],
    worship: ['In worship', 'في العبادة', 'mat'],
    fasts: ['Fasting', 'الصيام', 'fast'],
    cycle: ['Ḥayḍ and nifās', 'الحيض والنفاس', 'moon'],
    travel: ['Work and travel', 'العمل والسفر', 'globe'],
    manners: ['Words and conduct', 'القول والسلوك', 'finger'],
    greeting: ['Greetings', 'التهنئة', 'hands'],
    joining: ['Joining in', 'المشاركة', 'people'],
    gifts: ['Gifts and money', 'الهدايا والمال', 'give'],
    kindness: ['Kindness', 'البر والإحسان', 'heart'],
    home: ['Home and family', 'البيت والأهل', 'home'],
    other: ['More', 'غير ذلك', 'book']
  };
  var GORDER = Object.keys(GROUPS);
  /* on the festivals of others the page opens on what stays open to a Muslim */
  var FEST = ['kindness', 'gifts', 'food', 'greeting', 'joining', 'home', 'travel'];
  /* the answer in a word: its mark, its tone, its words */
  var SAY = {
    breaks: [
      'close',
      'no',
      'Breaks it',
      'ينقض',
      { fast: ['Breaks the fast', 'يُفطر'], prayer: ['Breaks the prayer', 'يبطل الصلاة'] }
    ],
    needed: ['close', 'no', 'Needs ghusl', 'يوجب الغسل'],
    does_not: [
      'check',
      'ok',
      'Does not break it',
      'لا ينقض',
      { fast: ['Does not break the fast', 'لا يُفطر'], prayer: ['Does not break the prayer', 'لا يبطل الصلاة'] }
    ],
    not_needed: ['check', 'ok', 'Does not need ghusl', 'لا يوجب الغسل'],
    allowed: ['check', 'ok', 'Allowed', 'جائز'],
    recommended: ['check', 'ok', 'Recommended', 'مستحب'],
    disliked: ['minus', 'mid', 'Disliked', 'مكروه'],
    not_allowed: ['close', 'no', 'Not allowed', 'لا يجوز'],
    differ: ['fork', 'dif', 'Scholars differ', 'اختلف العلماء'],
    depends: ['swap', 'mid', 'It depends', 'فيه تفصيل']
  };
  var MARK = { no: 'close', ok: 'check' };
  function word(x) {
    var s = SAY[x.a],
      own = (s[4] && s[4][x.t[0]]) || [s[2], s[3]];
    return L(own[0], own[1]);
  }
  function mark(x) {
    var s = SAY[x.a];
    return '<span class="fa-k ' + s[1] + '" role="img" aria-label="' + esc(word(x)) + '">' + ic(s[0], 'xs') + '</span>';
  }

  /* ---------- what an answer rests on ---------- */
  function href(u, ar) {
    return typeof u === 'number' ? 'https://islamqa.info/' + (ar ? 'ar' : 'en') + '/answers/' + u : encodeURI(u);
  }
  function source(s) {
    var ar = A.ar(),
      /* [who, book, Arabic page, English page (1: under the same number)] */
      en = s[3] === 1 ? s[2] : s[3],
      own = ar ? s[2] || s[3] : en || s[2],
      isAr = ar ? !!s[2] : !en;
    return (
      '<a class="fa-s" data-a="ext" href="' +
      esc(href(own, isAr)) +
      '"><span><b>' +
      P(s[0]) +
      '</b>' +
      (s[1] ? ' <span>' + P(s[1]) + '</span>' : '') +
      '</span>' +
      (!ar && isAr ? '<i>Arabic</i>' : '') +
      ic('right', 'xs') +
      '</a>'
    );
  }
  function verse(v) {
    var p = v.split(':'),
      a = parseInt(p[1], 10);
    return (
      '<a class="fa-s" href="#/q/' +
      K.pageOf(+p[0], a) +
      '/lookup/' +
      p[0] +
      '/' +
      a +
      '" data-a="fa-verse"><span><b>' +
      esc(K.name(+p[0])) +
      '</b> <span class="num">' +
      esc(p.map(A.fmtN).join(':')) +
      '</span></span>' +
      ic('right', 'xs') +
      '</a>'
    );
  }
  function part(title, html) {
    return html ? '<section class="fa-x"><h4>' + esc(title) + '</h4>' + html + '</section>' : '';
  }
  function sources(x) {
    return part(
      L('Sources', 'المصادر'),
      '<div class="fa-src">' + (x.v || []).map(verse).join('') + x.s.map(source).join('') + '</div>'
    );
  }
  function narration(k, open) {
    var H = window.HADITH && window.HADITH[k];
    if (!H) return '';
    var g = A.grade ? A.grade(k) : '';
    return (
      '<details class="hd-fold fa-h"' +
      (open ? ' open' : '') +
      '><summary>' +
      esc(A.T(A.refLabel(k.replace(/#.*/, '')))) +
      (g ? ' · ' + esc(A.T(g)) : '') +
      '</summary>' +
      A.said(k, '') +
      '<div class="refs"><a href="https://sunnah.com/' +
      k.replace(/#.*/, '') +
      '" data-a="ext">' +
      ic('link', 'xs') +
      'sunnah.com</a>' +
      A.shareMark('h-' + k) +
      '</div></details>'
    );
  }
  function narrations(x, open) {
    var h = (x.h || [])
      .map(function (k) {
        return narration(k, open);
      })
      .join('');
    return part(L('The hadith', 'الحديث'), h);
  }
  function views(x) {
    if (!x.d) return '';
    return part(
      L('Who says what', 'أقوال العلماء'),
      '<ul class="fa-d">' +
        x.d
          .map(function (d, i) {
            var t = d[2];
            return (
              '<li class="' +
              t +
              '"><i aria-hidden="true">' +
              /* neither yes nor no: simply the first, the second, the third */
              (t === 'mid' ? A.fmtN(i + 1) : ic(MARK[t], 'xs')) +
              '</i><div><b>' +
              P(d[0]) +
              '</b><span>' +
              P(d[1]) +
              '</span></div></li>'
            );
          })
          .join('') +
        '</ul>' +
        (x.r ? '<p class="fa-r"><b>' + esc(L('Why they differ.', 'سبب الخلاف:')) + '</b> ' + P(x.r) + '</p>' : '')
    );
  }
  function rules(x) {
    return part(
      L('The principle behind it', 'القاعدة'),
      (x.p || [])
        .map(function (p) {
          var r = ruleId[p];
          return r
            ? '<button type="button" class="fa-rl press" data-a="fa-open" data-id="' +
                p +
                '"><span class="grow"><b>' +
                P(r.n) +
                '</b>' +
                (A.ar() ? '' : '<span class="ar" lang="ar">' + esc(r.n[1]) + '</span>') +
                '</span>' +
                ic('right', 'xs') +
                '</button>'
            : '';
        })
        .join('')
    );
  }

  /* ---------- a question in a list ---------- */
  function row(x) {
    return x.n
      ? ruleRow(x)
      : '<button type="button" class="fa-i" data-a="fa-open" data-id="' +
          x.id +
          '">' +
          mark(x) +
          '<span class="grow">' +
          P(x.q) +
          '</span>' +
          ic('right', 'xs') +
          '</button>';
  }
  function ruleRow(x) {
    return (
      '<button type="button" class="fa-i fa-ru" data-a="fa-open" data-id="' +
      x.id +
      '"><span class="grow">' +
      (A.ar() ? '' : '<span class="ar" lang="ar">' + esc(x.n[1]) + '</span>') +
      '<b>' +
      P(x.n) +
      '</b></span>' +
      ic('right', 'xs') +
      '</button>'
    );
  }
  function list(rows) {
    return '<div class="card pad0 fa-l">' + rows.map(row).join('') + '</div>';
  }

  /* ---------- an answer, opened ---------- */
  function near(x) {
    var pool = DB.items.filter(function (y) {
      return y !== x && y.t[0] === x.t[0];
    });
    return pool
      .map(function (y) {
        return {
          y: y,
          n:
            (y.g === x.g ? 2 : 0) +
            (x.p || []).filter(function (p) {
              return (y.p || []).indexOf(p) >= 0;
            }).length *
              1.5
        };
      })
      .filter(function (r) {
        return r.n > 0;
      })
      .sort(function (a, b) {
        return b.n - a.n;
      })
      .slice(0, 3)
      .map(function (r) {
        return r.y;
      });
  }
  function verdict(x) {
    var s = SAY[x.a];
    return (
      '<div class="fa-top ' +
      s[1] +
      '"><span class="fa-seal" aria-hidden="true">' +
      ic(s[0]) +
      '</span><b>' +
      esc(word(x)) +
      '</b><p>' +
      P(x.w) +
      '</p>' +
      (x.m ? '<p class="fa-m">' + P(x.m) + '</p>' : '') +
      '</div>'
    );
  }
  function answerHtml(x) {
    var n = near(x);
    return (
      verdict(x) +
      views(x) +
      narrations(x) +
      sources(x) +
      rules(x) +
      (n.length ? part(L('Asked near this', 'أسئلة قريبة'), list(n)) : '') +
      '<button type="button" class="btn sec wide" data-a="fa-share" data-id="' +
      x.id +
      '">' +
      ic('share', 's') +
      esc(L('Share this answer', 'شارك الجواب')) +
      '</button>'
    );
  }
  function ruleHtml(x) {
    var on = DB.items.filter(function (i) {
      return i.p && i.p.indexOf(x.id) >= 0;
    });
    return (
      (A.ar() ? '' : '<p class="fa-mx ar" lang="ar">' + esc(x.n[1]) + '</p>') +
      '<p class="fa-w">' +
      P(x.w) +
      '</p>' +
      (x.e ? part(L('For example', 'مثال'), '<p class="fa-m">' + P(x.e) + '</p>') : '') +
      narrations(x) +
      sources(x) +
      (on.length ? part(L('Answers that rest on it', 'أجوبة مبنية عليها'), list(on.slice(0, 8))) : '') +
      '<button type="button" class="btn sec wide" data-a="fa-share" data-id="' +
      x.id +
      '">' +
      ic('share', 's') +
      esc(L('Share this principle', 'شارك القاعدة')) +
      '</button>'
    );
  }
  /* one sheet: another question opened from inside it takes its place, and the arrow goes back to the one before */
  var sheet = null,
    trail = [];
  function fill(id, dir) {
    if (!sheet || sheet.closed) return;
    var x = byId[id] || ruleId[id];
    if (!x) return;
    var b = sheet.el.querySelector('.sh-b'),
      anim = dir && A.motionOn && A.motionOn() ? (dir > 0 ? ' fa-fwd' : ' fa-bwd') : '';
    sheet.el.querySelector('.sh-h h3').textContent = A.ar() ? A.arDigits((x.q || x.n)[1]) : (x.q || x.n)[0];
    b.innerHTML = '<div class="fa-a no-tr' + anim + '">' + (x.n ? ruleHtml(x) : answerHtml(x)) + '</div>';
    if (anim) {
      var pane = b.firstElementChild,
        clearAnim = function () {
          if (pane) pane.classList.remove('fa-fwd', 'fa-bwd');
        };
      if (pane) {
        pane.addEventListener('animationend', clearAnim, { once: true });
        setTimeout(clearAnim, 340);
      }
    }
    if (A.ar()) A.localize(b);
    b.scrollTop = 0;
    var bk = sheet.el.querySelector('[data-a="fa-back"]');
    if (bk) bk.hidden = trail.length < 2;
    var mk = sheet.el.querySelector('.sh-h .sh-mk');
    if (mk) mk.dataset.id = id;
    /* what was pressed has gone with the page before: the keyboard stays in the sheet, and Escape with it */
    if (dir && !sheet.el.contains(document.activeElement)) sheet.el.focus({ preventScroll: true });
  }
  function stepBack() {
    if (!sheet || sheet.closed || trail.length < 2) return false;
    trail.pop();
    fill(trail[trail.length - 1], -1);
    return true;
  }
  A.answerSheet = function (id) {
    if (!byId[id] && !ruleId[id]) return;
    if (sheet && !sheet.closed) {
      trail.push(id);
      return fill(id, 1);
    }
    trail = [id];
    var curSheet = null;
    curSheet = sheet = A.sheet(' ', '', {
      cls: 'ample fa-sheet no-tr',
      head:
        '<button type="button" class="ib ghost fa-bk" data-a="fa-back" hidden aria-label="' +
        esc(L('Back', 'رجوع')) +
        '">' +
        ic('left', 's') +
        '</button>' +
        A.shareMark(id, '', '', 'fa-share'),
      onBack: function () {
        return stepBack() ? false : true;
      },
      onCleanup: function () {
        if (sheet === curSheet) {
          sheet = null;
          trail = [];
        }
      }
    });
    fill(id);
  };
  A.acts['fa-open'] = function (el) {
    A.N.haptic('tick');
    A.answerSheet(el.dataset.id);
  };
  A.acts['fa-back'] = function () {
    if (stepBack()) A.N.haptic('tick');
  };
  A.acts['fa-verse'] = function (el) {
    A.closeSheets();
    A.go(el.getAttribute('href'));
  };
  /* a source is named once, however many of its answers are used */
  function named(list) {
    function t(p) {
      return A.ar() ? A.arDigits(p[1]) : p[0];
    }
    var by = [],
      at = {};
    list.forEach(function (s) {
      var n = t(s[0]);
      if (!at[n]) by.push((at[n] = { n: n, w: [] }));
      if (s[1]) at[n].w.push(t(s[1]));
    });
    return by.map(function (o) {
      o.w.sort(function (a, b) {
        return a.length - b.length;
      });
      return o.n + (o.w.length ? ' ' + o.w.join(A.ar() ? '، ' : ', ') : '');
    });
  }
  A.acts['fa-share'] = function (el) {
    var x = byId[el.dataset.id],
      rule = !x ? ruleId[el.dataset.id] : null;
    if (!x && !rule) return;
    function t(p) {
      return A.ar() ? A.arDigits(p[1]) : p[0];
    }
    var src = x || rule,
      cardOpts = x ? { verdict: SAY[x.a][1] } : { arabicTitle: rule.n[1] };
    function build() {
      var title = t(x ? x.q : rule.n),
        parts = [];
      if (x) {
        parts.push({ title: word(x), body: t(x.w) });
        if (x.d)
          parts.push({
            title: L('Who says what', 'أقوال العلماء'),
            views: x.d.map(function (d) {
              return [t(d[0]), t(d[1])];
            })
          });
        if (x.m) parts.push({ title: L('In practice', 'في العمل'), body: t(x.m) });
      } else {
        parts.push({ title: L('The principle', 'القاعدة'), body: t(rule.w) });
        if (rule.e) parts.push({ title: L('For example', 'مثال'), body: t(rule.e) });
      }
      var refs = (src.h || [])
        .map(function (k) {
          return A.T(A.refLabel(k.replace(/#.*/, '')));
        })
        .concat(
          (src.v || []).map(function (v) {
            var p = v.split(':');
            return K.name(+p[0]) + ' ' + p.map(A.fmtN).join(':');
          }),
          named(src.s)
        );
      return { title: title, parts: parts, refs: refs };
    }
    A.openCardSheet({
      title: function () {
        return t(x ? x.q : rule.n);
      },
      arabic: rule ? rule.n[1] : '',
      draw: function (fmt, k, opts) {
        var b = build();
        return A.guidanceCard(b.title, b.parts, b.refs.slice(0, 4), fmt, k, Object.assign({}, cardOpts, opts));
      },
      text: function () {
        var b = build(),
          links = src.s.map(function (s) {
            var en = s[3] === 1 ? s[2] : s[3],
              ar = A.ar();
            return t(s[0]) + '\n' + href(ar ? s[2] || s[3] : en || s[2], ar ? !!s[2] : !en);
          });
        return A.withAppLink(
          [b.title]
            .concat(
              rule && !A.ar() ? [rule.n[1]] : [],
              b.parts.map(function (p) {
                return (
                  p.title +
                  '\n' +
                  (p.views
                    ? p.views
                        .map(function (v) {
                          return '• ' + v[0] + ' (' + v[1] + ')';
                        })
                        .join('\n')
                    : p.body)
                );
              }),
              [links.join('\n')]
            )
            .join('\n\n')
        );
      }
    });
  };

  /* ---------- the search: any words, in either language, one letter astray, in any order ---------- */
  var SMALL =
    /^(a|an|the|is|it|i|my|me|do|does|did|if|of|to|in|on|or|and|for|with|be|can|could|will|what|when|how|are|am|was|you|your|we|break|breaks|broken|invalidate|invalidates|nullify|spoil|spoils|ruin|allah|muslim|muslims|allowed|halal|haram|هل|ما|من|في|على|عن|او|أو|ان|إن|اذا|إذا|حكم|يجوز|ينقض|يبطل|يفسد|يفطر|الله)$/;
  var ABOUT = {
    wudu: /^(wudu|wudhu|wudoo|wuzu|ablution|وضوء|الوضوء|وضوءي)$/,
    ghusl: /^(ghusl|gusl|bath|غسل|الغسل)$/,
    fast: /^(fast|fasting|fasts|roza|sawm|siyam|صوم|الصوم|صيام|الصيام|صائم|الصائم)$/,
    prayer: /^(prayer|pray|praying|salah|salat|namaz|صلاة|الصلاة)$/
  };
  function plain(s) {
    s = String(s || '')
      .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي');
    return A.fold(s)
      .replace(/[^a-z0-9\u0621-\u064a]+/g, ' ')
      .trim();
  }
  function stem(w) {
    if (/[\u0621-\u064a]/.test(w)) return w.length > 4 ? w.replace(/^(وال|بال|كال|فال|ال|لل)/, '') : w;
    return w.length > 4 ? w.replace(/(ing|ies|ed|es|s)$/, '') : w;
  }
  var bags = null;
  function bag(x) {
    function words(s) {
      return plain(s).split(' ').map(stem);
    }
    return {
      x: x,
      q: words((x.q || x.n).join(' ')),
      k: words(x.k || ''),
      w: words(x.w.join(' ') + ' ' + (x.m || []).join(' '))
    };
  }
  function astray(a, b) {
    /* one letter more, less, other, or two that changed places */
    var i = 0,
      la = a.length,
      lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    while (i < la && a[i] === b[i]) i++;
    var x = a.slice(i),
      y = b.slice(i);
    return (
      x.slice(1) === y ||
      x === y.slice(1) ||
      x.slice(1) === y.slice(1) ||
      (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
    );
  }
  function hit(list, w) {
    var best = 0;
    for (var i = 0; i < list.length && best < 3; i++) {
      var v = list[i];
      if (v === w) best = 3;
      else if (w.length > 1 && v.indexOf(w) === 0) best = Math.max(best, 2.4);
      else if (w.length > 4 && v.length > 4 && astray(w, v)) best = Math.max(best, 1.6);
    }
    return best;
  }
  function find(raw, here) {
    var all = plain(raw).split(' ').filter(Boolean),
      about = '',
      words = all.filter(function (w) {
        for (var t in ABOUT)
          if (ABOUT[t].test(w)) {
            about = about || t;
            return false;
          }
        return !SMALL.test(w);
      });
    /* nothing but the topic was asked for */
    if (!words.length) return { about: about, rows: [], bare: true };
    if (!bags) bags = DB.items.concat(DB.rules).map(bag);
    words = words.map(stem);
    var rows = bags
      .map(function (b) {
        var n = 0,
          got = 0;
        words.forEach(function (w) {
          var s = Math.max(hit(b.q, w) * 3, hit(b.k, w) * 2.6, hit(b.w, w));
          if (s) got++;
          n += s;
        });
        if (got < words.length && !(words.length > 2 && got >= words.length - 1)) return null;
        n = (n / words.length) * (got / words.length);
        if (about && b.x.t && b.x.t.indexOf(about) >= 0) n += 2.5;
        else if (here && b.x.t && b.x.t.indexOf(here) >= 0) n += 0.8;
        return { x: b.x, n: n, got: got };
      })
      .filter(Boolean)
      .sort(function (a, b) {
        return b.n - a.n;
      });
    return {
      about: about,
      rows: rows.map(function (r) {
        return r.x;
      })
    };
  }

  /* ---------- the page ---------- */
  var asked = '',
    tone = '';
  function inTopic(t) {
    return DB.items.filter(function (x) {
      return x.t.indexOf(t) >= 0;
    });
  }
  function toneOf(x) {
    return SAY[x.a][1];
  }
  /* how many of each, and a press shows those alone */
  function tally(t, all) {
    var T = TOPICS[t],
      name = {
        no: T.no,
        ok: T.ok,
        mid: ['It depends', 'فيه تفصيل'],
        dif: ['Differ', 'فيه خلاف']
      };
    return (
      '<div class="fa-n" role="group" aria-label="' +
      esc(L('Show only', 'اعرض فقط')) +
      '">' +
      ['no', 'ok', 'mid', 'dif']
        .map(function (k) {
          var n = all.filter(function (x) {
            return toneOf(x) === k;
          }).length;
          return n
            ? '<button type="button" class="' +
                k +
                '" data-a="fa-tone" data-k="' +
                k +
                '" aria-pressed="' +
                (tone === k) +
                '"><b class="num">' +
                A.fmtN(n) +
                '</b><span>' +
                esc(L(name[k][0], name[k][1])) +
                '</span></button>'
            : '';
        })
        .join('') +
      '</div>'
    );
  }
  function topicHtml(t) {
    if (t === 'principles') return '<div class="fa-cols one">' + list(DB.rules) + '</div>';
    var all = inTopic(t),
      rank = t === 'festivals' ? { ok: 0, mid: 1, dif: 2, no: 3 } : { no: 0, ok: 1, mid: 2, dif: 3 },
      show = all.filter(function (x) {
        return !tone || toneOf(x) === tone;
      });
    if (!show.length) {
      tone = '';
      show = all;
    }
    /* what these days of hers ask first */
    var now = t === 'sisters' && !tone ? A.sisterAsks() : [];
    return (
      (all.length > 9 ? tally(t, all) : '') +
      (now.length
        ? '<section class="fa-g fa-now h-rose"><h2>' +
          ic('moonstar', 's') +
          esc(L('For these days', 'لهذه الأيام')) +
          '</h2>' +
          list(
            now.map(function (x) {
              return byId[x.id];
            })
          ) +
          '</section>'
        : '') +
      '<div class="fa-cols">' +
      (t === 'festivals' ? FEST : GORDER)
        .map(function (g) {
          var rows = show
            .filter(function (x) {
              return (GROUPS[x.g] ? x.g : 'other') === g;
            })
            .sort(function (a, b) {
              return rank[toneOf(a)] - rank[toneOf(b)];
            });
          return rows.length
            ? '<section class="fa-g"><h2>' +
                ic(GROUPS[g][2], 's') +
                esc(L(GROUPS[g][0], GROUPS[g][1])) +
                '</h2>' +
                list(rows) +
                '</section>'
            : '';
        })
        .join('') +
      '</div>'
    );
  }
  /* the best of what was found is answered at once; the rest wait under it */
  function results(raw, t) {
    var f = find(raw, t);
    if (f.bare) return topicHtml(f.about || t);
    if (!f.rows.length)
      return (
        '<div class="empty fa-none"><h3>' +
        esc(L('This one is not here', 'ليس هذا هنا')) +
        '</h3><a class="btn sec sm" data-a="ext" href="https://islamqa.info/' +
        L('en', 'ar') +
        '/search?q=' +
        encodeURIComponent(raw.trim()) +
        '">' +
        ic('search', 'xs') +
        esc(L('Look for it on IslamQA', 'ابحث في الإسلام سؤال وجواب')) +
        '</a></div>'
      );
    var top = f.rows[0],
      rest = f.rows.slice(1, 24);
    return (
      '<button type="button" class="card fa-hero press' +
      (top.n ? '' : ' ' + toneOf(top)) +
      '" data-a="fa-open" data-id="' +
      top.id +
      '"><span class="fa-hq">' +
      P(top.q || top.n) +
      '</span>' +
      (top.n ? '' : '<span class="fa-hv">' + ic(SAY[top.a][0], 's') + esc(word(top)) + '</span>') +
      '<span class="fa-hw">' +
      P(top.w) +
      '</span><span class="fa-hm">' +
      esc(
        top.s
          .map(function (s) {
            return L(s[0][0], s[0][1]);
          })
          .filter(function (n, i, all) {
            return all.indexOf(n) === i;
          })
          .slice(0, 3)
          .join(A.ar() ? '، ' : ', ')
      ) +
      ic('right', 'xs') +
      '</span></button>' +
      (rest.length ? list(rest) : '')
    );
  }
  function show() {
    var out = $('#faOut'),
      root = out && out.closest('.fa');
    if (!out) return;
    var on = !!asked.trim();
    root.classList.toggle('sr-has', on);
    out.innerHTML = on ? results(asked, root.dataset.t) : topicHtml(root.dataset.t);
    if (A.ar()) A.localize(out);
  }
  A.V.answers = function (a) {
    var t = a && Object.prototype.hasOwnProperty.call(TOPICS, a[0]) ? a[0] : 'wudu',
      id = a && a[1],
      T = TOPICS[t];
    if (id) asked = '';
    var h =
      A.back('Back', '#/learn') +
      '<header class="top"><div class="tt"><h1 class="no-tr">' +
      L(T.q[0], T.q[1]) +
      '</h1></div></header><div class="fa no-tr' +
      (asked.trim() ? ' sr-has' : '') +
      '" data-t="' +
      t +
      '"><nav class="fa-t" aria-label="' +
      esc(L('Topics', 'الأقسام')) +
      '">' +
      ORDER.map(function (k) {
        return (
          '<a class="fa-c" href="#/answers/' +
          k +
          '" data-a="fa-topic"' +
          (k === t ? ' aria-current="page"' : '') +
          '>' +
          ic(TOPICS[k].ic, 's') +
          '<span>' +
          esc(L(TOPICS[k].n[0], TOPICS[k].n[1])) +
          '</span></a>'
        );
      }).join('') +
      '</nav><label class="search sr-field">' +
      ic('search', 's') +
      '<input type="search" id="faQ" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' +
      esc(asked) +
      '" placeholder="' +
      esc(L(T.eg[0], T.eg[1])) +
      '" aria-label="' +
      esc(L('Search the answers', 'ابحث في الأجوبة')) +
      '"><button type="button" class="ib ghost sr-clear" data-a="fa-clear" aria-label="' +
      esc(L('Clear', 'مسح')) +
      '">' +
      ic('close', 'xs') +
      '</button></label><div id="faOut" aria-live="polite">' +
      (asked.trim() ? results(asked, t) : topicHtml(t)) +
      '</div></div>';
    return {
      html: h,
      title: L('Fiqh answers', 'أجوبة فقهية'),
      tab: 4,
      mount: function (el) {
        var on = el.querySelector('.fa-c[aria-current]'),
          bar = on && on.parentNode;
        if (on) {
          var r = on.getBoundingClientRect(),
            b = bar.getBoundingClientRect();
          bar.scrollLeft += r.left + r.width / 2 - b.left - b.width / 2;
        }
        var f = $('#faQ', el),
          wait = 0;
        f.addEventListener('input', function () {
          clearTimeout(wait);
          wait = setTimeout(function () {
            asked = f.value;
            show();
          }, 60);
        });
        /* opened on one answer: said once, so a redraw or Back does not open it again */
        if (id && (byId[id] || ruleId[id])) {
          A.moved('#/answers/' + t);
          setTimeout(function () {
            A.answerSheet(id);
          }, 60);
        }
      }
    };
  };
  /* another topic: what was asked is put away, and the pages do not pile up behind Back */
  A.acts['fa-topic'] = function (el) {
    asked = '';
    tone = '';
    A.go(el.getAttribute('href'), true);
  };
  A.acts['fa-tone'] = function (el) {
    A.N.haptic('tick');
    tone = tone === el.dataset.k ? '' : el.dataset.k;
    show();
  };
  A.acts['fa-clear'] = function () {
    var f = $('#faQ');
    f.value = asked = '';
    show();
    f.focus();
  };

  /* ---------- for the other pages ---------- */
  /* a ruling of Sisters' fiqh, opened: its narration first, then what the scholars say of it */
  A.rulingSheet = function (title, line, keys, id) {
    var x = byId[id];
    trail = [];
    sheet = null;
    A.sheet(
      title,
      '<div class="fa-a no-tr"><p class="fa-w">' +
        esc(line) +
        '</p>' +
        (x && x.m ? '<p class="fa-m">' + P(x.m) + '</p>' : '') +
        part(
          L('The hadith', 'الحديث'),
          keys
            .map(function (k, i) {
              return narration(k, !i);
            })
            .join('')
        ) +
        (x ? views(x) + sources(x) + rules(x) : '') +
        '</div>',
      { cls: 'ample fa-sheet no-tr' }
    );
  };
  A.answerWho = function (id) {
    var x = byId[id],
      names = [];
    if (x)
      x.s.forEach(function (s) {
        var n = L(s[0][0], s[0][1]);
        if (names.indexOf(n) < 0) names.push(n);
      });
    /* a scholar before the site that quotes them */
    return names.sort(function (a, b) {
      return /^(IslamQA|الإسلام)/.test(a) - /^(IslamQA|الإسلام)/.test(b);
    });
  };
  A.answerFind = function (raw) {
    var f = find(raw);
    return f.bare ? [] : f.rows;
  };
  A.answerRow = function (x) {
    return (
      '<a class="sr-row fa-row no-tr" href="#/answers/' +
      (x.n ? 'principles' : x.t[0]) +
      '/' +
      x.id +
      '">' +
      (x.a ? mark(x) : '<span class="fa-k dif">' + ic('book', 'xs') + '</span>') +
      '<span class="grow"><span class="t">' +
      P(x.q || x.n) +
      '</span><span class="s">' +
      P(x.w) +
      '</span></span></a>'
    );
  };
})();
