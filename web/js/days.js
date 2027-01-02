/* Days people add to: what is established about each, what was added later, and the Sunnah to do instead.
   The narrations are verbatim (tools/build_hadith.py); every judgement links to the answer it rests on. */
(function () {
  'use strict';
  var A = window.A,
    esc = A.esc,
    ic = A.icon;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function iq(n) {
    return {
      l: 'IslamQA ' + n,
      la: 'الإسلام سؤال وجواب ' + n,
      u: 'https://islamqa.info/en/answers/' + n,
      ua: 'https://islamqa.info/ar/answers/' + n
    };
  }
  function sn(l, la, p) {
    return { l: l, la: la, u: 'https://sunnah.com/' + p };
  }
  /* t: title, s: the line on Today, said: narrations, true/added/do: [English, Arabic] */
  var DAYS = {
    newyear: {
      t: ['The new Hijrī year', 'العام الهجري الجديد'],
      s: ['Fast in Muḥarram, above all the 9th and 10th', 'صم من المحرم، وآكده التاسع والعاشر'],
      said: ['muslim:1163'],
      was: [
        'Muḥarram is a sacred month, and the best month for voluntary fasting after Ramaḍān.',
        'المحرم شهر حرام، وأفضل شهر للتطوع بالصيام بعد رمضان.'
      ],
      added: [
        'A celebration, a prayer or a duʿāʾ for the first of the year. None of these is reported from the Prophet ﷺ. The years were first counted from the Hijrah in the time of ʿUmar, may Allah be pleased with him, to date letters, not to mark a day.',
        'الاحتفال بأول السنة، أو تخصيصه بصلاة أو دعاء، فلم يُنقل شيء من ذلك عن النبي ﷺ. وإنما أُرّخ بالهجرة في زمن عمر رضي الله عنه لضبط التواريخ، لا لتعظيم يوم.'
      ],
      todo: [
        'Fast what you can of Muḥarram. If someone greets you, answer kindly.',
        'صم ما تيسر من المحرم، ومن هنأك فرد عليه بلطف.'
      ],
      refs: [sn('Muslim 1163', 'مسلم 1163', 'muslim:1163'), iq(21290)]
    },
    ashura: {
      t: ['ʿĀshūrāʾ', 'عاشوراء'],
      s: ['Fast the 10th, with the 9th before it', 'صم العاشر ومعه التاسع'],
      said: ['muslim:1162#2', 'muslim:1134', 'bukhari:1294'],
      /* the one that speaks of what was added, and stands beneath it */
      against: 'bukhari:1294',
      was: ['The fast of the 10th, with the 9th before it.', 'صيام العاشر، ومعه التاسع.'],
      added: [
        'Making it a day of mourning, wailing and striking oneself, or a day of festivity, with special food, kohl or baths for the occasion. Neither has a sound report behind it.',
        'اتخاذه يوم حزن ونياحة ولطم، أو يوم فرح يُخص بطعام أو كحل أو اغتسال، ولا يصح في شيء من ذلك خبر.'
      ],
      todo: [
        'Fast both days. Love for al-Ḥusayn and the family of the Prophet ﷺ is part of faith, and it is shown by following them and making duʿāʾ for them.',
        'صم اليومين. ومحبة الحسين وآل بيت النبي ﷺ من الإيمان، وتكون باتباعهم والدعاء لهم.'
      ],
      refs: [
        sn('Muslim 1162', 'مسلم 1162', 'muslim:1162b'),
        sn('Bukhārī 1294', 'البخاري 1294', 'bukhari:1294'),
        iq(4033)
      ]
    },
    safar: {
      t: ['The month of Ṣafar', 'شهر صفر'],
      s: ['A month like any other, with no bad luck in it', 'شهر كسائر الشهور، لا شؤم فيه'],
      said: ['bukhari:5757'],
      was: ['The Prophet ﷺ denied the belief that Ṣafar is unlucky.', 'نفى النبي ﷺ ما كان يُعتقد من شؤم صفر.'],
      added: [
        'Putting off marriage, travel or trade because of the month, and a prayer on its last Wednesday to ward off harm.',
        'تأخير الزواج أو السفر أو التجارة بسبب الشهر، وصلاة في آخر أربعاء منه لدفع البلاء.'
      ],
      todo: [
        'Carry on with your plans and rely on Allah. The morning and evening adhkār are the protection He gave you.',
        'امض في شأنك وتوكل على الله، وحصنك أذكار الصباح والمساء.'
      ],
      go: ['#/c/morning', 'Morning adhkār', 'أذكار الصباح'],
      refs: [sn('Bukhārī 5757', 'البخاري 5757', 'bukhari:5757'), iq(224025), iq(45694)]
    },
    mawlid: {
      t: ['The Mawlid', 'المولد النبوي'],
      s: ['Love him ﷺ by following him, all year', 'محبته ﷺ باتباعه طوال العام'],
      said: ['muslim:1162', 'muslim:408'],
      was: [
        'He ﷺ was born on a Monday, and he marked it by fasting Mondays, every week.',
        'وُلد ﷺ يوم الاثنين، وكان يصومه كل أسبوع.'
      ],
      added: [
        'A yearly celebration of his birth. He ﷺ did not keep one, nor did his Companions or the first three generations, though none loved him more than they did. It began centuries later.',
        'الاحتفال بمولده كل عام، فلم يفعله ﷺ ولا أصحابه ولا أهل القرون الثلاثة الأولى، وهم أشد الناس حبًا له، وإنما حدث بعدهم بقرون.'
      ],
      todo: [
        'Fast on Mondays, send blessings upon him ﷺ often, read his life and bring one more of his sunnahs into your home.',
        'صم الاثنين، وأكثر من الصلاة عليه ﷺ، واقرأ سيرته، وأدخل إلى بيتك سنة من سننه.'
      ],
      go: ['#/tasbih/salawat', 'Send blessings upon him', 'صلِّ عليه'],
      refs: [
        sn('Muslim 1162', 'مسلم 1162', 'muslim:1162e'),
        sn('Muslim 408', 'مسلم 408', 'muslim:408'),
        iq(249),
        iq(216480)
      ]
    },
    rajab: {
      t: ['The month of Rajab', 'شهر رجب'],
      s: ['A sacred month, with no worship of its own', 'شهر حرام، لا تخصه عبادة'],
      said: ['bukhari:4662'],
      was: [
        'Rajab is one of the four sacred months, in which wrongdoing is graver.',
        'رجب من الأشهر الحرم الأربعة التي يعظم فيها الظلم.'
      ],
      added: [
        'Fasts and prayers for Rajab itself. No sound hadith singles it out. The prayer of Raghāʾib, on the night of its first Friday, is fabricated, and al-Nawawī called it a reprehensible innovation.',
        'تخصيصه بصيام أو صلاة، ولم يصح في ذلك حديث. وصلاة الرغائب في ليلة أول جمعة منه موضوعة، وقد عدّها النووي بدعة منكرة.'
      ],
      todo: [
        'Keep away from sin, guard your prayers, and fast what you usually fast: Mondays, Thursdays and the white days.',
        'اجتنب المعاصي، وحافظ على صلاتك، وصم ما اعتدته: الاثنين والخميس والأيام البيض.'
      ],
      refs: [
        sn('Bukhārī 4662', 'البخاري 4662', 'bukhari:4662'),
        { l: 'Qurʾān 9:36', la: 'التوبة 36', u: 'https://quran.com/9/36' },
        iq(75394),
        iq(60180)
      ]
    },
    isra: {
      t: ['The Night Journey', 'الإسراء والمعراج'],
      s: ['Its gift was the five prayers: guard them', 'هديته الصلوات الخمس، فحافظ عليها'],
      said: ['bukhari:349'],
      was: [
        'The Night Journey and Ascension are true, and on that night the five prayers were made obligatory.',
        'الإسراء والمعراج حق، وفي تلك الليلة فُرضت الصلوات الخمس.'
      ],
      added: [
        'Fixing it on the 27th of Rajab and keeping that night with a prayer, a fast or a gathering. Its date is not established, and the Prophet ﷺ and his Companions did not single it out.',
        'تعيينه بليلة السابع والعشرين من رجب وتخصيصها بصلاة أو صيام أو اجتماع، فلم يثبت تاريخه، ولم يخصه النبي ﷺ ولا أصحابه بشيء.'
      ],
      todo: [
        'Pray the five on time today and every day. That is what he ﷺ brought back.',
        'صلِّ الخمس في وقتها اليوم وكل يوم، فهي ما رجع به ﷺ.'
      ],
      go: ['#/salah', 'Prayer times', 'مواقيت الصلاة'],
      refs: [
        sn('Bukhārī 349', 'البخاري 349', 'bukhari:349'),
        { l: 'Qurʾān 17:1', la: 'الإسراء 1', u: 'https://quran.com/17/1' },
        iq(60288)
      ]
    },
    nisf: {
      t: ['Mid-Shaʿbān', 'ليلة النصف من شعبان'],
      s: ['Fast often in Shaʿbān. No special prayer tonight', 'أكثر الصيام في شعبان، ولا صلاة تخص الليلة'],
      said: ['bukhari:1969', 'bukhari:1145'],
      was: [
        'The Prophet ﷺ fasted more in Shaʿbān than in any month but Ramaḍān. And Allah descends in the last third of every night, not this one alone.',
        'كان النبي ﷺ يصوم في شعبان أكثر من غيره إلا رمضان. والنزول الإلهي في الثلث الأخير من كل ليلة لا في هذه وحدها.'
      ],
      added: [
        'A special prayer for this night, gatherings and food for it, and fasting the 15th for its own sake. The reports for these are weak or fabricated. Scholars differ over the reports of forgiveness on this night, but those reports teach no special prayer.',
        'تخصيص الليلة بصلاة أو اجتماع أو طعام، وإفراد الخامس عشر بالصيام لذاته، والأخبار في ذلك ضعيفة أو موضوعة. واختلف أهل العلم في أحاديث المغفرة فيها، وليس فيها صلاة خاصة.'
      ],
      todo: [
        'Fast often this month. The 15th is one of the white days, so fast it with the 13th and 14th. Pray at night as you would on any night, and make peace with whoever you have fallen out with.',
        'أكثر من الصيام هذا الشهر. والخامس عشر من الأيام البيض، فصمه مع الثالث عشر والرابع عشر. وقم من الليل كما تقوم في غيره، وأصلح ما بينك وبين من خاصمت.'
      ],
      refs: [
        sn('Bukhārī 1969', 'البخاري 1969', 'bukhari:1969'),
        sn('Bukhārī 1145', 'البخاري 1145', 'bukhari:1145'),
        iq(8907),
        iq(154183)
      ]
    },
    doubt: {
      t: ['The days before Ramaḍān', 'الأيام قبل رمضان'],
      s: ['Do not fast ahead of it, unless it is your habit', 'لا تتقدمه بصيام إلا أن يوافق عادتك'],
      said: ['bukhari:1914'],
      was: [
        'The Prophet ﷺ told us not to run ahead of Ramaḍān with a day or two of fasting.',
        'نهى النبي ﷺ عن تقدم رمضان بصوم يوم أو يومين.'
      ],
      added: [
        'Fasting the last day of Shaʿbān “to be safe”, in case the moon was missed.',
        'صيام آخر يوم من شعبان احتياطًا لرمضان.'
      ],
      todo: [
        'Look for the moon. If you fast Mondays and Thursdays and one falls here, keep your habit. Make up any days you still owe.',
        'تراءَ الهلال. وإن وافق صيامًا اعتدته كالاثنين والخميس فصمه، واقض ما بقي عليك.'
      ],
      refs: [sn('Bukhārī 1914', 'البخاري 1914', 'bukhari:1914')]
    }
  };

  A.dayTruth = function (key) {
    var h = A.hijri(key),
      m = h.m,
      d = h.d;
    if (m === 1 && d === 1) return 'newyear';
    if (m === 1 && (d === 9 || d === 10)) return 'ashura';
    if (m === 2 && (d === 1 || (A.dow(key) === 3 && A.hijri(A.shift(key, 7)).m !== 2))) return 'safar';
    if (m === 3 && d === 12) return 'mawlid';
    /* the first of the month, and its first Friday with the night before it */
    if (m === 7 && (d === 1 || (d < 8 && A.dow(key) === 5))) return 'rajab';
    if (m === 7 && d === 27) return 'isra';
    if (m === 8 && d === 15) return 'nisf';
    if (A.beforeRamadan(key, h)) return 'doubt';
    return '';
  };
  var MONTH = { 1: ['newyear', 'ashura'], 2: ['safar'], 3: ['mawlid'], 7: ['rajab', 'isra'], 8: ['nisf', 'doubt'] };

  function row(id, sub) {
    var x = DAYS[id];
    return (
      '<button type="button" class="occ slim press h-teal day-truth" data-a="day-truth" data-id="' +
      id +
      '"><span class="badge b-s">' +
      ic('book', 's') +
      '</span><span class="grow no-tr"><span class="t">' +
      esc(L(x.t[0], x.t[1])) +
      '</span><span class="d">' +
      esc(sub || L(x.s[0], x.s[1])) +
      '</span></span><span class="faint">' +
      ic('right', 's') +
      '</span></button>'
    );
  }
  /* on Today: the day itself, or the evening that leads into it */
  A.dayTruthRow = function (key, evening) {
    var id = A.dayTruth(evening ? A.shift(key, 1) : key);
    return id ? row(id) : '';
  };
  A.dayTruthFor = function (key) {
    var id = A.dayTruth(key);
    return id ? row(id) : '';
  };
  A.monthTruth = function (m) {
    return (MONTH[m] || [])
      .map(function (id) {
        return row(id);
      })
      .join('');
  };

  /* The days others keep. On the day itself, a quiet way to what one asks about it (js/v-answers.js): the greeting, the
     food, the gift. Nothing is said of the day here, and it waits on no setting: it is there for a day or two a year. */
  function easter(y) {
    var a = y % 19,
      b = Math.floor(y / 100),
      c = y % 100,
      h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30,
      l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451),
      n = h + l - 7 * m + 114;
    return y + '-0' + Math.floor(n / 31) + '-' + ('0' + ((n % 31) + 1)).slice(-2);
  }
  var OTHERS = {
    christmas: ['', 'Christmas', 'عيد الميلاد'],
    newyear: ['gregorian-new-year', 'New Year', 'رأس السنة الميلادية'],
    halloween: ['halloween-celebration', 'Halloween', 'الهالوين'],
    valentine: ['valentines-day', 'Valentine’s Day', 'عيد الحب'],
    easter: ['easter-celebration', 'Easter', 'عيد الفصح']
  };
  A.othersDay = function (key) {
    var d = key.slice(5);
    if (d >= '12-24' && d <= '12-26') return 'christmas';
    if (d === '12-31' || d === '01-01') return 'newyear';
    if (d === '10-31') return 'halloween';
    if (d === '02-14') return 'valentine';
    var e = easter(+key.slice(0, 4));
    return key >= A.shift(e, -2) && key <= A.shift(e, 1) ? 'easter' : '';
  };
  A.othersDayRow = function (key) {
    var x = OTHERS[A.othersDay(key)];
    return x
      ? '<a class="occ slim press h-sand day-truth" href="#/answers/festivals' +
          (x[0] && '/' + x[0]) +
          '"><span class="badge b-s">' +
          ic('people', 's') +
          '</span><span class="grow no-tr"><span class="t">' +
          esc(L(x[1], x[2])) +
          '</span><span class="d">' +
          esc(
            x[0]
              ? L('What scholars say about it', 'ما قاله أهل العلم فيه')
              : L('Greetings, food and gifts: what scholars say', 'التهنئة والطعام والهدية في كلام أهل العلم')
          ) +
          '</span></span><span class="faint">' +
          ic('right', 's') +
          '</span></a>'
      : '';
  };

  /* One set of translations and references for the sheet, image and plain text. */
  function sections(x) {
    return [
      ['is', 'check', L('What is established', 'ما ثبت'), x.was],
      ['not', 'info', L('What was added later', 'ما أُحدث بعد ذلك'), x.added],
      ['do', 'heart', L('What to do instead', 'البديل من السنة'), x.todo]
    ].map(function (p) {
      return { cls: p[0], icon: p[1], title: p[2], body: L(p[3][0], p[3][1]) };
    });
  }
  A.acts['day-list'] = function () {
    A.sheet(
      A.T('Sunnah reminders'),
      '<div class="col">' +
        Object.keys(DAYS)
          .map(function (id) {
            return row(id);
          })
          .join('') +
        '</div>'
    );
  };
  A.acts['day-share'] = function (el) {
    var x = DAYS[el.dataset.id];
    if (!x) return;
    function build() {
      return {
        title: L(x.t[0], x.t[1]),
        parts: sections(x),
        refs: x.refs.map(function (r) {
          return A.ar() ? A.arDigits(r.la) : r.l;
        })
      };
    }
    A.openCardSheet({
      title: function () {
        return L(x.t[0], x.t[1]);
      },
      draw: function (fmt, k, opts) {
        var b = build();
        return A.guidanceCard(b.title, b.parts, b.refs, fmt, k, opts);
      },
      text: function () {
        var b = build(),
          lines = b.parts.map(function (p) {
            return p.title + '\n' + p.body;
          }),
          links = x.refs.map(function (r, i) {
            return b.refs[i] + '\n' + L(r.u, r.ua || r.u);
          });
        return A.withAppLink([b.title].concat(lines, [links.join('\n')]).join('\n\n'));
      }
    });
  };

  A.acts['day-truth'] = function (el) {
    var x = DAYS[el.dataset.id];
    if (!x) return;
    function part(p) {
      return (
        '<section class="dt-p ' +
        p.cls +
        '"><h4>' +
        ic(p.icon, 's') +
        esc(p.title) +
        '</h4><p>' +
        esc(p.body) +
        '</p></section>'
      );
    }
    var parts = sections(x);
    A.sheet(
      L(x.t[0], x.t[1]),
      '<div class="dt no-tr">' +
        part(parts[0]) +
        x.said
          .map(function (k) {
            return k === x.against ? '' : A.saidFold(k);
          })
          .join('') +
        part(parts[1]) +
        (x.against ? A.saidFold(x.against) : '') +
        part(parts[2]) +
        '<button type="button" class="btn sec" data-a="day-share" data-id="' +
        esc(el.dataset.id) +
        '">' +
        ic('share', 's') +
        esc(L('Share card', 'شارك البطاقة')) +
        '</button>' +
        (x.go ? '<a class="btn pri" href="' + x.go[0] + '">' + esc(L(x.go[1], x.go[2])) + '</a>' : '') +
        '<details class="hd-fold dt-why"><summary>' +
        esc(L('Why it matters', 'لماذا يهم ذلك')) +
        '</summary>' +
        A.said('bukhari:2697', '', true) +
        '<p class="muted small">' +
        esc(
          L(
            'Many people keep these days out of love and good intention. Worship is accepted when it is sincere and follows what he ﷺ taught.',
            'كثير من الناس يحيون هذه الأيام حبًا وحسن نية، والعبادة تُقبل إذا كانت خالصة وعلى ما علّمه ﷺ.'
          )
        ) +
        '</p></details><div class="refs">' +
        x.refs
          .concat([sn('Bukhārī 2697', 'البخاري 2697', 'bukhari:2697')])
          .map(function (r) {
            return '<a href="' + L(r.u, r.ua || r.u) + '" target="_blank" rel="noopener">' + esc(L(r.l, r.la)) + '</a>';
          })
          .join('') +
        '</div></div>',
      { head: A.shareMark(el.dataset.id, '', '', 'day-share') }
    );
  };
})();
