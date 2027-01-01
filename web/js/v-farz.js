/* The fiqh of the shares: which school is followed and where that changes something, how a division is worked out, who is
   counted, what is done while a birth or news is awaited, and who takes which thing. The reckoning is js/mirath.js; the pages
   are js/v-will.js, which lends its tools to this file as A.will.kit. Every rule here names where it was read. */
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
    };
  function K() {
    return W.kit;
  }

  /* ---------- where it was read ---------- */
  var SRC = {
    mughni: ['Al-Mughnī, Ibn Qudāmah', 'المغني لابن قدامة', 'https://ar.wikisource.org/wiki/المغني_-_كتاب_الفرائض'],
    morocco: ['Moroccan Family Code', 'مدونة الأسرة المغربية', 'https://ar.wikisource.org/wiki/مدونة_الأسرة_(المغرب)'],
    saudi: ['Saudi Personal Status Law', 'نظام الأحوال الشخصية السعودي', 'https://www.uqn.gov.sa/details?p=19139'],
    ifta: [
      'Dār al-Iftāʾ 22098',
      'دار الإفتاء ٢٢٠٩٨',
      'https://dar-alifta.org/en/fatwa/details/22098/bequeathing-ones-entire-estate-to-a-charity-in-the-absence-of-heirs'
    ],
    baz: ['Ibn Bāz 7922', 'ابن باز ٧٩٢٢', 'https://binbaz.org.sa/fatwas/7922/حكم-تقسيم-التركة-مع-وجود-الحمل'],
    malaysia: [
      'University of Malaya, Jurnal Fiqh',
      'جامعة ملايا، مجلة الفقه',
      'https://fiqh.um.edu.my/index.php/fiqh/article/view/65952'
    ],
    egypt: [
      'Egyptian Law of Wills 1946, 76 to 79',
      'قانون الوصية المصري ١٩٤٦، ٧٦ إلى ٧٩',
      'https://hrmars.com/papers_submitted/16945/a-comparative-study-on-legislative-provisions-for-obligatory-bequest-in-egypt-and-malaysia.pdf'
    ],
    egypt77: [
      'Egyptian Law of Inheritance 77/1943',
      'قانون المواريث المصري ٧٧ لسنة ١٩٤٣',
      'https://www.mohamah.net/law/?p=47665'
    ],
    debts: ['Debts of the estate, Mohamah', 'ديون التركة، محاماة نت', 'https://www.mohamah.net/law/?p=109828'],
    web84788: [
      'Islamweb 84788',
      'إسلام ويب ٨٤٧٨٨',
      'https://www.islamweb.net/en/fatwa/84788/inheritance-of-an-illegitimate-child'
    ],
    web233434: [
      'Islamweb 233434',
      'إسلام ويب ٢٣٣٤٣٤',
      'https://www.islamweb.net/en/fatwa/233434/an-adopted-son-has-no-share-in-the-inheritance'
    ]
  };
  /* 'bukhari:1' and 'quran:4:11' are shown in the app itself; 'iqa:1' is Islam Q&A; 'saudi/212' a law and its article */
  function src(list) {
    return (
      '<div class="refs ws-refs">' +
      list
        .map(function (k) {
          if (/^(quran|bukhari|muslim|abudawud|tirmidhi):/.test(k)) return K().chip(k);
          var p = k.split('/'),
            s = SRC[p[0]],
            n = /^iqa(ar)?:(\d+)/.exec(k),
            t = n
              ? L('Islam Q&A ', 'الإسلام سؤال وجواب ') + digits(n[2])
              : L(s[0], s[1]) + (p[1] ? L(', ', '، ') + digits(p[1]) : ''),
            u = n ? 'https://islamqa.info/' + (A.ar() || n[1] ? 'ar' : 'en') + '/answers/' + n[2] : s[2];
          return '<a href="' + encodeURI(u) + '" data-a="ext">' + ic('link', 'xs') + esc(t) + '</a>';
        })
        .join('') +
      '</div>'
    );
  }
  function digits(t) {
    return A.ar()
      ? t.replace(/\d/g, function (d) {
          return '٠١٢٣٤٥٦٧٨٩'[+d];
        })
      : t;
  }

  /* ---------- the school ---------- */
  var NAME = {
    evidence: ['By the evidence', 'بحسب الدليل'],
    hanafi: ['Ḥanafī', 'الحنفي'],
    maliki: ['Mālikī', 'المالكي'],
    shafii: ['Shāfiʿī', 'الشافعي'],
    hanbali: ['Ḥanbalī', 'الحنبلي'],
    own: ['Your own choice', 'اختيارك']
  };
  /* Where one school is that of most Muslims (the schools' own pages on Wikipedia). A country of several, or of few Muslims, is
     left out, and there the shares go by the evidence until a school is chosen. */
  var LANDS = {
    hanafi: 'TR PK BD AF IN NP UZ KZ KG TJ TM AL BA XK MK BG SY JO PS LB',
    maliki: 'MA DZ TN LY MR ML NE NG SN GM GN BF CI GH TG BJ SL SD TD KW BH AE',
    shafii: 'ID MY SG BN TH PH SO DJ ET ER KE TZ KM YE MV LK',
    hanbali: 'SA QA'
  };
  /* where the law of the land settles a point itself */
  var LAW = {
    SA: [{ grandfather: 'father' }, 'saudi/212'],
    MY: [{ radd: false }, 'malaysia'],
    MA: [{ raddSpouse: 'all' }, 'morocco/349–368'],
    /* Ḥanafī on the whole, but its grandfather and its full brothers are its own */
    EG: [
      { grandfather: 'egypt', mushtarakah: 'share', gmWithFather: false, raddSpouse: true },
      'egypt77/10, 22, 30',
      ['Egyptian law', 'القانون المصري']
    ]
  };
  function place() {
    var S = A.S,
      cc = (S.loc && S.loc.cc) || '',
      k = Object.keys(LANDS).filter(function (x) {
        return LANDS[x].split(' ').indexOf(cc) >= 0;
      })[0];
    if (k) return { k: k, cc: cc, by: A.landOf(S.loc), law: LAW[cc] };
    if (LAW[cc]) return { k: 'evidence', cc: cc, by: '', law: LAW[cc], n: LAW[cc][2] };
    if (S.calc && S.calc.asr === 'hanafi') return { k: 'hanafi', cc: cc, by: L('your ʿAṣr time', 'وقت العصر لديك') };
    return { k: 'evidence', cc: cc, by: '' };
  }
  /* what this record is reckoned by: { k: the school, o: its rules, auto: how it was chosen } */
  function school(r) {
    if (r.sch === 'own') return { k: 'own', o: Object.assign({}, M.SCHOOLS.evidence, r.pt) };
    if (r.sch) return { k: r.sch, o: M.SCHOOLS[r.sch] };
    var p = place();
    return { k: p.k, o: Object.assign({}, M.SCHOOLS[p.k], p.law && p.law[0]), auto: p };
  }
  function name(k) {
    return L(NAME[k][0], NAME[k][1]);
  }
  function named(p) {
    return p.n ? L(p.n[0], p.n[1]) : name(p.k);
  }
  function solved(r, o) {
    return K().using(r, function () {
      return K().reckon(o);
    });
  }

  /* The points on which they differ: [what is asked, [choice, its name, who held it] …, where it was read] */
  var POINT = {
    grandfather: [
      ['Grandfather with brothers and sisters', 'الجد مع الإخوة'],
      [
        [
          'father',
          ['They get nothing', 'يحجبهم'],
          ['Abū Bakr, Ibn ʿAbbās · Ḥanafī · Ibn Bāz', 'أبو بكر وابن عباس · الحنفية · ابن باز']
        ],
        [
          'zayd',
          ['They share', 'يقاسمهم'],
          ['ʿAlī, Zayd · Mālikī, Shāfiʿī, Ḥanbalī', 'علي وزيد · المالكية والشافعية والحنابلة']
        ],
        ['egypt', ['As a brother', 'كالأخ'], ['Egyptian law', 'القانون المصري']]
      ],
      ['iqaar:240582', 'egypt77/22']
    ],
    malikiyyah: [
      ['Grandfather where the mother’s children are two or more', 'الجد مع إخوة لأم'],
      [
        [false, ['They share', 'يقاسمهم'], ['Zayd · Shāfiʿī, Ḥanbalī', 'زيد · الشافعية والحنابلة']],
        [true, ['He takes what is left', 'له الباقي'], ['Mālik', 'مالك']]
      ],
      ['morocco/362–363']
    ],
    mushtarakah: [
      ['Full brothers when nothing is left', 'الأشقاء إذا لم يبق شيء'],
      [
        [
          'none',
          ['No share', 'لا شيء لهم'],
          ['ʿAlī, Ibn ʿAbbās · Ḥanafī, Ḥanbalī', 'علي وابن عباس · الحنفية والحنابلة']
        ],
        [
          'share',
          ['They share the third', 'يشتركون في الثلث'],
          ['ʿUmar, ʿUthmān, Zayd · Mālikī, Shāfiʿī', 'عمر وعثمان وزيد · المالكية والشافعية']
        ]
      ],
      ['iqaar:496015']
    ],
    gmWithFather: [
      ['Father’s mother while he is alive', 'أم الأب مع الأب'],
      [
        [
          false,
          ['No share', 'لا ترث'],
          ['ʿUthmān, ʿAlī, Zayd · Ḥanafī, Mālikī, Shāfiʿī', 'عثمان وعلي وزيد · الحنفية والمالكية والشافعية']
        ],
        [true, ['A sixth', 'السدس'], ['ʿUmar, Ibn Masʿūd · Ḥanbalī', 'عمر وابن مسعود · الحنابلة']]
      ],
      ['mughni', 'saudi/214']
    ],
    radd: [
      ['What is left after the fixed shares', 'ما بقي بعد الفروض'],
      [
        [
          true,
          ['Back to the heirs', 'يُردّ على الورثة'],
          ['ʿUmar, ʿAlī, Ibn Masʿūd · Ḥanafī, Ḥanbalī', 'عمر وعلي وابن مسعود · الحنفية والحنابلة']
        ],
        [
          false,
          ['To the treasury', 'لبيت المال'],
          ['Zayd · the early Mālikīs and Shāfiʿīs', 'زيد · متقدمو المالكية والشافعية']
        ]
      ],
      ['mughni', 'morocco/349', 'malaysia']
    ],
    raddSpouse: [
      ['What is left, and the husband or wife', 'الباقي وأحد الزوجين'],
      [
        [
          true,
          ['If alone', 'إن انفرد'],
          ['To the spouse only where there is no other relative', 'يُردّ عليه إذا لم يوجد قريب غيره']
        ],
        [false, ['Never', 'لا يُردّ'], ['It goes to other relatives', 'يكون لذوي الأرحام']],
        ['all', ['With the others', 'مع غيره'], ['Moroccan law', 'القانون المغربي']]
      ],
      ['saudi/231', 'mughni', 'morocco/349']
    ],
    allah: [
      ['What is owed to Allah', 'ديون الله'],
      [
        ['estate', ['Before the heirs', 'قبل القسمة'], ['Mālikī, Shāfiʿī, Ḥanbalī', 'المالكية والشافعية والحنابلة']],
        ['third', ['Within the third', 'من الثلث'], ['Ḥanafī, when it was willed', 'الحنفية، إذا أوصى بها']]
      ],
      ['bukhari:1852']
    ],
    short: [
      ['When the debts are more than there is', 'إذا زادت الديون على التركة'],
      [
        ['equal', ['In proportion', 'بالحصص'], ['Ḥanbalī', 'الحنابلة']],
        ['allah', ['Allah’s first', 'دين الله أولًا'], ['Shāfiʿī', 'الشافعية']],
        ['people', ['People’s first', 'دين الناس أولًا'], ['Ḥanafī, Mālikī', 'الحنفية والمالكية']]
      ],
      ['iqaar:645244', 'debts']
    ]
  };
  var SHARES = ['grandfather', 'malikiyyah', 'mushtarakah', 'gmWithFather', 'radd', 'raddSpouse'];
  /* only what would change something for this very family */
  function matters(r) {
    var at = school(r).o,
      now = solved(r, at);
    return SHARES.filter(function (p) {
      return POINT[p][1].some(function (x) {
        if (x[0] === at[p]) return false;
        var o = Object.assign({}, at);
        o[p] = x[0];
        return !M.same(now, solved(r, o));
      });
    });
  }
  function point(p, cur) {
    var x = POINT[p];
    return (
      '<div class="card col ws-ch"><b>' +
      L(x[0][0], x[0][1]) +
      '</b><div class="seg">' +
      x[1]
        .map(function (c) {
          return (
            '<button type="button" data-a="ws-pt" data-k="' +
            p +
            '" data-v="' +
            x[1].indexOf(c) +
            '" aria-pressed="' +
            (cur === c[0]) +
            '">' +
            L(c[1][0], c[1][1]) +
            '</button>'
          );
        })
        .join('') +
      '</div><div class="ws-held">' +
      x[1]
        .map(function (c) {
          return '<span' + (cur === c[0] ? ' class="on"' : '') + '>' + L(c[2][0], c[2][1]) + '</span>';
        })
        .join('') +
      '</div>' +
      (x[2].length ? src(x[2]) : '') +
      '</div>'
    );
  }
  function differ(r) {
    var ps = matters(r),
      at = school(r).o;
    return ps.length
      ? '<h3 class="ws-gh">' +
          L('Where scholars differ here', 'ما اختُلف فيه هنا') +
          '</h3>' +
          ps
            .map(function (p) {
              return point(p, at[p]);
            })
            .join('')
      : '';
  }
  A.acts['ws-pt'] = function (el) {
    var r = K().rec(),
      o = school(r).o,
      p = el.dataset.k;
    if (r.sch !== 'own') {
      r.pt = Object.assign({}, o);
      r.sch = 'own';
    }
    r.pt[p] = POINT[p][1][+el.dataset.v][0];
    K().again();
    var sh = $('.ws-schools');
    if (sh) sh.outerHTML = schools();
  };

  /* the schools beside one another, for this family */
  function table(r) {
    var ks = ['hanafi', 'maliki', 'shafii', 'hanbali'],
      all = ks.map(function (k) {
        return solved(r, M.SCHOOLS[k]);
      }),
      rows = [];
    if (
      all.every(function (x) {
        return M.same(x, all[0]);
      })
    )
      return '<p class="ws-same">' + ic('check', 's') + L('All four agree here', 'الأربعة متفقون هنا') + '</p>';
    all.forEach(function (x) {
      x.groups.forEach(function (g) {
        if (rows.indexOf(g.key) < 0) rows.push(g.key);
      });
    });
    rows.sort(function (a, b) {
      return M.ORDER.indexOf(a) - M.ORDER.indexOf(b);
    });
    function cell(x, k) {
      if (k === 'treasury' || k === 'held') return x[k] ? K().frac(x[k]) : '–';
      var g = x.groups.filter(function (y) {
        return y.key === k;
      })[0];
      return g && g.share.n ? K().frac(g.share) : '–';
    }
    ['treasury', 'held'].forEach(function (k) {
      if (
        all.some(function (x) {
          return x[k];
        })
      )
        rows.push(k);
    });
    return (
      '<div class="ws-tbl"><table><thead><tr><th></th>' +
      ks
        .map(function (k) {
          return '<th>' + name(k) + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map(function (k) {
          var vs = all.map(function (x) {
              return cell(x, k);
            }),
            odd = vs.some(function (v) {
              return v !== vs[0];
            });
          return (
            '<tr' +
            (odd ? ' class="odd"' : '') +
            '><th>' +
            esc(k === 'held' ? L('Kept aside', 'موقوف') : K().who(k, r.fam[k] || 1)) +
            '</th>' +
            vs
              .map(function (v) {
                return '<td>' + v + '</td>';
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div>'
    );
  }
  function schools() {
    var r = K().rec(),
      at = school(r),
      p = place(),
      o = at.o;
    function row(v, t, s) {
      return (
        '<button type="button" class="st-r" data-a="ws-sch" data-v="' +
        v +
        '" aria-pressed="' +
        (r.sch === v) +
        '"><span>' +
        t +
        '</span>' +
        (s ? '<small>' + s + '</small>' : '') +
        '<i class="ws-ok">' +
        (r.sch === v ? ic('check', 'xs') : '') +
        '</i></button>'
      );
    }
    return (
      '<div class="ws-schools"><div class="card pad0 st-c">' +
      row('', L('Automatic', 'تلقائي'), named(p) + (p.by ? ' · ' + esc(p.by) : '')) +
      row('evidence', name('evidence')) +
      ['hanafi', 'maliki', 'shafii', 'hanbali']
        .map(function (k) {
          return row(k, name(k));
        })
        .join('') +
      row('own', name('own')) +
      '</div>' +
      (!r.sch && p.law ? src([p.law[1]]) : '') +
      (r.sch === 'own'
        ? Object.keys(POINT)
            .map(function (k) {
              return k === 'malikiyyah' && o.grandfather !== 'zayd' ? '' : point(k, o[k]);
            })
            .join('')
        : K().has()
          ? '<h3 class="ws-gh">' + L('This family in each madhhab', 'هذه الأسرة في كل مذهب') + '</h3>' + table(r)
          : '') +
      '</div>'
    );
  }
  A.acts['ws-school'] = function () {
    A.sheet(L('Madhhab', 'المذهب'), schools(), { cls: 'ws-sh' });
  };
  A.acts['ws-sch'] = function (el) {
    var r = K().rec(),
      v = el.dataset.v;
    if (v === 'own' && r.sch !== 'own') r.pt = Object.assign({}, school(r).o);
    r.sch = v;
    K().again();
    $('.ws-schools').outerHTML = schools();
  };

  /* ---------- how it is worked out ---------- */
  function working(r) {
    var k = K(),
      st = k.state(),
      res = k.reckon(),
      money = st.any,
      whole = function (f, base) {
        return f.n * base === ((f.n * base) / f.d) * f.d;
      },
      num = function (n) {
        return A.fmtN(Number(n));
      },
      h = '';
    function step(n, t, body, refs) {
      return (
        '<section class="wh-s"><h3><i>' +
        A.fmtN(n) +
        '</i>' +
        t +
        '</h3>' +
        body +
        (refs ? src(refs) : '') +
        '</section>'
      );
    }
    function lines(rows, cls) {
      return (
        '<div class="wh-t' +
        (cls || '') +
        '">' +
        rows
          .map(function (x) {
            return (
              '<div' +
              (x[3] ? ' class="' + x[3] + '"' : '') +
              '><span>' +
              x[0] +
              '</span><em>' +
              (x[1] || '') +
              '</em><b class="num">' +
              (x[2] || '') +
              '</b></div>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    h += step(
      1,
      L('What comes first', 'ما يُقدَّم'),
      lines(
        [
          [L('What was left', 'التركة'), '', money ? k.cash(st.gross) : ''],
          [L('Funeral', 'التجهيز'), '', money && st.funeral ? k.cash(-st.funeral) : ''],
          [L('Debts to people', 'ديون الناس'), '', money && st.debts ? k.cash(-st.debts) : ''],
          school(r).o.allah === 'third'
            ? null
            : [L('Debts to Allah', 'ديون الله'), '', money && st.allahDebts ? k.cash(-st.allahDebts) : ''],
          [
            st.whole ? L('Waṣiyyah', 'الوصية') : L('Waṣiyyah, up to a third', 'الوصية في حدود الثلث'),
            '',
            money && st.bequest ? k.cash(-st.bequest) : ''
          ],
          [L('For the heirs', 'للورثة'), '', money ? k.cash(st.net) : '', 'sum']
        ].filter(function (x) {
          return x && (!money || x[2]);
        })
      ),
      ['quran:4:11', 'bukhari:2742']
    );
    var label = function (g) {
      return esc(k.who(g.key, g.count)) + (g.count > 1 ? ' × ' + A.fmtN(g.count) : '');
    };
    if (res.waiting) {
      h += step(
        2,
        L('Every possible outcome', 'تُحسب كل الاحتمالات'),
        '<p>' +
          L('Worked out ', 'حُسبت ') +
          A.fmtN(res.cases) +
          L(
            ' ways. For now each heir gets the least they would have in any of them. The rest is kept aside.',
            ' مرات، ويُعطى كل وارث الآن أقل ما يكون له فيها كلها، ويوقف الباقي.'
          ) +
          '</p>' +
          lines(
            res.groups
              .map(function (g) {
                return [
                  label(g),
                  g.sure ? L('the same in all', 'لا يتغير') : L('up to ', 'إلى ') + k.frac(M.mul(g.most, M.F(g.count))),
                  g.share.n ? k.frac(g.share) : L('waits', 'ينتظر')
                ];
              })
              .concat(res.held ? [[L('Kept aside', 'موقوف'), '', k.frac(res.held), 'sum']] : [])
          ),
        ['baz', 'saudi/238–240', 'morocco/326']
      );
    } else {
      var fixed = res.groups.filter(function (g) {
          return g.kind !== 'asaba';
        }),
        rest = res.groups.filter(function (g) {
          return g.kind === 'asaba' || g.residue;
        }),
        base = res.base,
        akd = res.awl && res.awl.from === 6n && res.awl.to === 9n && rest.length === 0 && fixed.length === 4,
        got = 0n;
      if (
        !fixed.every(function (g) {
          return whole(g.fard, base);
        })
      )
        base = res.final;
      var rows = fixed.map(function (g) {
        var n = (g.fard.n * base) / g.fard.d;
        got += n;
        return [label(g), k.frac(g.fard), num(n)];
      });
      if (fixed.length) {
        if (rest.length && got < base)
          rows.push([rest.map(label).join(L(' and ', ' و')), L('what is left', 'الباقي'), num(base - got)]);
        var said = res.awl
          ? L('The parts come to ', 'بلغت السهام ') +
            num(got) +
            L(', so ', '، فعالت المسألة من ') +
            num(base) +
            L(' becomes ', ' إلى ') +
            num(got) +
            L(' and every share is a little less.', '، ونقص كل نصيب بقدره.') +
            (akd &&
            res.groups.some(function (g) {
              return g.kind === 'fard+asaba';
            })
              ? ' ' +
                L(
                  'Then the grandfather and the sister put theirs together, and he takes twice what she does.',
                  'ثم يجمع الجد والأخت سهامهما، للذكر مثل حظ الأنثيين.'
                )
              : '')
          : res.radd
            ? res.radd.spouseOnly
              ? L('What is left returns to the spouse.', 'ويُردّ الباقي على أحد الزوجين.')
              : L('What is left, ', 'الباقي، وهو ') +
                num(base - got) +
                L(', goes back to them in the same proportions.', '، يُردّ عليهم بنسبة فروضهم.') +
                (res.radd.spouse && !res.radd.all
                  ? ' ' + L('None of it to the spouse.', 'ولا يُردّ على أحد الزوجين.')
                  : '')
            : res.treasury
              ? L('What is left: ', 'الباقي: ') + k.frac(res.treasury)
              : '';
        h += step(
          2,
          L('Divide it into ', 'أصل المسألة ') + num(base) + L(' parts', ''),
          lines(rows) + (said ? '<p>' + said + '</p>' : ''),
          res.awl
            ? ['morocco/367–368']
            : res.radd && res.radd.all
              ? ['morocco/349']
              : res.radd && !res.radd.spouseOnly
                ? ['quran:8:75']
                : null
        );
      } else
        h += step(
          2,
          L('No fixed shares here', 'لا فروض هنا'),
          '<p>' +
            L('All of it goes to the nearest: ', 'الكل للأقرب: ') +
            rest.map(label).join(L(' and ', ' و')) +
            '.</p>',
          ['bukhari:6732']
        );
      var fin = res.final,
        /* said only where the parts of the step before do not already give each person theirs */
        more =
          fin > 1n &&
          (rest.length > 1 ||
            fin !== (res.awl ? got : base) ||
            res.groups.some(function (g) {
              return g.count > 1;
            }));
      if (more)
        h += step(
          3,
          L('To give each person whole parts, divide it into ', 'تصحيح المسألة: ') + num(fin),
          lines(
            res.groups
              .map(function (g) {
                return [label(g), g.count > 1 ? num(g.partsEach) + L(' each', ' لكل واحد') : '', num(g.parts)];
              })
              .concat(
                res.treasury ? [[esc(k.who('treasury', 1)), '', num((res.treasury.n * fin) / res.treasury.d)]] : []
              )
              .concat([[L('Total', 'المجموع'), '', num(fin), 'sum']])
          )
        );
    }
    if (money && st.net > 0n) {
      var pays = {},
        all = 0n;
      M.allocate(res, st.net).forEach(function (x) {
        pays[x.key] = (pays[x.key] || 0n) + x.amt;
        all += x.amt;
      });
      h += step(
        res.waiting || !more ? 3 : 4,
        L('In money', 'بالمال'),
        (res.waiting || res.final === 1n
          ? ''
          : '<p>' + L('One part is ', 'السهم الواحد ') + k.cash((st.net + res.final / 2n) / res.final) + '</p>') +
          lines(
            res.groups
              .map(function (g) {
                return [label(g), k.frac(g.share), k.cash(pays[g.key] || 0n)];
              })
              .concat(res.treasury ? [[esc(k.who('treasury', 1)), k.frac(res.treasury), k.cash(pays.treasury)]] : [])
              .concat(res.held ? [[L('Kept aside', 'موقوف'), k.frac(res.held), k.cash(pays.held)]] : [])
              .concat([[L('Total', 'المجموع'), '', k.cash(all), 'sum']])
          )
      );
    }
    return '<div class="wh-w">' + h + '</div>';
  }
  A.acts['ws-how'] = function () {
    A.sheet(L('How this was worked out', 'طريقة الحساب'), working(K().rec()), { cls: 'ws-sh' });
  };

  /* ---------- who is counted ---------- */
  var WHO = [
    [
      ['More than one wife', 'أكثر من زوجة'],
      [
        'Count each wife, up to four. They share one portion equally. All the children are counted together, whoever their mother is.',
        'احسب كل زوجة إلى أربع، ويشتركن في نصيب واحد بالسوية. ويُحسب الأولاد جميعًا معًا أيًّا كانت أمهم.'
      ],
      ['quran:4:12', 'iqa:266636']
    ],
    [
      ['A divorced wife', 'المطلقة'],
      [
        'Count her if the divorce was the first or second and she is still in her ʿiddah, or if he divorced her in his last illness without her asking.',
        'تُحسب إن كان الطلاق رجعيًّا وهي في العدة، أو طلقها في مرض موته من غير طلبها.'
      ],
      ['saudi/201', 'mughni']
    ],
    [
      ['Someone related in two ways', 'من له قرابتان'],
      [
        'Count them in both places. A husband who is also a cousin takes the husband’s share and a cousin’s.',
        'احسبه في الموضعين، فالزوج الذي هو ابن عم يأخذ نصيب الزوج ونصيب ابن العم.'
      ],
      ['mughni']
    ],
    [
      ['A relative who is not Muslim', 'القريب غير المسلم'],
      [
        'A Muslim and a non-Muslim do not inherit from each other. Tap “Someone is not Muslim” and choose them. No one else’s share changes. They can be left part of the third.',
        'لا يتوارث المسلم وغير المسلم. علّمه في «غير مسلم» فلا يتغير به نصيب أحد، وتجوز الوصية له من الثلث.'
      ],
      ['bukhari:6764', 'iqaar:246673', 'saudi/178']
    ],
    [
      ['Adopted, step and foster children', 'المتبنّى والربيب والولد من الرضاعة'],
      ['Not counted. Leave them part of the third.', 'لا يُحسبون، فأوصِ لهم من الثلث.'],
      ['quran:33:5', 'web233434']
    ],
    [
      ['A child born outside marriage', 'الولد من غير نكاح'],
      ['Counted for the mother and her side.', 'يُحسب في ميراث أمه وقرابتها.'],
      ['web84788']
    ],
    [
      ['A child who has already died', 'ولد مات قبله'],
      [
        'Not counted. Count their children under the son’s children if no son is alive, or leave them part of the third.',
        'لا يُحسب. ويُحسب أولاد الابن إن لم يكن ابن حي، أو يُوصى لهم من الثلث.'
      ],
      ['iqa:476858']
    ],
    [
      ['Two who died together', 'من ماتا معًا'],
      [
        'If no one knows who died first, neither inherits from the other.',
        'إذا لم يُعلم السابق منهما فلا يرث أحدهما الآخر.'
      ],
      ['saudi/203', 'morocco/328']
    ],
    [
      ['An heir who died afterwards', 'وارث مات بعده'],
      ['Count them. Their share then goes to their own heirs.', 'يُحسب، ثم ينتقل نصيبه إلى ورثته.'],
      ['iqa:195378']
    ],
    [
      ['One who killed the deceased', 'القاتل'],
      [
        'Not counted. If it was by mistake, some scholars, Saudi law and Moroccan law count them, but not in the blood money. Egyptian law counts them too.',
        'لا يُحسب. فإن كان خطأً ورّثه بعض العلماء والنظام السعودي والقانون المغربي من المال دون الدية، وورّثه القانون المصري كذلك.'
      ],
      ['tirmidhi:2109', 'mughni', 'saudi/200', 'morocco/333', 'egypt77/5']
    ],
    [
      ['No relatives who inherit', 'من لا وارث له'],
      [
        'All of it may be left by will, to charity or to anyone. The Mālikīs and Shāfiʿīs keep it to a third.',
        'له أن يوصي بماله كله لصدقة أو لغيرها. وقصره المالكية والشافعية على الثلث.'
      ],
      ['ifta', 'saudi/191']
    ],
    [
      [
        'Daughters’ children, sisters’ children, the mother’s brothers and sisters',
        'أولاد البنات وأولاد الأخوات والأخوال والخالات'
      ],
      [
        'They inherit only when there is no one else but a spouse. Ask a scholar to divide it.',
        'يرثون إذا لم يوجد غيرهم إلا أحد الزوجين، فاسأل عالمًا عن القسمة.'
      ],
      ['saudi/232–236']
    ]
  ];
  A.acts['ws-who'] = function () {
    A.sheet(
      L('Who counts?', 'من يُحسب؟'),
      '<div class="card pad0 wh-q">' +
        WHO.map(function (x) {
          return (
            '<details><summary><span class="grow">' +
            L(x[0][0], x[0][1]) +
            '</span>' +
            ic('down', 'xs') +
            '</summary><div><p>' +
            L(x[1][0], x[1][1]) +
            '</p>' +
            src(x[2]) +
            '</div></details>'
          );
        }).join('') +
        '</div>',
      { cls: 'ws-sh' }
    );
  };

  /* ---------- while a birth or news is awaited ---------- */
  function wombs(r, other) {
    return [
      ['', L('No', 'لا')],
      ['child', other ? L('Theirs', 'للمتوفى') : r.sex === 'f' ? L('Mine', 'حملي') : L('Mine', 'ولدي')],
      ['grand', other ? L('Their son’s', 'لابنه') : L('My son’s', 'لابني')],
      ['sib', other ? L('Their parents’', 'لأبويه') : L('My parents’', 'لأبويّ')]
    ];
  }
  function marked(r, f) {
    return Object.keys(r[f]).reduce(function (n, k) {
      return n + Math.min(r[f][k], r.fam[k] || 0);
    }, 0);
  }
  function unknown(r, other, first) {
    var w = wombs(r, other).filter(function (x) {
        return x[0] === r.womb;
      })[0],
      n = marked(r, 'lost'),
      m = marked(r, 'non');
    function row(a, icon, t, s) {
      return (
        '<button type="button" data-a="' +
        a +
        '"' +
        (s ? ' class="on"' : '') +
        '>' +
        ic(icon, 's') +
        t +
        (s ? '<b>' + s + '</b>' : '') +
        '</button>'
      );
    }
    return (
      '<div class="ws-unk">' +
      (first || '') +
      row('ws-womb', 'moonstar', L('A baby is expected', 'حمل منتظر'), r.womb ? w[1] : '') +
      (K().has() ? row('ws-lost', 'search', L('Someone is missing', 'مفقود'), n ? A.fmtN(n) : '') : '') +
      (Object.keys(r.fam).length
        ? row('ws-non', 'user', L('Someone is not Muslim', 'غير مسلم'), m ? A.fmtN(m) : '')
        : '') +
      '</div>'
    );
  }
  A.acts['ws-womb'] = function () {
    var r = K().rec();
    function body() {
      return (
        '<div class="col ws-f ws-wb"><div class="seg ws-4">' +
        wombs(r, K().other())
          .map(function (x) {
            return (
              '<button type="button" data-w="' +
              x[0] +
              '" aria-pressed="' +
              (r.womb === x[0]) +
              '">' +
              x[1] +
              '</button>'
            );
          })
          .join('') +
        '</div><p class="muted small">' +
        L('It is better to wait for the birth.', 'انتظار الولادة أولى.') +
        '</p>' +
        src(['baz', 'saudi/240']) +
        '</div>'
      );
    }
    A.sheet(L('A baby is expected', 'حمل منتظر'), body(), {
      cls: 'ws-sh',
      mount: function (sh) {
        sh.addEventListener('click', function (e) {
          var b = e.target.closest('[data-w]');
          if (!b) return;
          /* the page under the sheet has read the record again since it was last pressed */
          r = K().rec();
          r.womb = b.dataset.w;
          K().again();
          $('.ws-wb', sh).outerHTML = body();
        });
      }
    });
  };
  A.acts['ws-lost'] = function () {
    mark('lost', L('Who is missing?', 'من المفقود؟'), ['saudi/238', 'morocco/326'], K().heirs());
  };
  A.acts['ws-non'] = function () {
    mark('non', L('Who is not Muslim?', 'من ليس مسلمًا؟'), ['bukhari:6764', 'iqaar:246673'], K().rec().fam);
  };
  /* Which of the family. Of several of a kind those who are not Muslim stand last and the missing just before them, so that
     whoever is pressed goes to that place with their name and what was given to them. */
  function mark(f, title, refs, from) {
    var r = K().rec(),
      ord = {};
    Object.keys(from).forEach(function (k) {
      r[f][k] = Math.min(r[f][k] || 0, from[k]);
      if (!r[f][k]) delete r[f][k];
      ord[k] = [];
      for (var i = 0; i < from[k]; i++) ord[k].push(i);
    });
    function press(k, row) {
      r = K().rec();
      var n = from[k],
        was = r[f][k] || 0,
        p = ord[k][row],
        on = p < n - was,
        lost = Math.min(r.lost[k] || 0, n - (f === 'non' ? was : 0)),
        /* taken from among the missing, or given back to the rest */
        t = on ? n - 1 - (f === 'non' ? was : 0) : f === 'non' ? n - was - lost : n - was;
      if (f === 'non' && on && p >= n - was - lost) {
        if (lost > 1) r.lost[k] = lost - 1;
        else delete r.lost[k];
      }
      var to = function (i) {
        return i === p ? t : p < t ? (i > p && i <= t ? i - 1 : i) : i >= t && i < p ? i + 1 : i;
      };
      W.move(r, K().other(), k, to);
      ord[k] = ord[k].map(to);
      if (was + (on ? 1 : -1) > 0) r[f][k] = was + (on ? 1 : -1);
      else delete r[f][k];
    }
    function line(k, i, t, on) {
      return (
        '<button type="button" class="st-r" data-l="' +
        k +
        '" data-i="' +
        i +
        '" aria-pressed="' +
        on +
        '"><span><bdi' +
        (r.nm[k] && r.nm[k][ord[k][i]] ? ' class="no-tr"' : '') +
        '>' +
        esc(t) +
        '</bdi></span><i class="ws-tick">' +
        ic('check', 'xs') +
        '</i></button>'
      );
    }
    function body() {
      return (
        '<div class="col ws-f ws-wb"><div class="card pad0 st-c">' +
        Object.keys(from)
          .map(function (k) {
            return ord[k]
              .map(function (at, i) {
                var nm = (r.nm[k] || [])[at];
                return line(
                  k,
                  i,
                  nm || K().who(k, 1) + (from[k] > 1 ? ' ' + A.fmtN(i + 1) : ''),
                  at >= from[k] - (r[f][k] || 0)
                );
              })
              .join('');
          })
          .join('') +
        '</div>' +
        src(refs) +
        '</div>'
      );
    }
    A.sheet(title, body(), {
      cls: 'ws-sh',
      mount: function (sh) {
        sh.addEventListener('click', function (e) {
          var b = e.target.closest('[data-l]');
          if (!b) return;
          press(b.dataset.l, +b.dataset.i);
          K().again();
          r = K().rec();
          $('.ws-wb', sh).outerHTML = body();
        });
      }
    });
  }

  /* ---------- who takes what: a house, land, gold ---------- */
  function persons(r) {
    var k = K(),
      res = k.reckon(),
      st = k.state(),
      out = [];
    M.allocate(res, st.net).forEach(function (x) {
      var g = res.groups.filter(function (y) {
        return y.key === x.key;
      })[0];
      if (!g) return;
      out.push({ id: x.key + '.' + x.i, k: x.key, due: x.amt, each: g.each, name: k.person(x.key, x.i, g.count) });
    });
    return { list: out, res: res, st: st };
  }
  function things() {
    var r = K().rec(),
      k = K();
    if (!r.sex || !k.has() || (!r.own.length && !k.state().any))
      return (
        '<div class="card empty"><h3>' +
        L('Add the family and what was left first', 'أضف الأسرة والتركة أولًا') +
        '</h3><a class="btn pri" href="' +
        k.base() +
        (k.has() ? '/money' : '/family') +
        '">' +
        (k.has() ? L('What they left', 'ما ترك') : L('Family', 'الأسرة')) +
        '</a></div>'
      );
    var p = persons(r),
      took = {};
    r.own.forEach(function (x) {
      var who = p.list.filter(function (y) {
          return y.id === x.to;
        })[0],
        v = M.money(x.v);
      if (!who) return;
      took[x.to] = took[x.to] || { v: 0n, n: [] };
      took[x.to].v += v;
      took[x.to].n.push(x.n || L('Something', 'شيء'));
    });
    var owe = [],
      due = [],
      even = [];
    p.list.forEach(function (x) {
      var t = took[x.id],
        bal = x.due - (t ? t.v : 0n);
      (bal < 0n ? owe : bal > 0n ? due : even).push({ p: x, t: t, bal: bal });
    });
    return (
      '<div class="' +
      (r.own.length ? 'ws-cols wt-2"><div class="card pad0 st-c">' : 'wt-1">') +
      r.own
        .map(function (x, i) {
          var who = p.list.filter(function (y) {
            return y.id === x.to;
          })[0];
          return (
            '<button type="button" class="st-r ws-thing" data-a="ws-thing" data-i="' +
            i +
            '"><span><b><bdi class="no-tr">' +
            esc(x.n || L('Something', 'شيء')) +
            '</bdi></b><small>' +
            [x.q ? '<bdi>' + esc(x.q) + '</bdi>' : '', x.v ? k.cash(M.money(x.v)) : ''].filter(Boolean).join(' · ') +
            '</small></span><small class="' +
            (who ? 'on' + k.tone(who.k) : '') +
            '">' +
            (who ? '<i></i><bdi class="no-tr">' + esc(who.name) + '</bdi>' : L('To be shared', 'مشترك')) +
            '</small>' +
            ic('right', 'xs') +
            '</button>'
          );
        })
        .join('') +
      (r.own.length ? '</div>' : '') +
      '<div class="col wt-s">' +
      [
        [L('Pays the others', 'يدفع لغيره'), owe],
        [owe.length ? L('Still to receive', 'بقي له') : L('To receive', 'لكل وارث'), due],
        [L('Already has it all', 'استوفى نصيبه'), even]
      ]
        .map(function (g) {
          return g[1].length
            ? '<div><h3 class="ws-gh">' +
                g[0] +
                '</h3><div class="card pad0 wt-b">' +
                g[1]
                  .map(function (x) {
                    return (
                      '<div class="' +
                      k.tone(x.p.k).trim() +
                      '"><i></i><b class="grow"><bdi class="no-tr">' +
                      esc(x.p.name) +
                      '</bdi>' +
                      (x.t
                        ? '<small>' +
                          L('Takes: ', 'يأخذ: ') +
                          '<bdi class="no-tr">' +
                          esc(x.t.n.join(L(', ', '، '))) +
                          '</bdi></small>'
                        : '') +
                      '</b><b class="num">' +
                      k.cash(x.bal < 0n ? -x.bal : x.bal) +
                      '</b></div>'
                    );
                  })
                  .join('') +
                '</div></div>'
            : '';
        })
        .join('') +
      '</div></div><p class="ws-say">' +
      L(
        'Every adult heir must agree, at the price of the day. If one does not, sell it and divide the money.',
        'برضا جميع الورثة البالغين، وبقيمة كل شيء يوم القسمة. فإن امتنع أحدهم بيع وقُسم ثمنه.'
      ) +
      '</p>' +
      src(['iqa:188488', 'iqa:193143', 'iqa:159393', 'saudi/243'])
    );
  }
  function part(q, each) {
    var m = /^\s*([\d.,٠-٩۰-۹٫٬،]+)\s*(.*)$/.exec(q || '');
    if (!m) return '';
    var n = +M.amount(m[1], 3, false);
    if (!n) return '';
    n = Math.round(((n * Number(each.n)) / Number(each.d)) * 100) / 100;
    return A.fmtN(n) + (m[2] ? ' <bdi>' + esc(m[2]) + '</bdi>' : '');
  }
  A.acts['ws-thing'] = function (el) {
    var r = K().rec(),
      k = K(),
      x = r.own[+el.dataset.i],
      p = persons(r);
    function row(id, t, s, cls) {
      return (
        '<button type="button" class="st-r' +
        cls +
        '" data-to="' +
        id +
        '" aria-pressed="' +
        ((x.to || '') === id) +
        '">' +
        (id ? '<i class="ws-dot"></i>' : '') +
        '<span><bdi class="no-tr">' +
        t +
        '</bdi></span><small>' +
        s +
        '</small><i class="ws-ok">' +
        ((x.to || '') === id ? ic('check', 'xs') : '') +
        '</i></button>'
      );
    }
    function body() {
      if (
        !p.list.some(function (y) {
          return y.id === x.to;
        })
      )
        x.to = '';
      return (
        '<div class="card pad0 st-c ws-to">' +
        row('', L('To be shared by all', 'مشترك بين الجميع'), '', '') +
        p.list
          .map(function (y) {
            return row(
              y.id,
              esc(y.name),
              x.to ? '' : part(x.q, y.each) || (x.v ? k.cash((M.money(x.v) * y.each.n) / y.each.d) : k.frac(y.each)),
              k.tone(y.k)
            );
          })
          .join('') +
        '</div>'
      );
    }
    A.sheet(
      x.n || L('Something', 'شيء'),
      '<div class="col ws-f"><div class="field"><label for="wsQ">' +
        L('Size, weight or count', 'المساحة أو الوزن أو العدد') +
        '</label><input class="input" id="wsQ" maxlength="40" dir="auto" autocomplete="off" placeholder="' +
        L('600 m²', '٦٠٠ م²') +
        '" value="' +
        esc(x.q || '') +
        '"></div>' +
        body() +
        '</div>',
      {
        cls: 'ws-sh',
        mount: function (sh) {
          var h = $('h3, h2', sh);
          h.classList.add('no-tr');
          h.textContent = x.n || L('Something', 'شيء');
          $('#wsQ', sh).addEventListener('input', function (e) {
            x = K().rec().own[+el.dataset.i];
            x.q = e.target.value;
            K().keep();
            $('.ws-to', sh).outerHTML = body();
          });
          $('#wsQ', sh).addEventListener('change', function () {
            A.render({ keep: true, preserveSheets: true });
          });
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-to]');
            if (!b) return;
            x = K().rec().own[+el.dataset.i];
            x.to = b.dataset.to;
            K().again();
            x = K().rec().own[+el.dataset.i];
            $('.ws-to', sh).outerHTML = body();
          });
        }
      }
    );
  };

  /* ---------- one estate after another ---------- */
  function estates() {
    var o = W.others();
    if (o.all.length < 2) return '';
    return (
      '<div class="ws-ests" role="group" aria-label="' +
      L('Estates', 'التركات') +
      '">' +
      o.all
        .map(function (x, i) {
          return (
            '<button type="button" data-a="ws-est" data-i="' +
            i +
            '" aria-pressed="' +
            (i === o.at) +
            '"><bdi class="no-tr">' +
            esc(x.name || L('Estate ', 'تركة ') + A.fmtN(i + 1)) +
            '</bdi></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  A.acts['ws-est'] = function (el) {
    W.pick(+el.dataset.i);
    A.rerender();
  };
  function full() {
    A.toast(L('There is room for 40 estates. Erase one first.', 'تتسع لأربعين تركة، فامحُ واحدة أولًا.'), 'info');
  }
  A.acts['ws-est-new'] = function () {
    if (!W.add(W.blank())) return full();
    A.go('#/wasiyyah/other/who');
    A.rerender();
  };
  /* an heir of this one who died before it was divided: theirs begins with what came to them here */
  A.acts['ws-after'] = function (el) {
    var k = el.dataset.k,
      n = +el.dataset.n;
    if (n < 2) return after(k, 0);
    var h = '';
    for (var i = 0; i < n; i++)
      h +=
        '<button type="button" class="st-r" data-i="' +
        i +
        '"><span><bdi class="no-tr">' +
        esc(K().person(k, i, n)) +
        '</bdi></span>' +
        ic('right', 'xs') +
        '</button>';
    A.sheet(L('Who has also died?', 'من مات بعده؟'), '<div class="card pad0 st-c">' + h + '</div>', {
      cls: 'ws-sh',
      mount: function (sh, o) {
        sh.addEventListener('click', function (e) {
          var b = e.target.closest('[data-i]');
          if (!b) return;
          o.close();
          after(k, +b.dataset.i);
        });
      }
    });
  };
  function after(k, i) {
    var r = K().rec(),
      o = W.others(),
      at = -1;
    o.all.forEach(function (x, n) {
      if (x.from && x.from.id === r.id && x.from.k === k && x.from.i === i) at = n;
    });
    if (at >= 0) W.pick(at);
    else {
      var b = W.blank();
      b.name = (r.nm[k] || [])[i] || '';
      b.sex = M.PEOPLE[k][2];
      b.cur = r.cur;
      b.sch = r.sch;
      b.pt = Object.assign({}, r.pt);
      b.from = { id: r.id, k: k, i: i };
      if (!W.add(b)) return full();
    }
    A.go(at >= 0 ? '#/wasiyyah/other/shares' : '#/wasiyyah/other/family');
    if (A.route().args && A.route().args[1] === 'shares') A.rerender();
  }

  /* ---------- the law of the land ---------- */
  function law(r, res) {
    var cc = place().cc,
      g = { MA: ['morocco/369–372'], EG: ['egypt'], MY: ['egypt'] }[cc];
    if (
      !g ||
      !res.blocked.some(function (b) {
        return b.key === 'sonSon' || b.key === 'sonDaughter';
      })
    )
      return '';
    return (
      '<div class="ws-law"><p>' +
      (cc === 'MY'
        ? L(
            'In six states of Malaysia the law gives grandchildren whose parent has died up to a third.',
            'في ست ولايات ماليزية يعطي القانون الأحفاد الذين مات والدهم ما لا يزيد على الثلث.'
          )
        : L(
            'The law here gives grandchildren whose parent has died up to a third.',
            'يعطي القانون هنا الأحفاد الذين مات والدهم ما لا يزيد على الثلث.'
          )) +
      '</p>' +
      src(g.concat(['iqa:98018'])) +
      '</div>'
    );
  }

  W.farz = {
    place: place,
    school: school,
    schoolName: function (r) {
      var s = school(r);
      return (s.auto ? named(s.auto) : name(s.k)) + (s.auto && s.auto.by ? ' · ' + s.auto.by : '');
    },
    matters: matters,
    differ: differ,
    point: point,
    working: working,
    unknown: unknown,
    things: things,
    estates: estates,
    law: law,
    src: src,
    WHO: WHO,
    SRC: SRC
  };
})();
