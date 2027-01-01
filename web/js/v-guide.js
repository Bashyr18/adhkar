/* Dress and ʿawrah: what the Qurʾān and Sunnah set out, for sisters and brothers. Each point carries the Prophet's ﷺ
   words verbatim (hadith.js) and its grade; where scholars differ, both positions are named. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    esc = A.esc,
    ic = A.icon;
  var SN = function (k) {
    return 'https://sunnah.com/' + k;
  };
  var LABEL = { abudawud: 'Abū Dāwūd', bukhari: 'Bukhārī', muslim: 'Muslim', tirmidhi: 'Tirmidhī', nasai: 'an-Nasāʾī' };
  function cite(k) {
    var p = k.split(':'),
      g = A.grade ? A.grade(k) : '';
    return esc(A.T(LABEL[p[0]] + ' ' + p[1])) + (g ? ' · ' + esc(A.T(g)) : '');
  }
  function ref(k) {
    return '<a href="' + SN(k) + '" data-a="ext">' + ic('link', 'xs') + cite(k) + '</a>';
  }
  /* the condition in a line; where a narration stands behind it, a press opens it with its source */
  function point(icon, title, note, key, extra, open) {
    var head =
      '<span class="badge b-s">' +
      ic(icon, 's') +
      '</span><div class="grow"><div class="t">' +
      esc(title) +
      '</div>' +
      (note ? '<div class="s">' + esc(note) + '</div>' : '') +
      (extra ? (typeof extra === 'function' ? extra() : extra) : '') +
      '</div>';
    if (!key) return '<div class="gd-pt">' + head + '</div>';
    return (
      '<details class="gd-pt gd-more"' +
      (open ? ' open' : '') +
      '><summary>' +
      head +
      ic('right', 'xs') +
      '</summary><div class="gd-b">' +
      A.saidFold(key, '') +
      '<div class="refs">' +
      ref(key) +
      A.shareMark('h-' + key, title) +
      '</div></div></details>'
    );
  }
  var SISTERS = [
    [
      'user',
      'The whole body is covered, except the face and hands',
      'Scholars differ on the face: al-Albānī held it may show and covering it is better; Ibn Bāz and Ibn ʿUthaymīn held it is covered too.',
      null,
      '<div class="refs"><a href="https://quran.com/24/31" data-a="ext">' +
        ic('link', 'xs') +
        'Qurʾān 24:31</a><a href="https://quran.com/33/59" data-a="ext">' +
        ic('link', 'xs') +
        'Qurʾān 33:59</a></div>'
    ],
    ['spark', 'Not an adornment in itself', 'The covering itself does not draw attention.', null],
    ['shield', 'Thick, not transparent', 'Nothing beneath it shows through.', null],
    ['garment', 'Loose, not tight', 'It does not describe the shape of the body.', null],
    ['leaf', 'Not perfumed outside the home', null, 'abudawud:4173'],
    ['user', 'Not resembling the dress of men', null, 'bukhari:5885'],
    ['globe', 'Not resembling the dress particular to non-Muslims', null, 'abudawud:4031'],
    ['star', 'Not worn for fame', null, 'abudawud:4029']
  ];
  var BROTHERS = [
    ['user', 'The ʿawrah is from the navel to the knee', 'The thigh is part of it.', 'tirmidhi:2798'],
    ['shield', 'The garment stays above the ankles', null, 'bukhari:5787'],
    ['star', 'No silk and no gold', null, 'nasai:5144'],
    ['user', 'Not resembling the dress of women', null, 'bukhari:5885'],
    ['globe', 'Not resembling the dress particular to non-Muslims', null, 'abudawud:4031'],
    ['heart', 'Not worn for fame', null, 'abudawud:4029'],
    ['sun', 'White is among the best of garments', null, 'tirmidhi:994']
  ];
  var tab = null;
  A.V.modesty = function () {
    if (!tab) tab = S.profile.gender === 'm' ? 'b' : 's';
    var list = tab === 's' ? SISTERS : BROTHERS;
    var h =
      '<header class="top"><div class="tt"><div class="eyebrow">From the Qurʾān and Sunnah</div><h1 class="no-tr">' +
      (A.ar() ? 'ستر <em>العورة</em> واللباس' : 'Dress &amp; <em>ʿawrah</em>') +
      '</h1></div>' +
      /* in Arabic the hadith already shows in Arabic: no switch for it */
      (A.ar()
        ? ''
        : '<div class="acts"><button type="button" class="chip' +
          (showAr ? ' on' : '') +
          '" data-a="gd-ar" aria-pressed="' +
          showAr +
          '">Arabic</button></div>') +
      '</header>';
    h +=
      '<div class="seg gd-seg"><button type="button" data-a="gd-tab" data-v="s" aria-pressed="' +
      (tab === 's') +
      '">Sisters</button><button type="button" data-a="gd-tab" data-v="b" aria-pressed="' +
      (tab === 'b') +
      '">Brothers</button></div>';
    if (tab === 's')
      h +=
        '<div class="card col gd-lead h-rose"><div class="eyebrow" style="color:var(--rose)">The conditions of the jilbāb</div><p class="muted small">As gathered by al-Albānī in Jilbāb al-Marʾah al-Muslimah.</p><a class="btn sec sm" href="#/women" style="align-self:flex-start;margin-top:4px">' +
        ic('book', 'xs') +
        (A.ar() ? 'فقه المرأة: الصلاة والصيام والطهارة ورمضان' : 'Sisters’ fiqh: Ṣalāh, Ṣiyām, Purity &amp; Ramaḍān') +
        ic('right', 'xs') +
        '</a></div>';
    h +=
      '<div class="card pad0 gd-list">' +
      list
        .map(function (x) {
          return point(x[0], x[1], x[2], x[3], x[4]);
        })
        .join('') +
      '</div>';
    if (tab === 's')
      h +=
        '<div class="sec"><h2>In ṣalāh</h2></div><div class="card col">' +
        point('mosque', 'Cover all but the face and hands', 'Many scholars include the feet.', 'abudawud:641') +
        '</div>';
    if (tab === 's')
      h +=
        '<div class="card col gd-q">' +
        A.said('quran:33:59') +
        '<div class="refs"><a href="https://quran.com/33/59" data-a="ext">' +
        ic('link', 'xs') +
        'Qurʾān 33:59</a></div></div>';
    h +=
      '<div class="card col gd-q">' +
      A.said('quran:7:26') +
      '<div class="refs"><a href="https://quran.com/7/26" data-a="ext">' +
      ic('link', 'xs') +
      'Qurʾān 7:26</a></div></div>';
    return {
      html: h,
      title: 'Dress & ʿawrah',
      tab: 0,
      mount: function (el) {
        var v = A.$('.view', el);
        if (v) v.classList.add('gd-page');
        A.$$('details.hd-fold', el).forEach(function (d) {
          d.open = showAr;
        });
        /* the Arabic asked for is seen: what holds it opens with it */
        if (showAr)
          A.$$('.gd-more', el).forEach(function (d) {
            d.open = true;
          });
      }
    };
  };
  /* one switch shows or hides the Arabic of every point on the page */
  var showAr = false;
  A.acts['gd-ar'] = function () {
    showAr = !showAr;
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['gd-tab'] = function (el) {
    tab = el.dataset.v;
    A.N.haptic('tick');
    A.rerender();
  };

  /* ================= Sisters' fiqh (#/women) =================
     One line for each ruling, taken from the narration under it; a press opens the narration itself, from
     tools/build_hadith.py, with its reference and grade. After it, where scholars have more to say, who said it and where, from the same
     entries as the fiqh answers (tools/src/answers/women.json). The section is in the address, so Back, a redraw and a link
     from another page all keep it. */
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function wPoint(x, i) {
    var who = A.answerWho(SCHOLARS[x[1]]),
      from = [A.T(A.refLabel(x[5]))].concat(who.slice(0, 2));
    return (
      '<button type="button" class="w-pt no-tr" data-a="w-open" data-i="' +
      i +
      '"><span class="badge b-s">' +
      ic(x[0], 's') +
      '</span><span class="grow"><b>' +
      esc(L(x[1], x[2])) +
      '</b><span class="s">' +
      esc(L(x[3], x[4])) +
      '</span><small>' +
      esc(from.join(' · ')) +
      '</small></span>' +
      ic('right', 'xs') +
      '</button>'
    );
  }
  A.acts['w-open'] = function (el) {
    var x = W_SECS[el.closest('[data-sec]').dataset.sec].items[+el.dataset.i];
    A.N.haptic('tick');
    A.rulingSheet(L(x[1], x[2]), L(x[3], x[4]), [x[5]].concat(x[6] || []), SCHOLARS[x[1]]);
  };
  /* a ruling here, and its entry among the fiqh answers */
  var SCHOLARS = {
    Covering: 'awrah-prayer',
    'At home or in the masjid': 'masjid-perfume',
    'Rows behind the men': 'women-congregation',
    Jumuʿah: 'jumuah',
    ʿĪd: 'eid-hayd',
    'When to make them up': 'qada-spread',
    'Pregnant or nursing': 'pregnant-nursing',
    'Yellow or brown discharge': 'discharge',
    'Irregular bleeding': 'istihadah',
    'After childbirth': 'nifas-forty',
    'Ghusl and braided hair': 'ghusl-braids',
    'The Qurʾān': 'quran-in-hayd'
  };
  var W_SECS = {
    salah: {
      en: 'Ṣalāh',
      ar: 'الصلاة',
      items: [
        [
          'garment',
          'Covering',
          'الستر',
          'A grown woman prays in a khimār, at home too.',
          'تصلي المرأة البالغة بخمار، ولو كانت وحدها في بيتها.',
          'abudawud:641'
        ],
        [
          'home',
          'At home or in the masjid',
          'في البيت أو المسجد',
          'She is not kept from the masjid, and her home is better for her.',
          'لا تُمنع من المسجد، وبيتها خير لها.',
          'abudawud:567'
        ],
        [
          'mosque',
          'Rows behind the men',
          'الصفوف خلف الرجال',
          'The last of the women’s rows is the best.',
          'خير صفوف النساء آخرها.',
          'muslim:440'
        ],
        [
          'hands',
          'Alerting the imam',
          'تنبيه الإمام',
          'Men say Subḥānallāh; women clap.',
          'التسبيح للرجال، والتصفيق للنساء.',
          'bukhari:1203'
        ],
        [
          'minbar',
          'Jumuʿah',
          'الجمعة',
          'Not required of her: she prays it with the imam, or Dhuhr at home.',
          'لا تجب عليها: تصليها مع الإمام، أو تصلي الظهر في بيتها.',
          'abudawud:1067'
        ],
        [
          'spark',
          'ʿĪd',
          'العيد',
          'She goes out to it. In ḥayḍ, she stays behind the people and says the takbīr with them.',
          'تخرج إليه. والحائض تكون خلف الناس وتكبّر معهم.',
          'muslim:890'
        ]
      ],
      links: [
        ['#/learn', 'mosque', 'Learn the prayer', 'تعلّم الصلاة'],
        ['#/modesty', 'garment', 'Dress & ʿawrah', 'اللباس والعورة']
      ]
    },
    siyam: {
      en: 'Ṣiyām',
      ar: 'الصيام',
      items: [
        [
          'fast',
          'After ḥayḍ',
          'بعد الحيض',
          'Make up the fasts, not the prayers.',
          'تقضي الصوم، ولا تقضي الصلاة.',
          'muslim:335'
        ],
        [
          'cal',
          'When to make them up',
          'وقت القضاء',
          'Before the next Ramaḍān. ʿĀʾishah رضي الله عنها made hers up in Shaʿbān.',
          'قبل رمضان التالي. وكانت عائشة رضي الله عنها تقضي في شعبان.',
          'bukhari:1950'
        ],
        [
          'heart',
          'Pregnant or nursing',
          'الحامل والمرضع',
          'The fast is lifted from her. Scholars differ on what she owes after.',
          'وُضع عنها الصوم. واختلف العلماء فيما يلزمها بعده.',
          'abudawud:2408'
        ],
        [
          'home',
          'Voluntary fasts',
          'صوم التطوع',
          'With her husband’s permission while he is at home.',
          'بإذن زوجها إذا كان حاضرًا.',
          'bukhari:5195'
        ]
      ],
      links: [
        ['#/calendar', 'cal', 'Fasting calendar', 'تقويم الصيام'],
        ['#/ramadan', 'moonstar', 'Fasts to make up', 'قضاء رمضان']
      ]
    },
    purity: {
      en: 'Purity',
      ar: 'الطهارة',
      items: [
        [
          'spark',
          'Yellow or brown discharge',
          'الصفرة والكدرة',
          'After purity, it is not counted.',
          'لا تُعدّ شيئًا بعد الطهر.',
          'abudawud:307'
        ],
        [
          'shield',
          'Irregular bleeding',
          'الاستحاضة',
          'It is not ḥayḍ. Leave prayer only for your usual days, then wash and pray, with wuḍūʾ for each prayer.',
          'ليست حيضًا. اتركي الصلاة أيام عادتك فقط، ثم اغتسلي وصلّي، وتوضئي لكل صلاة.',
          'bukhari:228'
        ],
        [
          'heart',
          'After childbirth',
          'النفاس',
          'Up to forty days. If you are clean sooner, wash and pray.',
          'إلى أربعين يومًا. فإن رأيتِ الطهر قبلها فاغتسلي وصلّي.',
          'abudawud:311',
          'tirmidhi:139'
        ],
        [
          'wudu',
          'Ghusl and braided hair',
          'الغسل والضفائر',
          'For janābah, three handfuls over the head are enough, braids and all.',
          'يكفي في الجنابة ثلاث حثيات على الرأس دون نقض الضفائر.',
          'muslim:330'
        ],
        [
          'leaf',
          'After the ghusl of ḥayḍ',
          'بعد غسل الحيض',
          'Wipe the trace of blood with cotton and musk.',
          'تتبّعي أثر الدم بقطنة فيها مسك.',
          'muslim:332'
        ]
      ],
      links: [
        ['#/purity/ghusl', 'wudu', 'Ghusl, step by step', 'الغسل خطوة بخطوة'],
        ['#/purity/wudu', 'wudu', 'Wuḍūʾ, step by step', 'الوضوء خطوة بخطوة']
      ]
    },
    ramadan: {
      en: 'Ramaḍān',
      ar: 'رمضان',
      items: [
        [
          'moonstar',
          'In your excused days',
          'في أيام العذر',
          'Allah decreed it for the daughters of Ādam. Duʿāʾ, dhikr and charity stay open.',
          'شيء كتبه الله على بنات آدم. والدعاء والذكر والصدقة أبوابها مفتوحة.',
          'bukhari:305'
        ],
        [
          'spark',
          'Laylat al-Qadr',
          'ليلة القدر',
          'Ask with the duʿāʾ taught to ʿĀʾishah رضي الله عنها.',
          'ادعي بما علّمه النبي ﷺ عائشة رضي الله عنها.',
          'tirmidhi:3513'
        ],
        [
          'adhkar',
          'Remembrance',
          'الذكر',
          'The best of deeds, and the purest with Allah.',
          'خير الأعمال وأزكاها عند الله.',
          'tirmidhi:3377'
        ],
        [
          'dates',
          'Feeding those who fast',
          'إفطار الصائمين',
          'The same reward as theirs, and theirs is not lessened.',
          'لكِ مثل أجرهم، ولا ينقص من أجرهم شيء.',
          'tirmidhi:807'
        ],
        [
          'give',
          'Charity',
          'الصدقة',
          'The Prophet ﷺ was most generous in Ramaḍān.',
          'كان النبي ﷺ أجود ما يكون في رمضان.',
          'muslim:2308'
        ],
        [
          'quran',
          'The Qurʾān',
          'القرآن',
          'Listen and reflect. Scholars differ on reciting in ḥayḍ.',
          'استمعي وتدبّري. واختلف العلماء في قراءة الحائض.',
          'muslim:804'
        ]
      ],
      links: [
        ['#/c/ramadan', 'moonstar', 'Ramaḍān adhkār', 'أدعية رمضان'],
        ['#/answered', 'hands', 'Times of duʿāʾ', 'أوقات الإجابة'],
        ['#/tracker', 'tracker', 'Count dhikr', 'عدّاد الذكر'],
        ['#/quran', 'quran', 'Listen to the Qurʾān', 'استمعي للقرآن']
      ]
    }
  };
  var W_ORDER = ['salah', 'siyam', 'purity', 'ramadan'];
  A.V.women = function (a) {
    /* dress has its own page, with all its evidence */
    if (a && a[0] === 'dress') return A.V.modesty([]);
    var k =
        a && Object.prototype.hasOwnProperty.call(W_SECS, a[0])
          ? a[0]
          : A.isRamadan && A.isRamadan(A.today())
            ? 'ramadan'
            : S.excused && S.excused.on
              ? 'purity'
              : 'salah',
      sec = W_SECS[k],
      h =
        A.back('Back', '#/') +
        '<header class="top"><div class="tt"><div class="eyebrow">' +
        esc(L('From the Sunnah', 'من السنة')) +
        '</div><h1 class="no-tr">' +
        (A.ar() ? 'فقه <em>المرأة</em>' : 'Sisters’ <em>fiqh</em>') +
        '</h1></div></header><div class="seg w-tabs" role="group" aria-label="' +
        esc(L('Topics', 'الأقسام')) +
        '">' +
        W_ORDER.map(function (o) {
          return (
            '<button type="button" class="no-tr" data-a="nav" data-href="#/women/' +
            o +
            '" aria-pressed="' +
            (o === k) +
            '">' +
            esc(L(W_SECS[o].en, W_SECS[o].ar)) +
            '</button>'
          );
        }).join('') +
        '</div><div class="card pad0 gd-list h-rose" data-sec="' +
        k +
        '">' +
        sec.items.map(wPoint).join('') +
        '</div><div class="w-acts">' +
        sec.links
          .map(function (l) {
            return '<a class="btn sec sm no-tr" href="' + l[0] + '">' + ic(l[1], 'xs') + esc(L(l[2], l[3])) + '</a>';
          })
          .join('') +
        '</div>' +
        A.answersLink(
          'sisters',
          'Ask something else',
          'لديك سؤال آخر؟',
          'Search every fiqh answer in the app',
          'ابحث في كل الأجوبة الفقهية'
        );
    return { html: h, title: L('Sisters’ fiqh', 'فقه المرأة'), tab: 4 };
  };
})();
