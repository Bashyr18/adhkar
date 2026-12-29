/* Paper: morning, evening and masjid after-ṣalāh adhkār, 1–3 month prayer timetables,
   1-year wall planner, blank weekly charts, and a printable / password-sealed waṣiyyah.
   Shared by the phone (Print and PDF under Settings) and the computer (desktop print page).
   The paper is built into #paper, which only print shows, so the app stays on screen while printing. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon,
    T = function (s) {
      return A.T(s);
    },
    L = function (en, ar) {
      return A.ar() ? ar : en;
    },
    fmtYear = function (n) {
      var s = String(n);
      return A.ar()
        ? s.replace(/\d/g, function (d) {
            return '٠١٢٣٤٥٦٧٨٩'[+d];
          })
        : s;
    };

  var WAS_AAD = 'ADHKAR-WASIYYAH-V1';

  function emptyWasiyyah() {
    return {
      name: '',
      date: '',
      custodian: '',
      relation: '',
      phone: '',
      backupContact: '',
      janazah: '',
      debts: '',
      trusts: '',
      bequest: '',
      docs: '',
      message: '',
      hint: ''
    };
  }

  /* ---------- Print and PDF ---------- */
  function sheetsFor(what, month, opt) {
    opt = opt || {};
    if (what === 'times') return timetable(month || 0);
    if (what === 'year') return yearPlanner(opt.yearOff || 0);
    if (what === 'salah') return masjidSalah();
    if (what === 'wasiyyah') return wasiyyahSheets(opt.wasiyyah || null);
    if (what === 'family' || what === 'sunnah') return weeklyChart(what === 'sunnah');
    var ids = what === 'both' ? ['morning', 'evening'] : [what];
    return ids.map(booklet).join('');
  }

  /* Blank weekly charts. No profile, progress or journal data goes onto the paper. */
  function weeklyChart(sunnah) {
    var days = [6, 0, 1, 2, 3, 4, 5];
    var cols = sunnah
      ? [L('Sunnah before Fajr', 'سنّة الفجر القبلية'), T('Ḍuḥā'), T('Witr')]
      : [
          T('Fajr'),
          T('Dhuhr'),
          T('ʿAṣr'),
          T('Maghrib'),
          T('ʿIshāʾ'),
          L('Morning', 'الصباح'),
          L('Evening', 'المساء'),
          L('Sleep', 'النوم')
        ];
    var title = sunnah ? L('My Sunnah Prayers', 'صلواتي المسنونة') : L('My Prayers & Adhkār', 'صلواتي وأذكاري');
    var headings = sunnah
      ? '<tr><th>' + esc(T('Day')) + '</th>'
      : '<tr><th rowspan="2">' +
        esc(T('Day')) +
        '</th><th colspan="5">' +
        esc(L('Daily prayers', 'الصلوات الخمس')) +
        '</th><th colspan="3" class="fc-adhkar">' +
        esc(T('Adhkār')) +
        '</th></tr><tr>';
    headings += cols
      .map(function (c, i) {
        return '<th' + (i === 5 ? ' class="fc-adhkar"' : '') + '>' + esc(c) + '</th>';
      })
      .join('');
    if (sunnah) headings += '<th class="fc-notes">' + esc(L('Notes', 'ملاحظات')) + '</th>';
    var body = days
      .map(function (d) {
        return (
          '<tr' +
          (d === 5 ? ' class="fri"' : '') +
          '><th scope="row">' +
          esc(T(A.DOW[d])) +
          '<i></i></th>' +
          cols
            .map(function (_, i) {
              return '<td' + (i === 5 ? ' class="fc-adhkar"' : '') + '><span class="fc-box"></span></td>';
            })
            .join('') +
          (sunnah ? '<td class="fc-notes"><i></i><i></i></td>' : '') +
          '</tr>'
        );
      })
      .join('');
    return (
      '<div class="pp-page pp-week ' +
      (sunnah ? 'pp-sunnah' : 'pp-fam') +
      '"><header class="pp-h"><div><small>' +
      esc(T('Adhkār')) +
      ' · ' +
      esc(L('Weekly chart', 'جدول أسبوعي')) +
      '</small><h2>' +
      esc(title) +
      '</h2></div><div class="fc-meta"><span>' +
      esc(L('Name', 'الاسم')) +
      '</span><i></i><span>' +
      esc(L('Week of', 'بداية الأسبوع')) +
      '</span><i></i></div></header><table class="pp-fc"><colgroup><col class="fc-day"><col span="' +
      cols.length +
      '">' +
      (sunnah ? '<col class="fc-notes">' : '') +
      '</colgroup><thead>' +
      headings +
      '</tr></thead><tbody>' +
      body +
      '</tbody></table>' +
      (sunnah
        ? '<div class="fc-note"><b>' +
          esc(L('What helped me this week', 'ما ساعدني هذا الأسبوع')) +
          '</b><i></i><b>' +
          esc(L('My plan for next week', 'خطتي للأسبوع المقبل')) +
          '</b><i></i></div>'
        : familyGoals()) +
      '</div>'
    );
  }
  function familyGoals() {
    return (
      '<div class="fc-note"><b>' +
      esc(L('Friday & Family Goals', 'أهداف الجمعة والعائلة')) +
      '</b><div class="fc-lines">' +
      [
        L('Sūrat al-Kahf', 'سورة الكهف'),
        L('Abundant ṣalawāt', 'الإكثار من الصلاة على النبي ﷺ'),
        L('Duʿāʾ before Maghrib', 'الدعاء قبل المغرب'),
        L('Helping parents and family', 'برّ الوالدين ومساعدة الأهل')
      ]
        .map(function (g) {
          return '<span><span class="fc-box"></span>' + esc(g) + '</span>';
        })
        .join('') +
      '</div><div class="fc-goal">' +
      esc(L('Our goal this week', 'هدفنا هذا الأسبوع')) +
      '<i></i></div></div>'
    );
  }

  /* ---------- 1-Year Wall Planner (exact single A4 Portrait sheet, blank by design) ---------- */
  function yearPlanner(yearOff) {
    var nowParts = A.parts(Date.now()),
      y = nowParts.y + (yearOff || 0),
      ar = A.ar(),
      loc = ar ? 'ar' : 'en-GB',
      hStart = A.hijri(window.Prayer.keyOf(y, 1, 1)),
      hEnd = A.hijri(window.Prayer.keyOf(y, 12, 31)),
      hijriSpan =
        hStart.y === hEnd.y
          ? fmtYear(hStart.y) + ' ' + L('AH', 'هـ')
          : fmtYear(hStart.y) + ' – ' + fmtYear(hEnd.y) + ' ' + L('AH', 'هـ'),
      wLabels = ar ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['S', 'S', 'M', 'T', 'W', 'T', 'F'];

    var monthsHtml = '';
    for (var m = 1; m <= 12; m++) {
      var days = new Date(Date.UTC(y, m, 0)).getUTCDate(),
        firstKey = window.Prayer.keyOf(y, m, 1),
        firstDow = A.dow(firstKey),
        lead = (firstDow + 1) % 7, // Saturday = column 0, Friday = column 6
        mName = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, {
          month: 'long',
          timeZone: 'UTC'
        }),
        hFirst = A.hijri(firstKey),
        hLast = A.hijri(window.Prayer.keyOf(y, m, days)),
        hasRamadan = hFirst.m === 9 || hLast.m === 9,
        cells = '';

      for (var pad = 0; pad < lead; pad++) {
        cells += '<span class="yp-pad' + (pad === 6 ? ' fri' : '') + '"></span>';
      }
      for (var d = 1; d <= days; d++) {
        var key = window.Prayer.keyOf(y, m, d),
          dow = A.dow(key),
          h = A.hijri(key),
          cls = 'yp-d' + (dow === 5 ? ' fri' : '') + (h.m === 9 ? ' ram' : '');
        cells += '<span class="' + cls + '"><b>' + A.fmtN(d) + '</b></span>';
      }
      var totalSlots = lead + days,
        trail = (42 - totalSlots) % 7;
      if (totalSlots + trail < 42) trail += 42 - (totalSlots + trail);
      for (var t = 0; t < trail; t++) {
        var colIdx = (totalSlots + t) % 7;
        cells += '<span class="yp-pad' + (colIdx === 6 ? ' fri' : '') + '"></span>';
      }

      monthsHtml +=
        '<section class="yp-mon' +
        (hasRamadan ? ' has-ram' : '') +
        '"><div class="yp-mh"><h3>' +
        esc(mName) +
        '</h3>' +
        (hasRamadan ? '<span class="yp-tag">' + esc(L('Ramaḍān', 'رمضان')) + '</span>' : '') +
        '</div><div class="yp-wd">' +
        wLabels
          .map(function (w, idx) {
            return '<span' + (idx === 6 ? ' class="fri"' : '') + '>' + esc(w) + '</span>';
          })
          .join('') +
        '</div><div class="yp-cal">' +
        cells +
        '</div></section>';
    }

    return (
      '<div class="pp-page pp-year"><header class="pp-h yp-top"><div><small>' +
      esc(T('Adhkār')) +
      ' · ' +
      esc(L('One-Year Wall Planner', 'مخطط السنة الواحدة للحائط')) +
      '</small><div class="yp-title-row"><h2>' +
      fmtYear(y) +
      '</h2><span class="yp-hijri">' +
      esc(hijriSpan) +
      '</span></div></div><div class="yp-meta"><span>' +
      esc(L('Name / Household', 'الاسم / الأسرة')) +
      '</span><i></i><span>' +
      esc(L('Daily commitment', 'الورد اليومي')) +
      '</span><i></i></div></header><div class="yp-grid">' +
      monthsHtml +
      '</div><footer class="yp-foot"><div class="yp-key"><span><i class="yp-sw"></i>' +
      esc(L('Tick each day', 'ضع علامة لكل يوم')) +
      '</span><span><i class="yp-sw fri"></i>' +
      esc(L('Friday', 'الجمعة')) +
      '</span><span><i class="yp-sw ram"></i>' +
      esc(L('Ramaḍān', 'رمضان')) +
      '</span></div><div class="yp-goal"><b>' +
      esc(L('Year’s intention', 'نية العام')) +
      '</b><i></i></div><span class="yp-credit">' +
      esc(L('Free, from the Adhkār app.', 'مجانًا من تطبيق أذكار.')) +
      '</span></footer></div>'
    );
  }

  /* ---------- Adhkār Booklets (Morning / Evening / Both) ---------- */
  function booklet(cid) {
    var c = A.col(cid),
      items = A.items(cid),
      ar = A.ar(),
      showTr = A.showTr(),
      showEn = A.showEn();
    var rows = items
      .map(function (it, i) {
        var isTahlil = it.uid === 'tahlil' && window.DATA && window.DATA.items && window.DATA.items.daily100,
          rawRefs = isTahlil
            ? (window.DATA.items.tahlil.refs || []).concat(window.DATA.items.daily100.refs || [])
            : it.refs || [],
          seenRef = {},
          refs = rawRefs
            .filter(function (r) {
              if (!r || !r.l || seenRef[r.l]) return false;
              seenRef[r.l] = 1;
              return true;
            })
            .map(function (r) {
              return T(r.l);
            })
            .join(' · '),
          countBadge = isTahlil
            ? '<span class="pp-x">' +
              esc(L('×' + A.fmtN(10) + ' or ×' + A.fmtN(100), '×' + A.fmtN(10) + ' أو ×' + A.fmtN(100))) +
              '</span>'
            : it.target > 1
              ? '<span class="pp-x">×' + A.fmtN(it.target) + '</span>'
              : '';
        return (
          '<article class="pp-it"><div class="pp-ih"><span class="pp-n">' +
          A.fmtN(i + 1) +
          '</span><b>' +
          esc(T(it.title)) +
          '</b>' +
          countBadge +
          '</div><p class="pp-ar" lang="ar" dir="rtl">' +
          esc(it.ar) +
          '</p>' +
          (showTr && it.tr ? '<p class="pp-tr">' + esc(it.tr) + '</p>' : '') +
          (showEn && it.en ? '<p class="pp-en"><span>' + esc(T('Translation')) + '</span>' + esc(it.en) + '</p>' : '') +
          (refs ? '<p class="pp-ref">' + esc(refs) + '</p>' : '') +
          '</article>'
        );
      })
      .join('');
    return (
      '<table class="pp-flow"><thead><tr><td><div class="pp-sp"></div></td></tr></thead><tfoot><tr><td><div class="pp-sp"></div></td></tr></tfoot><tbody><tr><td><div class="pp-sheet"><header class="pp-h"><div><small>' +
      esc(T('Adhkār')) +
      '</small><h2>' +
      esc(T(c.title)) +
      '</h2></div>' +
      (ar ? '' : '<p lang="ar" dir="rtl">' + esc(c.ar || '') + '</p>') +
      '</header>' +
      rows +
      '<footer class="pp-f">' +
      esc(
        L(
          'Arabic from Ḥiṣn al-Muslim; translations from sunnah.com and The Clear Quran. Free, from the Adhkār app.',
          'النصوص العربية من حصن المسلم والمصحف الشريف. مجانًا من تطبيق أذكار.'
        )
      ) +
      '</footer></div></td></tr></tbody></table>'
    );
  }

  /* ---------- Masjid Adhkār After Ṣalāh (strictly verbatim from DATA.items / A.col('salah')) ---------- */
  function allSalahItems() {
    var c = A.col('salah'),
      D = window.DATA;
    if (!c || !D || !D.items) return A.items('salah', 'fajr');
    return c.items
      .map(function (e) {
        var it = D.items[e.u];
        if (!it) return null;
        return {
          uid: e.u,
          title: it.title,
          ar: it.ar,
          tr: it.tr,
          en: it.en,
          note: it.note,
          refs: it.refs || [],
          target: e.n != null ? e.n : it.count || 1,
          only: e.only || null
        };
      })
      .filter(Boolean);
  }

  function masjidSalah() {
    var items = allSalahItems(),
      ar = A.ar(),
      showTr = A.showTr(),
      showEn = A.showEn(),
      masjid = S.iqama && S.iqama.masjid ? S.iqama.masjid.trim() : '',
      pNames = (window.Prayer && window.Prayer.NAMES) || {};

    var blocks = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      /* Group the classic 33×33×33 tasbīḥ trio into one refined 3-column masjid card */
      if (
        it.uid === 't-subhan' &&
        items[i + 1] &&
        items[i + 1].uid === 't-hamd' &&
        items[i + 2] &&
        items[i + 2].uid === 't-akbar'
      ) {
        var trio = [it, items[i + 1], items[i + 2]];
        var trioRefs = (it.refs || [])
          .map(function (r) {
            return T(r.l);
          })
          .join(' · ');
        blocks.push(
          '<article class="ms-card ms-trio"><div class="ms-trio-grid">' +
            trio
              .map(function (x, k) {
                return (
                  '<div class="ms-trio-col"><div class="ms-th"><span class="ms-num">' +
                  A.fmtN(i + k + 1) +
                  '</span><span class="ms-rep">×' +
                  A.fmtN(x.target) +
                  '</span></div><p class="ms-ar ms-ar-trio" lang="ar" dir="rtl">' +
                  esc(x.ar) +
                  '</p>' +
                  (showTr && x.tr ? '<p class="ms-tr">' + esc(x.tr) + '</p>' : '') +
                  (showEn && x.en ? '<p class="ms-en">' + esc(x.en) + '</p>' : '') +
                  '</div>'
                );
              })
              .join('') +
            '</div>' +
            (trioRefs ? '<p class="ms-ref">' + esc(trioRefs) + '</p>' : '') +
            '</article>'
        );
        i += 2;
        continue;
      }

      var isQul = it.uid === 'ikhlas' || it.uid === 'falaq' || it.uid === 'nas';
      var rawRefs = isQul
        ? (it.refs || [])
            .filter(function (r) {
              return /quran\.com/.test(r.u || '');
            })
            .concat([
              { l: 'Sunan Abī Dāwūd 1523' },
              { l: 'Sunan Abī Dāwūd 5082' },
              { l: 'Jāmiʿ at-Tirmidhī 3575' },
              { l: 'Ḥiṣn al-Muslim 70' }
            ])
        : it.refs || [];
      var refs = rawRefs
        .map(function (r) {
          return T(r.l);
        })
        .join(' · ');
      var onlyTag = '';
      if (it.only && it.only.length) {
        var pList = it.only
          .map(function (p) {
            return T(pNames[p] || p);
          })
          .join(ar ? ' و' : ' & ');
        onlyTag = '<span class="ms-only">' + esc(L('After ', 'بعد ') + pList) + '</span>';
      } else if (isQul) {
        onlyTag = '<span class="ms-only">' + esc(L('3× Fajr & Maghrib', '٣× الفجر والمغرب')) + '</span>';
      }
      var repLabel = isQul ? L('×1 or ×3', '×١ أو ×٣') : '×' + A.fmtN(it.target || 1);
      var noteTxt = isQul
        ? L(
            'Once after every obligatory prayer (Abū Dāwūd 1523, Ṣaḥīḥ); three times after Fajr and Maghrib (Abū Dāwūd 5082, at-Tirmidhī 3575, Ḥasan).',
            'مرة بعد كل صلاة مكتوبة (أبو داود ١٥٢٣، صحيح)، وثلاث مرات بعد الفجر والمغرب (أبو داود ٥٠٨٢، الترمذي ٣٥٧٥، حسن).'
          )
        : it.note && !ar
          ? it.note
          : '';
      blocks.push(
        '<article class="ms-card"><div class="ms-head"><span class="ms-num">' +
          A.fmtN(i + 1) +
          '</span><b>' +
          esc(T(it.title)) +
          '</b>' +
          onlyTag +
          '<span class="ms-rep">' +
          esc(repLabel) +
          '</span></div><p class="ms-ar" lang="ar" dir="rtl">' +
          esc(it.ar) +
          '</p>' +
          (showTr && it.tr ? '<p class="ms-tr">' + esc(it.tr) + '</p>' : '') +
          (showEn && it.en ? '<p class="ms-en">' + esc(it.en) + '</p>' : '') +
          (noteTxt ? '<p class="ms-note">' + esc(noteTxt) + '</p>' : '') +
          (refs ? '<p class="ms-ref">' + esc(refs) + '</p>' : '') +
          '</article>'
      );
    }

    return (
      '<table class="pp-flow pp-masjid"><thead><tr><td><div class="pp-sp"></div></td></tr></thead><tfoot><tr><td><div class="pp-sp"></div></td></tr></tfoot><tbody><tr><td><div class="pp-sheet ms-sheet"><header class="ms-banner">' +
      (masjid ? '<div class="ms-place">' + esc(masjid) + '</div>' : '') +
      '<div class="ms-eyebrow">' +
      esc(L('Masjid & Home Sheet · Authentic Sunnah', 'لوحة المسجد والبيت · من السنة الصحيحة')) +
      '</div><h2>' +
      esc(L('Adhkār After Obligatory Ṣalāh', 'أذكار بعد الصلاة المكتوبة')) +
      '</h2>' +
      (ar ? '' : '<p class="ms-ar-sub" lang="ar" dir="rtl">أذكار بعد الصلاة المكتوبة</p>') +
      '</header><div class="ms-list">' +
      blocks.join('') +
      '</div><footer class="pp-f ms-foot">' +
      esc(
        L(
          'Every wording and count is sourced from Ṣaḥīḥ al-Bukhārī, Ṣaḥīḥ Muslim, Sunan Ibn Mājah, Ḥiṣn al-Muslim and the Qurʾān. Free for masājid, from the Adhkār app.',
          'جميع الألفاظ والأعداد موثّقة من الصحيحين وسنن ابن ماجه وحصن المسلم والقرآن الكريم. مجانًا للمساجد من تطبيق أذكار.'
        )
      ) +
      '</footer></div></td></tr></tbody></table>'
    );
  }

  /* ---------- Masjid-Grade Ṣalāh Timetable ---------- */
  function timetable(off) {
    if (!S.loc)
      return (
        '<div class="pp-page"><p>' +
        esc(L('Choose your place first, under Ṣalāh.', 'اختر مكانك أولًا من الصلاة.')) +
        '</p></div>'
      );
    return timetableMonth(off || 0);
  }

  function timetableMonth(off) {
    var parts = A.parts(Date.now()),
      base = new Date(Date.UTC(parts.y, parts.m - 1 + (off || 0), 1)),
      y = base.getUTCFullYear(),
      m = base.getUTCMonth() + 1,
      days = new Date(Date.UTC(y, m, 0)).getUTCDate(),
      ar = A.ar(),
      loc = ar ? 'ar' : 'en-GB',
      cols = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'],
      today = A.today(),
      body = '';

    for (var d = 1; d <= days; d++) {
      var key = window.Prayer.keyOf(y, m, d),
        t = A.pday(key),
        h = A.hijri(key),
        dow = A.dow(key),
        fri = dow === 5,
        wd = ar ? A.T(A.DOW[dow]) : A.DOW[dow].slice(0, 3);
      body +=
        '<tr class="' +
        (fri ? 'fri' : '') +
        (key === today ? ' now' : '') +
        '"><td class="d"><b>' +
        A.fmtN(d) +
        '</b> <span>' +
        esc(wd) +
        '</span></td><td class="hj">' +
        A.fmtN(h.d) +
        '</td>' +
        cols
          .map(function (k) {
            return '<td>' + (t && isFinite(t[k]) ? esc(A.fmtTxt(t[k])) : '') + '</td>';
          })
          .join('') +
        '</tr>';
    }

    var place = (S.loc && (A.town(S.loc) || S.loc.city)) || '',
      masjid = S.iqama && S.iqama.masjid ? S.iqama.masjid.trim() : '',
      firstKey = window.Prayer.keyOf(y, m, 1),
      lastKey = window.Prayer.keyOf(y, m, days),
      hFirst = A.hijri(firstKey),
      hLast = A.hijri(lastKey),
      mTitle = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
      }),
      hRange = A.hijriText ? A.hijriText(firstKey) : '';
    if (A.HIJRI_M && hFirst && hLast) {
      var hm1 = T(A.HIJRI_M[hFirst.m - 1] || ''),
        hm2 = T(A.HIJRI_M[hLast.m - 1] || '');
      if (hFirst.m !== hLast.m) {
        hRange =
          hFirst.y === hLast.y
            ? hm1 + ' – ' + hm2 + ' ' + fmtYear(hLast.y) + ' ' + L('AH', 'هـ')
            : hm1 + ' ' + fmtYear(hFirst.y) + ' – ' + hm2 + ' ' + fmtYear(hLast.y) + ' ' + L('AH', 'هـ');
      } else {
        hRange = hm1 + ' ' + fmtYear(hFirst.y) + ' ' + L('AH', 'هـ');
      }
    }

    var methodObj = window.Prayer && window.Prayer.METHODS && window.Prayer.METHODS[S.calc && S.calc.method],
      methodLabel = methodObj ? T(methodObj.name) : '',
      asrLabel =
        S.calc && S.calc.asr === 'hanafi' ? L('Ḥanafī ʿAṣr', 'عصر الحنفية') : L('Standard ʿAṣr', 'عصر الجمهور');

    var iqamaLine = '';
    if (S.iqama && S.iqama.on) {
      var pKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      var iqParts = pKeys
        .map(function (k) {
          var v = S.iqama[k];
          if (S.iqama.mode === 'fixed' && S.iqama.fixed && S.iqama.fixed[k]) {
            return T(window.Prayer.NAMES[k]) + ' ' + S.iqama.fixed[k];
          }
          return T(window.Prayer.NAMES[k]) + ' +' + A.fmtN(v || 0) + L('m', ' د');
        })
        .join(' · ');
      iqamaLine = '<div class="tt-iq"><b>' + esc(L('Iqāmah', 'الإقامة')) + ':</b> ' + esc(iqParts) + '</div>';
    }

    return (
      '<div class="pp-page pp-tt"><header class="pp-h tt-head"><div><small>' +
      esc((masjid ? masjid + ' · ' : '') + place) +
      '</small><h2>' +
      esc(mTitle) +
      '</h2>' +
      (methodLabel ? '<div class="tt-sub">' + esc(methodLabel + ' · ' + asrLabel) + '</div>' : '') +
      '</div><div class="tt-hright"><p>' +
      esc(hRange) +
      '</p><small>' +
      esc(T('Adhkār')) +
      '</small></div></header><table class="pp-times"><thead><tr><th>' +
      esc(T('Day')) +
      '</th><th>' +
      esc(L('Hijri', 'هجري')) +
      '</th><th>' +
      esc(T('Fajr')) +
      '</th><th>' +
      esc(T('Sunrise')) +
      '</th><th>' +
      esc(T('Dhuhr')) +
      '</th><th>' +
      esc(T('ʿAṣr')) +
      '</th><th>' +
      esc(T('Maghrib')) +
      '</th><th>' +
      esc(T('ʿIshāʾ')) +
      '</th></tr></thead><tbody>' +
      body +
      '</tbody></table>' +
      iqamaLine +
      '<footer class="pp-f tt-foot">' +
      esc(
        L(
          'Calculated for ' +
            place +
            '. Times may differ from your masjid by a few minutes. Free, from the Adhkār app.',
          'مواقيت ' + place + '. قد تختلف عن المسجد ببضع دقائق. مجانًا من تطبيق أذكار.'
        )
      ) +
      '</footer></div>'
    );
  }

  /* ---------- Waṣiyyah Printable Pack (2 dignified A4 Portrait sheets, blank or filled in-memory) ---------- */
  function ruledLines(n) {
    var out = '';
    for (var i = 0; i < n; i++) out += '<div class="was-line"></div>';
    return out;
  }

  function filledOrLines(text, n) {
    var v = (text || '').trim();
    if (!v) return ruledLines(n);
    return '<div class="was-val">' + esc(v) + '</div>';
  }

  function wasiyyahSheets(d) {
    d = d || emptyWasiyyah();
    var ar = A.ar(),
      today = d.date || '',
      hasCustodian = !!(d.custodian || '').trim();

    var debtsBlock = (d.debts || '').trim()
      ? '<div class="was-val">' + esc(d.debts.trim()) + '</div>'
      : '<table class="was-tbl"><thead><tr><th>' +
        esc(L('Person or institution', 'الشخص أو الجهة')) +
        '</th><th>' +
        esc(L('Owed by / to me', 'عليّ / لي')) +
        '</th><th>' +
        esc(L('Amount', 'المبلغ')) +
        '</th><th>' +
        esc(L('Record / proof', 'إثبات / موقع')) +
        '</th></tr></thead><tbody>' +
        '<tr><td></td><td></td><td></td><td></td></tr>'.repeat(6) +
        '</tbody></table>';

    var trustsBlock = (d.trusts || '').trim()
      ? '<div class="was-val">' + esc(d.trusts.trim()) + '</div>'
      : '<table class="was-tbl"><thead><tr><th>' +
        esc(L('Item or trust (amānah)', 'الأمانة أو الوديعة')) +
        '</th><th>' +
        esc(L('Rightful owner', 'صاحبها')) +
        '</th><th>' +
        esc(L('Where kept & how to return', 'مكانها وكيفية ردّها')) +
        '</th></tr></thead><tbody>' +
        '<tr><td></td><td></td><td></td></tr>'.repeat(5) +
        '</tbody></table>';

    var page1 =
      '<div class="pp-page pp-was"><div class="was-frame"><header class="was-head"><small>' +
      esc(T('Adhkār')) +
      ' · ' +
      esc(L('Islamic Will & Trusts Record · Page 1 of 2', 'الوصية الشرعية وسجلّ الحقوق · صفحة ١ من ٢')) +
      '</small><h2>' +
      esc(L('My Waṣiyyah', 'وصيتي الشرعية')) +
      '</h2>' +
      (ar ? '' : '<p class="was-ar-h" lang="ar" dir="rtl">الوصية الشرعية وسجلّ الحقوق والأمانات</p>') +
      '</header><div class="was-notice">' +
      esc(
        L(
          'This document records personal wishes, debts, trusts and key contacts for your family. Inheritance shares (farāʾiḍ) are fixed by Islamic law; verify with a qualified scholar and fulfil local witness and legal formalities.',
          'تُدوِّن هذه الوثيقة الوصايا الشخصية والديون والأمانات وجهات الاتصال لأهلك. أنصبة الميراث (الفرائض) محددة شرعًا؛ راجع أهل العلم واستوفِ الشروط النظامية والشهود في بلدك.'
        )
      ) +
      '</div><section class="was-sec"><h3><span>' +
      A.fmtN(1) +
      '</span>' +
      esc(L('Personal Details', 'البيانات الشخصية')) +
      '</h3><div class="was-grid2"><div class="was-f"><label>' +
      esc(L('Full legal name', 'الاسم الكامل')) +
      '</label><div class="was-in">' +
      esc(d.name || '') +
      '</div></div><div class="was-f"><label>' +
      esc(L('Date written', 'تاريخ الكتابة')) +
      '</label><div class="was-in">' +
      esc(today) +
      '</div></div></div></section><section class="was-sec"><h3><span>' +
      A.fmtN(2) +
      '</span>' +
      esc(L('Trusted Family Custodian / Executor (Waṣī)', 'الوصي أو فرد العائلة المؤتمن')) +
      '</h3><div class="was-grid2"><div class="was-f"><label>' +
      esc(L('Full name', 'الاسم')) +
      '</label><div class="was-in">' +
      esc(d.custodian || '') +
      '</div></div><div class="was-f"><label>' +
      esc(L('Relationship', 'صلة القرابة')) +
      '</label><div class="was-in">' +
      esc(d.relation || '') +
      '</div></div><div class="was-f"><label>' +
      esc(L('Phone / contact', 'الهاتف / وسيلة التواصل')) +
      '</label><div class="was-in">' +
      esc(d.phone || '') +
      '</div></div><div class="was-f"><label>' +
      esc(L('Secondary trusted contact', 'جهة اتصال احتياطية')) +
      '</label><div class="was-in">' +
      esc(d.backupContact || '') +
      '</div></div></div></section><section class="was-sec"><h3><span>' +
      A.fmtN(3) +
      '</span>' +
      esc(L('Funeral & Burial Wishes (Janāzah)', 'وصايا التجهيز والجنازة والدفن')) +
      '</h3>' +
      filledOrLines(d.janazah, 4) +
      '</section><section class="was-sec"><h3><span>' +
      A.fmtN(4) +
      '</span>' +
      esc(L('Debts Owed & Debts Due (Duyūn)', 'الديون والحقوق المالية')) +
      '</h3>' +
      debtsBlock +
      '</section><section class="was-sec"><h3><span>' +
      A.fmtN(5) +
      '</span>' +
      esc(L('Trusts & Belongings to Return (Amānāt)', 'الأمانات والودائع الواجب ردّها')) +
      '</h3>' +
      trustsBlock +
      '</section><footer class="was-foot"><span>' +
      esc(
        L(
          'Keep offline in a secure place and inform your trusted custodian.',
          'احفظها في مكان آمن وأعلم الشخص المؤتمن بمكانها.'
        )
      ) +
      '</span><span>' +
      esc(L('Page 1 / 2', '١ / ٢')) +
      '</span></footer></div></div>';

    var page2 =
      '<div class="pp-page pp-was"><div class="was-frame"><header class="was-head sm"><small>' +
      esc(T('Adhkār')) +
      ' · ' +
      esc(L('Islamic Will & Trusts Record · Page 2 of 2', 'الوصية الشرعية وسجلّ الحقوق · صفحة ٢ من ٢')) +
      '</small><div class="was-p2-name">' +
      esc(d.name ? d.name : L('Name:', 'الاسم:')) +
      '</div></header><section class="was-sec"><h3><span>' +
      A.fmtN(6) +
      '</span>' +
      esc(L('Charitable Bequest (up to one-third, for non-heirs)', 'الوصية الخيرية (في حدود الثلث لغير الوارث)')) +
      '</h3>' +
      filledOrLines(d.bequest, 5) +
      '</section><section class="was-sec"><h3><span>' +
      A.fmtN(7) +
      '</span>' +
      esc(L('Important Documents, Accounts & Keys', 'الوثائق المهمة والحسابات والمفاتيح')) +
      '</h3>' +
      filledOrLines(d.docs, 6) +
      '</section><section class="was-sec"><h3><span>' +
      A.fmtN(8) +
      '</span>' +
      esc(L('Personal Message to My Family', 'رسالة خاصة لأهلي')) +
      '</h3>' +
      filledOrLines(d.message, 8) +
      '</section><section class="was-sec"><h3><span>' +
      A.fmtN(9) +
      '</span>' +
      esc(L('Signatures & Witnesses', 'التوقيع والشهود')) +
      '</h3><div class="was-sigs"><div class="was-sig"><b>' +
      esc(L('Testator signature & date', 'توقيع الموصي والتاريخ')) +
      '</b><i></i></div><div class="was-sig"><b>' +
      esc(L('Witness 1 · Name & signature', 'الشاهد الأول · الاسم والتوقيع')) +
      '</b><i></i></div><div class="was-sig"><b>' +
      esc(L('Witness 2 · Name & signature', 'الشاهد الثاني · الاسم والتوقيع')) +
      '</b><i></i></div></div></section><aside class="was-handoff"><div class="was-ho-h"><b>' +
      esc(L('Family Hand-off Slip · Sealed Encrypted Copy', 'بطاقة التسليم للأسرة · النسخة المشفّرة')) +
      '</b><span>' +
      esc(L('AES-256-GCM offline file', 'ملف مشفّر دون إنترنت')) +
      '</span></div><div class="was-ho-grid"><div><small>' +
      esc(L('Trusted family member', 'فرد العائلة المؤتمن')) +
      '</small><div>' +
      esc(hasCustodian ? d.custodian : '_______________________') +
      '</div></div><div><small>' +
      esc(L('Sealed file name', 'اسم الملف المشفّر')) +
      '</small><div>Adhkar-Wasiyyah-Sealed.html</div></div><div><small>' +
      esc(L('Passphrase hint (share passphrase privately in person)', 'تلميح كلمة المرور (سلّم الكلمة سرًّا وجهًا لوجه)')) +
      '</small><div>' +
      esc((d.hint || '').trim() || '_______________________') +
      '</div></div></div></aside><footer class="was-foot"><span>' +
      esc(L('Free, offline-first, from the Adhkār app.', 'مجانًا ودون إنترنت من تطبيق أذكار.')) +
      '</span><span>' +
      esc(L('Page 2 / 2', '٢ / ٢')) +
      '</span></footer></div></div>';

    return page1 + page2;
  }

  /* ---------- Password-Encrypted Self-Contained Offline Waṣiyyah HTML Vault ---------- */
  function b64Pack(buf) {
    var u = new Uint8Array(buf),
      s = '';
    for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(s);
  }

  async function encryptWasiyyahPayload(draft, passphrase) {
    if (!window.crypto || !window.crypto.subtle) throw new Error('Web Crypto unavailable');
    var enc = new TextEncoder(),
      salt = crypto.getRandomValues(new Uint8Array(16)),
      iv = crypto.getRandomValues(new Uint8Array(12)),
      keyMaterial = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']),
      key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: 600000 },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt']
      ),
      payload = JSON.stringify({
        v: 1,
        ar: A.ar(),
        created: A.today(),
        html: wasiyyahSheets(draft)
      }),
      cipher = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv, additionalData: enc.encode(WAS_AAD) },
        key,
        enc.encode(payload)
      );
    return {
      v: 1,
      iter: 600000,
      salt: b64Pack(salt),
      iv: b64Pack(iv),
      ct: b64Pack(cipher)
    };
  }

  function sealedStyles() {
    return (
      ':root{--bg:#07080d;--bg2:#11131b;--bg3:#171a24;--ink:#f4efe6;--mut:#a7a093;--faint:#7b7569;--line:rgba(255,255,255,.085);--acc:#dfb96f;--acc2:#c59641;--acc-soft:rgba(223,185,111,.11);--acc-line:rgba(223,185,111,.26);--btn-ink:#17130b}' +
      '@media(prefers-color-scheme:light){:root{--bg:#f5f1e9;--bg2:#fffdf9;--bg3:#f4efe5;--ink:#1c1914;--mut:#645c50;--faint:#857c6d;--line:rgba(28,25,20,.09);--acc:#b8873a;--acc2:#9a6d25;--acc-soft:rgba(184,135,58,.1);--acc-line:rgba(184,135,58,.28);--btn-ink:#fff}}' +
      '*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:"Quicksand",system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}' +
      'body{background-image:radial-gradient(620px 380px at 50% 0%,rgba(223,185,111,.09),transparent 70%)}' +
      '.gate{min-height:100vh;display:grid;place-items:center;padding:24px 18px}' +
      '.box{width:100%;max-width:400px;background:var(--bg2);border:1px solid var(--line);border-radius:28px;padding:28px 22px 24px;box-shadow:0 28px 70px -24px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.06);text-align:center}' +
      '.seal{width:52px;height:52px;margin:0 auto 14px;border-radius:18px;display:grid;place-items:center;background:var(--acc-soft);border:1px solid var(--acc-line);color:var(--acc)}' +
      '.ey{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--acc);font-weight:700}' +
      'h1{margin:6px 0 6px;font-size:23px;font-weight:700;letter-spacing:-.01em;color:var(--ink)}' +
      '.sub{margin:0 0 18px;font-size:13.5px;line-height:1.55;color:var(--mut)}' +
      '.meta{text-align:start;background:var(--bg3);border:1px solid var(--line);border-radius:16px;padding:11px 14px;font-size:12.8px;line-height:1.55;margin-bottom:16px;color:var(--mut)}' +
      '.meta b{color:var(--ink);font-weight:600}' +
      'form{text-align:start}label{display:block;font-size:11.5px;font-weight:600;color:var(--mut);margin:0 0 6px 4px}' +
      'input{width:100%;padding:13px 16px;border-radius:16px;border:1px solid var(--line);background:var(--bg3);color:var(--ink);font:inherit;font-size:15px;outline:none;transition:border-color .15s}' +
      'input:focus{border-color:var(--acc)}' +
      'button{margin-top:14px;width:100%;padding:13px 20px;border-radius:999px;border:0;background:linear-gradient(180deg,var(--acc),var(--acc2));color:var(--btn-ink);font:inherit;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 8px 24px -10px rgba(197,150,65,.55)}' +
      'button:active{transform:scale(.99)}' +
      '.err{margin-top:10px;font-size:12.5px;color:#e67f7f;min-height:17px;text-align:center}' +
      '.note{margin:14px 0 0;font-size:11.5px;color:var(--faint);line-height:1.5}' +
      '.bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;justify-content:center;padding:11px 14px;background:var(--bg2);border-bottom:1px solid var(--line)}' +
      '.bar button{width:auto;margin:0;padding:9px 20px;font-size:13.5px;box-shadow:none}' +
      '.bar .sec{background:transparent;color:var(--ink);border:1px solid var(--line)}' +
      '#doc{padding:20px 12px;display:flex;flex-direction:column;align-items:center;gap:18px}' +
      '.pp-page{width:210mm;height:297mm;flex:none;padding:8mm 9.5mm;background:#fff;color:#1c1914;box-shadow:0 18px 50px rgba(0,0,0,.5);overflow:hidden}' +
      '.was-frame{height:100%;border:.65mm solid #b8873a;outline:.25mm solid #d8bf8a;outline-offset:-1.8mm;padding:5mm 6.5mm;display:flex;flex-direction:column;gap:3mm}' +
      '.was-head{border-bottom:.55mm double #b8873a;padding-bottom:2.2mm;text-align:center}' +
      '.was-head.sm{display:flex;justify-content:space-between;align-items:baseline;text-align:start}' +
      '.was-head small{font-size:8pt;letter-spacing:.1em;text-transform:uppercase;color:#8a6420;font-weight:700}' +
      '.was-head h2{margin:.6mm 0 0;font-size:18.5pt;color:#1d352e}' +
      '.was-ar-h{margin:.5mm 0 0;font-size:13pt;color:#6c5c42}' +
      '.was-p2-name{font-size:9.5pt;font-weight:700;color:#1d352e}' +
      '.was-notice{background:#faf5ea;border:.28mm solid #d9c59a;border-radius:1.6mm;padding:1.8mm 2.8mm;font-size:7.8pt;line-height:1.4;color:#4f4638}' +
      '.was-sec h3{margin:0 0 1.4mm;font-size:9.8pt;color:#1d352e;display:flex;align-items:center;gap:2mm}' +
      '.was-sec h3 span{display:inline-grid;place-items:center;width:4.6mm;height:4.6mm;border-radius:99px;background:#1d352e;color:#f4e6c4;font-size:7.5pt;font-weight:700}' +
      '.was-grid2{display:grid;grid-template-columns:1fr 1fr;gap:2mm 4.5mm}' +
      '.was-f label{display:block;font-size:7.4pt;color:#786d5c;margin-bottom:.4mm}' +
      '.was-in{min-height:5.2mm;border-bottom:.3mm solid #bfa980;font-size:9.4pt;padding:.4mm 0;color:#1c1914}' +
      '.was-line{height:5.4mm;border-bottom:.28mm solid #cbb996}' +
      '.was-val{white-space:pre-line;font-size:9pt;line-height:1.45;padding:1.4mm 2.2mm;background:#fcfaf5;border:.25mm solid #e5d8bd;border-radius:1.4mm}' +
      '.was-tbl{width:100%;border-collapse:collapse;font-size:8.2pt}' +
      '.was-tbl th{background:#f3ecdc;color:#5c4518;border:.25mm solid #cbb68a;padding:1.2mm 1.8mm;text-align:start;font-size:7.5pt}' +
      '.was-tbl td{border:.25mm solid #d8cbb0;height:6.2mm;padding:.8mm 1.8mm}' +
      '.was-sigs{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}' +
      '.was-sig{border:.28mm solid #d8cbb0;border-radius:1.6mm;padding:1.6mm 2mm;background:#fdfbf7}' +
      '.was-sig b{display:block;font-size:7.5pt;color:#5f5546;margin-bottom:6.5mm}' +
      '.was-sig i{display:block;border-bottom:.3mm solid #9c865b}' +
      '.was-handoff{margin-top:auto;border:.4mm dashed #a88642;border-radius:1.8mm;padding:2.2mm 3mm;background:#fbf7ee}' +
      '.was-ho-h{display:flex;justify-content:space-between;align-items:baseline;font-size:8.2pt;color:#5f4312;margin-bottom:1.4mm}' +
      '.was-ho-h span{font-size:7.2pt;color:#8a6420}' +
      '.was-ho-grid{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:2.5mm;font-size:8pt}' +
      '.was-ho-grid small{display:block;font-size:6.8pt;color:#7a6c54;margin-bottom:.4mm}' +
      '.was-foot{margin-top:auto;display:flex;justify-content:space-between;font-size:7.3pt;color:#7a6f5e;padding-top:1.2mm;border-top:.2mm solid #e5dac4}' +
      '@page{size:A4;margin:0}@media print{html,body{background:#fff !important}.bar,.gate{display:none !important}#doc{padding:0;gap:0}.pp-page{box-shadow:none;break-after:page}.pp-page:last-child{break-after:auto}}'
    );
  }

  async function buildSealedWasiyyahHtml(draft, passphrase) {
    var ar = A.ar(),
      sealed = await encryptWasiyyahPayload(draft, passphrase),
      custodian = (draft.custodian || '').trim(),
      hint = (draft.hint || '').trim(),
      title = ar ? 'وصية مشفّرة · أذكار' : 'Sealed Waṣiyyah · Adhkār',
      jsonBlob = JSON.stringify(sealed).replace(/</g, '\\u003c');

    var metaLines = [];
    if (custodian) {
      metaLines.push('<div><b>' + esc(ar ? 'مُعدّة لـ' : 'Prepared for') + ':</b> ' + esc(custodian) + '</div>');
    }
    if (hint) {
      metaLines.push('<div><b>' + esc(ar ? 'تلميح' : 'Hint') + ':</b> ' + esc(hint) + '</div>');
    }

    var emblem =
      '<div class="seal" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' +
      '</svg></div>';

    return (
      '<!doctype html><html lang="' +
      (ar ? 'ar' : 'en') +
      '" dir="' +
      (ar ? 'rtl' : 'ltr') +
      '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';\">" +
      '<title>' +
      esc(title) +
      '</title><style>' +
      sealedStyles() +
      '</style></head><body>' +
      '<main class="gate" id="gate"><div class="box">' +
      emblem +
      '<div class="ey">' +
      esc(ar ? 'أذكار · وثيقة خاصة دون إنترنت' : 'ADHKĀR · PRIVATE OFFLINE COPY') +
      '</div><h1>' +
      esc(ar ? 'الوصية الشرعية' : 'Sealed Waṣiyyah') +
      '</h1><p class="sub">' +
      esc(
        ar
          ? 'محمية بكلمة مرور وتُفتح بالكامل دون إنترنت. أدخل الكلمة التي سلّمها لك صاحب الوصية لعرضها وطباعتها.'
          : 'Protected with a passphrase and opens completely offline. Enter the passphrase shared with you to view and print.'
      ) +
      '</p>' +
      (metaLines.length ? '<div class="meta">' + metaLines.join('') + '</div>' : '') +
      '<form id="f"><label for="pw">' +
      esc(ar ? 'كلمة المرور' : 'Passphrase') +
      '</label><input id="pw" type="password" autocomplete="off" required placeholder="' +
      esc(ar ? 'أدخل كلمة المرور' : 'Enter passphrase') +
      '"><button type="submit" id="go">' +
      esc(ar ? 'فتح الوصية' : 'Unlock Waṣiyyah') +
      '</button><div class="err" id="err" role="alert"></div></form><p class="note">' +
      esc(
        ar
          ? 'فكّ التشفير محليّ داخل المتصفح ولا يُرسل شيء عبر الإنترنت.'
          : 'Unlocks locally in this browser. Nothing leaves your device.'
      ) +
      '</p></div></main>' +
      '<div id="view" hidden><div class="bar"><button type="button" id="pr">' +
      esc(ar ? 'طباعة أو حفظ PDF' : 'Print / Save as PDF') +
      '</button><button type="button" class="sec" id="lk">' +
      esc(ar ? 'إقفال مجددًا' : 'Lock again') +
      '</button></div><div id="doc"></div></div>' +
      '<script>(function(){var D=' +
      jsonBlob +
      ';var AAD="' +
      WAS_AAD +
      '";var ERR=' +
      JSON.stringify(
        ar ? 'كلمة المرور غير صحيحة أو الملف تالف.' : 'Incorrect passphrase, or the sealed file was altered.'
      ) +
      ';var WAIT=' +
      JSON.stringify(ar ? 'جارٍ فك التشفير…' : 'Unlocking…') +
      ';var OPEN=' +
      JSON.stringify(ar ? 'فتح الوصية' : 'Unlock Waṣiyyah') +
      ';function u(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}' +
      'var f=document.getElementById("f"),pw=document.getElementById("pw"),err=document.getElementById("err"),go=document.getElementById("go");' +
      'var gate=document.getElementById("gate"),view=document.getElementById("view"),doc=document.getElementById("doc");' +
      'f.addEventListener("submit",async function(e){e.preventDefault();err.textContent="";go.disabled=true;go.textContent=WAIT;try{' +
      'var enc=new TextEncoder(),km=await crypto.subtle.importKey("raw",enc.encode(pw.value),"PBKDF2",false,["deriveKey"]);' +
      'var k=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:u(D.salt),iterations:D.iter||600000},km,{name:"AES-GCM",length:256},false,["decrypt"]);' +
      'var pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:u(D.iv),additionalData:enc.encode(AAD)},k,u(D.ct));' +
      'var data=JSON.parse(new TextDecoder().decode(pt));pw.value="";doc.innerHTML=data.html||"";gate.hidden=true;view.hidden=false;' +
      '}catch(ex){err.textContent=ERR;}finally{go.disabled=false;go.textContent=OPEN;}});' +
      'document.getElementById("pr").onclick=function(){window.print();};' +
      'document.getElementById("lk").onclick=function(){doc.innerHTML="";view.hidden=true;gate.hidden=false;pw.focus();};' +
      '})();</script></body></html>'
    );
  }

  function downloadOrExport(name, html) {
    if (A.N && A.N.has && A.N.exportFile) {
      A.N.exportFile(name, html);
      return;
    }
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' }),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function sealAndSaveWasiyyah(draft, passphrase) {
    var html = await buildSealedWasiyyahHtml(draft, passphrase);
    downloadOrExport('Adhkar-Wasiyyah-Sealed.html', html);
    return html;
  }

  /* ---------- File Names & Print Dispatch ---------- */
  function fileName(what, month, opt) {
    opt = opt || {};
    var parts = A.parts(Date.now()),
      base = new Date(Date.UTC(parts.y, parts.m - 1 + (month || 0), 15));
    if (what === 'year') return 'One-year wall planner ' + (parts.y + (opt.yearOff || 0));
    if (what === 'salah') return 'Masjid adhkar after salah';
    if (what === 'wasiyyah') return 'Wasiyyah Islamic will';
    if (what === 'sunnah') return 'Weekly Sunnah prayer chart';
    if (what === 'times') {
      return (
        'Prayer timetable ' +
        base.toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC'
        })
      );
    }
    return what === 'family'
      ? 'Weekly prayer and adhkar chart'
      : what === 'both'
        ? 'Morning and evening adhkar'
        : what === 'morning'
          ? 'Morning adhkar'
          : 'Evening adhkar';
  }

  /* Put the paper in place, then hand it to the device's own print dialog (a PDF is one of its printers) */
  function go(what, month, pdf, opt) {
    var paper = document.getElementById('paper');
    if (!paper) {
      paper = document.createElement('div');
      paper.id = 'paper';
      paper.setAttribute('aria-hidden', 'true');
      document.body.appendChild(paper);
    }
    paper.innerHTML = sheetsFor(what, month, opt);
    if (A.localize) A.localize(paper);
    var name = fileName(what, month, opt),
      t = document.title;
    A.print._origTitle = t;
    document.title = name;
    document.documentElement.classList.add('printing');
    setTimeout(function () {
      if (pdf && window.DeskBridge) {
        window.DeskBridge.savePdf(name);
        return;
      }
      if (A.N.has) A.N.call('printPage', name);
      else window.print();
      setTimeout(function () {
        document.title = t;
        document.documentElement.classList.remove('printing');
      }, 400);
    }, 80);
  }

  A.print = {
    sheets: sheetsFor,
    name: fileName,
    go: go,
    sealWasiyyah: sealAndSaveWasiyyah,
    buildSealedWasiyyah: buildSealedWasiyyahHtml,
    emptyWasiyyah: emptyWasiyyah
  };

  /* ---------- Phone view: choose, see the real A4 paper, print, or seal a Waṣiyyah ---------- */
  var P = { what: 'morning', month: 0, yearOff: 0, was: emptyWasiyyah(), sealOpen: false };
  var VALID_WHAT = {
    morning: 1,
    evening: 1,
    both: 1,
    salah: 1,
    times: 1,
    year: 1,
    family: 1,
    sunnah: 1,
    wasiyyah: 1
  };

  function wasiyyahEditorHtml() {
    var w = P.was;
    return (
      '<details class="card pr-was-box"' +
      (P.sealOpen ? ' open' : '') +
      '><summary class="row">' +
      ic('lock', 's') +
      '<span class="grow"><b>' +
      esc(L('Fill & encrypt for family', 'تعبئة وتشفير للأهل')) +
      '</b></span><span class="pr-was-tag">' +
      esc(L('Optional', 'اختياري')) +
      '</span>' +
      ic('down', 's') +
      '</summary><div class="pr-was-form">' +
      '<p class="faint small pr-was-mem">' +
      esc(
        L('Stays in memory only and is never saved to backups.', 'يبقى في الذاكرة فقط ولا يُحفظ في النسخ الاحتياطية.')
      ) +
      '</p>' +
      '<div class="pr-was-grid">' +
      '<label><span>' +
      esc(L('Full name', 'الاسم الكامل')) +
      '</span><input type="text" data-wf="name" value="' +
      esc(w.name) +
      '" autocomplete="off"></label>' +
      '<label><span>' +
      esc(L('Date', 'التاريخ')) +
      '</span><input type="text" data-wf="date" value="' +
      esc(w.date || A.today()) +
      '" autocomplete="off"></label>' +
      '<label><span>' +
      esc(L('Trusted family member', 'فرد العائلة المؤتمن')) +
      '</span><input type="text" data-wf="custodian" value="' +
      esc(w.custodian) +
      '" placeholder="' +
      esc(L('Name of custodian / executor', 'اسم الوصي أو المؤتمن')) +
      '" autocomplete="off"></label>' +
      '<label><span>' +
      esc(L('Relationship', 'صلة القرابة')) +
      '</span><input type="text" data-wf="relation" value="' +
      esc(w.relation) +
      '" autocomplete="off"></label>' +
      '<label><span>' +
      esc(L('Phone / contact', 'الهاتف / التواصل')) +
      '</span><input type="text" data-wf="phone" value="' +
      esc(w.phone) +
      '" autocomplete="off"></label>' +
      '<label><span>' +
      esc(L('Secondary contact', 'جهة اتصال احتياطية')) +
      '</span><input type="text" data-wf="backupContact" value="' +
      esc(w.backupContact) +
      '" autocomplete="off"></label>' +
      '</div>' +
      '<label><span>' +
      esc(L('Funeral & burial wishes (Janāzah)', 'وصايا الجنازة والدفن')) +
      '</span><textarea rows="2" data-wf="janazah">' +
      esc(w.janazah) +
      '</textarea></label>' +
      '<label><span>' +
      esc(L('Debts owed & debts due', 'الديون والحقوق')) +
      '</span><textarea rows="2" data-wf="debts">' +
      esc(w.debts) +
      '</textarea></label>' +
      '<label><span>' +
      esc(L('Trusts & belongings to return (Amānāt)', 'الأمانات والودائع')) +
      '</span><textarea rows="2" data-wf="trusts">' +
      esc(w.trusts) +
      '</textarea></label>' +
      '<label><span>' +
      esc(L('Charitable bequest (up to 1/3, non-heirs)', 'الوصية الخيرية (حتى الثلث لغير الوارث)')) +
      '</span><textarea rows="2" data-wf="bequest">' +
      esc(w.bequest) +
      '</textarea></label>' +
      '<label><span>' +
      esc(L('Important documents & accounts', 'الوثائق المهمة والحسابات')) +
      '</span><textarea rows="2" data-wf="docs">' +
      esc(w.docs) +
      '</textarea></label>' +
      '<label><span>' +
      esc(L('Personal message to family', 'رسالة خاصة للأهل')) +
      '</span><textarea rows="2" data-wf="message">' +
      esc(w.message) +
      '</textarea></label>' +
      '<div class="pr-seal-box"><h4>' +
      ic('lock', 's') +
      '<span>' +
      esc(L('Password-encrypted copy for your family member', 'نسخة مشفّرة بكلمة مرور لفرد العائلة')) +
      '</span></h4><p class="faint small">' +
      esc(
        L(
          'Creates a single offline AES-256-GCM file (Adhkar-Wasiyyah-Sealed.html) that opens in any browser with the passphrase you share privately.',
          'يُنشئ ملفًا مشفّرًا واحدًا بتقنية AES-256-GCM يعمل دون إنترنت في أي متصفح بكلمة المرور التي تسلّمها سرًّا.'
        )
      ) +
      '</p><div class="pr-was-grid">' +
      '<label><span>' +
      esc(L('Passphrase (min. 8 characters)', 'كلمة المرور (٨ أحرف فأكثر)')) +
      '</span><input type="password" id="prWasPw" autocomplete="new-password"></label>' +
      '<label><span>' +
      esc(L('Confirm passphrase', 'تأكيد كلمة المرور')) +
      '</span><input type="password" id="prWasPw2" autocomplete="new-password"></label>' +
      '</div><label><span>' +
      esc(
        L(
          'Optional hint shown on sealed envelope (never the password)',
          'تلميح اختياري يظهر على الغلاف (وليس كلمة المرور)'
        )
      ) +
      '</span><input type="text" data-wf="hint" value="' +
      esc(w.hint) +
      '" autocomplete="off"></label>' +
      '<div class="pr-was-acts"><button type="button" class="btn pri sm" data-a="pr-was-seal">' +
      ic('lock', 's') +
      '<span>' +
      esc(L('Save encrypted file', 'حفظ الملف المشفّر')) +
      '</span></button><button type="button" class="btn ghost sm" data-a="pr-was-clear">' +
      esc(L('Clear fields', 'مسح الحقول')) +
      '</button></div><a class="pr-nb-link" href="#/notebook">' +
      ic('notebook', 's') +
      '<span>' +
      esc(
        L('Or keep ongoing notes in your encrypted Private notebook', 'أو احتفظ بملاحظات دائمة في دفترك الخاص المشفّر')
      ) +
      '</span></a></div></div></details>'
    );
  }

  A.V.print = function (a) {
    if (a && a[0] && VALID_WHAT[a[0]]) P.what = a[0];
    var opts = [
      ['morning', L('Morning', 'الصباح'), 'sunrise'],
      ['evening', L('Evening', 'المساء'), 'moon'],
      ['both', L('Both', 'كلاهما'), 'book'],
      ['salah', L('After Ṣalāh', 'بعد الصلاة'), 'mosque'],
      ['times', L('Timetable', 'المواقيت'), 'clock'],
      ['year', L('Year', 'العام'), 'table'],
      ['family', L('Family', 'الأسرة'), 'star'],
      ['sunnah', L('Sunnah', 'السنن'), 'sun'],
      ['wasiyyah', L('Waṣiyyah', 'الوصية'), 'notebook']
    ];
    var eyebrow =
      P.what === 'family' || P.what === 'sunnah'
        ? L('Blank weekly chart · A4', 'جدول أسبوعي فارغ · A4')
        : P.what === 'year'
          ? L('One-page annual wall planner · A4', 'مخطط سنوي في صفحة واحدة · A4')
          : P.what === 'salah'
            ? L('Masjid & home display · authentic Sunnah', 'للمسجد والبيت · من السنة الصحيحة')
            : P.what === 'times'
              ? L('Masjid-ready prayer timetable · A4', 'جدول مواقيت الصلاة للمسجد · A4')
              : P.what === 'wasiyyah'
                ? L('Printable Islamic will & encrypted family copy', 'وصية قابلة للطباعة ونسخة مشفّرة للأهل')
                : T('On A4, with every source');

    var nowY = A.parts(Date.now()).y;
    var h =
      A.back(T('Settings'), '#/settings') +
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      esc(eyebrow) +
      '</div><h1>' +
      esc(T('Print and PDF')) +
      '</h1></div></header>' +
      '<div class="pr-seg pr-rail" role="group" aria-label="' +
      esc(T('What to print')) +
      '">' +
      opts
        .map(function (o) {
          return (
            '<button type="button" data-a="pr-what" data-w="' +
            o[0] +
            '" aria-pressed="' +
            (P.what === o[0]) +
            '">' +
            ic(o[2], 's') +
            '<span>' +
            esc(T(o[1])) +
            '</span></button>'
          );
        })
        .join('') +
      '</div>';

    if (P.what === 'times') {
      h +=
        '<div class="seg pr-seg sm" role="group" aria-label="' +
        esc(L('Month', 'الشهر')) +
        '">' +
        [0, 1, 2]
          .map(function (m) {
            var d = new Date();
            d.setMonth(d.getMonth() + m, 1);
            return (
              '<button type="button" data-a="pr-month" data-m="' +
              m +
              '" aria-pressed="' +
              (P.month === m) +
              '">' +
              esc(d.toLocaleDateString(A.ar() ? 'ar' : 'en-GB', { month: 'long' })) +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    } else if (P.what === 'year') {
      h +=
        '<div class="seg pr-seg sm pr-seg-2" role="group" aria-label="' +
        esc(L('Year', 'السنة')) +
        '">' +
        [0, 1]
          .map(function (yo) {
            return (
              '<button type="button" data-a="pr-year" data-yo="' +
              yo +
              '" aria-pressed="' +
              (P.yearOff === yo) +
              '">' +
              fmtYear(nowY + yo) +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    } else if (P.what === 'wasiyyah') {
      h += wasiyyahEditorHtml();
    }

    h +=
      '<div class="pr-prev" aria-hidden="true" style="height:' +
      (P.high || 480) +
      'px"><div class="pr-wrap"></div></div>' +
      '<div class="pr-go"><button type="button" class="btn pri" data-a="pr-go">' +
      ic('download', 's') +
      '<span>' +
      esc(T('Print or save as PDF')) +
      '</span></button><p class="muted small">' +
      esc(T('Choose “Save as PDF” as the printer to keep a copy.')) +
      '</p></div>';

    var observer;
    return {
      html: h,
      title: T('Print and PDF'),
      tab: 0,
      mount: function (el) {
        var box = $('.pr-prev', el),
          w = box && $('.pr-wrap', box);
        var currentOpt = function () {
          return { yearOff: P.yearOff, wasiyyah: P.was };
        };
        var fit = function () {
          if (!w || !box.isConnected || !box.clientWidth) return;
          var z = (box.clientWidth - 24) / 794;
          w.style.transform = 'scale(' + z.toFixed(4) + ')';
          w.style.height = '';
          box.style.height = (P.high = Math.ceil(w.scrollHeight * z + 24)) + 'px';
        };
        var redraw = function () {
          if (w && box.isConnected) {
            w.innerHTML = sheetsFor(P.what, P.month, currentOpt());
            fit();
          }
        };
        /* the page opens first; the sheets, long to lay out, are set into it straight after */
        var inked = new Promise(function (done) {
          requestAnimationFrame(function () {
            setTimeout(function () {
              redraw();
              done();
            }, 0);
          });
        });

        var wasBox = $('.pr-was-box', el);
        if (wasBox) {
          wasBox.addEventListener('toggle', function () {
            P.sealOpen = wasBox.open;
          });
          var timer = 0;
          wasBox.addEventListener('input', function (e) {
            var f = e.target && e.target.dataset && e.target.dataset.wf;
            if (!f) return;
            P.was[f] = e.target.value;
            clearTimeout(timer);
            timer = setTimeout(redraw, 140);
          });
        }

        if (window.ResizeObserver && box) {
          var width = box.clientWidth;
          observer = new ResizeObserver(function () {
            if (width === box.clientWidth) return;
            width = box.clientWidth;
            fit();
          });
          observer.observe(box);
        } else window.addEventListener('resize', fit);
        this.stopFit = function () {
          if (observer) observer.disconnect();
          else window.removeEventListener('resize', fit);
        };
        if (document.fonts && document.fonts.ready)
          inked
            .then(function () {
              return document.fonts.ready;
            })
            .then(fit);
      },
      unmount: function () {
        if (this.stopFit) this.stopFit();
        /* Wipe in-memory waṣiyyah fields when leaving Print & PDF */
        if (A.route().name !== 'print') {
          P.was = emptyWasiyyah();
          P.sealOpen = false;
        }
      }
    };
  };

  A.acts['pr-what'] = function (el) {
    P.what = el.dataset.w;
    A.rerender();
  };
  A.acts['pr-month'] = function (el) {
    P.month = +el.dataset.m;
    A.rerender();
  };
  A.acts['pr-year'] = function (el) {
    P.yearOff = +el.dataset.yo || 0;
    A.rerender();
  };
  A.acts['pr-was-clear'] = function () {
    P.was = emptyWasiyyah();
    A.rerender();
    A.toast(L('Waṣiyyah fields cleared.', 'مُسحت حقول الوصية.'), 'notebook');
  };
  A.acts['pr-was-seal'] = async function (el) {
    var pw1 = $('#prWasPw'),
      pw2 = $('#prWasPw2'),
      pass = pw1 ? pw1.value : '',
      conf = pw2 ? pw2.value : '';
    if (!pass || pass.length < 8) {
      A.toast(L('Use a passphrase of at least 8 characters.', 'اختر كلمة مرور من ٨ أحرف على الأقل.'), 'lock');
      if (pw1) pw1.focus();
      return;
    }
    if (pass !== conf) {
      A.toast(L('Passphrases do not match.', 'كلمتا المرور غير متطابقتين.'), 'lock');
      if (pw2) pw2.focus();
      return;
    }
    if (el) el.disabled = true;
    try {
      await sealAndSaveWasiyyah(P.was, pass);
      if (pw1) pw1.value = '';
      if (pw2) pw2.value = '';
      A.toast(
        L('Sealed Waṣiyyah saved. Share the passphrase privately.', 'حُفظت الوصية المشفّرة. سلّم كلمة المرور سرًّا.'),
        'lock'
      );
    } catch (e) {
      A.toast(L('Could not encrypt the file on this device.', 'تعذّر تشفير الملف على هذا الجهاز.'), 'info');
    } finally {
      if (el) el.disabled = false;
    }
  };
  A.acts['pr-go'] = function () {
    if (P.what === 'times' && !S.loc) {
      A.toast(T('Choose your place first, under Ṣalāh.'), 'pin');
      return;
    }
    go(P.what, P.month, false, { yearOff: P.yearOff, wasiyyah: P.was });
  };

  if (A.addAr)
    A.addAr({
      'On A4, with every source': 'على ورق A4، مع كل المصادر',
      'Print and PDF': 'الطباعة وPDF',
      'What to print': 'ماذا تطبع',
      Morning: 'الصباح',
      Evening: 'المساء',
      Both: 'كلاهما',
      'After Ṣalāh': 'بعد الصلاة',
      Timetable: 'المواقيت',
      Year: 'السنة',
      Family: 'الأسرة',
      Sunnah: 'السنن',
      Waṣiyyah: 'الوصية',
      'Print or save as PDF': 'اطبع أو احفظ PDF',
      'Choose “Save as PDF” as the printer to keep a copy.': 'اختر «حفظ بتنسيق PDF» طابعةً لتحتفظ بنسخة.',
      'Choose your place first, under Ṣalāh.': 'اختر مكانك أولًا من الصلاة.'
    });
})();
