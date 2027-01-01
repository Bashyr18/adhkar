/* The waṣiyyah, one part at a time, and the shares of an estate. js/will.js keeps the record; js/mirath.js reckons the shares
   (held to account by tools/mirath-test.js and, in another way, tools/mirath_second.py). Two records use these pages: the
   person's own, and the estate of someone who has died (#/wasiyyah/other), which are never mixed. */
(function () {
  'use strict';
  var A = window.A,
    M = window.Mirath,
    W = A.will,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    L = function (en, ar) {
      return A.ar() ? ar : en;
    },
    r = null,
    other = false,
    all = false;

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
  /* a quiet tone for each heir, the same wherever they are shown (will.css) */
  var HUES = [1, 2, 3, 4, 5, 6, 7, 8];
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
  var CC = {
      GB: 'GBP',
      NG: 'NGN',
      US: 'USD',
      SA: 'SAR',
      AE: 'AED',
      PK: 'PKR',
      IN: 'INR',
      BD: 'BDT',
      MY: 'MYR',
      ID: 'IDR',
      KE: 'KES',
      EG: 'EGP',
      TR: 'TRY',
      CA: 'CAD',
      AU: 'AUD',
      GH: 'GHS',
      ZA: 'ZAR',
      QA: 'QAR',
      KW: 'KWD',
      MA: 'MAD'
    },
    SIGN = {
      GBP: '£',
      NGN: '₦',
      USD: '$',
      EUR: '€',
      SAR: 'SAR',
      AED: 'AED',
      PKR: 'Rs',
      INR: '₹',
      BDT: '৳',
      MYR: 'RM',
      IDR: 'Rp',
      KES: 'KSh',
      EGP: 'E£',
      TRY: '₺',
      CAD: 'C$',
      AUD: 'A$',
      GHS: 'GH₵',
      ZAR: 'R',
      QAR: 'QAR',
      KWD: 'KWD',
      MAD: 'MAD'
    };
  function load(o) {
    var S = A.S;
    other = !!o;
    r = W.read(other) || W.blank();
    if (!other) {
      if (!r.sex && (S.profile.gender === 'm' || S.profile.gender === 'f')) r.sex = S.profile.gender;
      if (!r.name) r.name = S.profile.name || '';
    }
    if (!SIGN[r.cur]) r.cur = CC[S.loc && S.loc.cc] || 'USD';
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
    return m / 100n + '.' + String(m % 100n).padStart(2, '0');
  }
  function state() {
    var gross = sum(r.own) + sum(r.due),
      base = {
        assets: plain(gross),
        funeral: other ? r.funeral : 0,
        debts: plain(sum(r.debts)),
        allahDebts: plain(sum(r.allah)),
        bequest: 0
      },
      st = M.settle(base),
      left = st.afterDebts,
      asked = r.third.reduce(function (t, i) {
        var v = M.money(i.v);
        if (v <= 0n) return t;
        return t + (i.u === '%' ? (left * v) / 10000n : v);
      }, 0n);
    base.bequest = plain(asked);
    base.bequestConsent = other && r.consent;
    st = M.settle(base);
    st.asked = asked;
    st.any = gross > 0n;
    return st;
  }
  function heirs() {
    var c = {};
    Object.keys(r.fam).forEach(function (k) {
      if (M.PEOPLE[k] && !(k === 'husband' && r.sex !== 'f') && !(k === 'wife' && r.sex !== 'm')) c[k] = r.fam[k];
    });
    return c;
  }
  function solve() {
    return M.solve(heirs(), r.sex || 'm', { grandfather: r.gf, mushtarakah: r.mu });
  }
  function cash(m) {
    var neg = m < 0n;
    if (neg) m = -m;
    var c = Number(m % 100n),
      t = A.fmtN(Number(m / 100n)) + (c ? L('.', '٫') + (c < 10 ? A.fmtN(0) : '') + A.fmtN(c) : ''),
      s = SIGN[r.cur];
    return '\u2066' + (neg ? '−' : '') + s + (s.length > 2 ? '\u00a0' : '') + t + '\u2069';
  }
  function typed(v) {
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
      (p.length > 1 && p[1] ? '.' + p[1].slice(0, 2) : '')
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
  function why(g, res) {
    var k = g.key,
      n = g.count,
      two = L('Each man has the share of two women.', 'للذكر مثل حظ الأنثيين.'),
      rest = L('What remains after the fixed shares.', 'الباقي بعد الفروض.'),
      child = hadChild();
    if (SIB.test(k) && r.gf === 'zayd' && withSiblings())
      return L('They share with the grandfather.', 'يقاسمون الجد.') + (paired(res, k) ? ' ' + two : '');
    if (k === 'husband' || k === 'wife')
      return g.radd && res.radd && res.radd.spouseOnly
        ? L('The fixed share, and what remains, as there is no other heir.', 'الفرض، والباقي إذ لا وارث غيره.')
        : child
          ? L('There are children.', 'لوجود الفرع الوارث.')
          : L('There are no children.', 'لعدم الفرع الوارث.');
    if (k === 'mother')
      return res.umariyyah
        ? L('A third of what the spouse leaves.', 'ثلث الباقي بعد نصيب أحد الزوجين.')
        : child
          ? L('There are children.', 'لوجود الفرع الوارث.')
          : g.fard && g.fard.d === 6n
            ? L('There are two or more brothers or sisters.', 'لوجود جمع من الإخوة.')
            : L('No children, and not two brothers or sisters.', 'لعدم الفرع الوارث والجمع من الإخوة.');
    if (k === 'gmFather' || k === 'gmMother')
      return g.fard && g.fard.d > 6n
        ? L('The grandmothers share a sixth.', 'تشترك الجدتان في السدس.')
        : L('A grandmother’s sixth.', 'سدس الجدة.');
    if (k === 'father' || k === 'grandfather') {
      if (k === 'grandfather' && r.gf === 'zayd' && withSiblings())
        return L('The best for him: a brother’s share, a third, or a sixth.', 'الأحظّ له: المقاسمة أو الثلث أو السدس.');
      return g.kind === 'asaba'
        ? rest
        : g.residue
          ? L('A sixth, and what remains.', 'السدس والباقي.')
          : L('There are children.', 'لوجود الفرع الوارث.');
    }
    if (g.kind === 'asaba') {
      if (/^(son|sonSon|fullBrother|patBrother)$/.test(k) || /^(daughter|sonDaughter)$/.test(k))
        return paired(res, k) ? rest + ' ' + two : rest;
      if (k === 'fullSister' || k === 'patSister')
        return paired(res, k)
          ? rest + ' ' + two
          : child
            ? L('With daughters, sisters take what remains.', 'الأخوات مع البنات عصبة.')
            : rest;
      return L('The nearest man through the father takes what remains.', 'الباقي لأولى رجل ذكر.');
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
    return (r.fam.matBrother || 0) + (r.fam.matSister || 0);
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
  function barred(b) {
    if (b.by[0] === 'sharers') return L('The fixed shares leave nothing.', 'استغرقت الفروض التركة.');
    var by = b.by
      .filter(function (k) {
        return WHO[k];
      })
      .slice(0, 2)
      .map(function (k) {
        return A.ar() ? who(k, 1) : who(k, r.fam[k] > 1 ? 2 : 1).toLowerCase();
      });
    if (!by.length) return L('There are children.', 'لوجود الفرع الوارث.');
    return A.ar() ? 'لوجود ' + by.join(' و') + '.' : 'The ' + by.join(' and ') + ' come first.';
  }
  function chips(keys) {
    return (
      '<div class="refs ws-refs">' +
      keys
        .map(function (k) {
          return (
            '<button type="button" data-a="ws-ev" data-k="' +
            k +
            '">' +
            ic('book', 'xs') +
            esc(A.T(A.refLabel(k))) +
            '</button>'
          );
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
  function bar(res) {
    var i = 0;
    return (
      '<div class="ws-bar" role="img" aria-label="' +
      esc(L('The shares', 'الأنصبة')) +
      '">' +
      res.groups
        .map(function (g) {
          return (
            '<i class="wh-' +
            HUES[i++ % 8] +
            '" style="flex-grow:' +
            Number((g.share.n * 10000n) / g.share.d) +
            '"></i>'
          );
        })
        .join('') +
      (res.treasury
        ? '<i class="ws-none" style="flex-grow:' + Number((res.treasury.n * 10000n) / res.treasury.d) + '"></i>'
        : '') +
      '</div>'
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
      (A.S.profile.gender === 'm' || A.S.profile.gender === 'f' ? '' : sexes()) +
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
  function pWho() {
    return '<div class="card col ws-f">' + sexes() + field('name', L('Name', 'الاسم')) + '</div>';
  }
  var GROUPS = [
    ['home', 'Spouse and children', 'الزوج والأولاد', ['husband', 'wife', 'son', 'daughter']],
    ['parents', 'Parents', 'الوالدان', ['father', 'mother']],
    ['grand', 'A son’s children', 'أولاد الابن', ['sonSon', 'sonDaughter']],
    ['elders', 'Grandparents', 'الأجداد', ['grandfather', 'gmFather', 'gmMother']],
    [
      'sib',
      'Brothers and sisters',
      'الإخوة والأخوات',
      ['fullBrother', 'fullSister', 'patBrother', 'patSister', 'matBrother', 'matSister']
    ],
    [
      'far',
      'Further men',
      'العصبة الأبعد',
      ['fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin']
    ]
  ];
  /* only those who could change something in this family are asked about; the rest wait behind a button */
  function asked(g, k) {
    var f = heirs(),
      male = f.son || f.sonSon,
      child = hadChild();
    if (g === 'home') return k === 'husband' ? r.sex === 'f' : k === 'wife' ? r.sex === 'm' : true;
    if (g === 'parents') return true;
    if (g === 'grand') return !f.son;
    if (g === 'elders') return k === 'grandfather' ? !f.father : k === 'gmFather' ? !f.mother && !f.father : !f.mother;
    if (g === 'sib') {
      if (male) return false;
      if (f.father) return !!f.mother && !child;
      if (/^mat/.test(k)) return !child;
      return !(f.grandfather && r.gf === 'father') || (!!f.mother && !child);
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
  function pFamily() {
    var res = has() ? solve() : null,
      got = {},
      out = {},
      hid = 0,
      h = '';
    if (res) {
      res.groups.forEach(function (g, i) {
        got[g.key] = [g, HUES[i % 8]];
      });
      res.blocked.forEach(function (b) {
        out[b.key] = b;
      });
    }
    if (!r.sex) h += '<div class="card col ws-f"><b>' + L('You are', 'أنت') + '</b>' + sexes() + '</div>';
    else
      h +=
        '<p class="ws-say">' +
        (other
          ? L('Muslim relatives alive at the death', 'الأقارب المسلمون الأحياء عند الوفاة')
          : L('Muslim relatives who are alive', 'الأقارب المسلمون الأحياء')) +
        '</p>';
    if (r.sex)
      GROUPS.forEach(function (gp) {
        var ks = gp[3].filter(function (k) {
          if ((k === 'husband' && r.sex !== 'f') || (k === 'wife' && r.sex !== 'm')) return false;
          if (asked(gp[0], k) || r.fam[k]) return true;
          hid++;
          return all;
        });
        if (!ks.length) return;
        h +=
          '<h3 class="ws-gh">' +
          L(gp[1], gp[2]) +
          '</h3><div class="ws-people">' +
          ks
            .map(function (k) {
              return tile(k, got[k], out[k]);
            })
            .join('') +
          '</div>';
      });
    if (hid || all)
      h +=
        '<button type="button" class="btn ghost sm ws-all" data-a="ws-all">' +
        (all ? L('Show who matters here', 'أظهر المؤثّرين فقط') : L('Show all relatives', 'أظهر كل الأقارب')) +
        '</button>';
    if (res) h += glance(res);
    return h;
  }
  function tile(k, got, out) {
    var n = r.fam[k] || 0,
      one = M.PEOPLE[k][3] === 'one',
      max = k === 'wife' ? 4 : 30,
      body =
        '<span class="ws-hd wh-' +
        (got ? got[1] : 0) +
        '">' +
        ic('user', 's') +
        '</span><span class="ws-nm">' +
        esc(who(k, n)) +
        (n ? '<small>' + (got ? frac(got[0].share) : L('No share', 'لا يرث')) + '</small>' : '') +
        '</span>';
    if (!n || one)
      return (
        '<button type="button" class="ws-p' +
        (n ? ' on' : '') +
        (out ? ' out' : '') +
        '" data-a="ws-fam" data-k="' +
        k +
        '" data-n="' +
        (n ? 0 : 1) +
        '" aria-pressed="' +
        !!n +
        '">' +
        body +
        '<span class="ws-ck">' +
        ic(n ? 'check' : 'plus', 's') +
        '</span></button>'
      );
    return (
      '<div class="ws-p on' +
      (out ? ' out' : '') +
      '" data-k="' +
      k +
      '">' +
      body +
      '<span class="stepper"><button type="button" data-a="ws-fam" data-k="' +
      k +
      '" data-n="' +
      (n - 1) +
      '" aria-label="' +
      L('Fewer', 'أقل') +
      '">' +
      ic('minus', 's') +
      '</button><b class="num">' +
      A.fmtN(n) +
      '</b><button type="button" data-a="ws-fam" data-k="' +
      k +
      '" data-n="' +
      (n + 1) +
      '"' +
      (n >= max ? ' disabled' : '') +
      ' aria-label="' +
      L('More', 'أكثر') +
      '">' +
      ic('plus', 's') +
      '</button></span></div>'
    );
  }
  function glance(res) {
    return (
      '<a class="card press ws-glance" href="' +
      base() +
      '/shares"><div class="row"><b class="grow">' +
      (other ? L('The shares', 'الأنصبة') : L('If it were today', 'لو كان اليوم')) +
      '</b>' +
      ic('right', 's') +
      '</div>' +
      bar(res) +
      '<div class="ws-key">' +
      res.groups
        .map(function (g, i) {
          return '<span class="wh-' + HUES[i % 8] + '">' + esc(who(g.key, g.count)) + ' ' + frac(g.share) + '</span>';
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
      '</b></div>' +
      (note ? '<p class="faint small">' + note + '</p>' : '') +
      rows
        .map(function (x, i) {
          return (
            '<div class="ws-i"><input class="input" data-ws="' +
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
            SIGN[r.cur] +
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
      quick(k) +
      '</section>'
    );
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
  function quick(k, names) {
    var used = r[k].map(function (x) {
      return x.n;
    });
    return (
      '<div class="ws-q">' +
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
        .join('') +
      '<button type="button" class="ws-new" data-a="ws-add" data-k="' +
      k +
      '" data-n="">' +
      ic('plus', 's') +
      L('Add', 'أضف') +
      '</button></div>'
    );
  }
  function pMoney() {
    var fasts = !other && A.qadaOwed ? A.qadaOwed().owed : 0;
    return (
      '<div class="card ws-ls">' +
      list(
        'own',
        other ? L('What they owned', 'ما كان يملك') : L('What you own', 'ما تملك'),
        other
          ? L('Only their own part of what was shared', 'نصيبه وحده مما هو مشترك')
          : L('Only your own part of what is shared', 'نصيبك وحدك مما هو مشترك')
      ) +
      list('due', other ? L('Owed to them', 'ما له عند الناس') : L('Owed to you', 'ما لك عند الناس')) +
      '</div><div class="card ws-ls">' +
      (other
        ? '<section class="ws-l"><div class="ws-i ws-one"><h3 class="grow">' +
          L('Funeral', 'تجهيز الجنازة') +
          '</h3><label class="ws-m"><i>' +
          SIGN[r.cur] +
          '</i><input data-ws="funeral" data-m value="' +
          esc(typed(r.funeral)) +
          '" inputmode="decimal" maxlength="18" autocomplete="off" placeholder="0" dir="ltr" aria-label="' +
          L('Funeral', 'تجهيز الجنازة') +
          '"></label></div></section>'
        : '') +
      list('debts', L('Debts to people', 'ديون للناس')) +
      list('allah', L('Debts to Allah', 'ديون لله')) +
      (fasts
        ? '<div class="ws-fast">' +
          ic('moonstar', 's') +
          '<span class="grow">' +
          L('Fasts to make up', 'صيام القضاء') +
          '</span><b class="num">' +
          A.fmtN(fasts) +
          '</b></div>'
        : '') +
      '</div>' +
      total() +
      chips(['quran:4:11', 'bukhari:1852'])
    );
  }
  function total() {
    var st = state();
    return (
      '<div class="card ws-total" data-live="total">' +
      '<div class="row"><span class="grow">' +
      L('Left after debts', 'الباقي بعد الديون') +
      '</span><b class="num">' +
      cash(st.afterDebts) +
      '</b></div>' +
      (st.insolvent
        ? '<p class="small ws-warn">' +
          L('The debts are more than what is left. They are paid first.', 'الديون أكثر من التركة، وهي مقدَّمة.') +
          '</p>'
        : '') +
      '<button type="button" class="ws-cur" data-a="ws-cur">' +
      r.cur +
      ic('down', 'xs') +
      '</button></div>'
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
      L('A third', 'الثلث') +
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
            '<div class="ws-i"><input class="input" data-ws="third.' +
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
            (x.u === '%' ? '%' : SIGN[r.cur]) +
            '</button><input data-ws="third.' +
            i +
            '.v" data-m value="' +
            esc(typed(x.v)) +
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
  function pShares() {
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
      '<div class="card ws-top"><div class="ws-sum"><span>' +
      L('For the heirs', 'للورثة') +
      '</span><b class="num">' +
      (money
        ? cash(st.net)
        : A.fmtN(
            res.groups.reduce(function (n, g) {
              return n + g.count;
            }, 0)
          )) +
      '</b></div>' +
      bar(res) +
      (money
        ? '<div class="ws-lines">' +
          [
            [other ? L('Left behind', 'التركة') : L('Owned and owed to you', 'ما لك'), st.gross],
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
        : '') +
      '</div><div class="card pad0 ws-heirs">' +
      res.groups
        .map(function (g, i) {
          return (
            '<details class="ws-h wh-' +
            HUES[i % 8] +
            '"><summary><i></i><span class="grow"><b>' +
            esc(who(g.key, g.count)) +
            (g.count > 1 ? ' <small>×' + A.fmtN(g.count) + '</small>' : '') +
            '</b>' +
            (money && g.count > 1
              ? '<small>' + L('each', 'لكل واحد') + ' ' + cash(pays[g.key][pays[g.key].length - 1]) + '</small>'
              : g.count > 1
                ? '<small>' + L('each', 'لكل واحد') + ' ' + frac(g.each) + '</small>'
                : '') +
            '</span><span class="ws-amt">' +
            frac(g.share) +
            (money ? '<b class="num">' + cash(tot(g.key)) + '</b>' : '') +
            '</span>' +
            ic('down', 'xs') +
            '</summary><div class="ws-why"><p>' +
            why(g, res) +
            (g.radd && !(res.radd && res.radd.spouseOnly)
              ? ' ' + L('What was left over returns to the sharers.', 'ويُردّ الباقي على أصحاب الفروض.')
              : '') +
            (res.awl
              ? ' ' + L('All are reduced alike, as the shares pass the whole.', 'وعالت المسألة فنقص الجميع بالنسبة.')
              : '') +
            '</p>' +
            chips(proof(g)) +
            '</div></details>'
          );
        })
        .join('') +
      (res.treasury
        ? '<div class="ws-h"><div class="ws-row"><i></i><span class="grow"><b>' +
          who('treasury') +
          '</b></span><span class="ws-amt">' +
          frac(res.treasury) +
          '</span></div></div>'
        : '') +
      '</div>';
    if (res.blocked.length)
      h +=
        head(L('No share here', 'لا يرثون هنا')) +
        '<div class="card pad0">' +
        res.blocked
          .map(function (b) {
            return (
              '<div class="set"><div class="grow"><div class="t">' +
              esc(who(b.key, b.count)) +
              '</div><div class="s">' +
              esc(barred(b)) +
              '</div></div></div>'
            );
          })
          .join('') +
        '</div>' +
        (other
          ? ''
          : '<a class="btn ghost ws-all" href="' +
            base() +
            '/third">' +
            ic('give', 's') +
            L('Leave them part of the third', 'أوصِ لهم من الثلث') +
            '</a>');
    h += choices(res);
    if (res.treasury || (res.radd && res.radd.spouseOnly))
      h +=
        '<div class="card ws-askit">' +
        ic('people', 's') +
        '<span>' +
        L(
          'Ask a scholar first if there are daughters’ children, sisters’ children, or maternal uncles and aunts.',
          'اسأل عالمًا أولًا إن وُجد أولاد البنات أو أولاد الأخوات أو الأخوال والخالات.'
        ) +
        '</span></div>';
    h +=
      '<div class="ws-two ws-acts"><button type="button" class="btn sec" data-a="ws-share">' +
      ic('share', 's') +
      L('Share', 'مشاركة') +
      '</button>' +
      (other
        ? '<a class="btn sec" href="' + base() + '/family">' + ic('edit', 's') + L('Change', 'تعديل') + '</a>'
        : '<a class="btn sec" href="#/print/wasiyyah">' + ic('print', 's') + L('Print', 'طباعة') + '</a>') +
      '</div>';
    return h;
  }
  function choices(res) {
    var f = heirs(),
      h = '';
    function two(act, t, cur, o) {
      return (
        '<div class="card col ws-ch"><b>' +
        t +
        '</b><div class="seg">' +
        o
          .map(function (x) {
            return (
              '<button type="button" data-a="' +
              act +
              '" data-v="' +
              x[0] +
              '" aria-pressed="' +
              (cur === x[0]) +
              '">' +
              x[1] +
              '</button>'
            );
          })
          .join('') +
        '</div><small class="faint">' +
        o.filter(function (x) {
          return x[0] === cur;
        })[0][2] +
        '</small></div>'
      );
    }
    if (withSiblings())
      h += two('ws-gf', L('Grandfather with brothers and sisters', 'الجد مع الإخوة'), r.gf, [
        ['father', L('He comes first', 'يحجبهم'), L('Abū Bakr and Ibn ʿAbbās', 'أبو بكر وابن عباس')],
        ['zayd', L('They share', 'يقاسمهم'), L('Zayd ibn Thābit', 'زيد بن ثابت')]
      ]);
    if (
      r.sex === 'f' &&
      f.husband &&
      (f.mother || f.gmFather || f.gmMother) &&
      mats() > 1 &&
      f.fullBrother &&
      !f.father &&
      !f.grandfather &&
      !hadChild()
    )
      h += two('ws-mu', L('Full brothers when nothing is left', 'الأشقاء إذا لم يبق شيء'), r.mu, [
        ['none', L('No share', 'لا شيء لهم'), L('ʿAlī', 'علي')],
        [
          'share',
          L('They share the third', 'يشتركون في الثلث'),
          L('ʿUmar, in his later judgement, and Zayd', 'عمر في قضائه الأخير وزيد')
        ]
      ]);
    return h ? head(L('Where the Companions differed', 'ما اختلف فيه الصحابة')) + h : '';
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
  function art() {
    return (
      '<svg class="ws-art" viewBox="0 0 120 130" aria-hidden="true"><defs><linearGradient id="wsP" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e9dcc2"/></linearGradient><radialGradient id="wsS" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#f6dfa8"/><stop offset=".55" stop-color="#cf9f4b"/><stop offset="1" stop-color="#8d6326"/></radialGradient></defs>' +
      '<path d="M22 126V48C22 26 38 15 60 4c22 11 38 22 38 44v78z" fill="url(#wsP)"/><path d="M28 121V49c0-18 13-28 32-38 19 10 32 20 32 38v72z" fill="none" stroke="#b98f48" stroke-width=".9" opacity=".7"/>' +
      '<g stroke="#8b7a5c" stroke-width="2.1" stroke-linecap="round" opacity=".5"><path d="M42 54h36M38 65h44M38 76h44M38 87h25"/></g>' +
      '<circle cx="80" cy="101" r="15" fill="url(#wsS)"/><path d="M80 91l2.8 4.3 5-1.1-1.1 5L91 102l-4.3 2.8 1.1 5-5-1.1L80 113l-2.8-4.3-5 1.1 1.1-5L69 102l4.3-2.8-1.1-5 5 1.1z" fill="none" stroke="#6d4a17" stroke-width="1.1" stroke-linejoin="round" opacity=".75"/></svg>'
    );
  }
  function rail(at) {
    var ps = parts(),
      n = ps.filter(ready).length,
      next = ps.filter(function (p) {
        return !ready(p);
      })[0];
    return (
      '<div class="card ws-hero"><div class="ws-hx"><span class="eyebrow">' +
      (other ? L('Farāʾiḍ', 'الفرائض') : L('Waṣiyyah', 'الوصية')) +
      '</span><h1>' +
      (other ? L('An estate', 'تركة') : L('Your waṣiyyah', 'وصيتك')) +
      '</h1><div class="ws-seg" role="img" aria-label="' +
      n +
      ' / ' +
      ps.length +
      '">' +
      ps
        .map(function (p) {
          return '<i' + (ready(p) ? ' class="on"' : '') + '></i>';
        })
        .join('') +
      '</div><div class="ws-go">' +
      (next
        ? '<a class="btn pri sm" href="' +
          base() +
          '/' +
          next +
          '">' +
          (n ? L('Continue', 'متابعة') : L('Begin', 'ابدأ')) +
          '</a>'
        : '<a class="btn pri sm" href="' + base() + '/shares">' + L('The shares', 'الأنصبة') + '</a>') +
      '<span class="num">' +
      A.fmtN(n) +
      ' / ' +
      A.fmtN(ps.length) +
      '</span></div></div>' +
      art() +
      '</div><nav class="card pad0 ws-nav" aria-label="' +
      L('Parts', 'الأجزاء') +
      '">' +
      ps
        .map(function (p) {
          var s = summary(p);
          return (
            '<a class="set" href="' +
            base() +
            '/' +
            p +
            '"' +
            (p === at ? ' aria-current="page"' : '') +
            '><span class="badge b-s h-gold">' +
            ic(PART[p][0], 's') +
            '</span><div class="grow"><div class="t">' +
            label(p) +
            '</div>' +
            (s ? '<div class="s clamp1">' + s + '</div>' : '') +
            '</div><span class="' +
            (ready(p) ? 'ws-ok' : 'faint') +
            '">' +
            ic(ready(p) ? 'check' : 'right', 's') +
            '</span></a>'
          );
        })
        .join('') +
      '</nav>'
    );
  }
  function act(a, icon, t, href) {
    return (
      (href ? '<a class="set" href="' + href + '">' : '<button type="button" class="set" data-a="' + a + '">') +
      '<span class="badge b-s h-gold">' +
      ic(icon, 's') +
      '</span><span class="grow"><span class="t">' +
      t +
      '</span></span><span class="faint">' +
      ic('right', 's') +
      '</span>' +
      (href ? '</a>' : '</button>')
    );
  }
  function overview() {
    var any = W.count(r) > 0 || (other && !!r.sex);
    return (
      (has() && r.sex ? glance(solve()) : '') +
      (other && !any ? '' : '<div class="card pad0">') +
      (other
        ? ''
        : act('', 'print', L('Print', 'طباعة'), '#/print/wasiyyah') +
          (any ? act('ws-seal', 'lock', L('Seal a copy for family', 'نسخة مختومة للأهل')) : '') +
          act('ws-open', 'upload', L('Open a sealed copy', 'فتح نسخة مختومة')) +
          act('', 'people', L('Divide someone’s estate', 'قسمة تركة'), '#/wasiyyah/other')) +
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
    shares: pShares
  };
  A.V.wasiyyah = function (a) {
    a = (a || []).slice();
    var o = a[0] === 'other';
    if (o) a.shift();
    load(o);
    var p = PAGE[a[0]] && (a[0] === 'shares' || parts().indexOf(a[0]) >= 0) ? a[0] : '';
    return {
      still: 'ws' + (o ? '-o' : '') + '-' + (p || 'home'),
      html:
        (p
          ? A.back(other ? L('The estate', 'التركة') : L('Waṣiyyah', 'الوصية'), base())
          : other
            ? A.back(L('Waṣiyyah', 'الوصية'), '#/wasiyyah')
            : A.back(A.T('Today'), '#/')) +
        '<div class="ws ' +
        (p ? 'ws-in' : 'ws-home') +
        '"><div class="ws-rail">' +
        rail(p) +
        '</div><div class="ws-main">' +
        (p
          ? '<header class="top"><div class="tt"><h1>' +
            (p === 'shares' ? (other ? L('The shares', 'الأنصبة') : L('If it were today', 'لو كان اليوم')) : label(p)) +
            '</h1></div></header>' +
            PAGE[p]() +
            (p === 'shares' ? '' : foot(p))
          : overview()) +
        '</div></div>'
    };
  };

  /* ---------- what is pressed and typed ---------- */
  function again() {
    keep();
    A.N.haptic('tick');
    A.rerender();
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
  document.addEventListener('input', function (e) {
    var el = e.target,
      k = el.dataset && el.dataset.ws;
    if (!k || !r) return;
    var p = k.split('.');
    if (p.length === 1) r[p[0]] = el.value;
    else if (r[p[0]] && r[p[0]][+p[1]]) r[p[0]][+p[1]][p[2]] = p[2] === 'v' ? typed(el.value) : el.value;
    else return;
    if (k === 'funeral') r.funeral = typed(el.value);
    keep();
    if (p[2] === 'v' || k === 'funeral') live();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.ws && el.hasAttribute('data-m')) el.value = typed(el.value);
  });
  A.acts['ws-sex'] = function (el) {
    r.sex = el.dataset.v;
    again();
  };
  A.acts['ws-all'] = function () {
    all = !all;
    again();
  };
  A.acts['ws-fam'] = function (el) {
    var k = el.dataset.k,
      n = Math.max(0, Math.min(k === 'wife' ? 4 : M.PEOPLE[k][3] === 'one' ? 1 : 30, +el.dataset.n || 0));
    if (n) r.fam[k] = n;
    else delete r.fam[k];
    delete r.none.family;
    again();
  };
  A.acts['ws-add'] = function (el) {
    var k = el.dataset.k,
      n = el.dataset.n || '';
    r[k].push(
      k === 'trusts' ? { n: n, v: '', who: '', at: '' } : k === 'third' ? { n: n, v: '', u: '%' } : { n: n, v: '' }
    );
    delete r.none[k === 'trusts' || k === 'third' ? k : 'money'];
    again();
    var at = '[data-ws="' + k + '.' + (r[k].length - 1) + '.' + (n ? (k === 'trusts' ? 'who' : 'v') : 'n') + '"]';
    var box = $(at);
    if (box) box.focus({ preventScroll: false });
  };
  A.acts['ws-del'] = function (el) {
    r[el.dataset.k].splice(+el.dataset.i, 1);
    again();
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
  A.acts['ws-gf'] = function (el) {
    r.gf = el.dataset.v;
    again();
  };
  A.acts['ws-mu'] = function (el) {
    r.mu = el.dataset.v;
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
  A.acts['ws-cur'] = function () {
    A.sheet(
      L('Currency', 'العملة'),
      '<div class="ws-curs">' +
        Object.keys(SIGN)
          .map(function (c) {
            return (
              '<button type="button" data-c="' +
              c +
              '" aria-pressed="' +
              (c === r.cur) +
              '"><b>' +
              SIGN[c] +
              '</b><small>' +
              c +
              '</small></button>'
            );
          })
          .join('') +
        '</div>',
      {
        mount: function (sh, o) {
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-c]');
            if (!b) return;
            r.cur = b.dataset.c;
            o.close();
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
  A.acts['ws-share'] = function () {
    var st = state(),
      res = solve(),
      pays = {};
    M.allocate(res, st.net).forEach(function (x) {
      pays[x.key] = (pays[x.key] || 0n) + x.amt;
    });
    A.N.share(
      A.withAppLink(
        (other ? L('The shares', 'الأنصبة') + (r.name ? ' · ' + r.name : '') : L('If it were today', 'لو كان اليوم')) +
          '\n\n' +
          res.groups
            .map(function (g) {
              return (
                who(g.key, g.count) +
                (g.count > 1 ? ' ×' + A.fmtN(g.count) : '') +
                ': ' +
                (g.share.d === 1n
                  ? L('all', 'الكل')
                  : A.ar() && NAMED[g.share.n + '/' + g.share.d]
                    ? NAMED[g.share.n + '/' + g.share.d]
                    : '\u2066' + A.fmtN(Number(g.share.n)) + '/' + A.fmtN(Number(g.share.d)) + '\u2069') +
                (st.any ? ' · ' + cash(pays[g.key]) : '')
              );
            })
            .join('\n')
      )
    );
  };
  A.acts['ws-erase'] = function () {
    A.confirm(
      other ? L('Erase this estate?', 'محو هذه التركة؟') : L('Erase your waṣiyyah?', 'محو وصيتك؟'),
      L('It cannot be brought back.', 'لا يمكن استرجاعها.'),
      L('Erase', 'محو'),
      function () {
        W.erase(other);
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
          'A file that opens anywhere with the passphrase. Give them the two apart.',
          'ملف يُفتح في أي مكان بكلمة المرور. سلّمهما متفرّقين.'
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
                  o.close();
                  A.toast(L('Sealed. Tell them the passphrase yourself.', 'خُتمت. أبلغهم كلمة المرور بنفسك.'), 'lock');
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
                  var put = function () {
                    r = W.clean(x);
                    other = false;
                    keep();
                    A.toast(L('Your waṣiyyah is here', 'وصيتك هنا'), 'check');
                    if (A.route().name === 'wasiyyah') A.rerender();
                    else A.go('#/wasiyyah');
                  };
                  var mine = W.read();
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
                })
                .catch(function () {
                  b.disabled = false;
                  A.toast(L('The passphrase is not right', 'كلمة المرور غير صحيحة'), 'lock');
                });
            });
          });
        }
      }
    );
    return true;
  };

  /* ---------- on paper: what print.js sets out ---------- */
  function rows(l, end) {
    return l
      .filter(function (x) {
        return (x.n || x.v || '').trim();
      })
      .map(function (x) {
        return (
          x.n + (x.v ? ': ' + (x.u === '%' ? '\u2066' + typed(x.v) + '%\u2069' : cash(M.money(x.v))) : '') + (end || '')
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
  function flat() {
    load(false);
    var none = L('None', 'لا يوجد'),
      fasts = A.qadaOwed ? A.qadaOwed().owed : 0,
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
      '</tbody></table>'
    );
  }
  A.will.flat = flat;
  A.will.solve = function (rec) {
    r = rec;
    other = false;
    return solve();
  };
  A.will.why = why;
  A.will.barred = barred;
})();
