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
  var LABEL_AR = { abudawud: 'أبو داود', bukhari: 'البخاري', muslim: 'مسلم', tirmidhi: 'الترمذي', nasai: 'النسائي' };
  function ref(k) {
    var p = k.split(':'),
      g = A.grade ? A.grade(k) : '',
      ar = A.ar && A.ar();
    return (
      '<a href="' +
      SN(k) +
      '" data-a="ext">' +
      ic('link', 'xs') +
      esc((ar ? LABEL_AR[p[0]] : LABEL[p[0]]) + ' ' + (ar && A.fmtN ? A.fmtN(p[1]) : p[1])) +
      (g ? ' · ' + esc(ar && A.T ? A.T(g) : g) : '') +
      '</a>'
    );
  }
  function point(icon, title, note, key, extra) {
    return (
      '<div class="gd-pt"><span class="badge b-s">' +
      ic(icon, 's') +
      '</span><div class="grow"><div class="t">' +
      esc(title) +
      '</div>' +
      (note ? '<div class="s">' + esc(note) + '</div>' : '') +
      (extra ? (typeof extra === 'function' ? extra() : extra) : '') +
      (key ? A.saidFold(key, '') + '<div class="refs">' + ref(key) + '</div>' : '') +
      '</div></div>'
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

  /* ================= Sisters' Fiqh (#/women) =================
     Authentic fiqh for Muslim women from the Qurʾān and verified Sunnah (Ṣaḥīḥ / Ḥasan only, every text verbatim
     from tools/build_hadith.py). Covers Ṣalāh, Ṣiyām, Purity (ḥayḍ, nifās, istiḥāḍah, ghusl), Ramaḍān worship
     (including break days & Laylat al-Qadr), and Dress & ʿawrah. Recognised scholarly differences are named calmly. */
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function wPoint(icon, tEn, tAr, sEn, sAr, key, extra) {
    var title = L(tEn, tAr),
      note = L(sEn || '', sAr || '');
    return (
      '<div class="gd-pt"><span class="badge b-s">' +
      ic(icon, 's') +
      '</span><div class="grow no-tr"><div class="t">' +
      esc(title) +
      '</div>' +
      (note ? '<div class="s">' + esc(note) + '</div>' : '') +
      (extra ? (typeof extra === 'function' ? extra() : extra) : '') +
      (key ? A.saidFold(key, '') + '<div class="refs">' + ref(key) + '</div>' : '') +
      '</div></div>'
    );
  }
  var W_SECS = {
    salah: {
      en: 'Ṣalāh',
      ar: 'الصلاة',
      hue: 'jade',
      leadEn: 'Prayer rulings specific to women, with their primary narrations.',
      leadAr: 'أحكام الصلاة الخاصة بالمرأة المسلمة بأدلتها الصحيحة من السنة.',
      items: [
        [
          'garment',
          'Covering in ṣalāh',
          'ستر العورة في الصلاة',
          'Cover the whole body except the face and hands; many scholars also require covering the feet. Prayer is invalid if hair, neck, or body is uncovered, even when praying alone at home.',
          'تستر المرأة بدنها كله إلا الوجه والكفين، ويوجب كثير من العلماء ستر القدمين أيضًا. ولا تصح الصلاة إذا انكشف الشعر أو العنق أو شيء من البدن ولو صلت وحدها في بيتها.',
          'abudawud:641'
        ],
        [
          'home',
          'Praying at home or in the masjid',
          'الصلاة في البيت والمسجد',
          'Women are not prevented from attending the masjid when dressed modestly without perfume, yet praying in her home carries greater reward.',
          'لا تُمنع النساء من المساجد مع الستر وترك الطيب، وصلاتها في بيتها أفضل وأعظم أجرًا.',
          'abudawud:567'
        ],
        [
          'mosque',
          'Rows in congregation',
          'الصفوف في الجماعة',
          'In a mixed congregation behind a male imām, the back rows are best for women. In a congregation of women alone, the first row is best and the woman leading stands in the middle of the first row.',
          'في جماعة الرجال والنساء يكون خير صفوف النساء آخرها. أما في جماعة النساء وحدهن فخيرها أولها، وتقف الإمامة وسط الصف الأول.',
          'muslim:440'
        ],
        [
          'hands',
          'Alerting the imām during prayer',
          'التنبيه في الصلاة بالتصفيق',
          'If something occurs in prayer or the imām forgets, men say Subḥānallāh and women clap gently (striking the inside of one hand against the back of the other).',
          'إذا ناب أمر في الصلاة أو سها الإمام، فالتسبيح للرجال والتصفيق للنساء بضرب باطن الكف على ظهر الأخرى برفق.',
          'bukhari:1203'
        ],
        [
          'minbar',
          'Jumuʿah prayer',
          'صلاة الجمعة',
          'Jumuʿah is not obligatory upon women; she prays Ẓuhr (four rakʿahs). If she attends Jumuʿah with the congregation, it suffices in place of Ẓuhr.',
          'الجمعة ليست واجبة على المرأة، فتصلي الظهر أربعًا في بيتها، وإن حضرت الجمعة مع الجماعة أجزأتها عن الظهر.',
          'abudawud:1067'
        ],
        [
          'spark',
          'Attending the ʿĪd gathering',
          'شهود صلاة العيد ودعوة المسلمين',
          'Women are encouraged to go out to the ʿĪd prayer ground to witness the goodness and join the Muslims’ duʿāʾ; those in ḥayḍ keep away from the prayer area itself.',
          'يُشرع خروج النساء إلى مصلى العيد ليشهدن الخير ودعوة المسلمين، وتعتزل الحُيّض المصلى.',
          'muslim:890'
        ]
      ],
      links: [
        ['#/learn', 'mosque', 'Learn the prayer', 'تعلّم الصلاة'],
        ['#/modesty', 'garment', 'Dress & ʿawrah', 'ستر العورة واللباس']
      ]
    },
    siyam: {
      en: 'Ṣiyām',
      ar: 'الصيام',
      hue: 'teal',
      leadEn: 'Fasting, make-up days (qaḍāʾ), pregnancy, nursing, and voluntary fasts.',
      leadAr: 'أحكام الصيام والقضاء والحمل والرضاع وصيام التطوع بأدلتها الصحيحة.',
      items: [
        [
          'fast',
          'Make up missed fasts, never missed prayers',
          'قضاء الصوم دون الصلاة',
          'During ḥayḍ and nifās, fasting and prayer are not performed. Afterward, she makes up the missed Ramaḍān fasts, and never makes up the missed prayers.',
          'لا تصلي الحائض ولا النفساء ولا تصومان، ثم تقضيان ما فاتهما من صيام رمضان ولا تقضيان الصلاة.',
          'muslim:335'
        ],
        [
          'cal',
          'Make-up window until the next Ramaḍān',
          'سعة وقت القضاء إلى شعبان',
          'Missed Ramaḍān fasts may be made up consecutively or separately any time before the next Ramaḍān; ʿĀʾishah رضي الله عنها used to complete hers in Shaʿbān.',
          'يجوز قضاء أيام رمضان متتابعة أو متفرقة قبل دخول رمضان التالي، وكانت عائشة رضي الله عنها تقضي ما عليها في شعبان.',
          'bukhari:1950'
        ],
        [
          'heart',
          'Pregnancy and nursing',
          'الحامل والمرضع',
          'Allah has lifted the obligation to fast when pregnant or nursing if she fears hardship or harm for herself or her child. Scholars differ on what follows: Ibn Bāz, Ibn ʿUthaymīn, and the majority hold she makes up the missed days later; Ibn ʿAbbās and Ibn ʿUmar held feeding one poor person per missed day suffices. Ask a scholar for your case.',
          'وضع الله الصيام عن الحامل والمرضع إذا خافتا على أنفسهما أو ولدهما. واختلف العلماء فيما يلزمهما: فذهب الجمهور وابن باز وابن عثيمين إلى القضاء فقط عند القدرة، وذهب ابن عباس وابن عمر إلى الإطعام عن كل يوم مسكينًا. واسألي أهل العلم لحالتك.',
          'abudawud:2408'
        ],
        [
          'home',
          'Voluntary fasts when her husband is present',
          'صيام التطوع بإذن الزوج الشاهد',
          'A married woman asks her husband’s permission before observing a voluntary (nāfilah) fast while he is at home. Obligatory Ramaḍān fasts and pressing qaḍāʾ need no permission.',
          'تستأذن الزوجة زوجها قبل صيام التطوع إذا كان حاضرًا، أما صيام رمضان الفرض والقضاء الذي ضاق وقته فلا يحتاج إلى إذن.',
          'bukhari:5195'
        ],
        [
          'dates',
          'Preparing ifṭār earns the fasting reward',
          'إفطار الصائم وإعداد الطعام بنيّة صالحة',
          'Preparing suḥūr and ifṭār for family or guests with sincere intention brings a reward equal to every fasting person’s fast, without reducing theirs.',
          'إعداد السحور والإفطار للأهل والضيوف بنيّة خالصة ينال به العبد مثل أجر الصائم من غير أن ينقص من أجره شيء.',
          'tirmidhi:807'
        ]
      ],
      links: [
        ['#/calendar', 'cal', 'Fasting calendar', 'تقويم الصيام'],
        ['#/ramadan', 'moonstar', 'Ramaḍān & qaḍāʾ', 'رمضان والقضاء']
      ]
    },
    purity: {
      en: 'Purity',
      ar: 'الطهارة',
      hue: 'rose',
      leadEn: 'Ḥayḍ, nifās, istiḥāḍah, discharge after purity, and ghusl.',
      leadAr: 'أحكام الحيض والنفاس والاستحاضة والصفرة والكدرة وصفة الغسل.',
      items: [
        [
          'wudu',
          'Ghusl without undoing braided hair',
          'الغسل دون نقض الضفائر',
          'Water must reach the roots of the hair and the entire body. For janābah, Umm Salamah was told pouring three handfuls over the head without undoing tight braids suffices; for ghusl after ḥayḍ, scholars differ on whether loosening braids is better or required if water cannot reach the scalp.',
          'يجب إيصال الماء إلى أصول الشعر وتعميم البدن كله. وفي غسل الجنابة يكفي إفاضة ثلاث حثيات على الرأس دون نقض الضفائر، واختلف العلماء في نقضها لغسل الحيض بين الاستحباب والوجوب إن لم يصل الماء إلى الأصول.',
          'muslim:330'
        ],
        [
          'leaf',
          'Finishing ghusl after ḥayḍ',
          'اتباع أثر الدم بالمسك بعد غسل الحيض',
          'After completing ghusl from menstruation, it is Sunnah to take a clean cloth lightly scented with musk (or clean fragrance) and wipe the trace of blood, as taught by the Prophet ﷺ.',
          'يُسنّ بعد غسل الحيض أخذ قطعة قطن أو قماش فيها مسك أو طيب وتتبع أثر الدم بها، كما علّم النبي ﷺ وبيّنته عائشة رضي الله عنها.',
          'muslim:332'
        ],
        [
          'heart',
          'Postpartum bleeding (nifās)',
          'النفاس ومدته',
          'Nifās lasts up to forty days. If bleeding stops before forty days and purity appears, perform ghusl and resume prayer and fasting right away. If bleeding continues past forty days, consult a person of knowledge.',
          'أكثر مدة النفاس أربعون يومًا، فإن طهرت قبل الأربعين اغتسلت وصلّت وصامت فورًا. وإن استمر الدم بعد الأربعين فاسألي أهل العلم.',
          'abudawud:311'
        ],
        [
          'shield',
          'Irregular bleeding (istiḥāḍah)',
          'الاستحاضة والدم المستمر',
          'Non-menstrual bleeding from a blood vessel does not stop ṣalāh or fasting. Leave prayer only during your regular menstrual days; then perform ghusl, wash away blood, make wuḍūʾ for each prayer time, and pray.',
          'الاستحاضة دم عِرق لا يمنع الصلاة ولا الصيام؛ تترك المرأة الصلاة أيام عادتها فقط، ثم تغتسل وتتحفّظ وتتوضأ لوقت كل صلاة وتصلي.',
          'bukhari:228'
        ],
        [
          'spark',
          'Yellowish or brownish discharge after purity',
          'الصفرة والكدرة بعد الطهر',
          'Yellowish (ṣufrah) or brownish (kudrah) discharge seen after purity has been established is not counted as ḥayḍ. If it appears during the normal period days connected to blood, it is counted as part of it.',
          'الصفرة والكدرة بعد التأكد من الطهر لا تُعدّ حيضًا، بخلاف ما كان منها متصلًا بالدم في أيام العادة.',
          'abudawud:307'
        ]
      ],
      links: [
        ['#/purity/ghusl', 'wudu', 'Step-by-step Ghusl', 'صفة الغسل خطوة بخطوة'],
        ['#/purity/wudu', 'wudu', 'Step-by-step Wuḍūʾ', 'صفة الوضوء خطوة بخطوة']
      ]
    },
    ramadan: {
      en: 'Ramaḍān',
      ar: 'رمضان',
      hue: 'gold',
      leadEn: 'Acts of worship in Ramaḍān, including break days and Laylat al-Qadr.',
      leadAr: 'أعمال العبادة في رمضان، بما في ذلك أيام العذر وليلة القدر.',
      items: [
        [
          'moonstar',
          'Your worship never pauses during your break',
          'العبادة لا تنقطع في أيام العذر',
          'When ʿĀʾishah رضي الله عنها wept upon getting her menses during Ḥajj, the Prophet ﷺ comforted her: it is what Allah decreed for the daughters of Ādam. Every door of worship remains open except ṣalāh, fasting, ṭawāf, and staying in the masjid.',
          'لمّا بكت عائشة رضي الله عنها حين حاضت في الحج سلاّها النبي ﷺ بأن هذا أمر كتبه الله على بنات آدم؛ فكل أبواب الطاعة مفتوحة سوى الصلاة والصيام والطواف والمكث في المسجد.',
          'bukhari:305'
        ],
        [
          'spark',
          'Winning Laylat al-Qadr even on a break',
          'إدراك ليلة القدر حتى في أيام العذر',
          'The duʿāʾ taught to ʿĀʾishah for Laylat al-Qadr (Allāhumma innaka ʿafuwwun tuḥibbul-ʿafwa faʿfu ʿannī), alongside istighfār, duʿāʾ, and tears in the last ten nights, are 100% open on break days.',
          'دعاء ليلة القدر الذي علّمه النبي ﷺ لعائشة: «اللهم إنك عفو تحب العفو فاعف عني» مع الاستغفار والدعاء والمناجاة في العشر الأواخر كلها متاحة لكِ كاملة في أيام العذر.',
          'tirmidhi:3513'
        ],
        [
          'adhkar',
          'Remembrance surpassing gold and jihād',
          'الذكر: خير الأعمال وأزكاها',
          'Fill the day and night with morning and evening adhkār, tasbīḥ, taḥmīd, tahlīl, istighfār, and ṣalawāt upon the Prophet ﷺ; they are among the highest and purest deeds with Allah.',
          'أكثري في ليلك ونهارك من أذكار الصباح والمساء والتسبيح والتحميد والتهليل والاستغفار والصلاة على النبي ﷺ، فهي من أزكى الأعمال وأرفعها درجات.',
          'tirmidhi:3377'
        ],
        [
          'dates',
          'Feeding fasting family and neighbours',
          'إفطار الصائمين وإعانة الأهل',
          'Every suḥūr and ifṭār you prepare with a sincere heart carries the reward of those who fasted, without diminishing their reward.',
          'كل سحور وإفطار تُعدّينه لأهلك أو لغيرهم باحتساب النية لكِ به مثل أجر الصائمين من غير أن ينقص من أجورهم شيء.',
          'tirmidhi:807'
        ],
        [
          'give',
          'Generosity, charity, and night remembrance',
          'الصدقة والجود وإحياء الثلث الأخير بالذكر',
          'Give daily charity, even a small amount, and wake in the last third of the night for duʿāʾ and dhikr, when the Lord descends and answers.',
          'تصدقي ولو بالقليل كل يوم، واستيقظي في الثلث الأخير للذكر والدعاء، فإن الرب سبحانه ينزل فيستجيب للداعين.',
          'muslim:2308'
        ],
        [
          'quran',
          'Listening to and reflecting on the Qurʾān',
          'سماع القرآن وتدبره وقراءته أثناء العذر',
          'Listening to Qurʾān recitation and reading tafsīr or meanings are open at all times. As for reciting from memory or a screen without touching a physical muṣḥaf during ḥayḍ: Ibn Taymiyyah, Ibn Bāz, Ibn ʿUthaymīn, and the Mālikī school allow it without touching the paper muṣḥaf; the majority of the other schools refrain from reciting aloud.',
          'سماع التلاوة وتدبر المعاني وقراءة التفسير مباحة دائمًا. أما قراءة القرآن عن ظهر قلب أو من شاشة دون مسّ المصحف الورقي للحائض، فأجازها ابن تيمية وابن باز وابن عثيمين والمالكية، ومنعها جمهور المذاهب الأخرى.',
          'muslim:804'
        ]
      ],
      links: [
        ['#/c/ramadan', 'moonstar', 'Ramaḍān adhkār', 'أدعية رمضان'],
        ['#/answered', 'hands', 'Answered times of duʿāʾ', 'أوقات إجابة الدعاء'],
        ['#/tracker', 'tracker', 'Dhikr tracker', 'عدّاد الذكر'],
        ['#/quran', 'quran', 'Listen to Qurʾān', 'الاستماع للقرآن']
      ]
    },
    dress: {
      en: 'Dress',
      ar: 'اللباس',
      hue: 'rose',
      leadEn: 'Conditions of modest dress and ʿawrah from the Qurʾān and authentic Sunnah.',
      leadAr: 'شروط الحجاب وستر العورة من القرآن والسنة الصحيحة.',
      items: [
        [
          'garment',
          'Modest dress in public and in prayer',
          'الحجاب الشرعي والستر في الصلاة',
          'Loose, opaque, non-adornment covering of the body (with the recognised difference between scholars regarding the face), unperfumed outside the home, and full covering in ṣalāh.',
          'لباس ساتر فضفاض غير شفاف ولا زينة في نفسه (مع بيان الخلاف المعتبر في تغطية الوجه)، غير مبخّر ولا مطيّب عند الخروج، مع ستر البدن في الصلاة.',
          null,
          function () {
            return (
              '<div class="refs"><a href="https://quran.com/24/31" data-a="ext">' +
              ic('link', 'xs') +
              (A.ar() ? 'القرآن ٢٤:٣١' : 'Qurʾān 24:31') +
              '</a><a href="https://quran.com/33/59" data-a="ext">' +
              ic('link', 'xs') +
              (A.ar() ? 'القرآن ٣٣:٥٩' : 'Qurʾān 33:59') +
              '</a></div>'
            );
          }
        ]
      ],
      links: [['#/modesty', 'garment', 'Open full Dress & ʿawrah guide', 'افتح دليل ستر العورة الكامل']]
    }
  };
  var W_ORDER = ['salah', 'siyam', 'purity', 'ramadan', 'dress'];
  var wTab = null;
  A.V.women = function (a) {
    var req = a && a[0] && W_SECS[a[0]] ? a[0] : null;
    if (req) wTab = req;
    else if (!wTab || !W_SECS[wTab]) {
      wTab = A.isRamadan && A.isRamadan(A.today()) ? 'ramadan' : S.excused && S.excused.on ? 'purity' : 'salah';
    }
    var sec = W_SECS[wTab];
    var h =
      A.back('Back', '#/') +
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      esc(L('From the Qurʾān and Sunnah', 'من القرآن والسنة الصحيحة')) +
      '</div><h1 class="no-tr">' +
      (A.ar() ? 'فقه <em>المرأة</em>' : 'Sisters’ <em>fiqh</em>') +
      '</h1></div>' +
      (A.ar()
        ? ''
        : '<div class="acts"><button type="button" class="chip' +
          (showAr ? ' on' : '') +
          '" data-a="gd-ar" aria-pressed="' +
          showAr +
          '">Arabic</button></div>') +
      '</header>';
    h +=
      '<div class="w-tabs" role="tablist" aria-label="' +
      esc(L('Topics', 'الأقسام')) +
      '">' +
      W_ORDER.map(function (k) {
        var o = W_SECS[k],
          on = k === wTab;
        return (
          '<button type="button" role="tab" class="w-tab' +
          (on ? ' on' : '') +
          '" data-a="w-tab" data-v="' +
          k +
          '" aria-selected="' +
          on +
          '">' +
          esc(L(o.en, o.ar)) +
          '</button>'
        );
      }).join('') +
      '</div>';
    h +=
      '<div class="card col gd-lead h-' +
      sec.hue +
      '"><div class="eyebrow" style="color:var(--h)">' +
      esc(L(sec.en, sec.ar)) +
      '</div><p class="muted small no-tr">' +
      esc(L(sec.leadEn, sec.leadAr)) +
      '</p></div>';
    h +=
      '<div class="card pad0 gd-list">' +
      sec.items
        .map(function (x) {
          return wPoint(x[0], x[1], x[2], x[3], x[4], x[5], x[6]);
        })
        .join('') +
      '</div>';
    if (sec.links && sec.links.length) {
      h +=
        '<div class="w-acts">' +
        sec.links
          .map(function (lk) {
            return (
              '<a class="btn sec sm" href="' +
              lk[0] +
              '">' +
              ic(lk[1], 'xs') +
              '<span>' +
              esc(L(lk[2], lk[3])) +
              '</span>' +
              ic('right', 'xs') +
              '</a>'
            );
          })
          .join('') +
        '</div>';
    }
    h +=
      '<div class="w-note-box no-tr">' +
      ic('info', 'xs') +
      '<span>' +
      esc(
        L(
          'This guide presents primary evidence from the Qurʾān and authentic Sunnah. For personal or unusual cases (such as irregular bleeding or medical exemptions), consult a qualified scholar.',
          'يعرض هذا الدليل الأدلة الصحيحة من القرآن والسنة، وللحالات الخاصة أو المتشابهة (كالاستحاضة أو الأعذار الطبية) يُرجى سؤال أهل العلم الموثوقين.'
        )
      ) +
      '</span></div>';
    return {
      html: h,
      title: L('Sisters’ fiqh', 'فقه المرأة'),
      tab: 4,
      mount: function (el) {
        var v = A.$('.view', el);
        if (v) v.classList.add('gd-page');
        A.$$('details.hd-fold', el).forEach(function (d) {
          d.open = showAr;
        });
      }
    };
  };
  A.acts['w-tab'] = function (el) {
    var v = el.dataset.v;
    if (!W_SECS[v] || v === wTab) return;
    wTab = v;
    A.N.haptic('tick');
    A.rerender();
  };
})();
