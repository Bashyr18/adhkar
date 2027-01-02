/* Ṣalāh — times, tracking, qibla, month table, night (qiyām), Ḍuḥā, location. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    esc = A.esc,
    ic = A.icon;
  if (A.addAr)
    A.addAr({
      'Fajr Sunnah': 'سُنّة الفجر',
      'Two short rakʿahs after dawn, before the obligatory Fajr prayer.':
        'ركعتان خفيفتان بعد طلوع الفجر وقبل فريضة الفجر.',
      'After praying ʿIshāʾ and before dawn. If you may sleep through the night, pray Witr before bed.':
        'بعد صلاة العشاء وقبل طلوع الفجر. إن خشيت ألّا تستيقظ آخر الليل فأوتر قبل النوم.',
      'I prayed the two Sunnah rakʿahs': 'صلّيت ركعتي سُنّة الفجر',
      'I prayed Witr': 'صلّيت الوتر',
      'Tap to undo': 'اضغط للتراجع',
      'Prayer recorded': 'سُجّلت الصلاة',
      'Witr timing and virtue': 'وقت الوتر وفضله',
      'Prayed in sets of two. Two suffice; the Prophet ﷺ is reported to have prayed four, and eight on the day of the Conquest.':
        'تُصلّى ركعتين ركعتين. وأقلها ركعتان، وقد ورد عن النبي ﷺ أنه صلاها أربعًا، وثمانيًا يوم الفتح.',
      'The waking dhikr of Bukhārī 1154': 'ذكر الاستيقاظ · البخاري ١١٥٤',
      Ṣaḥīḥ: 'صحيح',
      Nearby: 'بالقرب منك',
      'Enter coordinates manually': 'أدخل الإحداثيات يدويًا',
      'Near the end of ṣalāh': 'دبر الصلوات المكتوبة',
      'Ṣaḥīḥ (al-Albānī)': 'صحيح (الألباني)',
      'Ḥasan (al-Albānī)': 'حسن (الألباني)',
      'Ḥasan Ṣaḥīḥ (al-Albānī)': 'حسن صحيح (الألباني)',
      'al-Bayhaqī, graded ṣaḥīḥ by al-Albānī': 'البيهقي، صحّحه الألباني',
      'Three supplications are answered: of the fasting person, the oppressed and the traveller.':
        'ثلاث دعوات مستجابات: دعوة الصائم، ودعوة المظلوم، ودعوة المسافر.',
      'Better than a thousand months. Seek it in the odd nights of the last ten of Ramaḍān and ask: Allāhumma innaka ʿafuwwun tuḥibbul-ʿafwa faʿfu ʿannī.':
        'خير من ألف شهر. تحرَّها في الوتر من العشر الأواخر من رمضان، واسأل: اللهم إنك عفو تحب العفو فاعفُ عني.',
      'Dhuhr, ʿAṣr, ʿIshāʾ: 2 rakʿahs': 'الظهر والعصر والعشاء: ركعتان',
      'On Friday at Dhuhr': 'يوم الجمعة عند الظهر',
      'When duʿāʾ is answered': 'أوقات إجابة الدعاء',
      'The dial · times of duʿāʾ': 'المؤشر · أوقات الدعاء',
      timing: 'التوقيت',
      'All prayer times': 'جميع مواقيت الصلاة'
    });
  var MIN = 60000;

  /* each prayer, in the order it is lived: purify, face the qibla, pray, then remember (also shown before a location is
     set: the lessons need no place) */
  function prayerFlow() {
    var qb = S.loc ? Math.round(P.qibla(S.loc.lat, S.loc.lng)) : null;
    var step = function (n, href, art, t, s, extra) {
      return (
        '<div class="pf-row"><span class="pf-n" aria-hidden="true">' +
        n +
        '</span><a class="pf-main press" href="' +
        href +
        '">' +
        art +
        '<span class="grow"><span class="t">' +
        t +
        '</span><span class="s">' +
        s +
        '</span></span>' +
        (extra ? '' : ic('right', 's')) +
        '</a>' +
        (extra || '') +
        '</div>'
      );
    };
    return (
      '<div class="sec"><h2>Each prayer, in order</h2></div><div class="card pad0 pr-flow">' +
      step(
        1,
        '#/purity/wudu',
        '<img class="pf-art" src="' + A.asset('img/purity/hands.webp') + '" alt="" aria-hidden="true">',
        'Purify',
        'Wuḍūʾ, step by step',
        '<a class="pf-chip press" href="#/purity/ghusl">Ghusl</a>'
      ) +
      step(
        2,
        '#/qibla',
        '<span class="badge b-s pf-ic">' + ic('qibla', 's') + '</span>',
        'Face the qibla',
        qb == null
          ? 'Set your location'
          : '<span dir="ltr">' + (A.ar() ? A.arDigits(String(qb)) : qb) + '°</span> from north'
      ) +
      step(
        3,
        '#/learn',
        '<img class="pf-art" src="' +
          A.asset('img/pose/' + (S.profile.gender === 'f' ? 'f' : 'm') + '/ruku.webp') +
          '" alt="" aria-hidden="true">',
        'Pray',
        'As the Prophet ﷺ prayed'
      ) +
      step(
        4,
        '#/c/salah',
        '<span class="badge b-s pf-ic">' + ic('book', 's') + '</span>',
        'Remember',
        'The adhkār after the prayer'
      ) +
      '</div>' +
      (A.answersLink ? A.answersLink('prayer', 'Questions in prayer', 'أسئلة في الصلاة') : '')
    );
  }
  function needLoc(title) {
    return {
      html:
        '<header class="top"><div class="tt"><h1>' +
        title +
        '</h1></div>' +
        (title === 'Ṣalāh' ? '<div class="acts">' + A.meButton() + '</div>' : '') +
        '</header><div class="empty card"><div class="badge h-gold">' +
        ic('pin') +
        '</div><h3>Where are you?</h3><p>Prayer times and qibla need your location.</p><a class="btn pri" href="#/location">' +
        ic('locate', 's') +
        'Set location</a></div>' +
        (title === 'Ṣalāh' ? prayerFlow() : ''),
      title: title,
      tab: 4
    };
  }

  /* ================= ṣalāh ================= */
  A.V.salah = function (a) {
    if (!S.loc) return needLoc('Ṣalāh');
    var today = A.today(),
      key = a[0] && /^\d{4}-\d{2}-\d{2}$/.test(a[0]) ? a[0] : today,
      t = A.pday(key),
      n = A.now(),
      isToday = key === today;
    /* "current" only when the running prayer belongs to this civil day (after midnight it is still last night's ʿishāʾ) */
    var curK = isToday && n.prev.key === key ? n.cur : null;
    var h =
      '<header class="top"><div class="tt"><div class="eyebrow clamp1">' +
      esc(P.METHODS[S.calc.method].name) +
      (S.calc.asr === 'hanafi' ? ' · Ḥanafī ʿaṣr' : '') +
      '</div><h1>Ṣalāh</h1></div><div class="acts"><a class="ib" href="#/settings/prayer" aria-label="Calculation settings">' +
      ic('gear', 's') +
      '</a>' +
      A.meButton() +
      '</div></header>';
    var pr = S.prayed[key] || {},
      exc = A.isExcused(key) && !A.breakEndedOn(key),
      trv = isToday && A.travelToday(),
      quietAway = S.loc && S.travel.dismissPlace === A.town(S.loc) && (S.travel.dismissCount || 0) >= 3,
      away = isToday && S.travel.dismissed !== key && !quietAway && A.travelling();
    if (trv || away) h += journeyLink(trv, away);
    if (exc)
      h +=
        '<div class="occ h-rose"><div class="badge b-s" style="--h:var(--rose)">' +
        ic('moonstar', 's') +
        '</div><div class="grow"><div class="t">Excused from ṣalāh</div><div class="d">Tracking and reminders paused.</div></div></div>';
    /* the phone itself blocks notifications: the bells say so, and keep the choices for when it allows them again */
    var ns = A.N.has && A.N.notifState ? A.N.notifState() : null,
      osBlocked = !!S.notif.enabled && ns && ns.granted === false;
    if (osBlocked)
      h +=
        '<div class="rd-note" data-phone>' +
        ic('info', 's') +
        '<div>' +
        A.T('System notifications are blocked.') +
        ' <button type="button" class="gold" data-a="os-settings" data-w="notifications">' +
        A.T('Open settings') +
        '</button></div></div>';
    else if (S.notif.enabled && ns && ns.exact === false)
      h +=
        '<div class="rd-note" data-phone>' +
        ic('clock', 's') +
        '<div>' +
        A.T('Reminders may arrive a few minutes late.') +
        ' <button type="button" class="gold" data-a="os-settings" data-w="exact">' +
        A.T('Allow exact timing') +
        '</button></div></div>';
    /* the masjid whose iqāmah the times follow, named above them; a tap opens its settings */
    if (S.iqama && S.iqama.on && S.iqama.masjid)
      h +=
        '<div class="masjid-row"><a class="chip on masjid-pill" href="#/settings/prayer">' +
        ic('mosque', 'xs') +
        '<span class="mp-n no-tr" dir="auto">' +
        esc(S.iqama.masjid) +
        '</span><span class="mp-s">· ' +
        A.T('Iqāmah') +
        '</span></a></div>';
    /* The whole of the day in one card: the prayer coming next, the one we are in to be marked, the way to face, and the
       six times folded away under a line that shows how far the day has gone. */
    var open = !isToday || !A.phoneLayout() || !!S.prefs.ptOpen,
      nx = n.next,
      cur0 = isToday ? n.prev.k : null,
      curDay = isToday ? n.prev.key || key : key,
      markable =
        cur0 && cur0 !== 'sunrise' && S.prefs.trackPrayers && !A.prayerExcused(curDay, cur0) && A.canLog(curDay, cur0);
    h +=
      '<section class="card pad0 ptc' +
      (open ? ' open' : '') +
      '"><div class="ptc-day"><button type="button" class="ib ghost" data-a="nav" data-href="#/salah/' +
      A.shift(key, -1) +
      '" aria-label="Previous day">' +
      ic('left', 's') +
      '</button><div class="grow"><b>' +
      (isToday ? 'Today' : esc(A.fmtDate(key, 'short'))) +
      '</b>' +
      (isToday ? '<span>' + esc(A.fmtDate(key, 'short')) + '</span>' : '') +
      '<small>' +
      esc(A.hijriText(key)) +
      '</small></div><button type="button" class="ib ghost" data-a="nav" data-href="#/salah/' +
      A.shift(key, 1) +
      '" aria-label="Next day">' +
      ic('right', 's') +
      '</button></div>';
    if (isToday)
      h +=
        '<div class="ptc-next"><div class="grow"><div class="eyebrow">' +
        (nx.k === 'sunrise' ? 'Fajr ends at sunrise' : 'Next') +
        '</div><div class="ptc-nm"><b>' +
        (nx.k === 'sunrise' ? 'Sunrise' : A.pName(nx.k, A.keyAt(nx.at))) +
        '</b>' +
        (A.ar() ? '' : '<span class="ar">' + A.pAr(nx.k, A.keyAt(nx.at)) + '</span>') +
        '</div></div><div class="ptc-in"><b class="num" data-cd>' +
        A.fmtCountdown(nx.at - n.now) +
        '</b><span>' +
        A.fmtTxt(nx.at) +
        '</span></div></div><div class="bar ptc-bar"><i data-bar style="width:' +
        (nx.at > n.prev.at ? ((n.now - n.prev.at) / (nx.at - n.prev.at)) * 100 : 0).toFixed(1) +
        '%"></i></div><div class="ptc-row">' +
        (markable
          ? '<button type="button" class="ptc-pill ptc-mark' +
            ((S.prayed[curDay] || {})[cur0] ? ' on' : '') +
            '" data-a="prayed" data-k="' +
            cur0 +
            '" data-d="' +
            curDay +
            '" aria-pressed="' +
            !!(S.prayed[curDay] || {})[cur0] +
            '" aria-label="Mark ' +
            A.pName(cur0, curDay) +
            ' prayed"><i>' +
            ic('check', 'xs') +
            '</i><b>' +
            A.pName(cur0, curDay) +
            '</b><span>' +
            A.fmtTxt(n.prev.at) +
            '</span></button>'
          : '<span class="ptc-pill still"><b>' +
            (cur0 === 'sunrise' ? 'Sunrise' : A.pName(cur0, curDay)) +
            '</b><span>' +
            A.fmtTxt(n.prev.at) +
            '</span></span>') +
        '<a class="ptc-pill" href="#/qibla" aria-label="Find the qibla">' +
        ic('qibla', 'xs') +
        '<b>Qibla</b><span class="num no-tr" dir="ltr">' +
        A.fmtN(Math.round(P.qibla(S.loc.lat, S.loc.lng))) +
        '°</span></a></div><button type="button" class="ptc-more" data-a="pt-open" aria-expanded="' +
        open +
        '" aria-controls="ptc-all" aria-label="All prayer times"><span class="ptc-beads" aria-hidden="true">' +
        P.ORDER.map(function (k) {
          return (
            '<i class="' +
            (pr[k] ? 'ok' : '') +
            (nx.k === k && A.keyAt(nx.at) === key ? ' next' : t[k] <= n.now ? ' past' : '') +
            (k === 'sunrise' ? ' sun' : '') +
            '"></i>'
          );
        }).join('') +
        '</span>' +
        ic('down', 's') +
        '</button>';
    h +=
      '<div class="ptc-all" id="ptc-all"' +
      (open ? '' : ' inert') +
      '><div>' +
      P.ORDER.map(function (k) {
        var isP = k !== 'sunrise',
          past = isToday ? t[k] <= n.now : key < today,
          cur = curK === k,
          notif = isP && A.N.has && S.notif.enabled && !exc && !osBlocked && S.notif.prayers[k];
        var chk =
          isP && S.prefs.trackPrayers && !A.prayerExcused(key, k) && (past || cur || pr[k])
            ? '<button type="button" class="chk' +
              (pr[k] ? ' on' : '') +
              '" data-a="prayed" data-k="' +
              k +
              '" data-d="' +
              key +
              '" aria-label="Mark ' +
              A.pName(k, key) +
              ' prayed" aria-pressed="' +
              !!pr[k] +
              '">' +
              ic('check', 'xs') +
              '</button>'
            : '<span style="width:30px;flex:none;display:grid;place-items:center" class="faint">' +
              (k === 'sunrise' ? ic('sunrise', 's') : '') +
              '</span>';
        return (
          '<div class="pt' +
          (cur ? ' cur' : past ? ' past' : '') +
          '">' +
          chk +
          '<div class="grow"><div class="nm">' +
          (k === 'sunrise' ? 'Sunrise' : A.pName(k, key)) +
          '</div>' +
          (A.ar() ? '' : '<div class="arn ar">' + A.pAr(k, key) + '</div>') +
          (isP && S.iqama.on
            ? '<div class="iqm">' + A.T('Iqāmah') + ' ' + A.fmtT(A.iqamaTime(key, k, t)) + '</div>'
            : '') +
          (trv && A.SHORT[k] && !(k === 'dhuhr' && A.dow(key) === 5) ? '<div class="iqm trv">2 rakʿahs</div>' : '') +
          '</div><div class="tm">' +
          A.fmtT(t[k]) +
          '</div>' +
          (isP
            ? '<button type="button" class="bell' +
              (notif ? ' on' : '') +
              '" data-a="bell" data-k="' +
              k +
              '" aria-label="' +
              P.NAMES[k] +
              ' notification" aria-pressed="' +
              !!notif +
              '">' +
              ic(notif ? 'bell' : 'belloff', 's') +
              '</button>'
            : '<span style="width:44px;flex:none"></span>') +
          '</div>'
        );
      }).join('') +
      '</div></div></section>';
    if (isToday && !trv && !away) h += journeyLink(false, false);
    h += prayerFlow();
    h += '<div class="sec"><h2>Sunnah times</h2></div><div class="grid2 suns">';
    var wk = isToday ? n.nightKey : key,
      wt = isToday ? n.night : t,
      suffix = isToday ? '' : '/' + key;
    h += prayerTile('fajr-sunnah' + suffix, 'sunrise', 'gold', 'Fajr Sunnah', A.fmtTxt(t.fajr), !!S.fajrSunnah[key]);
    h += prayerTile('duha' + suffix, 'sun', 'gold', 'Ḍuḥā window', A.span(t.duhaStart, t.duhaEnd), !!S.duha[key]);
    h += prayerTile(
      'witr' + suffix,
      'moonstar',
      'night',
      'Witr',
      A.span(wt.isha, wt.nextFajr),
      !!(S.nights[wk] && S.nights[wk].witr)
    );
    h +=
      '<a class="card tile press h-night" href="#/night"><div class="badge b-s">' +
      ic('moon', 's') +
      '</div><div><div class="k">The last third</div><div style="font-weight:800;margin-top:3px;font-size:14px">' +
      A.span(wt.lastThird, wt.nextFajr) +
      '</div></div></a>';
    h += '</div><div class="sec"><h2>Tools</h2></div><div class="xp-g">';
    var qo = A.qadaTotal(),
      jo = S.journal.items.filter(function (d) {
        return !d.done;
      }).length;
    h +=
      tool('answered', 'night', 'hands', 'Duʿāʾ times') +
      tool('month', 'teal', 'table', 'Timetable') +
      tool('calendar', 'sand', 'moonstar', 'Hijri calendar') +
      tool('journal', 'gold', 'edit', 'My duʿāʾs', jo) +
      tool('qada', 'indigo', 'mat', 'Make-up prayers', qo) +
      tool('cities', 'indigo', 'globe', 'Compare cities') +
      '</div>';
    if (S.profile.gender === 'f' && isToday)
      h += S.excused.on
        ? '<button type="button" class="card coll press h-rose" data-a="break-off"><div class="badge">' +
          ic('moonstar') +
          '</div><div class="grow"><div class="t">' +
          A.T('Praying again?') +
          '</div><div class="s">' +
          (A.ar()
            ? 'اليوم ' + A.fmtN(A.excusedDay()) + ' · استئناف متابعة الصلاة'
            : 'Day ' + A.excusedDay() + ' · resume prayer tracking') +
          '</div></div>' +
          ic('right', 's') +
          '</button>'
        : '<button type="button" class="card coll press h-rose" data-a="break-on"><div class="badge">' +
          ic('moonstar') +
          '</div><div class="grow"><div class="t">Not praying today?</div><div class="s">Log your period. Your streak stays safe.</div></div>' +
          ic('right', 's') +
          '</button>';
    var ask = isToday && A.sisterAsks()[0];
    if (ask) h += A.answersLink('sisters/' + ask.id, 'Asked in these days', 'مما يُسأل عنه في هذه الأيام', ask.q, ask.q);
    h += A.answersLink(
      'wudu',
      'Fiqh answers',
      'أجوبة فقهية',
      'What breaks wuḍūʾ, ghusl, the fast and the prayer',
      'نواقض الوضوء والغسل ومفطرات الصيام وأحكام الصلاة'
    );
    if (S.profile.gender === 'f')
      h +=
        '<a class="card coll press h-rose" href="#/women/salah"><div class="badge">' +
        ic('book') +
        '</div><div class="grow no-tr"><div class="t">' +
        (A.ar() ? 'فقه المرأة' : 'Sisters’ fiqh') +
        '</div><div class="s">' +
        (A.ar()
          ? 'أحكام الصلاة والصيام والطهارة وعبادة رمضان'
          : 'Ṣalāh, Ṣiyām, purity (ḥayḍ, nifās, ghusl) &amp; Ramaḍān worship') +
        '</div></div>' +
        ic('right', 's') +
        '</a>';
    if (A.N.has && !S.notif.enabled)
      h +=
        '<button type="button" class="card coll press h-gold" data-a="go-notif"><div class="badge">' +
        ic('bell') +
        '</div><div class="grow"><div class="t">Turn on prayer reminders</div><div class="s">Gentle alerts for each prayer and your adhkār</div></div>' +
        ic('right', 's') +
        '</button>';
    return {
      html: h,
      title: 'Ṣalāh',
      tab: 4,
      tick: function (el) {
        if (!isToday) return;
        var nn = A.now(),
          cd = $('[data-cd]', el),
          b = $('[data-bar]', el);
        if (nn.next.at !== n.next.at || today !== A.today()) {
          A.rerender();
          return;
        }
        if (cd) cd.textContent = A.fmtCountdown(nn.next.at - nn.now);
        if (b) b.style.width = (((nn.now - nn.prev.at) / (nn.next.at - nn.prev.at)) * 100).toFixed(1) + '%';
      }
    };
  };
  A.acts['pt-open'] = function (el) {
    var card = el.closest('.ptc'),
      on = !card.classList.contains('open');
    S.prefs.ptOpen = on;
    A.save();
    A.N.haptic('tick');
    card.classList.toggle('open', on);
    el.setAttribute('aria-expanded', on);
    $('.ptc-all', card).inert = !on;
  };
  A.acts['third-off'] = function (el) {
    S.notif.night.beforeFajr = 0;
    S.notif.night.off = +el.dataset.v;
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['third-custom'] = function () {
    A.sheet(
      A.ar() ? 'الاستيقاظ قبل الفجر' : 'Wake before Fajr',
      '<form><div class="field"><label for="third-minutes">' +
        (A.ar() ? 'عدد الدقائق قبل الفجر (١–٤٨٠)' : 'Minutes before Fajr (1–480)') +
        '</label><input class="input" id="third-minutes" inputmode="numeric" autocomplete="off" aria-describedby="third-preview" value="' +
        A.fmtN(S.notif.night.beforeFajr || 45) +
        '"></div><p class="muted small">' +
        (A.ar()
          ? 'إذا كان الوقت أبكر من بداية الثلث الأخير، فسيكون الاستيقاظ عند بدايته.'
          : 'If this falls before the last third, your wake time moves to its start.') +
        '</p><p id="third-preview" role="status"></p><button type="submit" class="btn pri wide">' +
        A.T('Save') +
        '</button></form>',
      {
        mount: function (el, sheet) {
          var input = $('#third-minutes', el);
          function preview() {
            var digits = input.value.trim().replace(/[٠-٩۰-۹]/g, function (c) {
                return String(c.charCodeAt(0) & 15);
              }),
              valid = /^\d{1,3}$/.test(digits) && +digits >= 1 && +digits <= 480;
            input.setAttribute('aria-invalid', String(!valid));
            $('button[type="submit"]', el).disabled = !valid;
            $('#third-preview', el).textContent = valid
              ? A.thirdWakeText(A.nextThirdWake(null, +digits))
              : A.ar()
                ? 'أدخل عددًا صحيحًا من ١ إلى ٤٨٠.'
                : 'Enter a whole number from 1 to 480.';
            return valid ? +digits : 0;
          }
          preview();
          input.addEventListener('input', preview);
          $('form', el).addEventListener('submit', function (e) {
            e.preventDefault();
            var minutes = preview();
            if (!minutes) return;
            S.notif.night.beforeFajr = minutes;
            A.save(true);
            sheet.close();
            A.N.haptic('tick');
            A.rerender();
          });
        }
      }
    );
  };
  A.acts.prayed = function (el) {
    var d = el.dataset.d,
      k = el.dataset.k;
    if (!(S.prayed[d] || {})[k] && !A.canLog(d, k)) {
      A.notYet(d, k);
      return;
    }
    var o = (S.prayed[d] = S.prayed[d] || {});
    if (o[k]) {
      delete o[k];
      if (A.markPrayedRemoved) A.markPrayedRemoved(d, k, true);
    } else {
      o[k] = Date.now();
      if (A.markPrayedRemoved) A.markPrayedRemoved(d, k, false);
    }
    var on = !!o[k];
    if (!Object.keys(o).length) delete S.prayed[d];
    A.save();
    A.N.haptic(on ? 'success' : 'tick');
    /* the same prayer may stand in two places of the page: in the card's own row and among the six times */
    var page = el.closest('.ptc');
    (page ? page.querySelectorAll('[data-a="prayed"][data-k="' + k + '"][data-d="' + d + '"]') : [el]).forEach(
      function (b) {
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
      }
    );
    var bead = page && d === A.today() && page.querySelectorAll('.ptc-beads i')[P.ORDER.indexOf(k)];
    if (bead) bead.classList.toggle('ok', on);
    if (A.travelToday()) A.rerender();
    if (on && d === A.today() && !A.progress(d, 'salah', k).complete)
      A.toast('Next: the adhkār after ' + A.pName(k, d), 'mosque');
  };
  A.acts.bell = function (el) {
    var k = el.dataset.k,
      ns = A.N.has && A.N.notifState ? A.N.notifState() : null;
    if (S.notif.enabled && ns && ns.granted === false) {
      A.toast('System notifications are blocked.');
      A.N.haptic('tick');
      return;
    }
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          S.notif.prayers[k] = true;
          A.save();
          A.rerender();
        }
      });
      return;
    }
    S.notif.prayers[k] = !S.notif.prayers[k];
    A.save();
    A.N.haptic('tick');
    A.toast(
      P.NAMES[k] + (S.notif.prayers[k] ? ' reminder on' : ' reminder off'),
      S.notif.prayers[k] ? 'bell' : 'belloff'
    );
    A.rerender();
  };
  A.acts['go-notif'] = function () {
    A.enableNotifs(function (ok) {
      if (ok) A.go('#/settings/notifications');
    });
  };
  A.enableNotifs = function (cb, setup) {
    if (!A.N.has) {
      if (!setup) A.toast('Scheduled reminders are available in the installed apps.', 'info');
      if (cb) cb(false);
      return;
    }
    var timer = setTimeout(function () {
      finish('notifications', false);
    }, 45000);
    function finish(kind, ok) {
      if (kind !== 'notifications' || window.__native.onPermission !== finish) return;
      clearTimeout(timer);
      delete window.__native.onPermission;
      if (ok && !setup) {
        S.notif.enabled = true;
        A.save(true);
        A.toast('Reminders are on', 'bell');
      } else if (!ok && !setup) A.toast('Notifications are blocked. Allow them in system settings.');
      if (cb) cb(!!ok);
    }
    window.__native.onPermission = finish;
    if (A.N.notifPermission() === true) finish('notifications', true);
  };

  /* ================= qibla ================= */
  var Q = {
    mode: 'compass',
    q: 0,
    target: null,
    shown: null,
    raf: 0,
    aligned: false,
    lastTick: null,
    acc: null,
    tilt: [0, 0],
    label: ''
  };
  function pt(r, deg) {
    var a = ((deg - 90) * Math.PI) / 180;
    return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
  }
  function rose(q, sun) {
    var s =
      '<defs><radialGradient id="qdisk" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="var(--s3)"/><stop offset="1" stop-color="var(--s1)"/></radialGradient><linearGradient id="qline" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--gold2)"/><stop offset="1" stop-color="var(--gold)" stop-opacity="0"/></linearGradient></defs>';
    /* subtle khātam in the face */
    s +=
      '<path d="' +
      A.starPath(100, 100, 62, 50) +
      '" fill="none" stroke="var(--gold)" stroke-opacity=".10" stroke-width=".8"/><path d="' +
      A.starPath(100, 100, 42, 33) +
      '" fill="none" stroke="var(--gold)" stroke-opacity=".08" stroke-width=".8"/>';
    for (var d = 0; d < 360; d += 2) {
      var big = d % 30 === 0,
        mid = d % 10 === 0,
        r1 = big ? 83 : mid ? 86 : 88.5,
        a = pt(r1, d),
        b = pt(92, d);
      s +=
        '<line x1="' +
        a[0].toFixed(2) +
        '" y1="' +
        a[1].toFixed(2) +
        '" x2="' +
        b[0].toFixed(2) +
        '" y2="' +
        b[1].toFixed(2) +
        '" stroke="' +
        (big ? 'var(--t1)' : mid ? 'var(--t2)' : 'var(--t3)') +
        '" stroke-opacity="' +
        (big ? 0.9 : mid ? 0.6 : 0.35) +
        '" stroke-width="' +
        (big ? 1.2 : 0.7) +
        '"/>';
    }
    for (var n = 30; n < 360; n += 30) {
      if (n % 90 === 0) continue;
      var p = pt(74, n);
      s +=
        '<text x="' +
        p[0].toFixed(1) +
        '" y="' +
        (p[1] + 2.6).toFixed(1) +
        '" text-anchor="middle" font-size="7" font-weight="700" font-family="Quicksand" fill="var(--t3)" transform="rotate(' +
        n +
        ' ' +
        p[0].toFixed(1) +
        ' ' +
        p[1].toFixed(1) +
        ')">' +
        A.fmtN(n) +
        '</text>';
    }
    [
      ['N', 0],
      ['E', 90],
      ['S', 180],
      ['W', 270]
    ].forEach(function (c) {
      var p = pt(72, c[1]);
      s +=
        '<text x="' +
        p[0].toFixed(1) +
        '" y="' +
        (p[1] + 4.2).toFixed(1) +
        '" text-anchor="middle" font-size="12" font-weight="800" font-family="Quicksand" fill="' +
        (c[0] === 'N' ? '#f08a78' : 'var(--t1)') +
        '" transform="rotate(' +
        c[1] +
        ' ' +
        p[0].toFixed(1) +
        ' ' +
        p[1].toFixed(1) +
        ')"' +
        (A.ar() ? ' font-family="Amiri" font-size="13"' : '') +
        '>' +
        (A.ar() ? { N: 'ش', E: 'ق', S: 'ج', W: 'غ' }[c[0]] : c[0]) +
        '</text>';
    });
    /* the in-between directions: two words each in Arabic, too long for the dial, so only in English */
    if (!A.ar())
      [
        ['NE', 45],
        ['SE', 135],
        ['SW', 225],
        ['NW', 315]
      ].forEach(function (c) {
        var p = pt(74, c[1]);
        s +=
          '<text x="' +
          p[0].toFixed(1) +
          '" y="' +
          (p[1] + 2.4).toFixed(1) +
          '" text-anchor="middle" font-size="6.5" font-weight="800" font-family="Quicksand" fill="var(--t3)" transform="rotate(' +
          c[1] +
          ' ' +
          p[0].toFixed(1) +
          ' ' +
          p[1].toFixed(1) +
          ')">' +
          c[0] +
          '</text>';
      });
    /* qibla: golden band on the ring, a ray, and the Kaʿbah */
    var a0 = pt(92, q - 4),
      a1 = pt(92, q + 4);
    s +=
      '<path d="M' +
      a0[0].toFixed(2) +
      ' ' +
      a0[1].toFixed(2) +
      'A92 92 0 0 1 ' +
      a1[0].toFixed(2) +
      ' ' +
      a1[1].toFixed(2) +
      '" fill="none" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/>';
    var r0 = pt(36, q),
      r2 = pt(78, q),
      kb = pt(101, q);
    s +=
      '<line x1="' +
      r0[0].toFixed(2) +
      '" y1="' +
      r0[1].toFixed(2) +
      '" x2="' +
      r2[0].toFixed(2) +
      '" y2="' +
      r2[1].toFixed(2) +
      '" stroke="var(--gold)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1 3.5"/>';
    s +=
      '<g class="kb" transform="translate(' +
      kb[0].toFixed(2) +
      ' ' +
      kb[1].toFixed(2) +
      ') rotate(' +
      q.toFixed(1) +
      ')"><circle class="kb-glow" r="15" fill="var(--gold)"/><circle r="9.5" fill="var(--bg)" stroke="var(--gold)" stroke-width="1.2"/><rect x="-5" y="-5" width="10" height="10" rx="1.2" fill="#15130f" stroke="var(--gold2)" stroke-width=".7"/><rect x="-5" y="-2.4" width="10" height="1.6" fill="var(--gold)"/></g>';
    if (sun && sun.alt > -1) {
      var sp = pt(58, sun.az);
      s +=
        '<g transform="translate(' +
        sp[0].toFixed(2) +
        ' ' +
        sp[1].toFixed(2) +
        ')"><circle r="5.5" fill="#ffd27a" fill-opacity=".25"/><circle r="3.2" fill="#ffcf6a"/></g>';
    }
    return '<svg class="no-tr" viewBox="-14 -14 228 228" aria-hidden="true">' + s + '</svg>';
  }
  function glass() {
    return '<svg viewBox="-14 -14 228 228" aria-hidden="true"><path id="qdev" d="" fill="none" stroke="var(--gold)" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/><path d="M100 -9 106.5 3H93.5z" fill="var(--gold2)" stroke="var(--bg)" stroke-width="1"/><line x1="100" y1="3" x2="100" y2="14" stroke="var(--gold2)" stroke-width="1.4"/></svg>';
  }
  function devPath(diff) {
    if (Math.abs(diff) < 1) return '';
    var s = pt(97, 0),
      e = pt(97, diff);
    return (
      'M' +
      s[0].toFixed(2) +
      ' ' +
      s[1].toFixed(2) +
      'A97 97 0 ' +
      (Math.abs(diff) > 180 ? 1 : 0) +
      ' ' +
      (diff > 0 ? 1 : 0) +
      ' ' +
      e[0].toFixed(2) +
      ' ' +
      e[1].toFixed(2)
    );
  }
  A.V.qibla = function () {
    if (!S.loc) return needLoc('Qibla');
    var q = P.qibla(S.loc.lat, S.loc.lng),
      km = P.distanceKm(S.loc.lat, S.loc.lng),
      sun = P.sunAzAlt(Date.now(), S.loc.lat, S.loc.lng);
    var sunUp = sun.alt > -1,
      sunTurn = ((q - sun.az + 540) % 360) - 180;
    var h =
      A.back('Ṣalāh', '#/salah') +
      '<header class="top"><div class="tt"><div class="eyebrow">Direction of the Kaʿbah</div><h1>Qibla</h1></div></header>';
    h +=
      '<div class="seg qmodes" role="group" aria-label="Mode"><button type="button" data-a="q-mode" data-v="compass" aria-pressed="' +
      (Q.mode === 'compass') +
      '">' +
      ic('compass', 'xs') +
      'Compass</button><button type="button" data-a="q-mode" data-v="sun" aria-pressed="' +
      (Q.mode === 'sun') +
      '">' +
      ic('sun', 'xs') +
      'By the sun</button></div>';
    h +=
      '<div class="qb"><div class="compass" id="cmp"><div class="bezel"></div><div class="rose" id="rose">' +
      rose(q, sun) +
      '</div><div class="glass">' +
      glass() +
      '</div><div class="pulse"></div><div class="burst"></div><div class="hub"><b class="num" id="qdeg" dir="ltr">' +
      (A.ar() ? A.arDigits(String(Math.round(q))) : Math.round(q)) +
      '°</b><span id="qlbl">from north</span></div><i class="bubble" id="bub" hidden></i></div>';
    h += '<div class="qstatus" id="qchips"></div><div class="qmsg" id="qmsg" aria-live="polite"></div></div>';
    h +=
      '<div class="card"><dl class="kv"><dt>Bearing</dt><dd><span dir="ltr">' +
      (A.ar() ? A.arDigits(q.toFixed(1)) : q.toFixed(1)) +
      '°</span> ' +
      compassPt(q) +
      '</dd><dt>Distance to Makkah</dt><dd>' +
      A.fmtN(Math.round(km)) +
      ' km</dd><dt id="qsunT">' +
      (A.ar() ? (sunUp ? 'الشمس الآن' : 'الشمس') : sunUp ? 'Sun now' : 'Sun') +
      '</dt><dd id="qsun">' +
      (sunUp
        ? '<span dir="ltr">' +
          A.fmtN(Math.round(sun.az)) +
          (A.ar() ? '°</span> · القبلة <span dir="ltr">' : '°</span> · qibla is <span dir="ltr">') +
          A.fmtN(Math.abs(Math.round(sunTurn))) +
          '°</span> ' +
          (A.ar() ? (sunTurn >= 0 ? 'يمينها' : 'يسارها') : (sunTurn >= 0 ? 'right' : 'left') + ' of it')
        : A.T('Below the horizon')) +
      '</dd><dt>From</dt><dd class="clamp1">' +
      esc(A.town(S.loc)) +
      '</dd></dl></div>';
    h +=
      '<div class="card col"><div class="row" style="align-items:flex-start"><span class="badge b-s h-jade">' +
      ic('info', 's') +
      '</span><div class="grow small muted">Lay the phone flat, away from metal. If it drifts, wave it in a figure-eight.</div></div></div>';
    return {
      html: h,
      title: 'Qibla',
      tab: 4,
      mount: function () {
        Q.q = q;
        Q.sun = sun;
        Q.aligned = false;
        Q.shown = null;
        Q.target = null;
        Q.acc = null;
        Q.hasSample = false;
        Q.label = null;
        Q.lastSunAt = Date.now();
        A.resumeCompass = () => {
          if (Q.mode === 'compass') {
            stopCompass();
            Q.target = Q.shown = null;
            Q.aligned = Q.hasSample = false;
            Q.acc = null;
            paintMode();
            startCompass();
          }
        };
        if (Q.mode === 'compass') startCompass();
        paintMode();
      },
      unmount: function () {
        A.resumeCompass = null;
        stopCompass();
      },
      /* the sun moves while the page is open: refresh by elapsed time so sunset updates both the card and hub */
      tick: function () {
        if (!S.loc || Date.now() - (Q.lastSunAt || 0) < 30000) return;
        Q.lastSunAt = Date.now();
        Q.sun = P.sunAzAlt(Date.now(), S.loc.lat, S.loc.lng);
        var up = Q.sun.alt > -1,
          st = $('#qsunT'),
          sv = $('#qsun');
        if (st) st.textContent = A.ar() ? (up ? 'الشمس الآن' : 'الشمس') : up ? 'Sun now' : 'Sun';
        if (sv) {
          if (up) {
            var turn = ((Q.q - Q.sun.az + 540) % 360) - 180;
            sv.innerHTML = A.ar()
              ? '<span dir="ltr">' +
                A.fmtN(Math.round(Q.sun.az)) +
                '°</span> · القبلة <span dir="ltr">' +
                A.fmtN(Math.abs(Math.round(turn))) +
                '°</span> ' +
                (turn >= 0 ? 'يمينها' : 'يسارها')
              : '<span dir="ltr">' +
                A.fmtN(Math.round(Q.sun.az)) +
                '°</span> · qibla is <span dir="ltr">' +
                A.fmtN(Math.abs(Math.round(turn))) +
                '°</span> ' +
                (turn >= 0 ? 'right' : 'left') +
                ' of it';
          } else sv.textContent = A.T('Below the horizon');
        }
        if (Q.mode === 'sun') paintMode();
      }
    };
  };
  function compassPt(d) {
    return (
      A.ar()
        ? ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب']
        : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    )[Math.round(d / 45) % 8];
  }
  function chips() {
    var el = $('#qchips');
    if (!el) return;
    var acc = Q.acc,
      accTxt =
        acc == null ? '' : acc >= 3 ? 'High accuracy' : acc === 2 ? 'Medium accuracy' : 'Low accuracy, calibrate';
    el.innerHTML =
      Q.mode === 'sun'
        ? '<span class="chip on">' + ic('sun', 'xs') + 'Sun-referenced · no sensors</span>'
        : '<span class="chip">' +
          ic('compass', 'xs') +
          'True north</span>' +
          (accTxt ? '<span class="chip' + (acc < 2 ? ' on' : '') + '">' + esc(accTxt) + '</span>' : '');
  }
  function paintMode() {
    chips();
    var msg = $('#qmsg');
    if (Q.mode === 'sun') {
      if (Q.sun.alt <= -1) {
        if (msg) msg.textContent = A.T('The sun is below the horizon. Switch to compass mode.');
        render(0, true);
        return;
      }
      var turn = ((Q.q - Q.sun.az + 540) % 360) - 180,
        angle = A.fmtN(Math.abs(Math.round(turn))) + '°';
      if (msg)
        msg.textContent = A.ar()
          ? 'وجّه أعلى هاتفك نحو الشمس، ثم استدر ' + angle + (turn >= 0 ? ' إلى اليمين.' : ' إلى اليسار.')
          : 'Point the top of your phone at the sun, then turn ' +
            angle +
            (turn >= 0 ? ' to the right.' : ' to the left.');
      Q.target = Q.sun.az;
      Q.shown = Q.sun.az;
      render(Q.sun.az, true);
    } else {
      if (Q.target == null) render(0, true);
      if (msg)
        msg.textContent = Q.hasSample
          ? A.T('Turn until the Kaʿbah reaches the gold pointer.')
          : A.ar()
            ? 'اتّجه ' + A.fmtN(Math.round(Q.q)) + '° من الشمال الحقيقي.'
            : 'Face ' + Math.round(Q.q) + '° from true north.';
    }
  }
  /* render the rose for a heading; static text/arc updates only when the integer value changes (no layout thrash) */
  function render(heading, staticMode) {
    var r = $('#rose');
    if (!r) return;
    r.style.transform = 'rotate(' + (-heading).toFixed(2) + 'deg) translateZ(0)';
    var diff = ((Q.q - heading + 540) % 360) - 180,
      ad = Math.abs(diff),
      lowAcc = Q.acc != null && Q.acc < 2,
      al = !staticMode && ad < 3 && !lowAcc,
      sunVisible = Q.mode === 'sun' && Q.sun && Q.sun.alt > -1;
    var dev = document.getElementById('qdev');
    if (dev) {
      dev.setAttribute('d', devPath(diff));
      dev.setAttribute('stroke', al ? 'var(--jade)' : 'var(--gold)');
    }
    var label = staticMode
      ? sunVisible
        ? 'sun at top'
        : 'from north'
      : al
        ? 'facing qibla'
        : diff > 0
          ? 'turn right'
          : 'turn left';
    var deg = A.fmtN(Math.round(staticMode ? (sunVisible ? ad : Q.q) : al ? Q.q : ad)) + '°';
    var b = $('#qdeg'),
      l = $('#qlbl');
    if (b && b.textContent !== deg) b.textContent = deg;
    if (l && Q.label !== label) {
      l.textContent = A.T(label);
      Q.label = label;
    }
    var c = $('#cmp');
    if (c && c.classList.contains('aligned') !== al) c.classList.toggle('aligned', al);
    if (!staticMode) {
      if (al && !Q.aligned) {
        A.N.haptic('success');
        /* the moment it settles: a ring of light goes out once from the dial */
        if (c && S.prefs.motion) {
          c.classList.remove('lock');
          void c.offsetWidth;
          c.classList.add('lock');
        }
      }
      var bucket = Math.round(ad / 5);
      if (!al && ad < 30 && Q.lastTick !== null && bucket !== Q.lastTick) A.N.haptic('tick');
      Q.lastTick = bucket;
      Q.aligned = al;
      var m = $('#qmsg');
      if (m) {
        var t = al
          ? 'You are facing the qibla.'
          : Q.acc != null && Q.acc < 2
            ? 'Low compass accuracy. Wave the phone in a figure-eight.'
            : 'Turn until the Kaʿbah reaches the gold pointer.';
        t = A.T(t);
        if (m.textContent !== t) m.textContent = t;
      }
    }
  }
  function frame() {
    Q.raf = 0;
    if (Q.mode !== 'compass' || Q.target == null) return;
    if (Q.shown == null) Q.shown = Q.target;
    var d = ((Q.target - Q.shown + 540) % 360) - 180;
    Q.shown = (Q.shown + d * 0.22 + 360) % 360;
    render(Q.shown, false);
    var bub = $('#bub');
    if (bub) {
      bub.hidden = false;
      bub.style.transform =
        'translate(' +
        (A.clamp(Q.tilt[1], -30, 30) * 1.4).toFixed(1) +
        'px,' +
        (A.clamp(-Q.tilt[0], -30, 30) * 1.4).toFixed(1) +
        'px)';
    }
    if (Math.abs(d) > 0.2) Q.raf = requestAnimationFrame(frame);
  }
  function onHeading(hd, acc, pitch, roll) {
    if (Q.mode !== 'compass') return;
    Q.hasSample = true;
    Q.target = +hd;
    if (acc != null && acc !== Q.acc) {
      Q.acc = acc;
      chips();
    }
    if (pitch != null) Q.tilt = [+pitch, +roll];
    if (!Q.raf) Q.raf = requestAnimationFrame(frame);
  }
  var webHandler = null;
  function startCompass() {
    window.__native.onHeading = onHeading;
    if (A.N.has) {
      A.N.compass(true);
      return;
    }
    webHandler = function (e) {
      var hd =
        e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
      if (hd != null) onHeading(hd, null, e.beta, e.gamma);
    };
    window.addEventListener('deviceorientationabsolute', webHandler);
    window.addEventListener('deviceorientation', webHandler);
  }
  function stopCompass() {
    if (A.N.has) A.N.compass(false);
    if (Q.raf) cancelAnimationFrame(Q.raf);
    Q.raf = 0;
    if (webHandler) {
      window.removeEventListener('deviceorientationabsolute', webHandler);
      window.removeEventListener('deviceorientation', webHandler);
      webHandler = null;
    }
  }
  A.acts['q-mode'] = function (el) {
    stopCompass();
    Q.hasSample = false;
    Q.mode = el.dataset.v;
    if (Q.mode === 'compass') startCompass();
    A.N.haptic('tick');
    /* the sun's bearing is not a heading: compass mode starts from true north until the sensor speaks */
    Q.target = null;
    Q.aligned = false;
    Q.lastTick = null;
    document.querySelectorAll('.qmodes button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === Q.mode);
    });
    Q.shown = null;
    Q.label = '';
    paintMode();
  };

  /* ================= month ================= */
  A.V.month = function (a) {
    if (!S.loc) return needLoc('Timetable');
    var today = A.today(),
      ym = a[0] && /^\d{4}-\d{2}$/.test(a[0]) ? a[0] : today.slice(0, 7),
      y = +ym.slice(0, 4),
      m = +ym.slice(5, 7);
    if (m < 1 || m > 12) {
      y = +today.slice(0, 4);
      m = +today.slice(5, 7);
    }
    var prev = m === 1 ? y - 1 + '-12' : y + '-' + String(m - 1).padStart(2, '0'),
      next = m === 12 ? y + 1 + '-01' : y + '-' + String(m + 1).padStart(2, '0');
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate(),
      rows = '';
    for (var d = 1; d <= days; d++) {
      var k = P.keyOf(y, m, d),
        t = A.pday(k),
        hj = A.hijri(k),
        isT = k === today;
      var wd = A.ar() ? A.T(A.DOW[A.dow(k)]).replace(/^ال/, '') : A.DOW[A.dow(k)].slice(0, 2);
      rows +=
        '<tr' +
        (isT ? ' class="cur"' : '') +
        '><td><b>' +
        A.fmtN(d) +
        '</b><span>' +
        esc(wd) +
        ' · ' +
        A.fmtN(hj.d) +
        '</span></td>' +
        P.ORDER.map(function (p) {
          return '<td>' + A.fmtT(t[p], 'bare') + '</td>';
        }).join('') +
        '</tr>';
    }
    var h =
      A.back('Ṣalāh', '#/salah') +
      '<header class="top"><div class="tt"><div class="eyebrow clamp1">' +
      esc(A.town(S.loc)) +
      '</div><h1>' +
      A.MONTHS[m - 1] +
      ' <em>' +
      y +
      '</em></h1></div><div class="acts"><button type="button" class="ib" data-a="nav" data-href="#/month/' +
      prev +
      '" aria-label="Previous month">' +
      ic('left', 's') +
      '</button><button type="button" class="ib" data-a="nav" data-href="#/month/' +
      next +
      '" aria-label="Next month">' +
      ic('right', 's') +
      '</button></div></header>';
    h +=
      '<style>.mt{width:100%;border-collapse:collapse;font-size:clamp(11px,3.4vw,12.5px);font-variant-numeric:tabular-nums;table-layout:fixed}.mt th{font:800 9.5px/1 var(--f-ui);letter-spacing:.04em;text-transform:uppercase;color:var(--t3);padding:12px 1px;text-align:center}.mt th:first-child{width:21%;text-align:start;padding-inline-start:12px}.mt td{padding:9px 1px;text-align:center;border-top:1px solid var(--line);font-weight:700;color:var(--t2);white-space:nowrap}.mt td:first-child{text-align:start;padding-inline-start:12px}.mt td b{display:block;color:var(--t1);font-size:13.5px}.mt td span{font-size:9.5px;color:var(--t3)}.mt tr.cur td{background:var(--gold-soft);color:var(--gold2)}</style>';
    h +=
      '<div class="card pad0 mt-card"><table class="mt"><thead><tr><th>Day</th><th>Fajr</th><th>Rise</th><th>Dhuhr</th><th>ʿAṣr</th><th>Magh</th><th>ʿIshā</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div>';
    h +=
      '<p class="faint small" style="text-align:center">' +
      esc((P.METHODS[S.calc.method] || P.METHODS.mwl).name) +
      (S.prefs.h24 ? '' : ' · 12-hour times') +
      '</p>';
    return {
      html: h,
      title: 'Timetable',
      tab: 4,
      mount: function (el) {
        var c = $('tr.cur', el);
        if (c)
          setTimeout(function () {
            if (c.isConnected) c.scrollIntoView({ block: 'center' });
          }, 60);
      }
    };
  };

  /* ================= night (qiyām) ================= */
  A.V.night = function () {
    if (!S.loc) return needLoc('The Night');
    var n = A.now(),
      nk = n.nightKey,
      t = A.pday(nk),
      rec = S.nights[nk] || {},
      now = n.now;
    var span = t.nextFajr - t.maghrib;
    var h =
      A.back('Ṣalāh', '#/salah') +
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      esc(A.fmtDate(nk, 'short')) +
      ' → ' +
      esc(A.fmtDate(A.shift(nk, 1), 'short')) +
      '</div><h1 class="no-tr">' +
      (A.ar() ? 'قيام <em>الليل</em>' : 'Qiyām <em>al-Layl</em>') +
      '</h1></div></header>';
    /* each part of the night runs down the rail to the next; what has passed is lit, and the moon as it is tonight
       stands at the moment itself */
    var half =
        '<svg class="ic xs" viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 4a8 8 0 0 0 0 16z" style="opacity:1"/><circle cx="12" cy="12" r="8"/></svg>',
      st = [
        ['Maghrib', 'The night begins', t.maghrib, ic('sunset', 'xs'), 'dusk'],
        ['ʿIshāʾ', 'Night prayer may follow ʿishāʾ', t.isha, ic('star', 'xs'), 'deep'],
        ['Middle of the night', '', t.midnight, half, 'mid'],
        ['Last third', 'The most virtuous time to pray and call upon Him', t.lastThird, ic('hands', 'xs'), 'key'],
        ['Fajr', 'The night ends', t.nextFajr, ic('sunrise', 'xs'), 'dawn']
      ],
      at = 0,
      gone = function (i, ms) {
        var to = st[i + 1] ? st[i + 1][2] : st[i][2];
        return A.clamp((ms - st[i][2]) / (to - st[i][2] || 1), 0, 1);
      };
    while (at < 4 && now >= st[at + 1][2]) at++;
    h +=
      '<div class="card ntl-card"><i class="ntl-sky" aria-hidden="true"></i><div class="ntl" id="ntl">' +
      st
        .map(function (x, i) {
          var g = gone(i, now),
            on = now >= x[2] && g < 1 && i < 4;
          return (
            '<div class="st ' +
            x[4] +
            (on ? ' on' : i < 4 && g === 1 ? ' past' : '') +
            '" style="--p:' +
            g.toFixed(4) +
            ';--i:' +
            i +
            '"><i class="at">' +
            x[3] +
            '</i>' +
            (on ? '<i class="now">' + A.moonSVG(A.moonNow(now)) + '</i>' : '') +
            '<div class="grow"><b>' +
            x[0] +
            '</b><span>' +
            x[1] +
            '</span></div><time class="num">' +
            A.fmtT(x[2]) +
            '</time></div>'
          );
        })
        .join('') +
      '</div><div class="ntl-sum"><span>' +
      A.T('The night') +
      ' <b class="num">' +
      A.fmtDur(span, true) +
      '</b></span>' +
      (now < t.lastThird
        ? '<span>' +
          A.T('Last third in') +
          ' <b class="num" id="nleft">' +
          A.fmtDur(t.lastThird - now, true) +
          '</b></span>'
        : now < t.nextFajr
          ? '<span>' +
            A.T('Until Fajr') +
            ' <b class="num" id="nleft">' +
            A.fmtDur(t.nextFajr - now, true) +
            '</b></span>'
          : '') +
      '</div></div>';
    var wake = A.nextThirdWake(n),
      lp = wake && A.parts(wake.at),
      lead = S.notif.night.beforeFajr,
      off = S.notif.night.off || 0;
    h +=
      '<div class="card col h-night third-card"><div class="row" style="align-items:flex-start"><div class="badge">' +
      ic('alarm') +
      '</div><div class="grow"><div style="font-weight:800">The last third</div><div class="third-range">' +
      A.thirdRange(t) +
      '</div></div></div>' +
      '<div class="seg sm third-off">' +
      [
        [-30, '30 min before'],
        [0, 'At its start'],
        [30, '30 min in'],
        [60, '1 hr in']
      ]
        .map(function (x) {
          return (
            '<button type="button" data-a="third-off" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (!lead && off === x[0]) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '<button type="button" data-a="third-custom" style="grid-column:1/-1" aria-pressed="' +
      !!lead +
      '">' +
      (lead
        ? A.ar()
          ? 'قبل الفجر بـ ' + A.fmtN(lead) + ' د'
          : lead + ' min before Fajr'
        : A.ar()
          ? 'وقت مخصّص قبل الفجر'
          : 'Custom time before Fajr') +
      ic('right', 'xs') +
      '</button></div><div class="small" role="status">' +
      A.thirdWakeText(wake) +
      '</div><div class="third-act">' +
      (lp
        ? '<button type="button" class="btn pri sm" data-a="alarm" data-h="' +
          lp.h +
          '" data-m="' +
          lp.min +
          '">' +
          ic('alarm', 's') +
          (A.ar() ? 'منبّه ' : 'Alarm ') +
          A.fmtTxt(wake.at) +
          '</button>'
        : '') +
      '<label class="third-notif"><span>Remind me</span>' +
      A.sw(A.remindersOn() && S.notif.night.on, 'notif-toggle', ' data-k="night"') +
      '</label></div></div>';
    h += '<div class="sec"><h2>Tonight</h2></div><div class="card col">';
    h +=
      '<button type="button" class="set" style="padding:0" data-a="night-flag" data-k="dhikr"><div class="badge b-s h-night">' +
      ic('spark', 's') +
      '</div><div class="grow"><div class="t">Woke and remembered Allah</div><div class="s">The waking dhikr of Bukhārī 1154</div></div><span class="chk' +
      (rec.dhikr ? ' on' : '') +
      '" aria-hidden="true">' +
      ic('check', 'xs') +
      '</span></button>';
    h +=
      '<div class="divider"></div><div class="eyebrow">Rakʿahs prayed</div><div class="rak h-night">' +
      [2, 4, 6, 8, 10, 12]
        .map(function (r) {
          return (
            '<button type="button" data-a="night-rak" data-v="' +
            r +
            '" aria-pressed="' +
            (rec.rak === r) +
            '">' +
            r +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    h +=
      '<button type="button" class="set" style="padding:4px 0 0" data-a="night-flag" data-k="witr" data-d="' +
      nk +
      '" aria-pressed="' +
      !!rec.witr +
      '"><div class="grow"><div class="t">Witr</div><div class="s">Make witr the last of your night prayer</div></div><span class="sw" aria-checked="' +
      !!rec.witr +
      '" aria-hidden="true"></span></button><a class="gold small" href="#/witr">Witr timing and virtue</a>';
    h += '</div>';
    h +=
      '<a class="card coll press h-indigo" href="#/r/night/0"><div class="badge">' +
      ic('book') +
      '</div><div class="grow"><div class="t">Remembrance of the night</div><div class="s">On waking · turning in sleep · after witr</div></div>' +
      ic('right', 's') +
      '</a>';
    h +=
      '<div class="card">' +
      A.saidMore('bukhari:1145', 'In the last third of every night, Allah answers whoever calls upon Him.') +
      A.saidMore('bukhari:990', 'It is prayed two by two, and closed with one before Fajr.') +
      '<div class="refs" style="margin-top:12px"><a href="https://sunnah.com/bukhari:1145" data-a="ext">' +
      ic('link', 'xs') +
      'Bukhārī 1145</a><a href="https://sunnah.com/bukhari:990" data-a="ext">' +
      ic('link', 'xs') +
      'Bukhārī 990</a></div></div>';
    return {
      html: h,
      title: 'The Night',
      tab: 4,
      tick: function (el) {
        if (document.querySelector('.sheet:not(.out) #third-minutes')) return;
        var ms = Date.now(),
          i = 0;
        while (i < 4 && ms >= st[i + 1][2]) i++;
        if ((wake && ms >= wake.at) || (now < t.nextFajr && ms >= t.nextFajr) || i !== at) return A.rerender();
        var row = $('#ntl .st.on', el),
          left = $('#nleft', el);
        if (row) row.style.setProperty('--p', gone(at, ms).toFixed(4));
        var txt = A.fmtDur((ms < t.lastThird ? t.lastThird : t.nextFajr) - ms, true);
        if (left && left.textContent !== txt) left.textContent = txt;
      }
    };
  };
  function nightRec(nk) {
    return (S.nights[nk] = S.nights[nk] || { dhikr: false, pray: false, rak: 0, witr: false });
  }
  function nightClean(nk) {
    var r = S.nights[nk];
    if (r && !r.dhikr && !r.pray && !r.witr) delete S.nights[nk];
  }
  /* as with the five prayers, the night is logged only once it has come: after ʿIshāʾ (taking one back is always fine) */
  function nightNotYet() {
    if (!S.loc) return false;
    var n = A.now(),
      t = A.pday(n.nightKey);
    if (!t || !isFinite(t.isha) || n.now >= t.isha) return false; /* no ʿIshāʾ to wait for (polar days): open */
    A.N.haptic('tick');
    A.toast(A.T('Tonight opens to log after ʿIshāʾ') + (A.ar() ? '، ' : ', ') + A.fmtTxt(t.isha), 'clock');
    return true;
  }
  A.acts['night-flag'] = function (el) {
    var nk = A.now().nightKey;
    if (el.dataset.k === 'witr') return togglePrayer('witr', el.dataset.d || nk);
    var cur = S.nights[nk];
    if (!(cur && cur[el.dataset.k]) && nightNotYet()) return;
    var r = nightRec(nk),
      k = el.dataset.k;
    r[k] = !r[k];
    nightClean(nk);
    A.save();
    A.N.haptic(r[k] ? 'success' : 'tick');
    A.checkBadges();
    A.rerender();
  };
  A.acts['night-rak'] = function (el) {
    var nk = A.now().nightKey,
      cur = S.nights[nk];
    if (!(cur && cur.rak === +el.dataset.v) && nightNotYet()) return;
    var r = nightRec(nk),
      v = +el.dataset.v;
    if (r.rak === v) {
      r.rak = 0;
      r.pray = false;
    } else {
      r.rak = v;
      r.pray = true;
    }
    nightClean(nk);
    A.save();
    A.N.haptic('success');
    var f = A.checkBadges();
    if (f.length && S.prefs.progressNotices) A.toast(A.T(f[0].name), 'check');
    A.rerender();
  };
  A.acts.alarm = function (el) {
    var ok = A.N.alarm(+el.dataset.h, +el.dataset.m, A.ar() ? 'القيام · الثلث الأخير' : 'Qiyām · the last third');
    A.toast(
      ok
        ? (A.ar() ? 'ضُبط المنبّه على ' : 'Alarm set for ') +
            String(el.dataset.h).padStart(2, '0') +
            ':' +
            String(el.dataset.m).padStart(2, '0')
        : A.ar()
          ? 'افتح تطبيق الساعة لضبط هذا المنبّه'
          : 'Open your clock app to set this alarm',
      'alarm'
    );
  };

  /* Witr shares its evening date and record with the night screen. Never touch S.prayed. */
  /* a tool by name; what is waiting in it is counted beside it */
  function tool(route, hue, icon, title, n) {
    return (
      '<a class="xp-i press h-' +
      hue +
      '" href="#/' +
      route +
      '"><span class="badge b-s">' +
      ic(icon, 's') +
      '</span><span class="grow">' +
      title +
      '</span>' +
      (n ? '<span class="aside num">' + A.fmtN(n) + '</span>' : '') +
      '</a>'
    );
  }
  function prayerTile(route, icon, hue, title, times, done) {
    return (
      '<a class="card tile press h-' +
      hue +
      '" href="#/' +
      route +
      '"><div class="badge b-s">' +
      ic(done ? 'check' : icon, 's') +
      '</div><div><div class="k">' +
      A.T(title) +
      (done ? '<span class="sr"> · ' + A.T('Prayer recorded') + '</span>' : '') +
      '</div><div style="font-weight:800;margin-top:3px;font-size:14px">' +
      times +
      '</div></div></a>'
    );
  }
  function validDay(k) {
    return /^\d{4}-\d{2}-\d{2}$/.test(k) && A.shift(k, 0) === k;
  }
  function logDay(a, current) {
    return a && validDay(a[0]) ? a[0] : current;
  }
  function togglePrayer(kind, k) {
    if (!S.loc || !validDay(k)) return;
    var witr = kind === 'witr',
      on = A.dayDone(k)[kind],
      p = witr ? 'isha' : 'fajr';
    if (!on && !A.canLog(k, p)) return A.notYet(k, p);
    if (witr) {
      nightRec(k).witr = !on;
      nightClean(k);
    } else if (on) delete S.fajrSunnah[k];
    else S.fajrSunnah[k] = true;
    A.save();
    A.N.haptic(on ? 'tick' : 'success');
    A.checkBadges();
    A.rerender();
  }
  A.acts['sunnah-prayed'] = function (el) {
    if (el.dataset.k === 'witr' || el.dataset.k === 'fajrSunnah') togglePrayer(el.dataset.k, el.dataset.d);
  };
  function muslimRef(id) {
    return (
      '<a href="https://sunnah.com/muslim:' +
      id +
      '" data-a="ext">' +
      ic('link', 'xs') +
      (A.ar() ? 'صحيح مسلم ' + A.arDigits(id.replace('a', 'أ').replace('b', 'ب')) : 'Ṣaḥīḥ Muslim ' + id) +
      '</a>'
    );
  }
  function prayerLog(a, witr) {
    var title = witr ? 'Witr' : 'Fajr Sunnah';
    if (!S.loc) return needLoc(title);
    var current = witr ? A.now().nightKey : A.today(),
      k = logDay(a, current),
      route = witr ? 'witr' : 'fajr-sunnah',
      kind = witr ? 'witr' : 'fajrSunnah',
      t = A.pday(k),
      on = A.dayDone(k)[kind],
      timing = witr ? A.fmtTxt(t.isha) + ' → ' + A.fmtTxt(t.nextFajr) : A.T('Fajr') + ' · ' + A.fmtTxt(t.fajr),
      dates = A.fmtDate(k, 'short') + (witr ? ' → ' + A.fmtDate(A.shift(k, 1), 'short') : ''),
      h =
        A.back('Ṣalāh', '#/salah' + (k === current ? '' : '/' + k)) +
        '<header class="top"><div class="tt"><div class="eyebrow">' +
        timing +
        '</div><h1>' +
        A.T(title) +
        '</h1></div></header>';
    h +=
      '<div class="card row" style="padding:8px"><a class="ib ghost" href="#/' +
      route +
      '/' +
      A.shift(k, -1) +
      '" aria-label="Previous day">' +
      ic('left', 's') +
      '</a><b class="grow small" style="text-align:center">' +
      esc(dates) +
      '</b>' +
      (k < current
        ? '<a class="ib ghost" href="#/' +
          route +
          '/' +
          A.shift(k, 1) +
          '" aria-label="Next day">' +
          ic('right', 's') +
          '</a>'
        : '<span class="ib" style="visibility:hidden" aria-hidden="true"></span>') +
      '</div>';
    h +=
      '<div class="card col h-' +
      (witr ? 'night' : 'gold') +
      '"><p>' +
      A.T(
        witr
          ? 'After praying ʿIshāʾ and before dawn. If you may sleep through the night, pray Witr before bed.'
          : 'Two short rakʿahs after dawn, before the obligatory Fajr prayer.'
      ) +
      '</p><div class="divider"></div><button type="button" class="set" data-a="sunnah-prayed" data-k="' +
      kind +
      '" data-d="' +
      k +
      '" aria-pressed="' +
      on +
      '"><span class="chk' +
      (on ? ' on' : '') +
      '" aria-hidden="true">' +
      ic('check', 'xs') +
      '</span><div class="grow"><div class="t">' +
      A.T(witr ? 'I prayed Witr' : 'I prayed the two Sunnah rakʿahs') +
      '</div>' +
      (on ? '<div class="s">' + A.T('Tap to undo') + '</div>' : '') +
      '</div></button></div>';
    h +=
      '<div class="card col hd-card">' +
      A.saidFold(witr ? 'muslim:755' : 'muslim:725') +
      '<div class="refs">' +
      (witr ? muslimRef('755a') + muslimRef('736b') : muslimRef('725a') + muslimRef('723a')) +
      A.shareMark(witr ? 'h-muslim:755' : 'h-muslim:725', title, witr ? 'night' : 'teal') +
      '</div></div>';
    return {
      html: h,
      title: title,
      tab: 4,
      tick: function () {
        if (witr && k === current && Date.now() >= t.nextFajr && A.now().nightKey !== k) A.rerender();
      }
    };
  }
  A.V['fajr-sunnah'] = function (a) {
    return prayerLog(a, false);
  };
  A.V.witr = function (a) {
    return prayerLog(a, true);
  };

  /* ================= ḍuḥā ================= */
  A.V.duha = function (a) {
    if (!S.loc) return needLoc('Ḍuḥā');
    var k = logDay(a, A.today()),
      t = A.pday(k),
      now = Date.now(),
      rak = S.duha[k] || 0;
    var span = t.dhuhr - t.sunrise,
      X = function (ms) {
        return A.clamp(((ms - t.sunrise) / span) * 100, 0, 100).toFixed(2);
      };
    var state = function (now) {
      return k !== A.today()
        ? A.fmtDate(k, 'short')
        : now < t.duhaStart
          ? (A.ar() ? 'يبدأ بعد ' : 'Opens in ') + A.fmtDur(t.duhaStart - now, true)
          : now < t.duhaEnd
            ? 'Open now · ' + A.fmtDur(t.duhaEnd - now, true) + ' left'
            : A.T('Opens tomorrow at') + ' ' + A.fmtTxt(A.pday(A.shift(k, 1)).duhaStart);
    };
    var h =
      A.back('Ṣalāh', '#/salah') +
      '<header class="top"><div class="tt"><div class="eyebrow">The forenoon prayer</div><h1 class="no-tr">' +
      (A.ar() ? 'صلاة <em>الضحى</em>' : 'Ṣalāt <em>al-Ḍuḥā</em>') +
      '</h1></div></header>';
    h += '<div class="card col h-gold"><div style="font-weight:800" data-duha-now>' + state(now) + '</div>';
    h +=
      '<div class="window"><i style="inset-inline-start:' +
      X(t.duhaStart) +
      '%;width:' +
      (X(t.duhaEnd) - X(t.duhaStart)).toFixed(2) +
      '%"></i>' +
      (now > t.sunrise && now < t.dhuhr ? '<b style="inset-inline-start:' + X(now) + '%" data-duha-at></b>' : '') +
      '</div>';
    h +=
      '<div class="spread faint" style="font-size:11.5px;font-weight:700"><span>Sunrise ' +
      A.fmtTxt(t.sunrise) +
      '</span><span>Dhuhr ' +
      A.fmtTxt(t.dhuhr) +
      '</span></div>';
    h +=
      '<dl class="kv"><dt>Begins (sunrise + ' +
      S.offsets.ds +
      ' min)</dt><dd>' +
      A.fmtTxt(t.duhaStart) +
      '</dd><dt>Best time · late forenoon</dt><dd>' +
      A.fmtTxt(t.duhaBest) +
      '</dd><dt>Ends (' +
      S.offsets.de +
      ' min before Dhuhr)</dt><dd>' +
      A.fmtTxt(t.duhaEnd) +
      '</dd></dl></div>';
    h +=
      '<div class="sec"><h2>' +
      (k === A.today() ? A.T('Today') : A.fmtDate(k, 'short')) +
      '</h2></div><div class="card col"><div class="eyebrow">Rakʿahs prayed</div><div class="rak h-gold">' +
      [2, 4, 6, 8]
        .map(function (r) {
          return (
            '<button type="button" data-a="duha-rak" data-d="' +
            k +
            '" data-v="' +
            r +
            '" aria-pressed="' +
            (rak === r) +
            '">' +
            r +
            '</button>'
          );
        })
        .join('') +
      '</div><p class="faint small">Prayed in sets of two. Two suffice; the Prophet ﷺ is reported to have prayed four, and eight on the day of the Conquest.</p></div>';
    h +=
      '<div class="card pad0"><div class="list"><div class="set"><div class="grow"><div class="t">Remind me when it opens</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && S.notif.duha.on, 'notif-toggle', ' data-k="duha"') +
      '</div></div><div class="set"><div class="grow"><div class="t">Start after sunrise</div></div><div class="ctl">' +
      A.stepper(S.offsets.ds + ' min', 'offset', ' data-k="ds"') +
      '</div></div><div class="set"><div class="grow"><div class="t">End before Dhuhr</div></div><div class="ctl">' +
      A.stepper(S.offsets.de + ' min', 'offset', ' data-k="de"') +
      '</div></div></div></div>';
    h +=
      '<div class="card">' +
      A.said('muslim:720') +
      A.said('muslim:748') +
      '<div class="refs" style="margin-top:12px"><a href="https://sunnah.com/muslim:720" data-a="ext">' +
      ic('link', 'xs') +
      'Ṣaḥīḥ Muslim 720</a><a href="https://sunnah.com/muslim:748a" data-a="ext">' +
      ic('link', 'xs') +
      'Muslim 748</a><a href="https://islamqa.info/en/answers/22389" data-a="ext">' +
      ic('link', 'xs') +
      'IslamQA 22389 · timing</a>' +
      A.shareMark('h-muslim:720', 'Ḍuḥā', 'goldh') +
      '</div></div>';
    var phaseOf = function (ms) {
        return [t.sunrise, t.duhaStart, t.duhaEnd, t.dhuhr].filter(function (x) {
          return ms >= x;
        }).length;
      },
      drawn = phaseOf(now),
      today = A.today();
    return {
      html: h,
      title: 'Ḍuḥā',
      tab: 4,
      tick: function (el) {
        if (k !== today) return;
        var ms = Date.now(),
          line = $('[data-duha-now]', el),
          at = $('[data-duha-at]', el),
          text = state(ms);
        if (today !== A.today() || phaseOf(ms) !== drawn) {
          A.rerender();
          return;
        }
        if (at) at.style.insetInlineStart = X(ms) + '%';
        if (!line || line.dataset.duhaNow === text) return;
        line.dataset.duhaNow = text;
        line.textContent = text;
        if (A.localize) A.localize(line);
      }
    };
  };
  A.acts['duha-rak'] = function (el) {
    var k = el.dataset.d || A.today(),
      v = +el.dataset.v;
    if (!validDay(k) || [2, 4, 6, 8].indexOf(v) < 0) return;
    /* Ḍuḥā is logged once its time has opened, as a prayer is (taking one back is always fine) */
    if (S.loc && S.duha[k] !== v) {
      var td = A.pday(k);
      if (k > A.today() || (isFinite(td.duhaStart) && Date.now() < td.duhaStart)) {
        A.N.haptic('tick');
        A.toast(A.T('Ḍuḥā opens at') + ' ' + A.fmtTxt(td.duhaStart), 'clock');
        return;
      }
    }
    if (S.duha[k] === v) delete S.duha[k];
    else S.duha[k] = v;
    A.save();
    A.N.haptic('success');
    var f = A.checkBadges();
    if (f.length && S.prefs.progressNotices) A.toast(A.T(f[0].name), 'check');
    A.rerender();
  };
  A.acts.offset = function (el) {
    var k = el.dataset.k;
    S.offsets[k] = A.clamp(S.offsets[k] + +el.dataset.d * 5, 0, 60);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['notif-toggle'] = function (el) {
    var k = el.dataset.k;
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          if (S.notif[k]) S.notif[k].on = true;
          A.save();
          A.N.haptic('tick');
          A.rerender();
        }
      });
      return;
    }
    var o = S.notif[k];
    if (o && typeof o === 'object') o.on = !o.on;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };

  /* ================= location ================= */
  A.setLocation = function (loc, quiet) {
    S.loc = loc;
    if (S.travel.home && distKm(S.travel.home.lat, S.travel.home.lng, loc) < S.travel.km) {
      S.travel.dismissed = '';
      S.travel.dismissCount = 0;
      S.travel.dismissPlace = '';
    }
    if (!S.travel.home) S.travel.home = { name: loc.name, lat: loc.lat, lng: loc.lng };
    if (S.calc.auto && loc.cc) {
      S.calc.method = P.methodFor(loc.cc);
      S.calc.asr = ['PK', 'IN', 'BD', 'AF', 'AZ', 'UZ', 'TJ', 'KZ', 'KG', 'TM'].indexOf(loc.cc) >= 0 ? 'hanafi' : 'std';
    }
    A.save(true);
    if (!quiet) A.toast('Location set to ' + A.town(loc), 'pin');
  };
  // Distance can suggest the guide. Only an explicit choice for this Islamic day
  // (carrying through the night until Fajr for delayed Maghrib + ʿIshāʾ) changes the lesson or allows pairing.
  function travelDay() {
    if (!S.loc || !S.travel.day) return '';
    var today = A.today();
    if (S.travel.day === today) return today;
    var y = A.shift(today, -1);
    if (S.travel.day === y) {
      var t = A.pday(today);
      if (t && isFinite(t.fajr) && Date.now() < t.fajr) return y;
    }
    return '';
  }
  A.travelToday = function () {
    return !!travelDay();
  };
  function journeyLink(active, away) {
    if (!active && !away)
      return (
        '<button class="trv-quiet press" data-a="journey">' +
        ic('compass', 's') +
        '<span>Travel guide</span>' +
        ic('right', 'xs') +
        '</button>'
      );
    var town = '<bdi class="no-tr clamp1">' + esc(A.town(S.loc)) + '</bdi>';
    return (
      '<div class="card trv-card"><button class="trv-head press" type="button" data-a="journey"><span class="trv-dial">' +
      ic('compass') +
      '</span>' +
      '<span class="grow"><b>' +
      (active ? 'Travelling today' : 'Travelling?') +
      '</b><span class="trv-town">' +
      town +
      (active ? '<span>Until Fajr</span>' : '<span>' + A.fmtN(away.km) + (A.ar() ? ' كم' : ' km') + '</span>') +
      '</span></span>' +
      ic('right', 's') +
      '</button>' +
      (active ? pairButton(travelDay()) : '') +
      '</div>'
    );
  }
  function pairRoute(first, t) {
    function stop(k) {
      return (
        '<span class="trv-stop"><strong>' +
        A.T(P.NAMES[k]) +
        '</strong><bdi class="num">' +
        A.fmtT(t[k]) +
        '</bdi></span>'
      );
    }
    return '<div class="trv-route">' + stop(first) + '<i aria-hidden="true"></i>' + stop(pairs[first]) + '</div>';
  }
  var pairs = { dhuhr: 'asr', maghrib: 'isha' };
  function canPair(day, first) {
    if (
      !Object.prototype.hasOwnProperty.call(pairs, first) ||
      !A.travelToday() ||
      day !== travelDay() ||
      !S.prefs.trackPrayers ||
      !A.canLog(day, first)
    )
      return false;
    var t = A.pday(day),
      second = pairs[first],
      done = S.prayed[day] || {},
      end = first === 'dhuhr' ? t.maghrib : t.nextFajr;
    return (
      !done[second] &&
      !A.prayerExcused(day, second) &&
      Number.isFinite(t[first]) &&
      t[first] < t[second] &&
      t[second] < end &&
      Date.now() < end
    );
  }
  function pairName(first) {
    return first === 'dhuhr' ? 'Dhuhr + ʿAṣr' : 'Maghrib + ʿIshāʾ';
  }
  function pairButton(day) {
    var key = Object.keys(pairs).find(function (first) {
      return canPair(day, first);
    });
    return key
      ? '<button class="trv-pair press" type="button" data-a="travel-pair" data-k="' +
          key +
          '" data-d="' +
          day +
          '">' +
          pairRoute(key, A.pday(day)) +
          '<span class="trv-log">Log together</span></button>'
      : '';
  }
  A.acts['travel-pair'] = function (el) {
    var day = el.dataset.d,
      first = el.dataset.k;
    if (!canPair(day, first)) return A.rerender();
    var friday = first === 'dhuhr' && A.dow(day) === 5;
    A.confirm(
      pairName(first),
      friday
        ? 'Confirm you prayed Dhuhr and ʿAṣr together. This entry is for Dhuhr only, excluding Jumuʿah.'
        : 'Did you pray both together? You can undo each check separately.',
      'I prayed both',
      function () {
        if (!canPair(day, first)) return A.rerender();
        var log = S.prayed[day] || (S.prayed[day] = {}),
          now = Date.now();
        if (!log[first]) log[first] = now;
        log[pairs[first]] = now;
        A.save(true);
        A.N.haptic('success');
        A.rerender();
      }
    );
  };
  A.acts.journey = function () {
    if (!S.loc) return;
    var active = A.travelToday(),
      day = A.today(),
      away = A.travelling();
    var sh = A.sheet(
      'Travel guide',
      '<div class="col trv-guide"><div class="trv-top"><a class="trv-place press" href="#/location">' +
        ic('pin', 's') +
        '<span class="grow"><b class="no-tr">' +
        esc(A.town(S.loc)) +
        '</b>' +
        (active ? '<small>' + A.T('Travel mode ends at Fajr.') + '</small>' : '') +
        '</span></a><button class="btn ' +
        (active ? 'sec' : 'pri') +
        ' sm" type="button" data-trip>' +
        (active ? 'End travel mode' : 'Travelling today') +
        '</button></div>' +
        '<div class="card col trv-card"><div class="trv-rule"><b>Joining</b><span>When permitted, pray each pair in order, in either prayer’s time. Fajr stands alone.</span></div>' +
        pairRoute('dhuhr', A.pday(day)) +
        pairRoute('maghrib', A.pday(day)) +
        '<div class="trv-rule"><b>Shortening</b><span>When shortening, pray Dhuhr, ʿAṣr and ʿIshāʾ as two each. Fajr stays two and Maghrib three. Follow a resident imam in full.</span></div>' +
        '<small class="muted">Al-Bukhārī 1081, 1107 · Abū Dāwūd 1220</small></div>' +
        '<a class="row trv-place press" href="#/qibla">' +
        ic('qibla', 's') +
        '<span class="grow">Find the qibla</span>' +
        ic('right', 's') +
        '</a>' +
        (away && !active && S.travel.dismissed !== day
          ? '<button class="btn ghost" type="button" data-stay>Not travelling today</button>'
          : '') +
        (away ? '<button class="btn ghost" data-a="travel-home" type="button">I live here now</button>' : '') +
        '</div>',
      { cls: 'ample' }
    );
    function chooseTravel(enable) {
      sh.close(true);
      if (day !== A.today()) return A.rerender();
      S.travel.day = enable ? day : '';
      S.travel.dismissed = enable ? '' : day;
      if (enable) {
        S.travel.dismissCount = 0;
        S.travel.dismissPlace = '';
      } else if (!active && S.loc) {
        var place = A.town(S.loc);
        S.travel.dismissCount = S.travel.dismissPlace === place ? (S.travel.dismissCount || 0) + 1 : 1;
        S.travel.dismissPlace = place;
      }
      A.save(true);
      A.rerender();
      var control = document.querySelector('[data-a="journey"]');
      if (control) control.scrollIntoView({ block: 'nearest' });
    }
    $('[data-trip]', sh.el).onclick = function () {
      chooseTravel(!active);
    };
    var stay = $('[data-stay]', sh.el);
    if (stay)
      stay.onclick = function () {
        chooseTravel(false);
      };
    sh.el.querySelectorAll('a,[data-a="travel-home"]').forEach(function (b) {
      b.addEventListener('click', function () {
        sh.close(true);
      });
    });
  };
  if (A.addAr)
    A.addAr({
      'Travel guide': 'دليل السفر',
      'Log together': 'تسجيل الجمع',
      'When permitted, pray each pair in order, in either prayer’s time. Fajr stands alone.':
        'عند جواز الجمع صلِّ الصلاتين بالترتيب في وقت إحداهما. ولا يُجمع الفجر.',
      'Travelling today': 'على سفر اليوم',
      'Travelling?': 'هل أنت على سفر؟',
      'End travel mode': 'إنهاء وضع السفر',
      'Dhuhr + ʿAṣr': 'الظهر والعصر',
      'Maghrib + ʿIshāʾ': 'المغرب والعشاء',
      'I prayed both': 'صلّيت الصلاتين',
      'Did you pray both together? You can undo each check separately.':
        'هل جمعت بين الصلاتين؟ يمكنك إلغاء تسجيل كل صلاة على حدة.',
      'Confirm you prayed Dhuhr and ʿAṣr together. This entry is for Dhuhr only, excluding Jumuʿah.':
        'هل صلّيت الظهر والعصر جمعًا؟ هذا التسجيل للظهر فقط دون صلاة الجمعة.',
      'Follow the travel ruling you trust.': 'اتّبع فتوى من تثق بعلمه في السفر.',
      Shortening: 'القصر',
      Joining: 'الجمع',
      'When shortening, pray Dhuhr, ʿAṣr and ʿIshāʾ as two each. Fajr stays two and Maghrib three. Follow a resident imam in full.':
        'عند القصر تصلّي الظهر والعصر والعشاء ركعتين لكل صلاة. ويبقى الفجر ركعتين والمغرب ثلاثًا. وأتمّ خلف الإمام المقيم.',
      'Find the qibla': 'اتجاه القبلة',
      'Travel mode ends at Fajr.': 'ينتهي وضع السفر عند الفجر.',
      'Al-Bukhārī 1081, 1107 · Abū Dāwūd 1220': 'البخاري ١٠٨١، ١١٠٧ · أبو داود ١٢٢٠'
    });

  A.travelling = function () {
    var t = S.travel,
      h = t && t.home;
    if (!t || !t.on || !h || !S.loc) return null;
    var km = distKm(h.lat, h.lng, S.loc);
    return km >= t.km ? { km: Math.round(km), from: h.name } : null;
  };
  A.SHORT = { dhuhr: 1, asr: 1, isha: 1 };
  function distKm(lat, lng, c) {
    var dLat = ((c.lat - lat) * Math.PI) / 180,
      dLng = ((c.lng - lng) * Math.PI) / 180,
      a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat * Math.PI) / 180) * Math.cos((c.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 12742 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  /* Place names: a listed city within 30 km wins ("Ilorin", not the geocoder's "Ilorin town");
     otherwise administrative suffixes are trimmed from the geocoder's name. */
  var SUFFIX =
    /\s+(city|town|municipality|metropolitan municipality|metropolis|local government area|lga|district|urban|municipal council|city council)$/i;
  A.placeName = function (raw, lat, lng) {
    var nb = nearest(lat, lng);
    if (nb.c && nb.km < 30) return nb.c.name;
    var n = String(raw || '')
        .replace(/^city of\s+/i, '')
        .trim(),
      t = n.replace(SUFFIX, '').trim();
    if (t) n = t;
    return n || (nb.km < 40 ? nb.c.name : lat.toFixed(3) + ', ' + lng.toFixed(3));
  };
  function nearest(lat, lng) {
    var best = null,
      bd = 1e9;
    window.CITIES.forEach(function (c) {
      var d = distKm(lat, lng, c);
      if (d < bd) {
        bd = d;
        best = c;
      }
    });
    return { c: best, km: bd };
  }
  A.locateMe = function (cb) {
    var finish = function (r) {
      if (!r || r.error) {
        var why = r && r.error;
        A.toast(
          why === 'denied'
            ? window.ADHKAR_DESKTOP
              ? 'Location is turned off in Windows. Search your city below or enable it in Settings.'
              : 'Location permission was denied'
            : why === 'off'
              ? 'Turn on location services and try again'
              : 'Could not get your location',
          'pin'
        );
        cb && cb(false, why);
        return;
      }
      var nb = nearest(r.lat, r.lng);
      var name = A.placeName(r.name, r.lat, r.lng);
      A.setLocation({
        name: name,
        country: r.country || (nb.km < 400 ? nb.c.country : ''),
        cc: r.cc || (nb.km < 400 ? nb.c.cc : ''),
        lat: +r.lat.toFixed(5),
        lng: +r.lng.toFixed(5),
        tz: '',
        src: 'gps'
      });
      cb && cb(true);
    };
    window.__native.onLocation = function (json) {
      var r;
      try {
        r = typeof json === 'string' ? JSON.parse(json) : json;
      } catch (e) {
        r = null;
      }
      finish(r);
    };
    if (A.N.location()) return;
    if (!navigator.geolocation) {
      finish(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      function (p) {
        finish({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      function (e) {
        finish({ error: e.code === 1 ? 'denied' : 'fail' });
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }
    );
  };
  /* Travel: when the location came from GPS, quietly re-check it on open (at most every 30 min) and move it if you are 25 km away or more. */
  var lastQuiet = 0;
  A.autoLocate = function () {
    if (!A.N.has || !S.loc || S.loc.src !== 'gps' || !S.prefs.autoLoc) return;
    if (Date.now() - Math.max(lastQuiet, S.loc.checked || 0) < 30 * MIN) return;
    var prev = window.__native.onLocation,
      requested = S.loc;
    lastQuiet = Date.now();
    window.__native.onLocation = function (json) {
      window.__native.onLocation = prev;
      // A manual choice made while the GPS request was in flight takes precedence.
      if (requested !== S.loc || !S.prefs.autoLoc) return;
      var r;
      try {
        r = typeof json === 'string' ? JSON.parse(json) : json;
      } catch (e) {
        r = null;
      }
      if (
        !r ||
        r.error ||
        !Number.isFinite(r.lat) ||
        !Number.isFinite(r.lng) ||
        Math.abs(r.lat) > 90 ||
        Math.abs(r.lng) > 180
      )
        return;
      S.loc.checked = Date.now();
      var km = distKm(S.loc.lat, S.loc.lng, { lat: r.lat, lng: r.lng });
      if (km < 25) {
        A.save();
        return;
      }
      var nb = nearest(r.lat, r.lng),
        name = A.placeName(r.name, r.lat, r.lng);
      A.setLocation(
        {
          name: name,
          country: r.country || (nb.km < 400 ? nb.c.country : ''),
          cc: r.cc || (nb.km < 400 ? nb.c.cc : ''),
          lat: +r.lat.toFixed(5),
          lng: +r.lng.toFixed(5),
          tz: '',
          src: 'gps',
          checked: Date.now()
        },
        true
      );
      A.toast('You are in ' + name + '. Prayer times updated.', 'pin');
      A.rerender();
    };
    if (A.N.call('locateQuiet') !== true) window.__native.onLocation = prev;
  };

  /* Complete list grouped by country (sticky headers); search folds accents ("malmo" → Malmö). */
  var SORTED = null,
    sortedLang,
    LANDS = null;
  /* a country's name in the reader's own language, from the device itself */
  function landOf(c) {
    if (!A.ar() || !c.cc) return c.country;
    try {
      LANDS = LANDS || new Intl.DisplayNames(['ar'], { type: 'region' });
      return LANDS.of(c.cc) || c.country;
    } catch (e) {
      return c.country;
    }
  }
  A.landOf = landOf;
  function sorted() {
    if (!SORTED || sortedLang !== S.prefs.lang) {
      sortedLang = S.prefs.lang;
      SORTED = window.CITIES.map(function (c, i) {
        c.i = i;
        c.f = A.fold(c.name + ' ' + c.country + ' ' + (c.ar || '') + (A.ar() ? ' ' + landOf(c) : ''));
        return c;
      })
        .slice()
        .sort(function (a, b) {
          return a.country.localeCompare(b.country) || a.name.localeCompare(b.name);
        });
    }
    return SORTED;
  }
  function row(c, ob, extra) {
    return (
      '<button type="button" class="li" data-a="pick-city" data-i="' +
      c.i +
      '"' +
      (ob ? ' data-ob="1"' : '') +
      '><span class="badge b-s h-sand">' +
      ic('pin', 's') +
      '</span><div class="grow"><div class="t">' +
      esc(A.town(c)) +
      '</div><div class="s">' +
      esc(extra || landOf(c)) +
      '</div></div></button>'
    );
  }
  var cityTok = 0;
  A.cityByIndex = function (i) {
    return window.CITIES[i] || A.extraCity(i - window.CITIES.length);
  };
  var worldOpen = false;
  A.acts['city-all'] = function (el) {
    worldOpen = true;
    A.N.haptic('tick');
    el.parentNode.innerHTML = A.cityList('');
  };
  A.cityList = function (q, onboarding) {
    var f = A.fold((q || '').trim()),
      list = sorted().filter(function (c) {
        return !f || c.f.indexOf(f) >= 0;
      }),
      h = '',
      last = '';
    if (f) {
      list = A.matchCities(q, list);
      if (list.length)
        return list
          .map(function (c) {
            return row(c, onboarding);
          })
          .join('');
    }
    if (!list.length)
      return '<div class="empty"><p>No match. Try a nearby major city, use your current location, or enter coordinates.</p></div>';
    if (!f && S.loc) {
      var near = [];
      list.forEach(function (c) {
        var km = distKm(S.loc.lat, S.loc.lng, c);
        if (near.length === 4 && km >= near[3][1]) return;
        var i = near.length;
        while (i && near[i - 1][1] > km) i--;
        near.splice(i, 0, [c, km]);
        if (near.length > 4) near.pop();
      });
      h +=
        '<div class="lhead">Nearby</div>' +
        near
          .map(function (x) {
            return row(x[0], onboarding, landOf(x[0]) + ' · ' + A.fmtN(Math.round(x[1])) + ' km');
          })
          .join('');
      /* the whole world is searched by name; to look through it, one press */
      if (!onboarding && !worldOpen)
        return (
          h +
          '<button type="button" class="li cl-all" data-a="city-all"><span class="badge b-s">' +
          ic('globe', 's') +
          '</span><div class="grow"><div class="t">' +
          esc(A.ar() ? 'كل البلدان' : 'All countries') +
          '</div></div>' +
          ic('down', 'xs') +
          '</button>'
        );
    }
    /* the first screenful paints at once; the rest arrives as the list is scrolled towards it */
    function entry(c) {
      var x = '';
      if (c.country !== last) {
        x += '<div class="lhead">' + esc(landOf(c)) + '</div>';
        last = c.country;
      }
      return x + row(c, onboarding);
    }
    var n = 0;
    while (n < Math.min(60, list.length)) h += entry(list[n++]);
    if (n < list.length) {
      var tok = 'lm' + ++cityTok;
      h += '<div class="lmore" id="' + tok + '"></div>';
      requestAnimationFrame(function () {
        var m = document.getElementById(tok);
        if (!m) return;
        var io = new IntersectionObserver(
          function (es) {
            if (!m.isConnected) return io.disconnect();
            if (!es[es.length - 1].isIntersecting) return;
            var chunk = '',
              end = Math.min(n + 60, list.length);
            while (n < end) chunk += entry(list[n++]);
            m.insertAdjacentHTML('beforebegin', chunk);
            io.unobserve(m);
            if (n < list.length) io.observe(m);
            else {
              io.disconnect();
              m.remove();
            }
          },
          { rootMargin: '1400px 0px' }
        );
        io.observe(m);
      });
    }
    return h;
  };
  var geoSeq = 0,
    geoTimer = 0,
    geoResults = [];
  function renderGeo(list) {
    if (!list || !list.length) return '';
    return (
      '<div class="lhead">' +
      esc(A.ar() ? 'نتائج البحث العالمية' : 'Online matches') +
      '</div>' +
      list
        .map(function (g, i) {
          var sub = [g.admin1, g.country].filter(Boolean).join(' · ');
          return (
            '<button type="button" class="li" data-a="pick-geo" data-gi="' +
            i +
            '"><span class="badge b-s h-gold">' +
            ic('pin', 's') +
            '</span><div class="grow"><div class="t">' +
            esc(g.name) +
            '</div><div class="s">' +
            esc(sub || g.lat.toFixed(3) + ', ' + g.lng.toFixed(3)) +
            '</div></div></button>'
          );
        })
        .join('')
    );
  }
  if (window.__native) {
    window.__native.onGeocode = function (seq, json) {
      if (seq !== geoSeq) return;
      var cl = document.getElementById('cl'),
        q = document.getElementById('cq');
      if (!cl || !q || q.value.trim().length < 2) return;
      var parsed;
      try {
        parsed = typeof json === 'string' ? JSON.parse(json) : json;
      } catch (e) {
        parsed = null;
      }
      var raw = (parsed && parsed.results) || [];
      geoResults = raw
        .filter(function (x) {
          return x && x.name && isFinite(x.latitude) && isFinite(x.longitude);
        })
        .map(function (x) {
          return {
            name: String(x.name),
            admin1: String(x.admin1 || ''),
            country: String(x.country || ''),
            cc: String(x.country_code || ''),
            lat: +Number(x.latitude).toFixed(5),
            lng: +Number(x.longitude).toFixed(5),
            tz: String(x.timezone || '')
          };
        });
      var existing = cl.querySelector('.geo-wrap');
      if (existing) existing.remove();
      if (!geoResults.length) return;
      var empty = cl.querySelector('.empty');
      if (empty) empty.remove();
      cl.insertAdjacentHTML('beforeend', '<div class="geo-wrap">' + renderGeo(geoResults) + '</div>');
    };
  }
  function queueGeocode(val) {
    clearTimeout(geoTimer);
    geoResults = [];
    var term = (val || '').trim();
    if (term.length < 2 || !(window.DeskBridge && window.DeskBridge.deskGeocode)) return;
    var mySeq = ++geoSeq;
    geoTimer = setTimeout(function () {
      try {
        window.DeskBridge.deskGeocode(term, A.ar(), mySeq);
      } catch (e) {}
    }, 320);
  }
  A.V.location = function () {
    worldOpen = false;
    var h =
      (S.profile.onboarded ? A.back('Back') : '') +
      '<header class="top"><div class="tt"><div class="eyebrow">For prayer times & qibla</div><h1>Location</h1></div></header>';
    if (S.loc)
      h +=
        '<div class="card row"><div class="badge h-gold">' +
        ic('pin') +
        '</div><div class="grow"><div style="font-weight:800">' +
        esc(A.town(S.loc)) +
        '</div><div class="faint small">' +
        (S.loc.country ? esc(landOf(S.loc)) + ' · ' : '') +
        S.loc.lat.toFixed(3) +
        ', ' +
        S.loc.lng.toFixed(3) +
        (S.loc.src === 'gps' ? ' · GPS' : '') +
        '</div></div></div>';
    h +=
      (S.profile.onboarded ? A.compareLink() : '') +
      '<button type="button" class="btn pri wide" data-a="locate">' +
      ic('locate', 's') +
      'Use my current location</button><div id="locHelp" hidden></div><button type="button" class="btn ghost" data-a="coords">Enter coordinates</button>';
    h +=
      '<label class="search">' +
      ic('search', 's') +
      '<input id="cq" type="search" placeholder="' +
      esc(
        window.ADHKAR_DESKTOP
          ? A.ar()
            ? 'اكتب اسم مدينتك أو بلدتك أو منطقتك'
            : 'Type your city, town, or location'
          : 'Search ' + A.cityTotal.toLocaleString('en') + ' cities or countries'
      ) +
      '" autocomplete="off" aria-label="Search cities"></label><div class="card pad0" style="overflow:visible"><div class="list" id="cl">' +
      A.cityList('') +
      '</div></div>';
    return {
      html: h,
      title: 'Location',
      tab: S.profile.onboarded ? 4 : -1,
      bare: !S.profile.onboarded,
      mount: function (el) {
        var q = $('#cq', el);
        A.loadCities(q, function () {
          if (q.value) {
            $('#cl', el).innerHTML = A.cityList(q.value);
            queueGeocode(q.value);
          }
        });
        q.addEventListener(
          'input',
          A.cityInput(q, function () {
            $('#cl', el).innerHTML = A.cityList(q.value);
            queueGeocode(q.value);
          })
        );
      }
    };
  };
  A.acts.locate = function (el) {
    el.innerHTML = '<span class="spin"></span>Locating…';
    el.disabled = true;
    A.locateMe(function (ok, why) {
      if (ok) {
        if (A.route().name === 'location') A.goBack('#/salah');
        else A.rerender();
      } else {
        el.disabled = false;
        el.innerHTML = ic('locate', 's') + 'Try again';
        if (window.ADHKAR_DESKTOP && (why === 'denied' || why === 'off')) {
          var help = document.getElementById('locHelp');
          if (help) {
            help.hidden = false;
            help.className = 'card row';
            help.innerHTML =
              '<div class="grow"><div style="font-weight:700">' +
              esc(A.ar() ? 'خدمة الموقع متوقفة في ويندوز' : 'Windows location access is off') +
              '</div><div class="faint small">' +
              esc(
                A.ar()
                  ? 'فعّلها من إعدادات ويندوز، أو اكتب مدينتك أو منطقتك مباشرة في مربع البحث أدناه.'
                  : 'Turn it on in Windows Settings, or simply type your city or town in the search box below.'
              ) +
              '</div></div><button type="button" class="btn ghost sm" data-a="win-loc-settings">' +
              esc(A.ar() ? 'إعدادات الموقع' : 'Open settings') +
              '</button>';
          }
          var q = document.getElementById('cq');
          if (q)
            try {
              q.focus();
            } catch (e) {}
        }
      }
    });
  };
  A.acts['win-loc-settings'] = function () {
    if (window.DeskBridge && window.DeskBridge.openLocationSettings) window.DeskBridge.openLocationSettings();
  };
  A.acts['pick-geo'] = function (el) {
    var g = geoResults[+el.dataset.gi];
    if (!g) return;
    A.setLocation({
      name: g.name,
      country: g.country,
      cc: g.cc,
      lat: g.lat,
      lng: g.lng,
      tz: g.tz || '',
      src: 'city'
    });
    A.N.haptic('success');
    A.goBack('#/salah');
  };
  A.acts['pick-city'] = function (el) {
    var c = A.cityByIndex(+el.dataset.i);
    if (!c) return;
    A.setLocation(
      {
        name: c.name,
        ar: c.ar || '',
        country: c.country,
        cc: c.cc,
        lat: c.lat,
        lng: c.lng,
        tz: c.tz,
        src: 'city'
      },
      !!el.dataset.ob
    );
    A.N.haptic('success');
    if (el.dataset.ob) {
      A.rerender();
      return;
    }
    A.goBack('#/salah');
  };
  A.acts.coords = function () {
    A.sheet(
      'Coordinates',
      '<div class="grid2"><div class="field"><label for="la">Latitude</label><input class="input" id="la" inputmode="decimal" placeholder="21.4225"></div><div class="field"><label for="lo">Longitude</label><input class="input" id="lo" inputmode="decimal" placeholder="39.8262"></div></div><div class="field"><label for="ln">Name</label><input class="input" id="ln" placeholder="Home"></div><button type="button" class="btn pri wide" id="lok">Save</button>',
      {
        mount: function (el, o) {
          $('#lok', el).addEventListener('click', function () {
            var la = parseFloat($('#la', el).value),
              lo = parseFloat($('#lo', el).value);
            if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) {
              A.toast('Enter valid coordinates');
              return;
            }
            var nb = nearest(la, lo);
            A.setLocation({
              name: $('#ln', el).value.trim() || (nb.km < 40 ? nb.c.name : la.toFixed(3) + ', ' + lo.toFixed(3)),
              country: nb.km < 400 ? nb.c.country : '',
              cc: nb.km < 400 ? nb.c.cc : '',
              lat: la,
              lng: lo,
              tz: '',
              src: 'manual'
            });
            o.close();
            A.rerender();
          });
        }
      }
    );
  };
  if (S.loc && S.loc.src === 'gps' && isFinite(S.loc.lat)) {
    var nm = A.placeName(S.loc.name, S.loc.lat, S.loc.lng);
    if (nm !== S.loc.name) {
      S.loc.name = nm;
      S.loc.ar = '';
      A.save();
    }
  }

  /* ================= make-up prayers (qaḍāʾ) =================
     A private count of prayers owed. Praying one lowers the count; no streaks, no pressure. */
  var QK = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  A.qadaTotal = function () {
    var q = S.qada;
    return QK.reduce(function (a, k) {
      return a + (q[k] || 0);
    }, 0);
  };
  A.V.qada = function () {
    var q = S.qada,
      owed = A.qadaTotal(),
      made = q.made || 0,
      all = owed + made,
      f = all ? made / all : 0;
    var h =
      A.back('Ṣalāh', '#/salah') +
      '<header class="top"><div class="tt"><div class="eyebrow">Qaḍāʾ</div><h1>Make-up prayers</h1></div></header>';
    h +=
      '<div class="card col qd-hero"><div class="row" style="gap:16px">' +
      A.ring(f, 84, owed ? '<b class="num">' + A.fmtN(owed) + '</b><span>owed</span>' : ic('check')) +
      '<div class="grow"><div style="font-weight:700;font-size:17px">' +
      (owed ? A.plural(owed, 'prayer') + ' to make up' : all ? 'All made up, alḥamdulillāh' : 'Nothing recorded') +
      '</div><div class="muted small" style="margin-top:4px">' +
      (made ? A.fmtN(made) + ' made up so far.' : 'Add the prayers you missed, then log each one as you pray it.') +
      '</div></div></div></div>';
    h +=
      '<div class="sec"><h2>By prayer</h2></div><div class="card pad0"><div class="list">' +
      QK.map(function (k) {
        return (
          '<div class="set qd-row"><div class="grow"><div class="t">' +
          P.NAMES[k] +
          '</div></div><div class="ctl qd-ctl"><button type="button" class="ib ghost" data-a="qd-add" data-k="' +
          k +
          '" data-n="-1" aria-label="One fewer ' +
          P.NAMES[k] +
          ' owed"' +
          (q[k] ? '' : ' disabled') +
          '>' +
          ic('minus', 's') +
          '</button><span class="num">' +
          (q[k] || 0) +
          '</span><button type="button" class="ib ghost" data-a="qd-add" data-k="' +
          k +
          '" data-n="1" aria-label="One more ' +
          P.NAMES[k] +
          ' owed">' +
          ic('plus', 's') +
          '</button>' +
          (q[k] ? '<button type="button" class="btn sec sm" data-a="qd-pray" data-k="' + k + '">Prayed</button>' : '') +
          '</div></div>'
        );
      }).join('') +
      '</div></div>';
    h +=
      '<div class="sec"><h2>Add missed days</h2></div><div class="card col"><p class="muted small">Adds one of each prayer per day.</p><div class="row" style="gap:8px;flex-wrap:wrap">' +
      [1, 7, 30, 365]
        .map(function (d) {
          return (
            '<button type="button" class="chip" data-a="qd-days" data-d="' +
            d +
            '">+ ' +
            (d === 365 ? '1 year' : A.plural(d, 'day')) +
            '</button>'
          );
        })
        .join('') +
      '</div></div>';
    h += '';
    if (all) h += '<button type="button" class="btn ghost wide" data-a="qd-reset">Clear the record</button>';
    return { html: h, title: 'Make-up prayers', tab: 4 };
  };
  A.acts['qd-add'] = function (el) {
    var k = el.dataset.k;
    S.qada[k] = Math.max(0, (S.qada[k] || 0) + +el.dataset.n);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  var lastQada = '';
  A.acts['qd-pray'] = function (el) {
    var k = el.dataset.k;
    if (!S.qada[k]) return;
    S.qada[k]--;
    S.qada.made = (S.qada.made || 0) + 1;
    lastQada = k;
    A.save();
    A.N.haptic('success');
    A.fx.click();
    A.toast(
      P.NAMES[k] + ' made up. May Allah accept it.',
      'check',
      '<button type="button" class="btn sec sm" data-a="qd-undo">' + A.T('Undo') + '</button>'
    );
    A.rerender();
  };
  A.acts['qd-undo'] = function () {
    if (!lastQada) return;
    var k = lastQada;
    lastQada = '';
    S.qada[k] = (S.qada[k] || 0) + 1;
    S.qada.made = Math.max(0, (S.qada.made || 0) - 1);
    A.save();
    $('#toast').classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['qd-days'] = function (el) {
    var d = +el.dataset.d;
    QK.forEach(function (k) {
      S.qada[k] = (S.qada[k] || 0) + d;
    });
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['qd-reset'] = function () {
    A.confirm(
      'Clear the record?',
      'Owed and made-up counts return to zero.',
      'Clear',
      function () {
        S.qada = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, made: 0 };
        A.save();
        A.rerender();
      },
      true
    );
  };
  if (S.loc && !S.travel.home) {
    S.travel.home = { name: S.loc.name, lat: S.loc.lat, lng: S.loc.lng };
    A.save();
  }
})();
