/* Search everything in the app: adhkār (Arabic, transliteration, translation, sources), verbatim hadith and Qurʾān,
   app pages and individual settings. Queries understand "an exact phrase", -excluded words, Arabic with or without
   ḥarakāt, near spellings and a few synonyms (forgive → istighfār). Results are ranked by where they match. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon,
    D = window.DATA;

  /* ---------- normalising ---------- */
  var AR = /[؀-ۿ]/;
  function nar(s) {
    /* Arabic: no ḥarakāt or tatweel, one form of alif, yāʾ and tāʾ marbūṭah */
    return String(s || '')
      .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي');
  }
  function nen(s) {
    return A.fold(s)
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function norm(s) {
    return AR.test(s) ? nar(s) : nen(s);
  }

  /* a few words people search for, and the words the texts use */
  var SYN = {
    forgive: ['forgiveness', 'istighfar', 'ghfir', 'pardon'],
    forgiveness: ['forgive', 'istighfar'],
    sleep: ['bed', 'lying down', 'night'],
    morning: ['asbahna', 'sabah'],
    evening: ['amsayna', 'masa'],
    protection: ['refuge', 'protect', 'audhu'],
    protect: ['refuge', 'protection'],
    anxiety: ['worry', 'grief', 'sadness', 'distress'],
    worry: ['grief', 'sadness', 'distress'],
    sad: ['sadness', 'grief', 'distress'],
    stress: ['distress', 'grief'],
    depressed: ['sadness', 'grief', 'distress'],
    anger: ['angry', 'satan'],
    angry: ['anger', 'satan'],
    hard: ['difficult', 'ease'],
    difficult: ['ease', 'difficulty'],
    debt: ['debt'],
    fear: ['refuge', 'protection'],
    travel: ['journey', 'shorten', 'safar'],
    prayer: ['salah', 'salat'],
    salah: ['prayer'],
    pray: ['prayer', 'salah'],
    kaaba: ['qibla'],
    direction: ['qibla'],
    fasting: ['fast', 'sawm', 'ramadan', 'iftar', 'suhur'],
    fast: ['fasting', 'iftar'],
    ablution: ['wudu'],
    wudu: ['ablution'],
    mosque: ['masjid'],
    masjid: ['mosque'],
    paradise: ['jannah'],
    hell: ['fire'],
    death: ['grave', 'die'],
    knowledge: ['ilm'],
    thanks: ['gratitude', 'shukr', 'praise'],
    period: ['break', 'menses'],
    menses: ['break', 'period'],
    hijab: ['dress', 'awrah', 'jilbab'],
    dress: ['awrah', 'clothing'],
    adhan: ['call to prayer', 'muadhdhin'],
    call: ['adhan'],
    mistake: ['sahw', 'forget'],
    forget: ['sahw', 'mistake'],
    sahw: ['mistake', 'forget'],
    how: ['learn'],
    teach: ['learn'],
    quran: ['qur an', 'surah', 'ayah', 'mushaf'],
    mushaf: ['quran', 'surah'],
    surah: ['quran', 'sura'],
    sura: ['quran', 'surah'],
    juz: ['quran'],
    para: ['juz', 'quran'],
    khatm: ['quran', 'finish', 'plan'],
    khatam: ['khatm', 'quran'],
    memorise: ['memorised', 'hifz'],
    memorize: ['memorised', 'hifz'],
    memorising: ['memorised', 'hifz'],
    memorizing: ['memorised', 'hifz'],
    hifz: ['memorised', 'quran'],
    revise: ['memorised', 'hifz'],
    revision: ['memorised', 'hifz'],
    tarawih: ['taraweeh', 'ramadan', 'qiyam'],
    taraweeh: ['tarawih', 'ramadan', 'qiyam'],
    qiyam: ['night', 'tarawih', 'taraweeh', 'tahajjud'],
    passages: ['for prayer', 'lead'],
    imam: ['passages', 'for prayer', 'tarawih', 'qiyam'],
    lead: ['passages', 'for prayer'],
    progress: ['reading progress', 'insights']
  };
  function western(s) {
    return String(s || '')
      .replace(/[٠-٩]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[۰-۹]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06f0);
      });
  }

  /* ---------- the index (built on first use) ---------- */
  var IDX = null,
    IDXLANG = null,
    IDXRAMA = null;
  function twTitle() {
    return A.isRamadanNow() ? 'Tarāwīḥ' : 'Qiyām al-layl';
  }
  function stale() {
    return !IDX || IDXLANG !== S.prefs.lang || IDXRAMA !== A.isRamadanNow();
  }
  function field(t, w) {
    return { n: norm(t), w: w };
  }
  function build() {
    var docs = [],
      seen = {};
    D.collections.forEach(function (c) {
      A.items(c.id, 'fajr').forEach(function (it, i) {
        if (seen[it.uid]) {
          seen[it.uid].also.push(c.title);
          return;
        }
        var d = {
          k: 'dhikr',
          t: it.title,
          s: c.title + (it.tag ? ' · ' + it.tag : ''),
          icon: c.icon,
          href: '#/r/' + c.id + '/' + i + (c.perPrayer ? '/fajr' : ''),
          also: [],
          it: it,
          f: [
            field(it.title, 6),
            field(it.tag || '', 3),
            field(c.title, 2),
            field(it.tr || '', 2),
            field(it.en || '', 2.5),
            field(
              (it.refs || [])
                .map(function (r) {
                  return r.l;
                })
                .join(' '),
              1.5
            ),
            { n: nar(it.ar), w: 3, ar: true }
          ]
        };
        seen[it.uid] = d;
        docs.push(d);
      });
    });
    var H = window.HADITH || {};
    Object.keys(H).forEach(function (k) {
      if (k.indexOf('say:') === 0) return;
      var q = k.indexOf('quran:') === 0,
        label = q ? 'Qurʾān ' + k.slice(6) : A.refLabel(k);
      docs.push({
        k: q ? 'quran' : 'hadith',
        t: label,
        s: q ? 'The Clear Quran' : H[k].g || 'Hadith',
        icon: q ? 'book' : 'text',
        key: k,
        en: H[k].en,
        f: [field(label, 4), field(H[k].en, 2.5), { n: nar(H[k].ar), w: 2.5, ar: true }]
      });
    });
    PAGES.forEach(function (p) {
      var title = p[1] === '#/quran/tarawih' ? twTitle() : p[0];
      docs.push({
        k: 'page',
        t: title,
        s: p[3],
        icon: p[2],
        href: p[1],
        act: p[5],
        f: [field(title, 6), field(A.toAr ? A.toAr(title) : '', 5), field(p[4] || '', 4), field(p[3], 1.5)]
      });
    });
    if (window.QURAN && A.quran) {
      var Q = window.QURAN,
        isAr = A.ar && A.ar();
      Q.s.forEach(function (x, i) {
        var n = i + 1,
          spaced = x[0].replace(/-/g, ' '),
          bareEn = x[0].replace(/^(?:Al|An|Ar|As|Ash|At|Ath|Az|Ad|Adh)-/i, ''),
          arNorm = nar(x[1]),
          arBare = arNorm.replace(/^ال/, '');
        docs.push({
          k: 'quran',
          sura: n,
          t: isAr ? x[1] : x[0],
          s: isAr ? 'سورة ' + A.fmtN(n) + ' · صفحة ' + A.fmtN(x[5]) : 'Sūrah ' + n + ' · Page ' + x[5],
          icon: 'quran',
          href: '#/q/' + x[5],
          f: [
            field(x[0], 7),
            field(spaced, 7),
            field(bareEn, 6.5),
            { n: arNorm, w: 7, ar: true },
            { n: arBare, w: 6.5, ar: true },
            field('surah ' + n + ' sura ' + n, 5),
            { n: 'سوره ' + n, w: 5, ar: true },
            field('quran', 1.5)
          ]
        });
      });
    }
    /* every settings row, found by its own label */
    if (A.settingSections)
      Object.keys(A.settingSections).forEach(function (sec) {
        var r;
        try {
          r = A.settingSections[sec]();
        } catch (e) {
          return;
        }
        var box = document.createElement('div');
        box.innerHTML = r[1];
        A.$$('.set', box).forEach(function (row) {
          var t = row.querySelector('.t'),
            s = row.querySelector('.s');
          if (!t || !t.textContent.trim()) return;
          var tt = t.textContent.trim();
          if (
            PAGES.some(function (p) {
              return p[0] === tt;
            })
          )
            return; /* already listed */
          docs.push({
            k: 'setting',
            t: tt,
            s: r[0] + (s && s.textContent.trim() ? ' · ' + s.textContent.trim() : ''),
            icon: 'gear',
            href: '#/settings/' + sec,
            flash: tt,
            f: [field(tt, 5), field(A.toAr ? A.toAr(tt) : '', 4), field(r[0], 1.5), field(s ? s.textContent : '', 1)]
          });
        });
      });
    IDX = docs;
    IDXLANG = S.prefs.lang;
    IDXRAMA = A.isRamadanNow();
  }
  /* destinations: [title, route, icon, where, more words, action] */
  var PAGES = [
    ['Qurʾān', '#/quran', 'quran', 'Qurʾān', 'quran mushaf read surah juz ayah القران القرآن المصحف قراءة'],
    ['Khatm', '#/quran/khatm', 'quran', 'Qurʾān', 'khatm finish plan daily share reading goal ختمة ختم ورد'],
    [
      'Memorised',
      '#/quran/known',
      'star',
      'Qurʾān',
      'memorising memorizing memorise memorize hifz revise revision الحفظ حفظ مراجعة'
    ],
    [
      'Passages for prayer',
      '#/quran/lead',
      'mosque',
      'Qurʾān',
      'for prayer passages lead imam rakah سورة للصلاة مقاطع إمامة'
    ],
    [
      'Tarāwīḥ',
      '#/quran/tarawih',
      'moonstar',
      'Qurʾān',
      'tarawih taraweeh qiyam al-layl qiyam night prayer ramadan imam lead التراويح تراويح قيام الليل قيام'
    ],
    [
      'Tajwīd',
      '#/quran/tajwid',
      'wave',
      'Qurʾān',
      'tajweed tajwid rules principles makharij sifat waqf lahn tafkhim tarqiq fawatih ikhfa idgham iqlab izhar madd qalqalah ghunnah noon meem practise quiz التجويد تجويد أحكام قواعد مخارج صفات الوقف اللحن التفخيم الترقيق الفواتح الإخفاء الإدغام الإقلاب الإظهار المد القلقلة الغنة'
    ],
    [
      'Reading progress',
      '#/quran/progress',
      'insights',
      'Qurʾān',
      'quran reading progress stats pages khatm months تقدم القراءة التقدم'
    ],
    ['Prayer times', '#/salah', 'clock', 'Ṣalāh', 'fajr dhuhr asr maghrib isha times today'],
    ['Qibla', '#/qibla', 'qibla', 'Ṣalāh', 'direction kaaba makkah compass'],
    [
      'Learn the prayer',
      '#/learn',
      'mosque',
      'Ṣalāh',
      'how to pray step by step ruku sujud tashahhud takbir teach new muslim'
    ],
    ['Wuḍūʾ', '#/purity/wudu', 'drop', 'Learn the prayer', 'wudu ablution purification الوضوء'],
    ['Ghusl', '#/purity/ghusl', 'shower', 'Learn the prayer', 'bath ritual wash janabah purification الغسل'],
    ['A mistake in prayer', null, 'info', 'Learn the prayer', 'sujud as sahw forgot doubt extra rakah', 'lp-sahw'],
    ['Timetable', '#/month', 'table', 'Ṣalāh', 'month prayer times table'],
    ['Hijri calendar', '#/calendar', 'moonstar', 'Ṣalāh', 'islamic dates eid ramadan arafah ashura white days fasting'],
    ['The last third of the night', '#/night', 'moon', 'Ṣalāh', 'tahajjud qiyam night prayer'],
    [
      'Fajr Sunnah',
      '#/fajr-sunnah',
      'sunrise',
      'Ṣalāh',
      'two rakahs before fajr dawn سنتا الفجر سنة الفجر ركعتا الفجر'
    ],
    ['Witr', '#/witr', 'moonstar', 'Ṣalāh', 'witr night prayer after isha الوتر'],
    ['Ḍuḥā', '#/duha', 'sun', 'Ṣalāh', 'forenoon duha prayer'],
    ['Location', '#/location', 'pin', 'Ṣalāh', 'city place travel'],
    ['My duʿāʾs', '#/journal', 'edit', 'Ṣalāh', 'journal dua requests answered'],
    ['Make-up prayers', '#/qada', 'reset', 'Ṣalāh', 'qada missed prayers'],
    ['Dress & ʿawrah', '#/modesty', 'user', 'From the Qurʾān and Sunnah', 'hijab jilbab clothing awrah cover'],
    [
      'Sisters’ fiqh',
      '#/women',
      'book',
      'From the Qurʾān and Sunnah',
      'women sisters ladies fiqh salah siyam fasting hayd nifas istihadah ghusl ramadan pregnancy nursing فقه المرأة الحيض النفاس الاستحاضة الصيام الصلاة رمضان'
    ],
    [
      'Fiqh answers',
      '#/answers',
      'fork',
      'From the Qurʾān and Sunnah',
      'fiqh fatwa ruling does it break wudu ghusl fast nullify invalidate halal haram allowed question scholars usul principles فقه فتوى حكم ينقض يفطر يجوز نواقض مفطرات قواعد'
    ],
    [
      'What breaks the fast',
      '#/answers/fast',
      'fast',
      'Fiqh answers',
      'fasting nullify invalidate inhaler toothpaste injection swallow مفطرات الصيام بخاخ معجون إبرة'
    ],
    [
      'Christmas and other festivals',
      '#/answers/festivals',
      'cal',
      'Fiqh answers',
      'christmas new year easter halloween gift greeting food party birthday أعياد الكريسماس رأس السنة هدية تهنئة'
    ],
    [
      'Worship for sisters in Ramaḍān',
      '#/women/ramadan',
      'moonstar',
      'Sisters’ fiqh',
      'ramadan ladies sisters women break period laylat al-qadr iftar worship رمضان المرأة العذر ليلة القدر'
    ],
    ['Duʿāʾ times', '#/answered', 'hands', 'Today', 'when dua is answered accepted'],
    ['Small deeds', '#/deeds', 'heart', 'Today', 'good deeds charity smile'],
    ['Tracker', '#/tracker', 'tracker', 'Tasbīḥ', 'tasbih counter dhikr count beads'],
    ['Insights', '#/insights', 'insights', 'You', 'stats streak history chart'],
    ['Saved', '#/saved', 'bookmark', 'Adhkār', 'bookmarks favourites'],
    ['Ramaḍān', '#/ramadan', 'moonstar', 'Today', 'fasting suhur iftar taraweeh khatm last ten'],
    ['Adhkār library', '#/adhkar', 'adhkar', 'Adhkār', 'collections morning evening sleep'],
    /* settings that only show once reminders are on, so they are listed here too */
    [
      'Reminders',
      '#/settings/notifications',
      'bell',
      'Settings',
      'notifications prayer reminder heads up morning evening sleep'
    ],
    [
      'Adhān at prayer time',
      '#/settings/notifications',
      'vol',
      'Settings · Reminders',
      'adhan sound takbir allahu akbar madinah notification tone'
    ],
    [
      'Silence my phone',
      '#/settings/notifications',
      'belloff',
      'Settings · Reminders',
      'silent mute do not disturb dnd during salah iqamah'
    ],
    [
      'On-screen dhikr',
      '#/settings/notifications',
      'spark',
      'Settings · Reminders',
      'gentle reminder nudge overlay floating'
    ],
    ['Iqāmah times', '#/settings/prayer', 'clock', 'Settings · Prayer times', 'iqama congregation masjid'],
    ['Theme and accent', null, 'palette', 'Settings · Appearance', 'dark light colour color accent', 'theme'],
    ['Masjid', null, 'home', 'Settings · Appearance', 'mosque country scene trees today picture مسجد', 'masjid'],
    ['Language', '#/settings/appearance', 'globe', 'Settings · Appearance', 'arabic english عربي'],
    ['Compare cities', '#/cities', 'globe', 'Prayer times', 'cities local clock travel time zone moon world مدن الوقت'],
    [
      'Voice and recitation',
      '#/settings/recite',
      'wave',
      'Settings · Reminders',
      'automatic audio recite spoken bedtime hands-free صوت تلاوة تلقائي'
    ],
    ['Recitations', '#/settings/reading', 'play', 'Settings · Reading', 'audio download listen recitation afasy'],
    ['Home-screen widgets', '#/settings/device', 'widget', 'Settings · Widgets & device', 'widget home screen'],
    ['Backup & data', '#/settings/data', 'archive', 'Settings', 'export import backup restore erase'],
    ['Jumuʿah', '#/jumuah', 'minbar', 'Today', 'friday khutbah hour salawat ghusl congregation'],
    ['Sūrat al-Kahf', '#/kahf', 'quran', 'Today', 'kahf friday surah quran mushaf read'],
    ['Private notebook', '#/notebook', 'edit', 'You', 'diary notes habits reflections locked دفتر'],
    [
      'Waṣiyyah',
      '#/wasiyyah',
      'notebook',
      'You',
      'will testament wasiyyah wasiyya wasi executor debts trusts وصية الوصية ديون أمانات'
    ],
    [
      'Who inherits, and how much',
      '#/wasiyyah/family',
      'people',
      'You',
      'inheritance faraid mirath estate shares heirs calculator الميراث الفرائض المواريث التركة الورثة'
    ],
    [
      'Divide someone’s estate',
      '#/wasiyyah/other',
      'people',
      'You',
      'inheritance deceased died estate mirath faraid قسمة التركة المتوفى ميراث'
    ],
    ['Wallpapers', '#/wallpapers', 'image', 'You', 'background home lock screen picture 8k download خلفية خلفيات صورة'],
    ['Print and PDF', '#/print', 'copy', 'You', 'booklet timetable paper save'],
    ['Travel guide', null, 'pin', 'Ṣalāh', 'journey traveller shorten join qasr jam', 'journey'],
    [
      'Real weather',
      '#/settings/appearance',
      'rain',
      'Settings · Appearance',
      'rain snow cloud storm fog sky forecast مطر ثلج غيم'
    ],
    [
      'Tahlīl, 10 or 100 times',
      '#/settings/reading',
      'text',
      'Settings',
      'la ilaha illallah wahdahu tahlil hundred 100 10 morning evening default'
    ],
    [
      'Three Quls after ṣalāh, 1 or 3 times',
      '#/settings/reading',
      'text',
      'Settings',
      'three quls ikhlas falaq nas muawwidhat salah 1x 3x fajr maghrib المعوذات الإخلاص الفلق الناس'
    ],
    ['Counting speed', '#/settings/reading', 'fingers', 'Settings', 'speed fast 1.5x 2x pace count faster timing'],
    ['How counting works', '#/counting', 'fingers', 'Adhkār', 'fingers pace count right hand']
  ];

  /* ---------- everything in the app, on one page ---------- */
  var INDEX = [
    ['Qurʾān', 'Qurʾān', 'Khatm', 'Memorised', 'Passages for prayer', 'Tarāwīḥ', 'Reading progress'],
    [
      'The prayer',
      'Prayer times',
      'Qibla',
      'Learn the prayer',
      'Wuḍūʾ',
      'Ghusl',
      'A mistake in prayer',
      'Timetable',
      'Make-up prayers',
      'Travel guide'
    ],
    ['Questions of fiqh', 'Fiqh answers', 'Sisters’ fiqh', 'Dress & ʿawrah'],
    [
      'Dhikr and duʿāʾ',
      'Adhkār library',
      'Tracker',
      'How counting works',
      'Saved',
      'Duʿāʾ times',
      'My duʿāʾs',
      'Small deeds',
      'Insights'
    ],
    ['Sunnah prayers', 'Fajr Sunnah', 'Ḍuḥā', 'Witr', 'The last third of the night'],
    ['Days and seasons', 'Hijri calendar', 'Jumuʿah', 'Sūrat al-Kahf', 'Ramaḍān', 'Compare cities', 'Location'],
    [
      'Reminders and sound',
      'Reminders',
      'Voice and recitation',
      'Adhān at prayer time',
      'On-screen dhikr',
      'Recitations'
    ],
    [
      'Make it yours',
      'Private notebook',
      'Theme and accent',
      'Masjid',
      'Language',
      'Home-screen widgets',
      'Print and PDF',
      'Backup & data'
    ]
  ];
  function everything() {
    return INDEX.map(function (g) {
      return (
        '<section class="xp"><div class="sec"><h2>' +
        A.T(g[0]) +
        '</h2></div><div class="xp-g">' +
        g
          .slice(1)
          .map(function (t) {
            var p = PAGES.find(function (x) {
              return x[0] === t;
            });
            if (!p || (t === 'Home-screen widgets' && (!A.N.has || window.ADHKAR_DESKTOP || window.ADHKAR_IOS)))
              return '';
            var label = p[1] === '#/quran/tarawih' ? twTitle() : p[0];
            var inner = '<span class="badge b-s">' + ic(p[2], 's') + '</span><span>' + esc(A.T(label)) + '</span>';
            return p[1]
              ? '<a class="xp-i press" href="' + p[1] + '">' + inner + '</a>'
              : '<button type="button" class="xp-i press" data-a="' + p[5] + '">' + inner + '</button>';
          })
          .join('') +
        '</div></section>'
      );
    }).join('');
  }
  A.V.explore = function () {
    return {
      html:
        A.back('Back') +
        '<header class="top"><div class="tt"><h1>' +
        A.T('Everything in the app') +
        '</h1></div></header><a class="search xp-s" href="#/search">' +
        ic('search', 's') +
        '<span>' +
        A.T('Search the whole app') +
        '</span></a>' +
        everything(),
      title: A.T('Everything in the app'),
      tab: 0
    };
  };
  A.exploreLink = function () {
    return (
      '<a class="trv-quiet press xp-l" href="#/explore">' +
      ic('widget', 's') +
      '<span>' +
      A.T('Everything in the app') +
      '</span>' +
      ic('right', 'xs') +
      '</a>'
    );
  };

  /* ---------- the query ---------- */
  function parse(raw) {
    var q = { phrases: [], terms: [], not: [] },
      s = String(raw || '');
    s = s.replace(/["“”«»]([^"“”«»]+)["“”«»]?/g, function (_, p) {
      var n = norm(p);
      if (n) q.phrases.push(n);
      return ' ';
    });
    s.split(/\s+/).forEach(function (w) {
      if (!w) return;
      if (w.charAt(0) === '-' && w.length > 2) {
        var x = norm(w.slice(1));
        if (x) q.not.push(x);
        return;
      }
      var n = norm(w);
      if (n)
        n.split(' ').forEach(function (t) {
          if (t) q.terms.push(t);
        });
    });
    return q;
  }
  function lev1(a, b) {
    /* true when a and b differ by at most one edit */
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0,
      j = 0,
      e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++e > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  /* how well one term matches a field: whole word 1, word start .8, inside .5, one typo .4 */
  function hit(field, t) {
    var fn = field.n;
    var i = fn.indexOf(t);
    if (i < 0) {
      if (t.length < 5) return 0;
      var ws = field.words || (field.words = fn.split(' '));
      for (var k = 0; k < ws.length; k++) if (ws[k].length > 3 && lev1(ws[k], t)) return 0.4;
      return 0;
    }
    var pre = i === 0 || fn.charAt(i - 1) === ' ',
      post = i + t.length === fn.length || fn.charAt(i + t.length) === ' ';
    if (t.length < 3)
      return fn.indexOf(' ' + t + ' ') >= 0 ||
        fn === t ||
        fn.indexOf(t + ' ') === 0 ||
        (fn.length > t.length && fn.slice(-t.length - 1) === ' ' + t)
        ? 1
        : 0; /* short words: whole words only */
    return pre && post ? 1 : pre ? 0.8 : 0.5;
  }
  function score(d, q) {
    var total = 0;
    for (var p = 0; p < q.phrases.length; p++) {
      var best = 0;
      d.f.forEach(function (f) {
        if (f.n && f.n.indexOf(q.phrases[p]) >= 0) best = Math.max(best, f.w * 2);
      });
      if (!best) return 0;
      total += best;
    }
    for (var t = 0; t < q.terms.length; t++) {
      var term = q.terms[t],
        b = 0;
      d.f.forEach(function (f) {
        if (f.n) b = Math.max(b, hit(f, term) * f.w);
      });
      if (!b && q.syn[t])
        q.syn[t].forEach(function (ns) {
          d.f.forEach(function (f) {
            if (f.n && f.n.indexOf(ns) >= 0) b = Math.max(b, 0.6 * f.w);
          });
        });
      if (!b) return 0;
      total += b;
    }
    for (var n = 0; n < q.not.length; n++)
      if (
        d.f.some(function (f) {
          return f.n && f.n.indexOf(q.not[n]) >= 0;
        })
      )
        return 0;
    return total + (d.k === 'page' || d.k === 'setting' ? 0.5 : 0);
  }
  function directQuran(raw, q) {
    if (!window.QURAN || !A.quran) return [];
    var Q = window.QURAN,
      K = A.quran,
      isAr = A.ar && A.ar(),
      w = western(raw).trim(),
      out = [];
    if (!w) return out;
    function allowed(fields) {
      for (var n = 0; n < q.not.length; n++)
        if (
          fields.some(function (f) {
            return f.n && f.n.indexOf(q.not[n]) >= 0;
          })
        )
          return false;
      return true;
    }
    function push(d, s) {
      if (allowed(d.f)) out.push({ d: d, s: s });
    }
    var m =
      /^(?:(?:quran|qur.?an|sura[h]?|ayah?|verse|القر[اأ]ن|قر[اأ]ن|سوره|سورة|ايه|آية)\s+)?(\d{1,3})\s*[:.]\s*(\d{1,3})$/i.exec(
        w
      );
    if (m) {
      var s = +m[1],
        a = +m[2];
      if (s >= 1 && s <= 114 && a >= 1 && a <= Q.s[s - 1][3]) {
        var p = K.pageOf(s, a);
        push(
          {
            k: 'quran',
            t: K.name(s) + ' ' + A.fmtN(s) + ':' + A.fmtN(a),
            s: (isAr ? 'صفحة ' : 'Page ') + A.fmtN(p) + ' · ' + (isAr ? 'الجزء ' : 'Juzʾ ') + A.fmtN(K.juzOf(p)),
            icon: 'quran',
            href: '#/q/' + p,
            lookup: '#/q/' + p + '/lookup/' + s + '/' + a,
            f: [field(w + ' quran ' + Q.s[s - 1][0], 10)]
          },
          100
        );
      }
      return out;
    }
    m = /^(?:juz['ʾʿ]?|جزء|الجزء)\s*(\d{1,2})$/i.exec(w);
    if (m) {
      var j = +m[1];
      if (j >= 1 && j <= 30) {
        var jx = K.juz(j);
        push(
          {
            k: 'quran',
            t: (isAr ? 'الجزء ' : 'Juzʾ ') + A.fmtN(j),
            s:
              K.name(jx.s) +
              ' ' +
              A.fmtN(jx.s) +
              ':' +
              A.fmtN(jx.a) +
              ' · ' +
              (isAr ? 'صفحة ' : 'Page ') +
              A.fmtN(jx.p),
            icon: 'quran',
            href: '#/q/' + jx.p,
            f: [field('juz ' + j + ' quran', 10), { n: 'الجزء ' + j, w: 10, ar: true }]
          },
          100
        );
      }
      return out;
    }
    m = /^(?:pages?|pg\.?|p\.?|صفح[ةه]|الصفح[ةه]|ص)\s*(\d{1,3})$/i.exec(w);
    if (m) {
      var pg = +m[1];
      if (pg >= 1 && pg <= K.pages) {
        push(
          {
            k: 'quran',
            t: (isAr ? 'صفحة ' : 'Page ') + A.fmtN(pg),
            s: K.name(K.suraOf(pg)) + ' · ' + (isAr ? 'الجزء ' : 'Juzʾ ') + A.fmtN(K.juzOf(pg)),
            icon: 'quran',
            href: '#/q/' + pg,
            f: [field('page ' + pg + ' quran', 10), { n: 'صفحه ' + pg, w: 10, ar: true }]
          },
          100
        );
      }
      return out;
    }
    m = /^(?:(?:sura[h]?|سورة|سوره)\s*)?(\d{1,3})$/i.exec(w);
    if (m) {
      var sn = +m[1];
      if (sn >= 1 && sn <= 114) {
        var sx = K.sura(sn);
        push(
          {
            k: 'quran',
            sura: sn,
            t: isAr ? sx.ar : sx.en,
            s: isAr ? 'سورة ' + A.fmtN(sn) + ' · صفحة ' + A.fmtN(sx.p) : 'Sūrah ' + sn + ' · Page ' + sx.p,
            icon: 'quran',
            href: '#/q/' + sx.p,
            f: [field('surah ' + sn + ' ' + sx.en + ' quran', 10), { n: nar(sx.ar), w: 10, ar: true }]
          },
          95
        );
      }
    }
    return out;
  }
  A.searchAll = function (raw) {
    var q = parse(raw);
    q.syn = q.terms.map(function (term) {
      return Array.isArray(SYN[term]) ? SYN[term].map(norm) : null;
    });
    var direct = directQuran(raw, q);
    if (!q.phrases.length && !q.terms.length && !direct.length) return { q: q, list: [] };
    if (stale()) build();
    var seenSura = {},
      list = direct.slice();
    list.forEach(function (x) {
      if (x.d.sura) seenSura[x.d.sura] = 1;
    });
    if (q.phrases.length || q.terms.length)
      IDX.forEach(function (d) {
        if (d.sura && seenSura[d.sura]) return;
        var s = score(d, q);
        if (s > 0) list.push({ d: d, s: s });
      });
    list.sort(function (a, b) {
      return b.s - a.s || a.d.t.length - b.d.t.length;
    });
    return { q: q, list: list };
  };

  /* ---------- showing results ---------- */
  function words(q) {
    return q.phrases.concat(q.terms).filter(function (w) {
      return w.length > 1;
    });
  }
  /* mark the matched words inside text, mapping the folded match back onto the original characters */
  function mark(text, q) {
    var src = String(text || ''),
      ar = AR.test(src),
      W = words(q).filter(function (w) {
        return AR.test(w) === ar;
      });
    if (!W.length) return esc(src);
    var base = '',
      map = [];
    for (var i = 0; i < src.length; i++) {
      var n = ar ? nar(src[i]) : nen(src[i]) || (src[i] === ' ' ? ' ' : '');
      for (var j = 0; j < n.length; j++) {
        base += n[j];
        map.push(i);
      }
    }
    base = base.toLowerCase();
    var marks = [];
    var edge = function (k) {
        return k <= 0 || !/[a-z0-9ء-ي]/.test(base[k - 1]);
      },
      tail = function (k) {
        return k >= base.length || !/[a-z0-9ء-ي]/.test(base[k]);
      };
    W.forEach(function (w) {
      var at = 0,
        k;
      while ((k = base.indexOf(w, at)) >= 0) {
        if ((edge(k) || ar) && (w.length > 2 || tail(k + w.length))) marks.push([map[k], map[k + w.length - 1] + 1]);
        at = k + w.length;
      }
    });
    if (!marks.length) return esc(src);
    marks.sort(function (a, b) {
      return a[0] - b[0];
    });
    var out = '',
      last = 0;
    marks.forEach(function (m) {
      if (m[0] < last) return;
      var end = m[1];
      while (end < src.length && /[ً-ٰٟ]/.test(src[end])) end++;
      out += esc(src.slice(last, m[0])) + '<mark>' + esc(src.slice(m[0], end)) + '</mark>';
      last = end;
    });
    return out + esc(src.slice(last));
  }
  /* a short window of text around the first match */
  function snippet(text, q, len) {
    var src = String(text || '').replace(/\s+/g, ' ');
    len = len || 110;
    var lw = norm(src),
      w = words(q).filter(function (x) {
        return AR.test(x) === AR.test(src);
      })[0];
    var at = w ? lw.indexOf(w) : -1;
    if (at < 0 || src.length <= len) return src.length > len ? src.slice(0, len).replace(/\s\S*$/, '') + '…' : src;
    var ratio = src.length / Math.max(1, lw.length),
      c = Math.round(at * ratio),
      a = Math.max(0, c - Math.round(len / 3));
    var piece = src.slice(a, a + len);
    if (a > 0) piece = '…' + piece.replace(/^\S*\s/, '');
    if (a + len < src.length) piece = piece.replace(/\s\S*$/, '') + '…';
    return piece;
  }
  var GROUP = { dhikr: 'Adhkār', hadith: 'Hadith', quran: 'Qurʾān', page: 'In the app', setting: 'Settings' };
  var FILTER = [
    ['all', 'All'],
    ['dhikr', 'Adhkār'],
    ['hadith', 'Hadith'],
    ['verse', 'Qurʾān'],
    ['page', 'App']
  ];
  function inFilter(d, f) {
    return (
      f === 'all' ||
      d.k === f ||
      (f === 'hadith' && d.k === 'quran' && !!d.key) ||
      (f === 'page' && (d.k === 'setting' || (d.k === 'quran' && !!d.href)))
    );
  }
  function row(x, q, i) {
    var d = x.d,
      arMatch = words(q).some(function (w) {
        return AR.test(w);
      });
    var body =
      d.k === 'dhikr'
        ? arMatch
          ? '<div class="sr-ar ar" lang="ar">' + mark(snippet(d.it.ar, q, 90), q) + '</div>'
          : d.it.en
            ? '<div class="sr-x">' + mark(snippet(d.it.en, q), q) + '</div>'
            : ''
        : d.en
          ? A.ar() || arMatch
            ? '<div class="sr-ar ar" lang="ar">' + mark(snippet(window.HADITH[d.key].ar, q, 90), q) + '</div>'
            : '<div class="sr-x">' + mark(snippet(d.en, q), q) + '</div>'
          : '';
    var attrs = d.href ? 'href="' + d.href + '"' : 'href="#"';
    return (
      '<a class="sr-row" ' +
      attrs +
      ' data-a="sr-open" data-i="' +
      i +
      '"><span class="badge b-s">' +
      ic(d.icon, 's') +
      '</span><div class="grow"><div class="t">' +
      mark(d.t, q) +
      '</div><div class="s clamp1">' +
      esc(d.s) +
      (d.also && d.also.length ? ' · also ' + esc(d.also.join(', ')) : '') +
      '</div>' +
      body +
      '</div></a>'
    );
  }

  var ST = { q: '', f: 'all', res: null };
  A.V.search = function (a) {
    if (a && a[0]) ST.q = a[0];
    var h =
      '<div class="sr-bar"><label class="search sr-field">' +
      ic('search', 's') +
      '<input id="q" type="search" placeholder="Search the whole app" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Search" value="' +
      esc(ST.q) +
      '"><button type="button" class="ib ghost sm sr-clear" data-a="sr-clear" aria-label="Clear">' +
      ic('close', 's') +
      '</button></label>' +
      '<div class="sr-chips" role="group" aria-label="Filter">' +
      FILTER.map(function (x) {
        return (
          '<button type="button" class="chip" data-a="sr-f" data-f="' +
          x[0] +
          '" aria-pressed="' +
          (ST.f === x[0]) +
          '">' +
          x[1] +
          '<b data-n="' +
          x[0] +
          '"></b></button>'
        );
      }).join('') +
      '</div></div><div id="qr" class="sr-out"></div>';
    return { html: h, title: 'Search', tab: -1, mount: mount };
  };
  function mount(el) {
    var q = $('#q', el);
    var pending = 0,
      cost = 0;
    var run = function () {
      pending = 0;
      if (!q.isConnected) return;
      var t = performance.now();
      ST.q = q.value;
      ST.more = 0;
      paint();
      cost = performance.now() - t;
    };
    /* the letter is drawn first, always. The answer follows it at once where finding it is quick; where it is slow it
       waits until the typing rests, so that no letter ever waits for the answer to the one before it. */
    q.addEventListener('input', function () {
      el.classList.toggle('sr-has', !!q.value);
      clearTimeout(pending);
      pending = setTimeout(run, A.clamp(cost * 4, 30, 260));
    });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) {
        if (pending) {
          clearTimeout(pending);
          run();
        }
        e.preventDefault();
        /* on a phone the key ends the typing and shows what was found; a verse's number opens it */
        if (A.phoneLayout() && matchMedia('(pointer: coarse)').matches && !/^\s*[\d٠-٩]/.test(q.value)) return q.blur();
        var f = $('.sr-row', el);
        if (f) f.click();
      }
    });
    el.classList.toggle('sr-has', !!q.value);
    run();
    /* the index is made while nothing else is happening, so the first letter typed is answered at once; the texts of the
       Qurʾān are read after it, rather than under the first letters */
    (window.requestIdleCallback || setTimeout)(function () {
      if (!el.isConnected || !q.isConnected) return;
      if (stale()) build();
      (window.requestIdleCallback || setTimeout)(function () {
        if (q.isConnected) A.verses('', function () {});
      });
    });
    /* come back to, with what was found still there: the results are wanted, not the keyboard */
    if (!(q.value && A.returned()))
      requestAnimationFrame(function () {
        A.type(q);
      });
  }
  function paint() {
    var out = $('#qr');
    if (!out) return;
    var raw = ST.q.trim();
    if (!raw) {
      ST.res = null;
      A.$$('[data-n]').forEach(function (b) {
        b.textContent = '';
      });
      A.edges();
      out.innerHTML = idle();
      return;
    }
    if (!ST.res || ST.raw !== raw || ST.lang !== S.prefs.lang) {
      ST.res = A.searchAll(raw);
      ST.raw = raw;
      ST.lang = S.prefs.lang;
    }
    var r = ST.res,
      verses = A.verses(raw, function (ok) {
        if (ok && ST.q.trim() === raw) paint();
      }),
      nv = verses ? verses.list.length : 0,
      found = answers(raw, function () {
        if (ST.q.trim() === raw) paint();
      }),
      replies = ST.f === 'all' || ST.f === 'page' ? found : [],
      na = replies.length,
      counts = { all: nv + found.length, dhikr: 0, hadith: 0, verse: nv, page: found.length };
    r.list.forEach(function (x) {
      counts.all++;
      FILTER.forEach(function (f) {
        if (f[0] !== 'all' && f[0] !== 'verse' && inFilter(x.d, f[0])) counts[f[0]]++;
      });
    });
    A.$$('[data-n]').forEach(function (b) {
      var n = counts[b.dataset.n];
      b.textContent = n ? A.chart.compact(n) : '';
    });
    A.edges();
    var shown = r.list.filter(function (x) {
      return inFilter(x.d, ST.f);
    });
    if (ST.f === 'verse') {
      if (!verses) {
        out.innerHTML = '<div class="qf-wait" role="status"><i></i><i></i><i></i></div>';
        return;
      }
      if (nv || shown.length) {
        out.innerHTML =
          A.find.words(verses.words) +
          (nv
            ? '<div class="card pad0 qf-l">' +
              verses.list
                .slice(0, ST.more || 40)
                .map(A.find.row)
                .join('') +
              '</div>'
            : '') +
          (nv > (ST.more || 40)
            ? '<button type="button" class="btn sec sm qf-more" data-a="sr-more">Show more</button>'
            : '');
        return;
      }
    }
    if (!shown.length && (nv || na)) {
      out.innerHTML = told(replies) + (nv ? some(verses) : '');
      return;
    }
    if (!shown.length && !verses && ST.f === 'all') {
      out.innerHTML = '<div class="qf-wait" role="status"><i></i><i></i><i></i></div>';
      return;
    }
    if (!shown.length) {
      out.innerHTML =
        '<div class="empty sr-none"><div class="badge h-gold">' +
        ic('search') +
        '</div><h3>Nothing found</h3><p>Try fewer words, or another spelling.</p></div>';
      return;
    }
    /* one word that is in many answers is not yet a question: what it matches best comes first */
    var broad = replies.length > 12,
      h = broad ? '' : told(replies),
      group = null,
      n = 0;
    /* the best match leads; the rest are grouped by kind */
    var top = shown[0],
      rest = shown.slice(1, 60);
    h +=
      '<div class="sec sr-sec"><h2>Best match</h2></div><div class="card pad0 sr-list">' +
      row(top, r.q, r.list.indexOf(top)) +
      '</div>' +
      (broad ? told(replies) : '');
    ['page', 'setting', 'dhikr', 'quran', 'hadith'].forEach(function (k) {
      var g = rest.filter(function (x) {
        return x.d.k === k;
      });
      if (!g.length) return;
      h +=
        '<div class="sec sr-sec"><h2>' +
        GROUP[k] +
        '</h2><span class="aside">' +
        A.fmtN(g.length) +
        '</span></div><div class="card pad0 sr-list">' +
        g
          .map(function (x) {
            return row(x, r.q, r.list.indexOf(x));
          })
          .join('') +
        '</div>';
    });
    if (ST.f === 'all' && nv) h += some(verses);
    out.innerHTML = h;
  }
  /* a question the app answers (v-answers.js), its answer in a word beside it */
  function answers(raw, then) {
    if (A.answerFind) return A.answerFind(raw);
    if (raw.length > 2 && (window.ADHKAR_CHUNKS || {}).guide)
      A.loadChunk('guide', function () {
        return !!A.answerFind;
      }).then(then, function () {});
    return [];
  }
  function told(list) {
    if (!list.length) return '';
    return (
      '<div class="sec sr-sec"><h2>' +
      A.T('Fiqh answers') +
      '</h2>' +
      (list.length > 3
        ? '<a class="aside gold" href="#/answers">' + A.T('See all') + '</a>'
        : '<span class="aside">' + A.fmtN(list.length) + '</span>') +
      '</div><div class="card pad0 sr-list">' +
      list.slice(0, 3).map(A.answerRow).join('') +
      '</div>'
    );
  }
  /* the first few verses among everything else; the rest are under their own filter */
  function some(v) {
    return (
      '<div class="sec sr-sec"><h2>Verses</h2>' +
      (v.list.length > 3
        ? '<button type="button" class="aside gold" data-a="sr-verses">All ' + A.fmtN(v.list.length) + '</button>'
        : '<span class="aside">' + A.fmtN(v.list.length) + '</span>') +
      '</div><div class="card pad0 qf-l">' +
      v.list.slice(0, 3).map(A.find.row).join('') +
      '</div>'
    );
  }
  A.acts['sr-verses'] = function () {
    var b = $('[data-a="sr-f"][data-f="verse"]');
    if (b) A.acts['sr-f'](b);
    scrollTo(0, 0);
  };
  A.acts['sr-more'] = function () {
    ST.more = (ST.more || 40) + 60;
    paint();
  };
  function idle() {
    var rec = (S.recent || []).slice(0, 6);
    var h = rec.length
      ? '<div class="sec sr-sec"><h2>Recent</h2><button type="button" class="aside gold" data-a="sr-forget">Clear</button></div><div class="sr-sugg">' +
        rec
          .map(function (x) {
            return (
              '<button type="button" class="chip" data-a="sr-try" data-q="' +
              esc(x) +
              '">' +
              ic('clock', 'xs') +
              esc(x) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      : '';
    var tries = A.ar()
      ? ['المغفرة', 'قبل النوم', 'الهم', 'السفر', 'التشهد', 'القبلة', '"أعوذ"', 'سبحان']
      : ['forgiveness', 'before sleep', 'anxiety', 'travel', 'tashahhud', 'qibla', '"seek refuge"', 'سبحان'];
    h +=
      '<div class="sec sr-sec"><h2>Try</h2></div><div class="sr-sugg">' +
      tries
        .map(function (x) {
          return '<button type="button" class="chip" data-a="sr-try" data-q="' + esc(x) + '">' + esc(x) + '</button>';
        })
        .join('') +
      '</div>';
    h +=
      '<div class="card col sr-tips"><div class="sr-tip"><code>' +
      (A.ar() ? '"أعوذ"' : '"seek refuge"') +
      '</code><span>Exact phrase</span></div><div class="sr-tip"><code>' +
      (A.ar() ? 'النوم -القرآن' : 'sleep -quran') +
      '</code><span>Leave a word out</span></div><div class="sr-tip"><code dir="rtl">رب اغفر</code><span>Arabic, with or without ḥarakāt</span></div></div>';
    h += A.exploreLink();
    return h;
  }
  function remember(q) {
    q = String(q || '').trim();
    if (q.length < 2) return;
    S.recent = [q]
      .concat(
        (S.recent || []).filter(function (x) {
          return x !== q;
        })
      )
      .slice(0, 8);
    A.save();
  }
  A.acts['sr-f'] = function (el) {
    var input = $('#q');
    if (input) ST.q = input.value;
    ST.f = el.dataset.f;
    A.$$('[data-a="sr-f"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    A.N.haptic('tick');
    paint();
  };
  A.acts['sr-try'] = function (el) {
    var q = $('#q');
    if (!q) return;
    q.value = el.dataset.q;
    q.dispatchEvent(new Event('input'));
    ST.q = q.value;
    paint();
    q.focus();
  };
  A.acts['sr-clear'] = function () {
    var q = $('#q');
    if (!q) return;
    q.value = '';
    ST.q = '';
    $('#app').classList.remove('sr-has');
    paint();
    q.focus();
  };
  var lastRecent = null;
  A.acts['sr-forget'] = function () {
    if (!(S.recent || []).length) return;
    lastRecent = S.recent.slice();
    S.recent = [];
    A.save();
    paint();
    A.toast(
      'Recent searches cleared',
      null,
      '<button type="button" class="btn sec sm" data-a="sr-undo">' + A.T('Undo') + '</button>'
    );
  };
  A.acts['sr-undo'] = function () {
    if (!lastRecent) return;
    S.recent = lastRecent;
    lastRecent = null;
    A.save();
    $('#toast').classList.remove('on');
    paint();
  };
  A.acts['sr-open'] = function (el, e) {
    var x = ST.res && ST.res.list[+el.dataset.i];
    if (!x) return;
    remember(ST.q);
    var d = x.d;
    if (d.key && (d.k === 'hadith' || d.k === 'quran')) {
      if (e) e.preventDefault();
      A.sheet(
        d.t,
        A.said(d.key, '', true) +
          '<div class="refs" style="margin-top:12px"><a href="' +
          (d.k === 'quran' ? 'https://quran.com/' + d.key.slice(6).replace(':', '/') : A.saidUrl(d.key)) +
          '" data-a="ext">' +
          ic('link', 'xs') +
          esc(d.t) +
          (window.HADITH[d.key].g ? ' · ' + esc(window.HADITH[d.key].g) : '') +
          '</a></div>',
        { head: A.shareMark('h-' + d.key) }
      );
      return;
    }
    if (d.lookup) {
      if (e) e.preventDefault();
      A.go(d.lookup);
      return;
    }
    if (d.act) {
      if (e) e.preventDefault();
      A.acts[d.act]();
      return;
    }
    if (d.flash)
      setTimeout(function () {
        /* land on the setting itself */
        var wantAr = A.T(d.flash),
          t = A.$$('.set .t').filter(function (n) {
            var tx = n.textContent.trim();
            return tx === d.flash || tx === wantAr;
          })[0],
          s = t && t.closest('.set');
        if (s) {
          s.scrollIntoView({ block: 'center', behavior: 'smooth' });
          s.classList.add('sr-flash');
          setTimeout(function () {
            s.classList.remove('sr-flash');
          }, 1800);
        }
      }, 380);
  };
})();
