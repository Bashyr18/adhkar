/* The waṣiyyah, one part at a time, and the shares of an estate. js/will.js keeps the record; js/mirath.js reckons the shares
   (held to account by tools/mirath-test.js and, in another way, tools/mirath_second.py). Two records use these pages: the
   person's own, and the estate of someone who has died (#/wasiyyah/other), which are never mixed. */
(function () {
  'use strict';
  var A = window.A,
    M = window.Mirath,
    W = A.will,
    Z = W.farz,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    L = function (en, ar) {
      return A.ar() ? ar : en;
    },
    r = null,
    other = false,
    all = false,
    sel = '';

  /* ---------- who is who ---------- */
  var WHO = {
    husband: ['Husband', 'Husband', 'الزوج', 'الزوج'],
    wife: ['Wife', 'Wives', 'الزوجة', 'الزوجات'],
    son: ['Son', 'Sons', 'الابن', 'الأبناء'],
    daughter: ['Daughter', 'Daughters', 'البنت', 'البنات'],
    sonSon: ['Son’s son', 'Son’s sons', 'ابن الابن', 'أبناء الابن'],
    sonDaughter: ['Son’s daughter', 'Son’s daughters', 'بنت الابن', 'بنات الابن'],
    father: ['Father', 'Father', 'الأب', 'الأب'],
    mother: ['Mother', 'Mother', 'الأم', 'الأم'],
    grandfather: ['Father’s father', 'Father’s father', 'أبو الأب', 'أبو الأب'],
    gmFather: ['Father’s mother', 'Father’s mother', 'أم الأب', 'أم الأب'],
    gmMother: ['Mother’s mother', 'Mother’s mother', 'أم الأم', 'أم الأم'],
    fullBrother: ['Brother', 'Brothers', 'الأخ الشقيق', 'الإخوة الأشقاء'],
    fullSister: ['Sister', 'Sisters', 'الأخت الشقيقة', 'الأخوات الشقيقات'],
    patBrother: ['Brother, same father', 'Brothers, same father', 'الأخ لأب', 'الإخوة لأب'],
    patSister: ['Sister, same father', 'Sisters, same father', 'الأخت لأب', 'الأخوات لأب'],
    matBrother: ['Brother, same mother', 'Brothers, same mother', 'الأخ لأم', 'الإخوة لأم'],
    matSister: ['Sister, same mother', 'Sisters, same mother', 'الأخت لأم', 'الأخوات لأم'],
    fullNephew: ['Brother’s son', 'Brother’s sons', 'ابن الأخ الشقيق', 'أبناء الأخ الشقيق'],
    patNephew: ['Son of a brother, same father', 'Sons of a brother, same father', 'ابن الأخ لأب', 'أبناء الأخ لأب'],
    fullUncle: ['Father’s brother', 'Father’s brothers', 'العم الشقيق', 'الأعمام الأشقاء'],
    patUncle: ['Father’s brother, same father', 'Father’s brothers, same father', 'العم لأب', 'الأعمام لأب'],
    fullCousin: ['Son of father’s brother', 'Sons of father’s brother', 'ابن العم الشقيق', 'أبناء العم الشقيق'],
    patCousin: [
      'Son of father’s brother, same father',
      'Sons of father’s brother, same father',
      'ابن العم لأب',
      'أبناء العم لأب'
    ],
    treasury: ['Other relatives', 'Other relatives', 'ذوو الأرحام', 'ذوو الأرحام']
  };
  function who(k, n) {
    return WHO[k][(A.ar() ? 2 : 0) + (n > 1 ? 1 : 0)];
  }
  /* what no heir takes: for the relatives further off, or, by the view that returns nothing to the sharers, the treasury */
  function over(res) {
    return res.groups.some(function (g) {
      return g.key !== 'husband' && g.key !== 'wife';
    })
      ? L('Public treasury', 'بيت المال')
      : who('treasury');
  }
  function further() {
    return L(
      'What is left goes to the daughters’ children, sisters’ children, or maternal uncles and aunts. If there are none, to the public treasury.',
      'ما بقي لأولاد البنات وأولاد الأخوات والأخوال والخالات، فإن لم يوجد أحد منهم فلبيت المال.'
    );
  }
  /* a quiet tone for each heir, theirs wherever they are shown (will.css), and never that of another who can inherit with them */
  var TONE = {
    husband: 1,
    wife: 1,
    son: 2,
    daughter: 3,
    father: 4,
    grandfather: 4,
    mother: 5,
    gmMother: 5,
    gmFather: 8,
    sonSon: 6,
    sonDaughter: 7,
    fullBrother: 6,
    fullSister: 7,
    patBrother: 9,
    patSister: 10,
    matBrother: 2,
    matSister: 3
  };
  function tone(k) {
    return ' wh-' + (TONE[k] || 6);
  }
  var PART = {
    me: ['user', 'You and your waṣī', 'أنت والوصي'],
    who: ['user', 'Who has died', 'المتوفى'],
    family: ['people', 'Family', 'الأسرة'],
    money: ['chart', 'What you own and owe', 'ما لك وما عليك'],
    trusts: ['lock', 'Trusts to return', 'الأمانات'],
    third: ['give', 'Up to a third', 'الثلث'],
    janazah: ['leaf', 'Janāzah', 'الجنازة'],
    papers: ['mail', 'Papers and message', 'الأوراق والرسالة']
  };
  function label(p) {
    if (other && p === 'money') return L('What they left and owed', 'ما ترك وما عليه');
    if (other && p === 'third') return L('Their waṣiyyah', 'وصيته');
    return L(PART[p][1], PART[p][2]);
  }
  function parts() {
    return other ? ['who', 'family', 'money', 'third'] : W.PARTS;
  }
  function ready(p) {
    return p === 'who' ? !!r.sex : W.done(r, p);
  }
  function base() {
    return '#/wasiyyah' + (other ? '/other' : '');
  }

  /* ---------- the record ---------- */
  /* every money there is, and that of each country (currency.js) */
  var MONEY = window.CURRENCY;
  function moneyOf(cc) {
    return (
      Object.keys(MONEY).filter(function (c) {
        return cc && (' ' + MONEY[c][3] + ' ').indexOf(' ' + cc + ' ') >= 0;
      })[0] || 'USD'
    );
  }
  function sign(c) {
    return (A.ar() && MONEY[c || r.cur][1]) || MONEY[c || r.cur][0];
  }
  function finely() {
    M.digits(MONEY[r.cur] ? MONEY[r.cur][2] : 2);
  }
  function load(o) {
    var S = A.S;
    other = !!o;
    r = W.read(other) || W.blank();
    if (!other) {
      if (!r.sex && (S.profile.gender === 'm' || S.profile.gender === 'f')) r.sex = S.profile.gender;
      if (!r.name) r.name = S.profile.name || '';
    }
    if (!Object.prototype.hasOwnProperty.call(MONEY, r.cur)) r.cur = moneyOf(S.loc && S.loc.cc);
    finely();
  }
  function keep() {
    if (!W.write(r, other)) A.toast(L('There is no room to save this.', 'لا مساحة للحفظ.'), 'info');
  }
  function sum(list) {
    return list.reduce(function (t, i) {
      var v = M.money(i.v);
      return t + (v > 0n ? v : 0n);
    }, 0n);
  }
  function plain(m) {
    var d = M.digits(),
      one = 10n ** BigInt(d);
    return d ? m / one + '.' + String(m % one).padStart(d, '0') : String(m);
  }
  /* what came to them from an estate in which they were an heir and died before it was divided */
  var deep = 0;
  function using(rec, fn) {
    var was = r;
    r = rec;
    finely();
    try {
      return fn();
    } finally {
      r = was;
      finely();
    }
  }
  function parent() {
    if (!other || !r.from) return null;
    return (
      W.others().all.filter(function (x) {
        return x.id === r.from.id;
      })[0] || null
    );
  }
  function came() {
    var up = deep < 8 && parent(),
      f = r.from,
      got = 0n;
    if (!up) return 0n;
    deep++;
    try {
      got = using(up, function () {
        if (!has()) return 0n;
        var mine = M.allocate(reckon(), state().net).filter(function (x) {
          return x.key === f.k && x.i === f.i;
        })[0];
        return mine ? mine.amt : 0n;
      });
    } finally {
      deep--;
    }
    return got;
  }
  function state() {
    var o = Z.school(r).o,
      in_ = came(),
      gross = sum(r.own) + sum(r.due) + in_,
      /* no one inherits: none alive, or none who is Muslim */
      whole = o.whole && alone(),
      /* the Ḥanafīs pay what is owed to Allah only where it was asked for; in one's own waṣiyyah, writing it is asking */
      silent = o.allah === 'third' && other && !r.willed,
      base = {
        assets: plain(gross),
        funeral: other ? r.funeral : 0,
        debts: plain(sum(r.debts)),
        allahDebts: silent ? 0 : plain(sum(r.allah)),
        bequest: 0,
        allah: o.allah,
        short: o.short,
        whole: whole
      },
      st = M.settle(base),
      left = st.afterDebts,
      asked = r.third.reduce(function (t, i) {
        var v = i.u === '%' ? M.money(i.v, 2) : M.money(i.v);
        if (v <= 0n) return t;
        return t + (i.u === '%' ? (left * v) / 10000n : v);
      }, 0n);
    base.bequest = plain(asked);
    base.bequestConsent = other && r.consent;
    st = M.settle(base);
    st.asked = asked + st.willed;
    st.any = gross > 0n;
    st.came = in_;
    st.whole = whole;
    st.silent = silent && r.allah.length > 0;
    st.unpaid = sum(r.debts) + (silent || o.allah === 'third' ? 0n : sum(r.allah)) - st.debts - st.allahDebts;
    return st;
  }
  function alone() {
    return !has() && (!!r.none.family || Object.keys(r.fam).length > 0);
  }
  function heirs() {
    var c = {};
    Object.keys(r.fam).forEach(function (k) {
      var n = r.fam[k] - (r.non[k] || 0);
      if (M.PEOPLE[k] && n > 0 && !(k === 'husband' && r.sex !== 'f') && !(k === 'wife' && r.sex !== 'm')) c[k] = n;
    });
    return c;
  }
  function solve() {
    return reckon();
  }
  /* by the school followed, or by the rules given; while a birth or news is awaited, the least of every outcome */
  function reckon(o) {
    var h = heirs(),
      lost = {};
    o = o || Z.school(r).o;
    Object.keys(r.lost).forEach(function (k) {
      if (h[k]) lost[k] = Math.min(r.lost[k], h[k]);
    });
    var res =
      r.womb || Object.keys(lost).length
        ? M.hold(h, r.sex || 'm', o, { womb: r.womb, lost: lost })
        : M.solve(h, r.sex || 'm', o);
    /* one who is not Muslim neither inherits nor keeps another from it (al-Bukhārī 6764): named, and left out of the sum */
    Object.keys(r.non).forEach(function (k) {
      var n = Math.min(r.non[k], r.fam[k] || 0);
      if (n && !(k === 'husband' && r.sex !== 'f') && !(k === 'wife' && r.sex !== 'm'))
        res.blocked.push({ key: k, count: n, by: ['faith'], why: 'Not Muslim' });
    });
    return res;
  }
  function person(k, i, n) {
    return (r.nm[k] || [])[i] || who(k, 1) + (n > 1 ? ' ' + A.fmtN(i + 1) : '');
  }
  function cash(m) {
    var neg = m < 0n;
    if (neg) m = -m;
    var d = M.digits(),
      one = 10n ** BigInt(d),
      c = m % one,
      t =
        A.fmtN(Number(m / one)) +
        (c
          ? L('.', '٫') +
            String(c)
              .padStart(d, '0')
              .split('')
              .map(function (x) {
                return A.fmtN(+x);
              })
              .join('')
          : ''),
      s = sign();
    /* an Arabic sign is written after the number */
    if (/[؀-ۿ]/.test(s)) return '\u2067\u2066' + (neg ? '−' : '') + t + '\u2069\u00a0' + s + '\u2069';
    return '\u2066' + (neg ? '−' : '') + s + (s.length > 2 ? '\u00a0' : '') + t + '\u2069';
  }
  /* an amount as it is kept: thousands apart, a point before the rest. What a hand writes is read by M.amount() */
  function typed(v, d) {
    if (d === undefined) d = M.digits();
    var s = String(v || '').replace(/[٠-٩]/g, function (d) {
        return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);
      }),
      p = s
        .replace(/٫/g, '.')
        .replace(/[^\d.]/g, '')
        .split('.');
    if (!p[0] && p.length < 2) return '';
    return (
      (p[0] || '0').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') +
      (d && p.length > 1 && p[1] ? '.' + p[1].slice(0, d) : '')
    );
  }
  /* in Arabic the shares of the Qurʾān have names of their own */
  var NAMED = { '1/2': 'النصف', '1/4': 'الربع', '1/8': 'الثمن', '2/3': 'الثلثان', '1/3': 'الثلث', '1/6': 'السدس' };
  function frac(f) {
    if (A.ar() && NAMED[f.n + '/' + f.d]) return '<span class="ws-fr">' + NAMED[f.n + '/' + f.d] + '</span>';
    if (f.d === 1n) return '<span class="ws-fr">' + esc(L('All', 'الكل')) + '</span>';
    return '<span class="ws-fr" dir="ltr">' + A.fmtN(Number(f.n)) + '<i>/</i>' + A.fmtN(Number(f.d)) + '</span>';
  }

  /* ---------- the words for each share ---------- */
  function hadChild() {
    var f = heirs();
    return !!(f.son || f.daughter || f.sonSon || f.sonDaughter);
  }
  var SIB = /^(full|pat)(Brother|Sister)$/;
  /* the grandfather shares with brothers and sisters, by Zayd's way */
  function zayd() {
    return Z.school(r).o.grandfather !== 'father';
  }
  function why(g, res) {
    if (res.waiting)
      return g.sure
        ? L('This will not change, whatever the news.', 'لا يتغير بحال.')
        : g.share.n
          ? L('The least they can get. More may come later.', 'أقل ما له في كل حال، وقد يزاد.')
          : L('This waits for the news.', 'ينتظر حتى يتبيّن.');
    var k = g.key,
      n = g.count,
      two = L('Each man has the share of two women.', 'للذكر مثل حظ الأنثيين.'),
      rest = L('What is left after the fixed shares.', 'الباقي بعد الفروض.'),
      child = hadChild();
    if (SIB.test(k) && zayd() && withSiblings())
      return L('They share with the grandfather.', 'يقاسمون الجد.') + (paired(res, k) ? ' ' + two : '');
    if (k === 'husband' || k === 'wife')
      return g.radd && res.radd && res.radd.spouseOnly
        ? L('All of it, because there is no other heir.', 'الفرض، والباقي إذ لا وارث غيره.')
        : child
          ? k === 'husband'
            ? L('A quarter, because there are children.', 'الربع لوجود الفرع الوارث.')
            : L('An eighth, because there are children.', 'الثمن لوجود الفرع الوارث.')
          : k === 'husband'
            ? L('A half, because there are no children.', 'النصف لعدم الفرع الوارث.')
            : L('A quarter, because there are no children.', 'الربع لعدم الفرع الوارث.');
    if (k === 'mother')
      return res.umariyyah
        ? L('A third of what is left after the husband or wife.', 'ثلث الباقي بعد نصيب أحد الزوجين.')
        : child
          ? L('A sixth, because there are children.', 'السدس لوجود الفرع الوارث.')
          : g.fard && g.fard.d === 6n
            ? L('A sixth, because there are two or more brothers or sisters.', 'السدس لوجود جمع من الإخوة.')
            : L(
                'A third, because there are no children and no more than one brother or sister.',
                'الثلث لعدم الفرع الوارث والجمع من الإخوة.'
              );
    if (k === 'gmFather' || k === 'gmMother')
      return g.fard && g.fard.d > 6n
        ? L('The grandmothers share a sixth.', 'تشترك الجدتان في السدس.')
        : L('A grandmother’s sixth.', 'سدس الجدة.');
    if (k === 'father' || k === 'grandfather') {
      if (res.malikiyyah)
        return L(
          'All that is left, as he keeps the mother’s children from it.',
          'له الباقي، لأنه هو الذي حجب الإخوة لأم.'
        );
      if (k === 'grandfather' && zayd() && withSiblings())
        return L('The best for him: a brother’s share, a third, or a sixth.', 'الأحظّ له: المقاسمة أو الثلث أو السدس.');
      return g.kind === 'asaba'
        ? rest
        : g.residue
          ? L('A sixth, and what is left.', 'السدس والباقي.')
          : L('A sixth, because there are children.', 'السدس لوجود الفرع الوارث.');
    }
    if (g.kind === 'asaba') {
      if (/^(son|sonSon|fullBrother|patBrother)$/.test(k) || /^(daughter|sonDaughter)$/.test(k))
        return paired(res, k) ? rest + ' ' + two : rest;
      if (k === 'fullSister' || k === 'patSister')
        return paired(res, k)
          ? rest + ' ' + two
          : child
            ? L('With daughters, the sisters take what is left.', 'الأخوات مع البنات عصبة.')
            : rest;
      return L('The nearest man on the father’s side takes what is left.', 'الباقي لأولى رجل ذكر.');
    }
    if (k === 'matBrother' || k === 'matSister')
      return res.mushtarakah || (g.fard && mats() > 1)
        ? L('They share a third equally.', 'يشتركون في الثلث بالسوية.')
        : L('One alone: a sixth.', 'الواحد: السدس.');
    if (res.mushtarakah && (k === 'fullBrother' || k === 'fullSister'))
      return L('They share the third with the mother’s children.', 'يشتركون في الثلث مع الإخوة لأم.');
    if ((k === 'sonDaughter' || k === 'patSister') && g.fard && g.fard.d === 6n)
      return L('A sixth, which completes the two thirds.', 'السدس تكملة الثلثين.');
    return n > 1 ? L('Two or more: two thirds.', 'اثنتان فأكثر: الثلثان.') : L('One alone: a half.', 'الواحدة: النصف.');
  }
  function mats() {
    var f = heirs();
    return (f.matBrother || 0) + (f.matSister || 0);
  }
  function paired(res, k) {
    var mate = {
      son: 'daughter',
      daughter: 'son',
      sonSon: 'sonDaughter',
      sonDaughter: 'sonSon',
      fullBrother: 'fullSister',
      fullSister: 'fullBrother',
      patBrother: 'patSister',
      patSister: 'patBrother'
    }[k];
    return res.groups.some(function (g) {
      return g.key === mate;
    });
  }
  function withSiblings() {
    var f = heirs();
    return (
      f.grandfather &&
      !f.father &&
      !f.son &&
      !f.sonSon &&
      (f.fullBrother || f.fullSister || f.patBrother || f.patSister)
    );
  }
  var TWO = {
    son: 'الابنين',
    sonSon: 'ابني الابن',
    daughter: 'البنتين',
    sonDaughter: 'بنتي الابن',
    fullBrother: 'الأخوين الشقيقين',
    fullSister: 'الأختين الشقيقتين',
    patBrother: 'الأخوين لأب',
    patSister: 'الأختين لأب'
  };
  function barred(b) {
    if (b.by[0] === 'faith') return L('Not Muslim.', 'ليس مسلمًا.');
    if (b.by[0] === 'sharers') return L('Nothing is left after the fixed shares.', 'استغرقت الفروض التركة.');
    var f = heirs(),
      by = b.by
        .filter(function (k) {
          return WHO[k];
        })
        .slice(0, 2)
        .map(function (k) {
          return A.ar()
            ? (f[k] === 2 && TWO[k]) || who(k, f[k])
            : who(k, f[k]).toLowerCase().replace(', same', ' from the same');
        });
    if (!by.length) return L('Because there are children.', 'لوجود الفرع الوارث.');
    if (A.ar()) return 'لوجود ' + by.join(' و').replace(/أبو /g, 'أبي ') + '.';
    var many =
      by.length > 1 ||
      b.by.some(function (k) {
        return WHO[k] && f[k] > 1;
      });
    return 'Because the ' + by.join(' and ') + (many ? ' are' : ' is') + ' alive.';
  }
  function chip(k) {
    return (
      '<button type="button" data-a="ws-ev" data-k="' +
      k +
      '">' +
      ic('book', 'xs') +
      esc(A.T(A.refLabel(k))) +
      '</button>'
    );
  }
  function chips(keys) {
    return (
      '<div class="refs ws-refs">' +
      keys
        .map(function (k) {
          return chip(k);
        })
        .join('') +
      '</div>'
    );
  }
  function proof(g) {
    return (g.ev || [])
      .map(function (e) {
        return e[0] === 'Q' ? 'quran' + e.slice(1) : e.slice(2);
      })
      .concat(g.radd && !(g.key === 'husband' || g.key === 'wife') ? ['quran:8:75'] : [])
      .filter(function (k, i, l) {
        return l.indexOf(k) === i;
      });
  }

  /* ---------- pieces ---------- */
  function field(k, name, opt) {
    opt = opt || {};
    var id = 'ws-' + k;
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      name +
      '</label>' +
      (opt.area
        ? '<textarea class="input" id="' +
          id +
          '" data-ws="' +
          k +
          '" rows="' +
          opt.area +
          '" maxlength="4000" dir="auto">' +
          esc(r[k]) +
          '</textarea>'
        : '<input class="input" id="' +
          id +
          '" data-ws="' +
          k +
          '" type="' +
          (opt.type || 'text') +
          '" maxlength="120" dir="auto" autocomplete="off" value="' +
          esc(r[k]) +
          '">') +
      '</div>'
    );
  }
  function sexes() {
    return (
      '<div class="seg ws-sex">' +
      [
        ['m', L('A man', 'رجل')],
        ['f', L('A woman', 'امرأة')]
      ]
        .map(function (o) {
          return (
            '<button type="button" data-a="ws-sex" data-v="' +
            o[0] +
            '" aria-pressed="' +
            (r.sex === o[0]) +
            '">' +
            o[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function head(t, right) {
    return '<div class="sec"><h2>' + t + '</h2>' + (right || '') + '</div>';
  }
  /* the whole as a ring, each heir an arc of it */
  function ring(res, mid) {
    var at = 0,
      arc = function (f, cls) {
        var n = Number((f.n * 100000n) / f.d) / 1000,
          gap = f.d === 1n ? 0 : 1.1,
          o =
            '<circle class="wr-a' +
            cls +
            '" cx="60" cy="60" r="52" pathLength="100" style="stroke-dasharray:' +
            Math.max(0.5, n - gap) +
            ' 200;stroke-dashoffset:' +
            -(at + gap / 2) +
            '"/>';
        at += n;
        return o;
      };
    return (
      '<div class="wr"><svg viewBox="0 0 120 120" role="img" aria-label="' +
      esc(L('The shares', 'الأنصبة')) +
      '"><circle class="wr-0" cx="60" cy="60" r="52"/>' +
      (res
        ? res.groups
            .map(function (g) {
              return arc(g.share, tone(g.key));
            })
            .join('') +
          (res.treasury ? arc(res.treasury, ' wh-0') : '') +
          (res.held ? arc(res.held, ' wh-0') : '')
        : '') +
      '</svg><div class="wr-m">' +
      mid +
      '</div></div>'
    );
  }
  function people(res) {
    return res.groups.reduce(function (n, g) {
      return n + g.count;
    }, 0);
  }
  function middle(res, st) {
    return (
      '<small>' +
      L('For the heirs', 'للورثة') +
      '</small><b class="num" style="--n:' +
      (st.any ? cash(st.net).length - 2 : 1) +
      '">' +
      (st.any ? cash(st.net) : A.fmtN(people(res))) +
      '</b>'
    );
  }
  function has() {
    return Object.keys(heirs()).length > 0;
  }

  /* ---------- the parts ---------- */
  function pMe() {
    return (
      '<div class="card col ws-f">' +
      field('name', L('Full name', 'الاسم الكامل')) +
      (A.S.profile.gender === 'm' || A.S.profile.gender === 'f'
        ? ''
        : '<div class="ws-two1"><b class="ws-qn">' + L('You are', 'أنت') + '</b>' + sexes() + '</div>') +
      '</div>' +
      head(L('Your waṣī', 'الوصي')) +
      '<div class="card col ws-f">' +
      field('custodian', L('Who will carry this out', 'من ينفّذ الوصية')) +
      '<div class="ws-two">' +
      field('relation', L('Relation to you', 'صلته بك')) +
      field('phone', L('Phone', 'الهاتف'), { type: 'tel' }) +
      '</div>' +
      field('backup', L('If they cannot', 'البديل عنه')) +
      field('guardian', L('Guardian for young children', 'الوصي على الصغار')) +
      '</div>'
    );
  }
  function died() {
    return '<b class="ws-qn">' + L('The person who died was', 'المتوفى') + '</b>';
  }
  function pWho() {
    return (
      '<div class="card col ws-f"><div class="ws-two1">' +
      died() +
      sexes() +
      '</div>' +
      field('name', L('Name', 'الاسم')) +
      '</div>'
    );
  }
  var KIN = [
    ['elders', ['grandfather', 'gmFather', 'gmMother']],
    ['parents', ['father', 'mother']],
    ['sib', ['fullBrother', 'fullSister']],
    ['home', ['husband', 'wife', 'son', 'daughter']],
    ['grand', ['sonSon', 'sonDaughter']]
  ];
  var MORE = [
    ['sib', ['patBrother', 'patSister', 'matBrother', 'matSister']],
    ['far', ['fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin']]
  ];
  /* only those who could change something in this family are asked about; the rest wait behind a button */
  function asked(g, k) {
    var f = heirs(),
      male = f.son || f.sonSon,
      child = hadChild();
    if (g === 'home') return k === 'husband' ? r.sex === 'f' : k === 'wife' ? r.sex === 'm' : true;
    if (g === 'parents') return true;
    if (g === 'grand') return !f.son;
    if (g === 'elders')
      return k === 'grandfather'
        ? !f.father
        : k === 'gmFather'
          ? !f.mother && (!f.father || Z.school(r).o.gmWithFather)
          : !f.mother;
    if (g === 'sib') {
      if (male) return false;
      if (f.father) return !!f.mother && !child;
      if (/^mat/.test(k)) return !child;
      return !(f.grandfather && !zayd()) || (!!f.mother && !child);
    }
    return !(
      male ||
      f.father ||
      f.grandfather ||
      f.fullBrother ||
      f.patBrother ||
      (child && (f.fullSister || f.patSister))
    );
  }
  function may(g, k) {
    if ((k === 'husband' && r.sex !== 'f') || (k === 'wife' && r.sex !== 'm')) return false;
    return !!r.fam[k] || all || asked(g, k);
  }
  /* The family as a tree: those before above, those after below. Every place is always there, so that one who no longer
     matters fades where they stood and the rest move over. */
  var ROW = 113;
  function tree(got, out, pct) {
    var on = {},
      gen = [0, 0, 0, 0, 0],
      lines = '',
      h = '';
    KIN.forEach(function (g) {
      g[1].forEach(function (k) {
        on[k] = may(g[0], k);
      });
    });
    var sib = on.fullBrother || on.fullSister,
      two = on.fullBrother && on.fullSister,
      me = two ? 62 : sib ? 50 : 37.5,
      mate = two ? 87 : sib ? 84 : 62.5,
      kid = sib && !two ? 33 : me,
      X = {
        grandfather: 14,
        gmFather: 39,
        gmMother: on.grandfather || on.gmFather ? 73 : 62.5,
        father: 37.5,
        mother: 62.5,
        fullBrother: two ? 12 : 16,
        fullSister: two ? 37 : 16,
        husband: mate,
        wife: mate,
        son: kid,
        daughter: sib && !two ? 67 : mate,
        sonSon: kid - 13,
        sonDaughter: kid + 13
      },
      G = { grandfather: 0, gmFather: 0, gmMother: 0, father: 1, mother: 1, fullBrother: 2, fullSister: 2 };
    Object.assign(G, { husband: 2, wife: 2, son: 3, daughter: 3, sonSon: 4, sonDaughter: 4 });
    gen[2] = ROW;
    /* a name of two lines needs the room of two */
    Object.keys(G).forEach(function (k) {
      if (on[k]) gen[G[k]] = Math.max(gen[G[k]], ROW + (who(k, r.fam[k]).length > 12 ? 14 : 0));
    });
    var top = [],
      y = 0;
    gen.forEach(function (v, i) {
      top[i] = y;
      y += v;
    });
    var cy = function (k) {
      return top[G[k]] + 30;
    };
    /* down from one generation, across just above the next, and down to each: never through a name */
    var path = function (x1, y1, x2, y2, live) {
        var b = y2 - 12,
          d = x2 - x1,
          t = Math.min(2.6, Math.abs(d) / 2) * (d < 0 ? -1 : 1);
        lines +=
          '<path' +
          (live ? ' class="on"' : '') +
          ' d="M' +
          x1 +
          ' ' +
          y1 +
          (d
            ? ' V' +
              Math.max(y1, b - 9) +
              ' Q' +
              x1 +
              ' ' +
              b +
              ' ' +
              (x1 + t) +
              ' ' +
              b +
              ' H' +
              (x2 - t) +
              ' Q' +
              x2 +
              ' ' +
              b +
              ' ' +
              x2 +
              ' ' +
              (b + 9)
            : '') +
          ' V' +
          y2 +
          '" vector-effect="non-scaling-stroke"/>';
      },
      flat = function (x1, x2, y, live) {
        lines +=
          '<path' +
          (live ? ' class="on"' : '') +
          ' d="M' +
          x1 +
          ' ' +
          y +
          ' H' +
          x2 +
          '" vector-effect="non-scaling-stroke"/>';
      },
      /* from under the last thing written there */
      from = function (k, next) {
        return top[next] - (here(k) ? 17 : 31);
      },
      here = function (k) {
        return on[k] && !!r.fam[k];
      },
      /* a pair is joined, and its children come from between them; one alone, from under the name */
      both = on.grandfather && on.gmFather;
    if (both) {
      flat(X.grandfather, X.gmFather, cy('grandfather'), here('grandfather') && here('gmFather'));
      path(
        (X.grandfather + X.gmFather) / 2,
        cy('grandfather'),
        X.father,
        cy('father') - 27,
        here('grandfather') || here('gmFather')
      );
    } else
      ['grandfather', 'gmFather'].forEach(function (k) {
        if (on[k]) path(X[k], from(k, 1), X.father, cy('father') - 27, here(k));
      });
    if (on.gmMother) path(X.gmMother, from('gmMother', 1), X.mother, cy('mother') - 27, here('gmMother'));
    flat(X.father, X.mother, cy('father'), here('father') && here('mother'));
    ['fullBrother', 'fullSister'].forEach(function (k) {
      if (on[k]) path(50, cy('father'), X[k], cy(k) - 27, here(k));
    });
    path(50, cy('father'), me, top[2] + 3, here('father') || here('mother'));
    flat(me, mate, top[2] + 30, here('husband') || here('wife'));
    var mid = (me + mate) / 2;
    path(mid, top[2] + 30, X.son, cy('son') - 27, here('son'));
    path(mid, top[2] + 30, X.daughter, cy('daughter') - 27, here('daughter'));
    ['sonSon', 'sonDaughter'].forEach(function (k) {
      if (on[k]) path(X.son, from('son', 4), X[k], cy(k) - 27, here(k));
    });
    /* nothing is written under the last of them until one is pressed */
    var last = gen[4] ? 4 : 3;
    y -= Object.keys(G).some(function (k) {
      return G[k] === last && on[k] && r.fam[k];
    })
      ? 12
      : 28;
    KIN.forEach(function (g) {
      g[1].forEach(function (k) {
        h += node(k, got[k], out[k], on[k], pct[k], 'inset-inline-start:' + X[k] + '%;top:' + top[G[k]] + 'px');
      });
    });
    return (
      '<div class="wt" style="height:' +
      y +
      'px"><svg class="wt-l" viewBox="0 0 100 ' +
      y +
      '" preserveAspectRatio="none" aria-hidden="true">' +
      lines +
      '</svg><div class="wn me" style="inset-inline-start:' +
      me +
      '%;top:' +
      top[2] +
      'px"><span class="wn-o">' +
      (other ? ic('user') : A.avatar(54)) +
      '</span><span class="wn-t' +
      (other && /\S{10}/.test(r.name) ? ' long' : '') +
      '">' +
      esc(other ? r.name || L('The deceased', 'المتوفى') : L('You', 'أنت')) +
      '</span></div>' +
      h +
      '</div>'
    );
  }
  /* one place in the family: empty until pressed; then the share, and its part of the whole around it */
  function node(k, got, out, on, pct, at) {
    var n = r.fam[k] || 0,
      one = M.PEOPLE[k][3] === 'one',
      part = got ? Number((got.share.n * 1000n) / got.share.d) / 10 : 0,
      open = n && !one && sel === k;
    return (
      '<div class="wn' +
      (n ? ' on' : '') +
      (out ? ' out' : '') +
      (on ? '' : ' off') +
      (open ? ' open' : '') +
      tone(k) +
      '" data-k="' +
      k +
      '"' +
      (at ? ' style="' + at + '"' : '') +
      (on ? '' : ' aria-hidden="true"') +
      '><button type="button" class="wn-o" data-a="ws-fam" data-k="' +
      k +
      '" aria-pressed="' +
      !!n +
      '" aria-label="' +
      esc(who(k, n)) +
      (n > 1 ? ' ' + A.fmtN(n) : '') +
      '"' +
      (on ? '' : ' tabindex="-1"') +
      '><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><circle class="a" cx="30" cy="30" r="28" pathLength="100" style="stroke-dasharray:' +
      part +
      ' 200"/></svg><span class="wn-v">' +
      (n ? (got ? frac(got.share) : ic('minus', 'xs')) : ic('plus', 's')) +
      '</span>' +
      (n > 1 ? '<i class="wn-n">' + A.fmtN(n) + '</i>' : '') +
      '</button>' +
      (open
        ? '<span class="wn-s"><button type="button" data-a="ws-n" data-k="' +
          k +
          '" data-n="' +
          (n - 1) +
          '" aria-label="' +
          L('Fewer', 'أقل') +
          '">' +
          ic('minus', 'xs') +
          '</button><b class="num">' +
          A.fmtN(n) +
          '</b><button type="button" data-a="ws-n" data-k="' +
          k +
          '" data-n="' +
          (n + 1) +
          '"' +
          (n >= (k === 'wife' ? 4 : 30) ? ' disabled' : '') +
          ' aria-label="' +
          L('More', 'أكثر') +
          '">' +
          ic('plus', 'xs') +
          '</button></span>'
        : '<span class="wn-t">' +
          esc(who(k, n)) +
          '</span>' +
          (n && has()
            ? '<small class="wn-p">' +
              (!got ? L('No share', 'لا يرث') : !got.share.n ? L('Waits', 'ينتظر') : percent(pct)) +
              '</small>'
            : '')) +
      '</div>'
    );
  }
  function percent(n) {
    return (n ? '' : '<') + A.fmtN(n || 1) + L('%', '٪');
  }
  function pFamily() {
    var res = has() ? solve() : null,
      pct = res ? M.percents(res) : {},
      got = {},
      out = {},
      more = [],
      hid = 0;
    if (!r.sex)
      return '<div class="ws-ask">' + (other ? died() : '<b>' + L('You are', 'أنت') + '</b>') + sexes() + '</div>';
    if (res) {
      res.groups.forEach(function (g) {
        got[g.key] = g;
      });
      res.blocked.forEach(function (b) {
        if (!got[b.key]) out[b.key] = b;
      });
    }
    KIN.concat(MORE).forEach(function (g) {
      g[1].forEach(function (k) {
        if (k !== (r.sex === 'm' ? 'husband' : 'wife') && !r.fam[k] && !asked(g[0], k)) hid++;
      });
    });
    MORE.forEach(function (g) {
      g[1].forEach(function (k) {
        if (may(g[0], k)) more.push(k);
      });
    });
    return (
      '<div class="ws-fam"><div class="ws-tree"><div class="ws-tap"><p class="ws-say">' +
      (other
        ? L('Tap each relative who was alive when they died', 'اضغط كل قريب كان حيًّا عند الوفاة')
        : L('Tap everyone who is alive', 'اضغط كل قريب حيّ')) +
      '</p><button type="button" data-a="ws-who">' +
      ic('info', 'xs') +
      L('Who counts?', 'من يُحسب؟') +
      '</button></div>' +
      tree(got, out, pct) +
      (more.length
        ? '<h3 class="ws-gh">' +
          L('Also', 'وأيضًا') +
          '</h3><div class="ws-more">' +
          more
            .map(function (k) {
              return node(k, got[k], out[k], true, pct[k]);
            })
            .join('') +
          '</div>'
        : '') +
      Z.unknown(
        r,
        other,
        hid || all
          ? '<button type="button" data-a="ws-all" aria-pressed="' +
              all +
              '">' +
              ic('people', 's') +
              L('All relatives', 'كل الأقارب') +
              '</button>'
          : ''
      ) +
      '</div>' +
      (res ? glance(res) : '') +
      '</div>'
    );
  }
  /* beside the tree of a small phone the ring would only say again what the tree says: there it is one line */
  function glance(res) {
    var st = state(),
      bit = function (f, c) {
        return '<i class="' + c.trim() + '" style="flex-grow:' + Number((f.n * 1000n) / f.d) + '"></i>';
      };
    return (
      '<a class="ws-glance" href="' +
      base() +
      '/shares"><span class="ws-strip"><span>' +
      L('For the heirs', 'للورثة') +
      '<b class="num">' +
      (st.any ? cash(st.net) : A.fmtN(people(res))) +
      '</b></span><em>' +
      L('The shares', 'الأنصبة') +
      ic('right', 'xs') +
      '</em><span class="ws-bar">' +
      res.groups
        .filter(function (g) {
          return g.share.n;
        })
        .map(function (g) {
          return bit(g.share, tone(g.key));
        })
        .join('') +
      (res.held ? bit(res.held, 'wh-0') : '') +
      (res.treasury ? bit(res.treasury, 'wh-0') : '') +
      '</span></span>' +
      ring(res, middle(res, st)) +
      '<div class="ws-key"><b>' +
      (other ? L('The shares', 'الأنصبة') : L('If it were today', 'لو كان اليوم')) +
      ic('right', 'xs') +
      '</b>' +
      res.groups
        .map(function (g) {
          return (
            '<span class="' +
            tone(g.key).trim() +
            '" data-h="' +
            g.key +
            '"><i></i><em>' +
            esc(who(g.key, g.count)) +
            '</em>' +
            frac(g.share) +
            '</span>'
          );
        })
        .join('') +
      '</div></a>'
    );
  }

  var QUICK = {
    own: [
      ['Savings', 'مدخرات'],
      ['Home', 'منزل'],
      ['Car', 'سيارة'],
      ['Gold', 'ذهب'],
      ['Business', 'تجارة']
    ],
    due: [],
    debts: [
      ['Loan', 'قرض'],
      ['Unpaid mahr', 'مهر مؤخَّر'],
      ['Rent', 'إيجار']
    ],
    allah: [
      ['Zakāh', 'زكاة'],
      ['Ḥajj', 'حج'],
      ['A vow', 'نذر'],
      ['Kaffārah', 'كفّارة']
    ]
  };
  function list(k, t, note) {
    var rows = r[k];
    return (
      '<section class="ws-l"><div class="row"><h3 class="grow">' +
      t +
      '</h3><b class="num" data-live="' +
      k +
      '">' +
      (rows.length ? cash(sum(rows)) : '') +
      '</b>' +
      plus(k) +
      '</div>' +
      (note ? '<p class="faint small">' + note + '</p>' : '') +
      rows
        .map(function (x, i) {
          return (
            '<div class="ws-i' +
            long(x) +
            '"><input class="input" data-ws="' +
            k +
            '.' +
            i +
            '.n" value="' +
            esc(x.n) +
            '" maxlength="120" dir="auto" autocomplete="off" placeholder="' +
            (k === 'own' ? L('What it is', 'ما هو') : L('Who', 'لمن')) +
            '" aria-label="' +
            L('Name', 'الاسم') +
            '"><label class="ws-m"><i>' +
            sign() +
            '</i><input data-ws="' +
            k +
            '.' +
            i +
            '.v" data-m value="' +
            esc(typed(x.v)) +
            '" inputmode="decimal" maxlength="18" autocomplete="off" placeholder="0" dir="ltr" aria-label="' +
            L('Amount', 'المبلغ') +
            '"></label>' +
            drop(k, i) +
            '</div>'
          );
        })
        .join('') +
      quick(k, null, true) +
      '</section>'
    );
  }
  /* a name and a sum too long for one line of a phone: the sum goes under the name */
  function long(x) {
    return x.n.length + String(x.v).length * 1.15 + sign().length > 25 ? ' lg' : '';
  }
  function drop(k, i) {
    return (
      '<button type="button" class="ws-x" data-a="ws-del" data-k="' +
      k +
      '" data-i="' +
      i +
      '" aria-label="' +
      L('Remove', 'حذف') +
      '">' +
      ic('close', 's') +
      '</button>'
    );
  }
  function plus(k) {
    return (
      '<button type="button" class="ws-new" data-a="ws-add" data-k="' +
      k +
      '" data-n="">' +
      ic('plus', 's') +
      L('Add', 'أضف') +
      '</button>'
    );
  }
  function quick(k, names, bare) {
    var used = r[k].map(function (x) {
        return x.n;
      }),
      h =
        (names || QUICK[k])
          .map(function (x) {
            return L(x[0], x[1]);
          })
          .filter(function (n) {
            return used.indexOf(n) < 0;
          })
          .map(function (n) {
            return (
              '<button type="button" data-a="ws-add" data-k="' + k + '" data-n="' + esc(n) + '">' + esc(n) + '</button>'
            );
          })
          .join('') + (bare ? '' : plus(k));
    return h ? '<div class="ws-q">' + h + '</div>' : '';
  }
  function pMoney() {
    var fasts = !other && A.qadaOwed ? A.qadaOwed().owed : 0;
    return (
      total() +
      '<div class="ws-cols"><div class="card ws-ls">' +
      (came() > 0n
        ? '<div class="ws-fast">' +
          ic('people', 's') +
          '<span class="grow">' +
          L('From the estate of ', 'من تركة ') +
          '<bdi class="no-tr">' +
          esc(parent().name || L('the first', 'الأول')) +
          '</bdi></span><b class="num">' +
          cash(came()) +
          '</b></div>'
        : '') +
      list(
        'own',
        other ? L('What they owned', 'ما كان يملك') : L('What you own', 'ما تملك'),
        other
          ? L('If it was shared, enter only their part', 'إن كان مشتركًا فاكتب نصيبه وحده')
          : L('If it is shared, enter only your part', 'إن كان مشتركًا فاكتب نصيبك وحدك')
      ) +
      list('due', other ? L('Owed to them', 'ما له عند الناس') : L('Owed to you', 'ما لك عند الناس')) +
      '</div><div class="card ws-ls">' +
      (other
        ? '<section class="ws-l"><div class="ws-i ws-one"><h3>' +
          L('Funeral', 'تجهيز الجنازة') +
          '</h3><label class="ws-m"><i>' +
          sign() +
          '</i><input data-ws="funeral" data-m value="' +
          esc(typed(r.funeral)) +
          '" inputmode="decimal" maxlength="18" autocomplete="off" placeholder="0" dir="ltr" aria-label="' +
          L('Funeral', 'تجهيز الجنازة') +
          '"></label></div></section>'
        : '') +
      list('debts', L('Debts to people', 'ديون للناس')) +
      list(
        'allah',
        L('Debts to Allah', 'ديون لله'),
        Z.school(r).o.allah === 'third' && r.allah.length
          ? L('Ḥanafī: from the third, if it was asked for in the will', 'عند الحنفية: من الثلث إذا أوصى بها')
          : ''
      ) +
      (other && Z.school(r).o.allah === 'third' && r.allah.length
        ? '<div class="ws-fast"><span class="grow">' +
          L('They asked for this in their will', 'أوصى بها') +
          '</span>' +
          A.sw(r.willed, 'ws-willed') +
          '</div>'
        : '') +
      (fasts
        ? '<div class="ws-fast">' +
          ic('moonstar', 's') +
          '<span class="grow">' +
          L('Fasts to make up', 'صيام القضاء') +
          '</span><b class="num">' +
          A.fmtN(fasts) +
          '</b></div>'
        : '') +
      '</div></div>' +
      chips(['quran:4:11', 'bukhari:1852'])
    );
  }
  /* what is owed, as a part of what is owned */
  function total() {
    var st = state(),
      owed = st.gross - st.afterDebts,
      part = st.gross > 0n ? Math.min(100, Math.max(0, Number((owed * 1000n) / st.gross) / 10)) : 0;
    return (
      '<div class="ws-total" data-live="total"><div class="ws-sum"><small>' +
      L('Left after the debts', 'الباقي بعد الديون') +
      '</small><b class="num" style="--n:' +
      (cash(st.afterDebts).length - 2) +
      '">' +
      cash(st.afterDebts) +
      '</b></div><button type="button" class="ws-cur" data-a="ws-cur" aria-label="' +
      L('Currency', 'العملة') +
      '">' +
      r.cur +
      ic('down', 'xs') +
      '</button><div class="ws-track"><i style="width:' +
      (st.gross > 0n ? 100 - part : 0) +
      '%"></i></div>' +
      (st.insolvent
        ? '<p class="small ws-warn">' +
          L('The debts are more than what is left. Unpaid: ', 'الديون أكثر من التركة، ويبقى منها: ') +
          cash(st.unpaid) +
          '</p>'
        : '') +
      '</div>'
    );
  }
  function pTrusts() {
    return (
      '<div class="col ws-tr">' +
      r.trusts
        .map(function (x, i) {
          return (
            '<div class="card ws-t">' +
            drop('trusts', i) +
            [
              ['n', L('What it is', 'ما هي')],
              ['who', L('Whose it is', 'لمن هي')],
              ['at', L('Where it is', 'أين هي')]
            ]
              .map(function (f) {
                return (
                  '<input class="input" data-ws="trusts.' +
                  i +
                  '.' +
                  f[0] +
                  '" value="' +
                  esc(x[f[0]]) +
                  '" maxlength="200" dir="auto" autocomplete="off" placeholder="' +
                  f[1] +
                  '" aria-label="' +
                  f[1] +
                  '">'
                );
              })
              .join('') +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      quick('trusts', [
        ['Something borrowed', 'شيء مستعار'],
        ['Money kept for someone', 'مال محفوظ لغيرك'],
        ['Keys or papers', 'مفاتيح أو أوراق']
      ])
    );
  }
  function gauge(st) {
    var part = st.third > 0n ? Number((st.asked * 1000n) / st.third) / 10 : st.asked > 0n ? 101 : 0,
      over = part > 100.05;
    if (!st.any && !st.asked) return '<div data-live="gauge" hidden></div>';
    return (
      '<div class="card ws-g' +
      (over ? ' over' : '') +
      '" data-live="gauge"><div class="row"><span class="grow">' +
      (st.whole ? L('All of it, as there is no heir', 'الكل، إذ لا وارث') : L('A third', 'الثلث')) +
      '</span><b class="num">' +
      (st.any ? cash(st.third) : '') +
      '</b></div><div class="ws-track"><i style="width:' +
      Math.min(100, part) +
      '%"></i></div><div class="row small"><span class="grow faint">' +
      (over
        ? other
          ? L('Above a third needs the heirs’ consent', 'ما زاد على الثلث يلزمه رضا الورثة')
          : L('Lower it to a third', 'خفّضها إلى الثلث')
        : L('Given', 'الموصى به')) +
      '</span><b class="num">' +
      cash(st.asked) +
      '</b></div></div>'
    );
  }
  function pThird() {
    var st = state(),
      names = [
        ['Charity', 'صدقة'],
        ['A masjid', 'مسجد'],
        ['Adopted child', 'ولد متبنّى'],
        ['Stepchild', 'ربيب'],
        ['Daughter’s child', 'ولد البنت']
      ];
    if (has())
      solve()
        .blocked.slice(0, 3)
        .forEach(function (b) {
          names.push([WHO[b.key][b.count > 1 ? 1 : 0], WHO[b.key][b.count > 1 ? 3 : 2]]);
        });
    return (
      '<p class="ws-say">' +
      L('For those who do not inherit, and for charity', 'لغير الوارث، وللصدقة') +
      '</p>' +
      gauge(st) +
      '<div class="card ws-ls"><section class="ws-l">' +
      r.third
        .map(function (x, i) {
          return (
            '<div class="ws-i' +
            long(x) +
            '"><input class="input" data-ws="third.' +
            i +
            '.n" value="' +
            esc(x.n) +
            '" maxlength="120" dir="auto" autocomplete="off" placeholder="' +
            L('To whom', 'لمن') +
            '" aria-label="' +
            L('To whom', 'لمن') +
            '"><label class="ws-m"><button type="button" data-a="ws-unit" data-i="' +
            i +
            '" aria-label="' +
            L('Amount or percent', 'مبلغ أو نسبة') +
            '">' +
            (x.u === '%' ? '%' : sign()) +
            '</button><input data-ws="third.' +
            i +
            '.v" data-m value="' +
            esc(typed(x.v, x.u === '%' ? 2 : undefined)) +
            '" inputmode="decimal" maxlength="18" autocomplete="off" placeholder="0" dir="ltr" aria-label="' +
            L('Amount', 'المبلغ') +
            '"></label>' +
            drop('third', i) +
            '</div>'
          );
        })
        .join('') +
      quick('third', names) +
      '</section></div>' +
      (other && st.asked > st.third
        ? '<div class="card pad0"><div class="set"><div class="grow"><div class="t">' +
          L('The adult heirs agreed', 'رضي الورثة البالغون') +
          '</div></div><div class="ctl">' +
          A.sw(r.consent, 'ws-consent') +
          '</div></div></div>'
        : '') +
      chips(['bukhari:2742', 'abudawud:2870'])
    );
  }
  function pJanazah() {
    return (
      '<div class="card col ws-f">' +
      field('bury', L('Where to be buried', 'مكان الدفن')) +
      field('wash', L('Who should wash me', 'من يغسّلني')) +
      field('lead', L('Who should lead the prayer', 'من يصلي عليّ')) +
      field('wishes', L('Anything else', 'غير ذلك'), { area: 4 }) +
      '</div>'
    );
  }
  function pPapers() {
    return (
      '<div class="card col ws-f">' +
      field('docs', L('Where the papers and keys are', 'مكان الأوراق والمفاتيح'), { area: 4 }) +
      field('message', L('A message to your family', 'رسالة إلى أهلك'), { area: 6 }) +
      '</div>'
    );
  }

  /* ---------- the shares ---------- */
  function lines(st) {
    return (
      '<div class="ws-lines">' +
      [
        [other ? L('What was left', 'التركة') : L('What you own', 'ما لك'), st.gross],
        [L('Funeral', 'التجهيز'), -st.funeral],
        [L('Debts', 'الديون'), -(st.debts + st.allahDebts)],
        [L('Waṣiyyah', 'الوصية'), -st.bequest]
      ]
        .filter(function (x) {
          return x[1];
        })
        .map(function (x) {
          return '<div><span>' + x[0] + '</span><b class="num">' + cash(x[1]) + '</b></div>';
        })
        .join('') +
      '</div>'
    );
  }
  /* no one inherits: what is left after the debts and the will, and where it goes */
  function lonely() {
    var st = state();
    return (
      '<div class="ws-shares ws-lone"><div class="ws-big' +
      (st.any ? ' sums' : '') +
      '"><div class="ws-fig"><small>' +
      L('No one here inherits', 'لا وارث هنا') +
      '</small>' +
      (st.any ? '<b class="num" style="--n:' + (cash(st.net).length - 2) + '">' + cash(st.net) + '</b>' : '') +
      '</div>' +
      (st.any ? lines(st) : '') +
      '</div><div class="ws-side">' +
      unpaid(st) +
      '<div class="card ws-askit">' +
      ic('people', 's') +
      '<span>' +
      further() +
      '</span></div>' +
      Z.src(['quran:8:75', 'mughni']) +
      (st.whole
        ? '<a class="ws-all" href="' +
          base() +
          '/third">' +
          (other
            ? L('Their waṣiyyah may be for all of it', 'تصح وصيته بالكل')
            : L('You may leave all of it by will', 'لك أن توصي بالكل')) +
          '</a>'
        : '') +
      '<div class="ws-acts"><a class="btn sec" href="' +
      base() +
      '/family">' +
      ic('edit', 's') +
      L('Change', 'تعديل') +
      '</a></div></div></div>'
    );
  }
  /* the debts are more than there is: what each of those owed is paid */
  function unpaid(st) {
    if (!st.insolvent || st.unpaid <= 0n) return '';
    var third = Z.school(r).o.allah === 'third',
      h = '';
    [
      ['debts', st.debts],
      ['allah', third ? -1n : st.allahDebts]
    ].forEach(function (x) {
      if (x[1] < 0n) return;
      var l = r[x[0]].filter(function (i) {
          return M.money(i.v) > 0n;
        }),
        owed = l.map(function (i) {
          return M.money(i.v);
        }),
        paid = M.among(x[1], owed);
      l.forEach(function (i, n) {
        h +=
          '<div><b class="grow"><bdi class="no-tr">' +
          esc(i.n || (x[0] === 'allah' ? L('To Allah', 'لله') : L('Someone', 'دائن'))) +
          '</bdi><small>' +
          L('Owed ', 'له ') +
          cash(owed[n]) +
          '</small></b><b class="num">' +
          cash(paid[n]) +
          '</b></div>';
      });
    });
    return (
      '<h3 class="ws-gh">' +
      L('What each is paid', 'ما يُدفع لكل دائن') +
      '</h3><div class="card pad0 wt-b">' +
      h +
      '<div class="ws-left"><b class="grow">' +
      L('Unpaid', 'الباقي غير مدفوع') +
      '</b><b class="num">' +
      cash(st.unpaid) +
      '</b></div></div>'
    );
  }
  function pShares() {
    if (r.sex && alone()) return lonely();
    if (!r.sex || !has())
      return (
        '<div class="card empty"><h3>' +
        L('Add the family first', 'أضف الأسرة أولًا') +
        '</h3><a class="btn pri" href="' +
        base() +
        '/family">' +
        label('family') +
        '</a></div>'
      );
    var st = state(),
      res = solve(),
      money = st.any,
      pays = {};
    M.allocate(res, st.net).forEach(function (x) {
      (pays[x.key] = pays[x.key] || []).push(x.amt);
    });
    var tot = function (k) {
      return (pays[k] || []).reduce(function (a, b) {
        return a + b;
      }, 0n);
    };
    var h =
      '<div class="ws-shares"><div class="ws-big' +
      (money ? ' sums' : '') +
      '">' +
      ring(
        res,
        middle(res, st) +
          (money
            ? '<span class="wr-h"><b class="num">' +
              A.fmtN(people(res)) +
              '</b><small>' +
              (people(res) > 1
                ? L('heirs', people(res) < 3 ? 'وارثان' : people(res) < 11 ? 'ورثة' : 'وارثًا')
                : L('heir', 'وارث')) +
              '</small></span>'
            : '')
      ) +
      (money ? '<div class="ws-fig">' + middle(res, st) + '</div>' : '') +
      (money ? lines(st) : '') +
      '</div><div class="ws-side">' +
      unpaid(st) +
      '<div class="card pad0 ws-heirs">' +
      res.groups
        .map(function (g) {
          return (
            '<details class="ws-h' +
            tone(g.key) +
            '" data-h="' +
            g.key +
            '"><summary><i></i><span class="grow"><b>' +
            esc(who(g.key, g.count)) +
            '</b>' +
            (g.count > 1
              ? '<small>' +
                A.fmtN(g.count) +
                ' · ' +
                L('each', M.PEOPLE[g.key][2] === 'f' ? 'لكل واحدة' : 'لكل واحد') +
                ' ' +
                (money ? cash(pays[g.key][pays[g.key].length - 1]) : frac(g.each)) +
                '</small>'
              : '') +
            '</span><span class="ws-amt">' +
            (money
              ? '<b class="num">' + cash(tot(g.key)) + '</b><small>' + frac(g.share) + '</small>'
              : '<b>' + frac(g.share) + '</b>') +
            '</span>' +
            ic('down', 'xs') +
            '</summary><div class="ws-why"><p>' +
            why(g, res) +
            (g.radd && !(res.radd && res.radd.spouseOnly)
              ? ' ' + L('What was left over goes back to them too.', 'ويُردّ الباقي على أصحاب الفروض.')
              : '') +
            (res.awl
              ? ' ' +
                L(
                  'The shares add up to more than there is, so each is a little less.',
                  'وعالت المسألة فنقص الجميع بالنسبة.'
                )
              : '') +
            '</p>' +
            named(g, pays[g.key], money) +
            chips(proof(g)) +
            '</div></details>'
          );
        })
        .join('') +
      (res.treasury
        ? '<div class="ws-h wh-0"><div class="ws-row"><i></i><span class="grow"><b>' +
          over(res) +
          '</b></span><span class="ws-amt">' +
          (money
            ? '<b class="num">' + cash(tot('treasury')) + '</b><small>' + frac(res.treasury) + '</small>'
            : '<b>' + frac(res.treasury) + '</b>') +
          '</span></div></div>'
        : '') +
      (res.held
        ? '<div class="ws-h wh-0"><div class="ws-row"><i></i><span class="grow"><b>' +
          L('Kept aside for now', 'موقوف حتى يتبيّن') +
          '</b></span><span class="ws-amt"><b class="num">' +
          (money ? cash(tot('held')) + '</b><small>' + frac(res.held) + '</small>' : frac(res.held) + '</b>') +
          '</span></div></div>'
        : '') +
      '</div>';
    if (res.blocked.length)
      h +=
        '<h3 class="ws-gh">' +
        L('No share, and why', 'لا يرثون، والسبب') +
        '</h3><div class="card pad0 ws-no">' +
        res.blocked
          .map(function (b) {
            return '<div><b>' + esc(who(b.key, b.count)) + '</b><span>' + esc(barred(b)) + '</span></div>';
          })
          .join('') +
        '</div>' +
        (other
          ? ''
          : '<a class="ws-all" href="' +
            base() +
            '/third">' +
            L('Leave them part of the third', 'أوصِ لهم من الثلث') +
            '</a>');
    h += Z.law(r, res) + Z.differ(r);
    h +=
      '<div class="card pad0 st-c">' +
      act('ws-school', 'book', L('Madhhab', 'المذهب'), '', esc(Z.schoolName(r))) +
      act('ws-how', 'chart', L('How this was worked out', 'طريقة الحساب')) +
      (other ? act('', 'home', L('Who takes what', 'من يأخذ ماذا'), base() + '/things') : '') +
      '</div>';
    if (res.treasury ? over(res) === who('treasury') : res.radd && res.radd.spouseOnly)
      h +=
        '<div class="card ws-askit">' +
        ic('people', 's') +
        '<span>' +
        (res.treasury
          ? further() + ' ' + L('Ask a scholar to divide it.', 'واسأل عالمًا عن قسمته.')
          : L(
              'Ask a scholar first if there are daughters’ children, sisters’ children, or maternal uncles and aunts.',
              'اسأل عالمًا أولًا إن وُجد أولاد البنات أو أولاد الأخوات أو الأخوال والخالات.'
            )) +
        '</span></div>';
    h +=
      '<div class="ws-acts"><button type="button" class="btn sec" data-a="ws-share">' +
      ic('share', 's') +
      L('Share', 'مشاركة') +
      '</button>' +
      (other
        ? '<a class="btn sec" href="' + base() + '/family">' + ic('edit', 's') + L('Change', 'تعديل') + '</a>'
        : '<a class="btn sec" href="#/print/wasiyyah">' + ic('print', 's') + L('Print', 'طباعة') + '</a>') +
      '</div></div></div>';
    return h;
  }
  /* each of them by name, with what is theirs; and for one who has died since, an estate of their own */
  function named(g, pays, money) {
    var h = '';
    for (var i = 0; i < g.count; i++)
      h +=
        '<div class="ws-i ws-nm"><input class="input" data-ws="nm.' +
        g.key +
        '.' +
        i +
        '" value="' +
        esc((r.nm[g.key] || [])[i] || '') +
        '" maxlength="60" dir="auto" autocomplete="off" placeholder="' +
        esc(L('Name', 'الاسم')) +
        '" aria-label="' +
        esc(who(g.key, 1) + (g.count > 1 ? ' ' + A.fmtN(i + 1) : '')) +
        '"><b class="num">' +
        (money ? cash(pays[i]) : frac(g.each)) +
        '</b>' +
        '</div>';
    return (
      '<div class="ws-nms">' +
      h +
      '</div>' +
      (other
        ? '<button type="button" class="ws-all ws-since" data-a="ws-after" data-k="' +
          g.key +
          '" data-n="' +
          g.count +
          '">' +
          (g.count > 1
            ? L('One of them has also died', M.PEOPLE[g.key][2] === 'f' ? 'ماتت إحداهن بعده' : 'مات أحدهم بعده')
            : L('They have also died', M.PEOPLE[g.key][2] === 'f' ? 'ماتت بعده' : 'مات بعده')) +
          '</button>'
        : '')
    );
  }

  /* ---------- the first page ---------- */
  function summary(p) {
    if (p !== 'who' && r.none[p] && !W.filled(r, p)) return L('None', 'لا شيء');
    if (p === 'who') return r.sex ? esc(r.name || (r.sex === 'm' ? L('A man', 'رجل') : L('A woman', 'امرأة'))) : '';
    if (!W.filled(r, p)) return '';
    if (p === 'me') return esc(r.custodian);
    if (p === 'family')
      return Object.keys(heirs())
        .slice(0, 3)
        .map(function (k, i) {
          var n = r.fam[k];
          return n < 2
            ? esc(i && !A.ar() ? who(k, n).toLowerCase() : who(k, n))
            : A.ar()
              ? esc(who(k, n)) + ' (' + A.fmtN(n) + ')'
              : A.fmtN(n) + ' ' + esc(who(k, n).toLowerCase());
        })
        .join(L(', ', '، '));
    if (p === 'money') return cash(state().afterDebts);
    if (p === 'third') return cash(state().asked);
    if (p === 'trusts')
      return r.trusts
        .map(function (x) {
          return esc(x.n || x.who);
        })
        .filter(Boolean)
        .join(L(', ', '، '));
    if (p === 'janazah') return esc(r.bury || r.wash || r.lead || r.wishes).slice(0, 60);
    return esc(r.docs || r.message).slice(0, 60);
  }
  function rail(at) {
    var ps = parts(),
      n = ps.filter(ready).length,
      next = ps.filter(function (p) {
        return !ready(p);
      })[0],
      each = 100 / ps.length;
    return (
      (other && !at ? Z.estates() : '') +
      '<div class="ws-hero"><div class="ws-hx"><h1>' +
      (other ? L('Someone’s estate', 'قسمة تركة') : L('Your waṣiyyah', 'وصيتك')) +
      '</h1>' +
      (next
        ? '<a class="btn pri sm" href="' +
          base() +
          '/' +
          next +
          '">' +
          (n ? L('Continue', 'متابعة') : L('Begin', 'ابدأ')) +
          '</a>'
        : '<a class="btn pri sm" href="' + base() + '/shares">' + L('The shares', 'الأنصبة') + '</a>') +
      '</div><div class="wr wr-p"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      ps
        .map(function (p, i) {
          return (
            '<circle class="wr-a' +
            (ready(p) ? ' on' : '') +
            '" cx="60" cy="60" r="52" pathLength="100" style="stroke-dasharray:' +
            (each - 4.2) +
            ' 200;stroke-dashoffset:' +
            -(i * each + 2.1) +
            '"/>'
          );
        })
        .join('') +
      '</svg><div class="wr-m"><b class="num">' +
      A.fmtN(n) +
      '</b><small>' +
      L('of ', 'من ') +
      A.fmtN(ps.length) +
      '</small></div></div></div><nav class="card pad0 st-c ws-nav" aria-label="' +
      L('Parts', 'الأجزاء') +
      '">' +
      ps
        .map(function (p) {
          var s = summary(p);
          return (
            '<a class="st-r" href="' +
            base() +
            '/' +
            p +
            '"' +
            (p === at ? ' aria-current="page"' : '') +
            '>' +
            ic(PART[p][0], 's') +
            '<span>' +
            label(p) +
            '</span>' +
            (s ? '<small class="no-tr" dir="auto">' + s + '</small>' : '') +
            (ready(p) ? '<i class="ws-ok">' + ic('check', 'xs') + '</i>' : ic('right', 'xs')) +
            '</a>'
          );
        })
        .join('') +
      '</nav>'
    );
  }
  function act(a, icon, t, href, v) {
    return (
      (href ? '<a class="st-r" href="' + href + '">' : '<button type="button" class="st-r" data-a="' + a + '">') +
      ic(icon, 's') +
      '<span>' +
      t +
      '</span>' +
      (v ? '<small>' + v + '</small>' : '') +
      ic('right', 'xs') +
      (href ? '</a>' : '</button>')
    );
  }
  function overview() {
    var any = W.count(r) > 0 || (other && !!r.sex);
    return (
      (has() && r.sex ? glance(solve()) : '') +
      (other && !any ? '' : '<div class="card pad0 st-c' + (other ? '' : ' ws-tiles') + '">') +
      (other
        ? ''
        : act('', 'print', L('Print', 'طباعة'), '#/print/wasiyyah') +
          (any ? act('ws-seal', 'lock', L('Seal a copy for family', 'نسخة مختومة للأهل')) : '') +
          act('ws-open', 'upload', L('Open a sealed copy', 'فتح نسخة مختومة')) +
          act('', 'people', L('Divide someone’s estate', 'قسمة تركة'), '#/wasiyyah/other')) +
      (other && any ? act('ws-est-new', 'plus', L('Another estate', 'تركة أخرى')) : '') +
      (any ? act('ws-erase', 'trash', L('Erase', 'محو')) : '') +
      (other && !any ? '' : '</div>') +
      (other ? '' : chips(['bukhari:2738'])) +
      '<p class="faint small ws-here">' +
      ic('lock', 'xs') +
      L('Kept on this device only', 'محفوظة على هذا الجهاز فقط') +
      '</p>'
    );
  }
  function foot(p) {
    var ps = parts(),
      i = ps.indexOf(p),
      next = ps[i + 1];
    return (
      '<div class="ws-foot">' +
      (p !== 'me' && p !== 'who' && !W.filled(r, p)
        ? '<button type="button" class="btn ghost" data-a="ws-none" data-p="' +
          p +
          '">' +
          L('None', 'لا شيء') +
          '</button>'
        : '') +
      '<a class="btn pri" href="' +
      base() +
      (next ? '/' + next : other ? '/shares' : '') +
      '">' +
      (next ? L('Next', 'التالي') : other ? L('The shares', 'الأنصبة') : L('Done', 'تم')) +
      '</a></div>'
    );
  }
  var PAGE = {
    me: pMe,
    who: pWho,
    family: pFamily,
    money: pMoney,
    trusts: pTrusts,
    third: pThird,
    janazah: pJanazah,
    papers: pPapers,
    shares: pShares,
    things: Z.things
  };
  /* a phone set to larger letters enlarges every one of them, whatever its size here (Android's text zoom) */
  var big;
  function large() {
    if (big === undefined) {
      var s = document.createElement('span');
      s.style.cssText = 'position:absolute;font-size:100px';
      document.body.appendChild(s);
      big = parseFloat(getComputedStyle(s).fontSize) > 112;
      s.remove();
    }
    return big;
  }
  A.V.wasiyyah = function (a) {
    a = (a || []).slice();
    var o = a[0] === 'other';
    if (o) a.shift();
    load(o);
    var p = PAGE[a[0]] && (a[0] === 'shares' || (o && a[0] === 'things') || parts().indexOf(a[0]) >= 0) ? a[0] : '';
    return {
      still: 'ws' + (o ? '-o' : '') + '-' + (p || 'home'),
      html:
        (p
          ? p === 'things'
            ? A.back(L('The shares', 'الأنصبة'), base() + '/shares')
            : A.back(other ? L('The estate', 'التركة') : L('Waṣiyyah', 'الوصية'), base())
          : other
            ? A.back(L('Waṣiyyah', 'الوصية'), '#/wasiyyah')
            : A.back(A.T('Today'), '#/')) +
        '<div class="wsq' +
        (large() ? ' tz' : '') +
        '"><div class="ws ' +
        (p ? 'ws-in wp-' + p : 'ws-home') +
        '"><div class="ws-rail">' +
        rail(p) +
        '</div><div class="ws-main">' +
        (p
          ? '<header class="top"><div class="tt"><h1>' +
            (p === 'shares'
              ? other
                ? L('The shares', 'الأنصبة')
                : L('If it were today', 'لو كان اليوم')
              : p === 'things'
                ? L('Who takes what', 'من يأخذ ماذا')
                : label(p)) +
            '</h1></div></header>' +
            PAGE[p]() +
            (p === 'shares' || p === 'things' ? '' : foot(p))
          : overview()) +
        '</div></div></div>'
    };
  };

  /* ---------- what is pressed and typed ---------- */
  function again() {
    keep();
    A.N.haptic('tick');
    /* a sheet that is open stays: what was chosen in it is seen there at once */
    A.render({ keep: true, preserveSheets: true });
  }
  /* a percentage keeps its own two places, whatever the money */
  function fine(x) {
    return x && x.u === '%' ? 2 : undefined;
  }
  function live() {
    var st = state();
    ['own', 'due', 'debts', 'allah'].forEach(function (k) {
      var el = $('[data-live="' + k + '"]');
      if (el) el.textContent = r[k].length ? cash(sum(r[k])) : '';
    });
    var t = $('[data-live="total"]'),
      g = $('[data-live="gauge"]');
    if (t) t.outerHTML = total();
    if (g) g.outerHTML = gauge(st);
  }
  /* where a box of money is kept, and in which money */
  function slot(el) {
    var p = el.dataset.ws.split('.');
    return p.length === 1 ? [r, p[0]] : [(r[p[0]] || [])[+p[1]], p[2]];
  }
  /* While it is written in, a box holds the number alone: every mark in it is then the writer's own, and "12,5" is twelve and
     a half where "12,500" is twelve thousand. Left, it is set out again. */
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!r || !el.dataset || !el.dataset.ws || !el.hasAttribute('data-m')) return;
    var s = slot(el);
    if (!s[0]) return;
    var v = typed(s[0][s[1]], fine(s[0])).replace(/,/g, '');
    if (el.value === v) return;
    el.value = v;
    setTimeout(function () {
      if (document.activeElement === el && el.selectionStart === el.selectionEnd)
        el.setSelectionRange(el.value.length, el.value.length);
    }, 0);
  });
  document.addEventListener('focusout', function (e) {
    var el = e.target;
    if (!r || !el.dataset || !el.dataset.ws || !el.hasAttribute('data-m')) return;
    var s = slot(el);
    if (s[0]) el.value = typed(s[0][s[1]], fine(s[0]));
  });
  function read(v, x) {
    var d = fine(x);
    return typed(M.amount(v, d, !!(MONEY[r.cur] && MONEY[r.cur][4]), !!d), d);
  }
  document.addEventListener('input', function (e) {
    var el = e.target,
      k = el.dataset && el.dataset.ws;
    if (!k || !r) return;
    var p = k.split('.');
    if (p[0] === 'nm') {
      (r.nm[p[1]] = r.nm[p[1]] || [])[+p[2]] = el.value;
      for (var i = 0; i < r.nm[p[1]].length; i++) r.nm[p[1]][i] = r.nm[p[1]][i] || '';
      return keep();
    }
    if (p.length === 1) r[p[0]] = el.value;
    else if (r[p[0]] && r[p[0]][+p[1]]) r[p[0]][+p[1]][p[2]] = p[2] === 'v' ? read(el.value, r[p[0]][+p[1]]) : el.value;
    else return;
    if (k === 'funeral') r.funeral = read(el.value);
    keep();
    if (p[2] === 'v' || k === 'funeral') live();
  });
  A.acts['ws-sex'] = function (el) {
    r.sex = el.dataset.v;
    again();
  };
  A.acts['ws-all'] = function () {
    all = !all;
    again();
  };
  function count(k, n) {
    var was = r.fam[k] || 0,
      now = Math.max(0, Math.min(n, M.PEOPLE[k][3] === 'one' ? 1 : k === 'wife' ? 4 : 30)),
      lost = Math.min(r.lost[k] || 0, was),
      non = Math.min(r.non[k] || 0, was - lost),
      at = was - lost - non;
    /* one more, or one fewer, of those nothing was said about; they stand before the missing and those not Muslim */
    if (now === was + 1 && was)
      W.move(r, other, k, function (i) {
        return i >= at ? i + 1 : i;
      });
    else if (now === was - 1 && now) {
      var go = at ? at - 1 : 0;
      if (!at && lost) lost--;
      else if (!at) non--;
      W.move(r, other, k, function (i) {
        return i === go ? -1 : i > go ? i - 1 : i;
      });
    }
    if (now) r.fam[k] = now;
    else {
      lost = non = 0;
      delete r.fam[k];
    }
    [
      ['lost', lost],
      ['non', non]
    ].forEach(function (x) {
      if (x[1]) r[x[0]][k] = x[1];
      else delete r[x[0]][k];
    });
    delete r.none.family;
    sel = r.fam[k] ? k : '';
    again();
  }
  /* pressed once: there. One who can only be one is taken away by a second press; of the others, how many is asked */
  A.acts['ws-fam'] = function (el) {
    var k = el.dataset.k,
      n = r.fam[k] || 0;
    if (!n) count(k, 1);
    else if (M.PEOPLE[k][3] === 'one') count(k, 0);
    else {
      sel = sel === k ? '' : k;
      A.N.haptic('tick');
      A.rerender();
    }
  };
  A.acts['ws-n'] = function (el) {
    count(el.dataset.k, +el.dataset.n);
  };
  /* with a mouse: the heir pointed at stands out, in the tree and in the ring alike */
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    var q = e.target.closest('.wsq');
    if (!q) return;
    var at = e.target.closest('[data-h], .wn.on'),
      k = at ? at.dataset.h || at.dataset.k : '';
    if (q.dataset.at === k) return;
    q.dataset.at = k;
    q.querySelectorAll('.wr-a, .wn, [data-h]').forEach(function (x) {
      var mine = x.dataset.k || x.dataset.h || '';
      if (!mine && k) mine = x.classList.contains('wh-' + (TONE[k] || 6)) ? k : '-';
      x.classList.toggle('dim', !!k && mine !== k && (x.classList.contains('on') || !x.classList.contains('wn')));
    });
  });
  A.acts['ws-add'] = function (el) {
    var k = el.dataset.k,
      n = el.dataset.n || '';
    r[k].push(
      k === 'trusts'
        ? { n: n, v: '', who: '', at: '' }
        : k === 'third'
          ? { n: n, v: '', u: '%' }
          : k === 'own'
            ? { n: n, v: '', q: '', to: '' }
            : { n: n, v: '' }
    );
    delete r.none[k === 'trusts' || k === 'third' ? k : 'money'];
    again();
    var at = '[data-ws="' + k + '.' + (r[k].length - 1) + '.' + (n ? (k === 'trusts' ? 'who' : 'v') : 'n') + '"]';
    var box = $(at);
    if (box) box.focus({ preventScroll: false });
  };
  A.acts['ws-del'] = function (el) {
    var k = el.dataset.k,
      i = +el.dataset.i,
      row = r[k] && r[k][i];
    if (!row) return;
    var hasText = Object.keys(row).some(function (f) {
      return f !== 'u' && String(row[f] || '').trim();
    });
    function drop() {
      if (!r[k] || r[k][i] !== row) return;
      r[k].splice(i, 1);
      again();
    }
    if (!hasText) return drop();
    A.confirm(
      L('Remove this item?', 'حذف هذا البند؟'),
      String(row.n || row.who || row.v || L('It will be removed from this list.', 'سيُحذف من هذه القائمة.')),
      L('Remove', 'حذف'),
      drop,
      true
    );
  };
  A.acts['ws-unit'] = function (el) {
    var x = r.third[+el.dataset.i];
    x.u = x.u === '%' ? '' : '%';
    again();
  };
  A.acts['ws-consent'] = function () {
    r.consent = !r.consent;
    again();
  };
  A.acts['ws-willed'] = function () {
    r.willed = !r.willed;
    again();
  };
  A.acts['ws-none'] = function (el) {
    var ps = parts(),
      next = ps[ps.indexOf(el.dataset.p) + 1];
    r.none[el.dataset.p] = 1;
    keep();
    A.N.haptic('tick');
    A.go(base() + (next ? '/' + next : other ? '/shares' : ''));
  };
  /* every currency by name; found by its name, its letters, its sign or a country that uses it */
  A.acts['ws-cur'] = function () {
    var names = {},
      land = {},
      lang = A.ar() ? 'ar' : 'en';
    try {
      names = new Intl.DisplayNames([lang], { type: 'currency' });
      land = new Intl.DisplayNames([lang], { type: 'region' });
    } catch (e) {}
    function named(c) {
      return names.of ? names.of(c) : c;
    }
    var home = moneyOf(A.S.loc && A.S.loc.cc),
      all = Object.keys(MONEY)
        .map(function (c) {
          return {
            c: c,
            n: named(c),
            f: A.fold(
              [c, named(c), MONEY[c][0], MONEY[c][1]]
                .concat(
                  MONEY[c][3].split(' ').map(function (x) {
                    return land.of ? land.of(x) : x;
                  })
                )
                .join(' ')
            )
          };
        })
        .sort(function (a, b) {
          var x = (b.c === r.cur) - (a.c === r.cur) || (b.c === home) - (a.c === home);
          return x || a.n.localeCompare(b.n, lang);
        });
    A.sheet(
      L('Currency', 'العملة'),
      '<input class="input ws-find" type="search" autocomplete="off" dir="auto" placeholder="' +
        L('Currency or country', 'العملة أو البلد') +
        '" aria-label="' +
        L('Currency or country', 'العملة أو البلد') +
        '"><div class="card pad0 st-c ws-curs no-tr">' +
        all
          .map(function (x) {
            return (
              '<button type="button" class="st-r" data-c="' +
              x.c +
              '" aria-pressed="' +
              (x.c === r.cur) +
              '"><b><bdi>' +
              esc(sign(x.c)) +
              '</bdi></b><span>' +
              esc(x.n) +
              '</span><small>' +
              x.c +
              '</small><i class="ws-ok">' +
              (x.c === r.cur ? ic('check', 'xs') : '') +
              '</i></button>'
            );
          })
          .join('') +
        '</div><p class="ws-say ws-none" hidden>' +
        L('Nothing found', 'لا نتائج') +
        '</p>',
      {
        cls: 'ws-sh',
        mount: function (sh, o) {
          var rows = sh.querySelectorAll('[data-c]');
          $('.ws-find', sh).addEventListener('input', function (e) {
            var q = A.fold(e.target.value).trim(),
              n = 0;
            all.forEach(function (x, i) {
              var on = !q || x.f.indexOf(q) >= 0;
              rows[i].hidden = !on;
              if (on) n++;
            });
            $('.ws-curs', sh).hidden = !n;
            $('.ws-none', sh).hidden = !!n;
          });
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-c]');
            if (!b) return;
            o.close();
            if (other && r.id) W.money(r, b.dataset.c);
            r.cur = b.dataset.c;
            finely();
            again();
          });
        }
      }
    );
  };
  A.acts['ws-ev'] = function (el) {
    var k = el.dataset.k,
      g = A.grade(k),
      q = k.indexOf('quran:') === 0;
    A.sheet(
      esc(A.T(A.refLabel(k))),
      '<div class="ws-ev">' +
        A.said(k, '') +
        (q
          ? ''
          : '<div class="refs"><a href="' +
            A.saidUrl(k) +
            '" data-a="ext">' +
            ic('link', 'xs') +
            esc(A.T(A.refLabel(k))) +
            (g ? ' · ' + esc(A.T(g)) : '') +
            '</a></div>') +
        '</div>'
    );
  };
  /* as a picture, like everything else that is shared: of one's own family the shares alone, never what one owns */
  A.acts['ws-share'] = function () {
    var st = state(),
      res = solve(),
      pays = {},
      show = other && st.any,
      hundred = M.percents(res);
    M.allocate(res, st.net).forEach(function (x) {
      pays[x.key] = (pays[x.key] || 0n) + x.amt;
    });
    function build() {
      var name = other ? r.name || L('The shares', 'الأنصبة') : L('If it were today', 'لو كان اليوم'),
        say = function (f) {
          return f.d === 1n
            ? L('All', 'الكل')
            : (A.ar() && NAMED[f.n + '/' + f.d]) ||
                '\u2066' + A.fmtN(Number(f.n)) + '/' + A.fmtN(Number(f.d)) + '\u2069';
        },
        pct = function (k) {
          return '\u2066' + percent(hundred[k]) + '\u2069';
        },
        num = function (f) {
          return Number(f.n) / Number(f.d);
        },
        rows = res.groups
          .filter(function (g) {
            return g.share.n;
          })
          .map(function (g) {
            return {
              tone: +tone(g.key).replace(/\D/g, ''),
              name: who(g.key, g.count),
              n: g.count > 1 ? '× ' + A.fmtN(g.count) : '',
              note:
                g.count > 1
                  ? L('each ', M.PEOPLE[g.key][2] === 'f' ? 'لكل واحدة ' : 'لكل واحد ') +
                    (show
                      ? cash(pays[g.key] / BigInt(g.count))
                      : say(g.each || { n: g.share.n, d: g.share.d * BigInt(g.count) }))
                  : '',
              main: show ? cash(pays[g.key]) : say(g.share),
              side: show ? say(g.share) + ' · ' + pct(g.key) : pct(g.key),
              part: num(g.share)
            };
          }),
        refs = [];
      [
        ['held', L('Kept aside for now', 'موقوف حتى يتبيّن')],
        ['treasury', over(res)]
      ].forEach(function (x) {
        var f = res[x[0]];
        if (f)
          rows.push({
            tone: 0,
            name: x[1],
            n: '',
            note: '',
            main: show ? cash(pays[x[0]] || 0n) : say(f),
            side: show ? say(f) + ' · ' + pct(x[0]) : pct(x[0]),
            part: num(f)
          });
      });
      res.groups.forEach(function (g) {
        proof(g).forEach(function (k) {
          var t = A.T(A.refLabel(k));
          if (refs.indexOf(t) < 0) refs.push(t);
        });
      });
      return {
        title: name,
        kicker: other ? L('An estate divided', 'قسمة تركة') : L('Waṣiyyah', 'الوصية'),
        sum: show ? [L('For the heirs', 'للورثة'), cash(st.net)] : null,
        rows: rows,
        refs: [L('Madhhab: ', 'المذهب: ') + Z.schoolName(r)].concat(refs.slice(0, 4))
      };
    }
    A.openCardSheet({
      title: function () {
        return other ? r.name || L('The shares', 'الأنصبة') : L('If it were today', 'لو كان اليوم');
      },
      hue: 'gold',
      draw: function (fmt, k, opts) {
        return A.estateCard(build(), fmt, k, opts);
      },
      text: function () {
        var c = build();
        return A.withAppLink(
          c.title +
            '\n\n' +
            (c.sum ? c.sum.join(': ') + '\n' : '') +
            c.rows
              .map(function (x) {
                return x.name + (x.n ? ' ' + x.n : '') + ': ' + x.main + ' (' + x.side + ')';
              })
              .join('\n')
        );
      }
    });
  };
  A.acts['ws-erase'] = function () {
    var kin = other ? W.after(r.id) : [],
      sums = {};
    kin.forEach(function (x) {
      var v = using(x, came);
      if (v > 0n)
        sums[x.id] = {
          n: (L('From the estate of ', 'من تركة ') + (r.name || L('the first', 'الأول'))).slice(0, 120),
          v: using(x, function () {
            return typed(plain(v).replace(/\.0+$/, ''));
          })
        };
    });
    A.confirm(
      other ? L('Erase this estate?', 'محو هذه التركة؟') : L('Erase your waṣiyyah?', 'محو وصيتك؟'),
      (kin.length
        ? L('What came from it stays in the estate of ', 'ويبقى ما جاء منها في تركة ') +
          kin
            .map(function (x) {
              return x.name || L('one with no name yet', 'من لم يُكتب اسمه');
            })
            .join(L(' and ', ' و')) +
          '. '
        : '') + L('It cannot be brought back.', 'لا يمكن استرجاعها.'),
      L('Erase', 'محو'),
      function () {
        W.erase(other, sums);
        A.rerender();
      },
      true,
      L('Cancel', 'إلغاء')
    );
  };

  /* ---------- sealed ---------- */
  function printer(then) {
    A.loadChunk('print', function () {
      return A.print;
    }).then(then, function () {
      A.toast(L('Try again', 'حاول مرة أخرى'), 'info');
    });
  }
  function secret(id, name) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      name +
      '</label><input class="input" id="' +
      id +
      '" type="password" autocomplete="new-password" dir="ltr"></div>'
    );
  }
  A.acts['ws-seal'] = function () {
    A.sheet(
      L('Seal a copy for family', 'نسخة مختومة للأهل'),
      '<div class="col ws-f"><p class="muted small">' +
        L(
          'A file that opens anywhere with the passphrase. Give the file and the passphrase separately.',
          'ملف يُفتح في أي مكان بكلمة المرور. سلّم الملف وكلمة المرور كلًّا على حدة.'
        ) +
        '</p>' +
        secret('wsP1', L('Passphrase, 8 letters or more', 'كلمة المرور، ٨ أحرف فأكثر')) +
        secret('wsP2', L('Once more', 'مرة أخرى')) +
        '<div class="field"><label for="wsHint">' +
        L('A hint, if you like', 'تلميح إن شئت') +
        '</label><input class="input" id="wsHint" maxlength="120" dir="auto" autocomplete="off" value="' +
        esc((W.read() || W.blank()).hint) +
        '"></div>' +
        '<button type="button" class="btn pri" data-go>' +
        ic('lock', 's') +
        L('Save the file', 'حفظ الملف') +
        '</button></div>',
      {
        mount: function (sh, o) {
          $('[data-go]', sh).addEventListener('click', function (e) {
            var b = e.currentTarget,
              p = $('#wsP1', sh).value;
            if (p.length < 8)
              return (A.toast(L('Use 8 letters or more', 'استعمل ٨ أحرف فأكثر'), 'lock'), $('#wsP1', sh).focus());
            if (p !== $('#wsP2', sh).value)
              return (A.toast(L('The two do not match', 'الكلمتان مختلفتان'), 'lock'), $('#wsP2', sh).focus());
            b.disabled = true;
            printer(function () {
              load(false);
              r.hint = $('#wsHint', sh).value.trim();
              keep();
              A.print
                .sealWasiyyah(flat(), p, r)
                .then(function () {
                  /* whether it was saved is said when the device answers (v-profile.js, onExported) */
                  o.close();
                })
                .catch(function () {
                  b.disabled = false;
                  A.toast(L('This device cannot seal it', 'تعذّر الختم على هذا الجهاز'), 'info');
                });
            });
          });
        }
      }
    );
  };
  A.acts['ws-open'] = function () {
    A.N.importFile();
  };
  /* handed a file by the system (v-profile.js, onImport): is it one of ours? */
  A.will.opens = function (text) {
    if (String(text).indexOf('ADHKAR-WASIYYAH-V1') < 0) return false;
    A.sheet(
      L('Open a sealed copy', 'فتح نسخة مختومة'),
      '<div class="col ws-f">' +
        secret('wsP1', L('Passphrase', 'كلمة المرور')) +
        '<button type="button" class="btn pri" data-go>' +
        L('Open', 'فتح') +
        '</button></div>',
      {
        mount: function (sh, o) {
          $('[data-go]', sh).addEventListener('click', function (e) {
            var b = e.currentTarget;
            b.disabled = true;
            printer(function () {
              A.print
                .unsealWasiyyah(text, $('#wsP1', sh).value)
                .then(function (x) {
                  o.close();
                  if (!x)
                    return A.toast(L('Open this older file in a browser', 'افتح هذا الملف القديم في المتصفح'), 'info');
                  unsealed(W.clean(x));
                })
                .catch(function (e) {
                  b.disabled = false;
                  if (e && e.damaged)
                    A.toast(L('This file is damaged. Ask for it again.', 'الملف تالف، فاطلبه مرة أخرى.'), 'info');
                  else A.toast(L('The passphrase is not right', 'كلمة المرور غير صحيحة'), 'lock');
                });
            });
          });
        }
      }
    );
    return true;
  };

  /* opened: a relative's, to be read or divided, or one's own brought back */
  function unsealed(x) {
    function pick(k, icon, t) {
      return (
        '<button type="button" class="st-r" data-do="' +
        k +
        '">' +
        ic(icon, 's') +
        '<span>' +
        t +
        '</span>' +
        ic('right', 'xs') +
        '</button>'
      );
    }
    A.sheet(
      x.name ? esc(x.name) : L('A sealed copy', 'نسخة مختومة'),
      '<div class="card pad0 st-c">' +
        pick('read', 'book', L('Read it', 'قراءتها')) +
        pick('divide', 'people', L('They have died: divide the estate', 'توفي صاحبها: قسمة التركة')) +
        pick('mine', 'user', L('It is mine: keep it here', 'هي وصيتي: احفظها هنا')) +
        '</div>',
      {
        cls: 'ws-sh ws-got',
        mount: function (sh, o) {
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-do]');
            if (!b) return;
            if (b.dataset.do === 'read') return reading(x);
            if (b.dataset.do === 'divide') {
              var n = W.blank();
              ['name', 'sex', 'cur', 'sch', 'womb'].forEach(function (k) {
                n[k] = x[k];
              });
              ['fam', 'nm', 'pt', 'lost', 'non', 'own', 'due', 'debts', 'allah', 'third'].forEach(function (k) {
                n[k] = JSON.parse(JSON.stringify(x[k]));
              });
              n.willed = x.allah.length > 0;
              if (!W.add(n))
                return A.toast(
                  L('There is room for 40 estates. Erase one first.', 'تتسع لأربعين تركة، فامحُ واحدة أولًا.'),
                  'info'
                );
              o.close();
              A.go('#/wasiyyah/other/family');
              return A.rerender();
            }
            var put = function () {
                r = x;
                other = false;
                keep();
                A.toast(L('Your waṣiyyah is here', 'وصيتك هنا'), 'check');
                if (location.hash === '#/wasiyyah') A.rerender();
                else A.go('#/wasiyyah');
              },
              mine = W.read();
            o.close();
            if (mine && W.count(mine))
              A.confirm(
                L('Replace the one here?', 'استبدال الموجودة؟'),
                L('The waṣiyyah on this device will be replaced.', 'ستُستبدل الوصية التي على هذا الجهاز.'),
                L('Replace', 'استبدال'),
                put,
                false,
                L('Cancel', 'إلغاء')
              );
            else put();
          });
        }
      }
    );
  }
  function reading(x) {
    var was = other,
      f;
    other = false;
    try {
      f = using(x, function () {
        return flat(true);
      });
    } finally {
      other = was;
    }
    var h = [
      [L('Waṣī', 'الوصي'), [f.custodian, f.relation, f.phone].filter(Boolean).join(' · ')],
      [L('If they cannot', 'البديل عنه'), f.backupContact],
      [L('Guardian for young children', 'الوصي على الصغار'), f.guardian],
      [L('Janāzah', 'الجنازة'), f.janazah],
      [L('Debts', 'الديون'), f.debts],
      [L('Trusts to return', 'الأمانات'), f.trusts],
      [L('What they own', 'ما يملك'), f.owned],
      [L('Waṣiyyah', 'الوصية'), f.bequest],
      [L('Papers and keys', 'الأوراق والمفاتيح'), f.docs],
      [L('Message', 'الرسالة'), f.message]
    ]
      .filter(function (y) {
        return (y[1] || '').trim();
      })
      .map(function (y) {
        return '<section><h3>' + y[0] + '</h3><p class="no-tr" dir="auto">' + esc(y[1]) + '</p></section>';
      })
      .join('');
    A.sheet(
      x.name ? esc(x.name) : L('A sealed copy', 'نسخة مختومة'),
      '<div class="ws-rd">' + (f.date ? '<p class="faint small">' + esc(f.date) + '</p>' : '') + h + '</div>',
      { cls: 'ws-sh' }
    );
  }

  /* ---------- on paper: what print.js sets out ---------- */
  function rows(l, end) {
    return l
      .filter(function (x) {
        return (x.n || x.v || '').trim();
      })
      .map(function (x) {
        return (
          x.n +
          (x.v ? ': ' + (x.u === '%' ? '\u2066' + typed(x.v, 2) + '%\u2069' : cash(M.money(x.v))) : '') +
          (end || '')
        );
      });
  }
  function dated(iso) {
    return new Date(iso + 'T12:00:00').toLocaleDateString(A.ar() ? 'ar-EG' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
  /* theirs: another's record, already in hand; the fasts owed here are not theirs */
  function flat(theirs) {
    if (theirs !== true) load(false);
    var none = L('None', 'لا يوجد'),
      fasts = theirs !== true && A.qadaOwed ? A.qadaOwed().owed : 0,
      say = function (p, t) {
        return t || (r.none[p] ? none : '');
      };
    return {
      name: r.name,
      date: r.made ? dated(r.seen || r.made) : '',
      custodian: r.custodian,
      relation: r.relation,
      phone: r.phone,
      backupContact: r.backup,
      guardian: r.guardian,
      janazah: say(
        'janazah',
        [
          r.bury && L('Burial: ', 'الدفن: ') + r.bury,
          r.wash && L('Washing: ', 'الغسل: ') + r.wash,
          r.lead && L('Leading the prayer: ', 'الصلاة: ') + r.lead,
          r.wishes
        ]
          .filter(Boolean)
          .join('\n')
      ),
      debts: say(
        'money',
        rows(r.debts, L(' (I owe)', ' (عليّ)'))
          .concat(rows(r.allah, L(' (to Allah)', ' (لله)')))
          .concat(fasts && W.filled(r, 'money') ? [L('Fasts to make up: ', 'صيام القضاء: ') + A.fmtN(fasts)] : [])
          .concat(rows(r.due, L(' (owed to me)', ' (لي)')))
          .join('\n')
      ),
      owned: rows(r.own).join('\n'),
      trusts: say(
        'trusts',
        r.trusts
          .filter(function (x) {
            return (x.n + x.who + x.at).trim();
          })
          .map(function (x) {
            return [x.n, x.who, x.at].filter(Boolean).join(' · ');
          })
          .join('\n')
      ),
      bequest: say('third', rows(r.third).join('\n')),
      docs: r.docs,
      message: r.message,
      hint: r.hint,
      shares: paper()
    };
  }
  function paper() {
    if (!r.sex || !has()) return '';
    var res = solve();
    return (
      '<table class="was-tbl was-sh"><thead><tr><th>' +
      L('Heir', 'الوارث') +
      '</th><th>' +
      L('Share', 'النصيب') +
      '</th><th>' +
      L('Each', 'لكل واحد') +
      '</th><th>' +
      L('Why', 'السبب') +
      '</th><th>' +
      L('Source', 'الدليل') +
      '</th></tr></thead><tbody>' +
      res.groups
        .map(function (g) {
          return (
            '<tr><td>' +
            esc(who(g.key, g.count)) +
            (g.count > 1 ? ' ×' + A.fmtN(g.count) : '') +
            '</td><td>' +
            frac(g.share) +
            '</td><td>' +
            (g.count > 1 ? frac(g.each) : '') +
            '</td><td>' +
            why(g, res) +
            '</td><td>' +
            proof(g)
              .map(function (k) {
                return esc(A.T(A.refLabel(k)));
              })
              .join(L(', ', '، ')) +
            '</td></tr>'
          );
        })
        .join('') +
      (res.held
        ? '<tr><td>' +
          L('Kept aside for now', 'موقوف حتى يتبيّن') +
          '</td><td>' +
          frac(res.held) +
          '</td><td></td><td></td><td></td></tr>'
        : '') +
      '</tbody></table><p class="was-by">' +
      L('Madhhab: ', 'المذهب: ') +
      esc(Z.schoolName(r)) +
      '</p>'
    );
  }
  A.will.kit = {
    rec: function () {
      return r;
    },
    other: function () {
      return other;
    },
    base: base,
    who: who,
    over: over,
    person: person,
    frac: frac,
    cash: cash,
    typed: typed,
    tone: tone,
    chip: chip,
    has: has,
    heirs: heirs,
    state: state,
    reckon: reckon,
    using: using,
    keep: keep,
    again: again
  };
  A.will.flat = flat;
  A.will.solve = function (rec) {
    r = rec;
    other = false;
    return solve();
  };
  A.will.why = why;
  A.will.barred = barred;
})();
