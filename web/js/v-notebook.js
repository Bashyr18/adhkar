/* Separate from A.S, sync, search, reminders, and the plain JSON backup.
   Each shared copy has a fresh salt, independent password and purpose.
   Personal habits stay inside the encrypted vault only and are never shared. */
(function () {
  'use strict';
  var A = window.A,
    slot = 'adhkar.private.v1',
    biometricSlot = 'adhkar.private.bio.v1', // only the public salt of the opted-in notebook
    biometricNo = 'adhkar.private.nobio', // they said no once: the offer is no longer ticked for them
    vault = 'ADK1',
    shared = 'ADKITEM1',
    DOW_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    DOW_AR = ['أح', 'اث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
  // Keep unfinished writing across a screen lock, encrypted in memory only.
  var draft;
  function txt(en, ar) {
    return A.ar() ? ar : en;
  }
  function title() {
    return txt('Private notebook', 'دفتري الخاص');
  }
  function label(kind) {
    return kind === 'will'
      ? txt('Waṣiyyah', 'الوصية')
      : kind === 'note'
        ? txt('Private notes', 'ملاحظات خاصة')
        : txt('Reflections', 'تأملات يومية');
  }
  function bytes(str) {
    return new TextEncoder().encode(str);
  }
  function random(n) {
    return crypto.getRandomValues(new Uint8Array(n));
  }
  function uid() {
    return Array.from(random(8), function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  }
  function pack(data) {
    var u = new Uint8Array(data),
      s = '';
    for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(s);
  }
  function unpack(s) {
    return Uint8Array.from(atob(s), function (c) {
      return c.charCodeAt(0);
    });
  }
  async function derive(pass, salt, forEnrollment) {
    var seed = await crypto.subtle.importKey('raw', bytes(pass), 'PBKDF2', false, [
      forEnrollment ? 'deriveBits' : 'deriveKey'
    ]);
    var spec = { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: 600000 };
    if (forEnrollment) return new Uint8Array(await crypto.subtle.deriveBits(spec, seed, 256));
    return crypto.subtle.deriveKey(spec, seed, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function importKey(raw) {
    if (raw.length !== 32) throw Error();
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function seal(type, value, key, salt) {
    var iv = random(12),
      data = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv, additionalData: bytes(type) },
        key,
        bytes(JSON.stringify(value))
      );
    return [type, pack(salt), pack(iv), pack(data)].join('.');
  }
  async function open(type, raw, pass, existingKey) {
    var parts = raw.split('.');
    if (parts.length !== 4 || parts[0] !== type || parts[1].length !== 24 || parts[2].length !== 16) throw Error();
    var salt = unpack(parts[1]),
      iv = unpack(parts[2]);
    if (salt.length !== 16 || iv.length !== 12) throw Error();
    var key = existingKey || (await derive(pass, salt));
    var plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, additionalData: bytes(type) },
      key,
      unpack(parts[3])
    );
    return { key: key, salt: salt, value: JSON.parse(new TextDecoder().decode(plain)) };
  }
  function validDay(d) {
    return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
  }
  function validNote(x) {
    return (
      x &&
      typeof x === 'object' &&
      !Array.isArray(x) &&
      (x.kind === 'day' || x.kind === 'note' || x.kind === 'will') &&
      typeof x.text === 'string' &&
      x.text.length <= 12000 &&
      validDay(x.day)
    );
  }
  function validHabit(h) {
    return (
      h &&
      typeof h === 'object' &&
      !Array.isArray(h) &&
      typeof h.id === 'string' &&
      h.id.length > 0 &&
      h.id.length <= 48 &&
      typeof h.name === 'string' &&
      h.name.trim().length > 0 &&
      h.name.length <= 80 &&
      validDay(h.created) &&
      Array.isArray(h.days) &&
      h.days.length <= 2000 &&
      h.days.every(validDay)
    );
  }
  function parseVault(raw) {
    if (Array.isArray(raw) && raw.every(validNote)) return { entries: raw, habits: [] };
    if (
      raw &&
      typeof raw === 'object' &&
      !Array.isArray(raw) &&
      Array.isArray(raw.entries) &&
      raw.entries.every(validNote) &&
      Array.isArray(raw.habits) &&
      raw.habits.every(validHabit)
    )
      return { entries: raw.entries, habits: raw.habits };
    throw Error();
  }
  function serializeVault(v) {
    return v.habits.length ? { v: 2, entries: v.entries, habits: v.habits } : v.entries;
  }
  function cloneHabits(list) {
    return list.map(function (h) {
      return { id: h.id, name: h.name, created: h.created, days: h.days.slice() };
    });
  }
  function weekDays(today) {
    var out = [];
    for (var i = 6; i >= 0; i--) out.push(A.shift(today, -i));
    return out;
  }
  function dayShort(day) {
    return (A.ar() ? DOW_AR : DOW_EN)[A.dow(day)];
  }
  function dayMap(days) {
    var m = {};
    for (var i = 0; i < days.length; i++) m[days[i]] = true;
    return m;
  }
  function btn(action, name, style, extra) {
    return (
      '<button type="button" class="btn ' +
      (style || 'sec') +
      '" data-nb="' +
      action +
      '"' +
      (extra || '') +
      '>' +
      name +
      '</button>'
    );
  }
  function small(t) {
    return '<p class="muted small">' + t + '</p>';
  }
  function input(id, name, again) {
    return (
      '<label class="field">' +
      name +
      '<input class="input" dir="auto" id="' +
      id +
      '" type="password" maxlength="256" autocomplete="' +
      (again ? 'new-password' : 'current-password') +
      '"></label>'
    );
  }
  function textInput(id, name, value, placeholder) {
    return (
      '<label class="field">' +
      name +
      '<input class="input" dir="auto" id="' +
      id +
      '" type="text" maxlength="80" autocomplete="off" placeholder="' +
      A.esc(placeholder || '') +
      '" value="' +
      A.esc(value || '') +
      '"></label>'
    );
  }
  function area(id, name, value, read) {
    return (
      '<label class="field">' +
      name +
      '<textarea class="input" dir="auto" rows="' +
      (id === 'note' ? 8 : 4) +
      '" id="' +
      id +
      '" autocapitalize="off" autocomplete="off" spellcheck="false" ' +
      (read ? 'readonly' : 'maxlength="' + (id === 'note' ? 12000 : 1500000) + '"') +
      '>' +
      A.esc(value || '') +
      '</textarea></label>'
    );
  }
  function passwords(creating) {
    return (
      input('pass', txt('Password', 'كلمة المرور'), creating) +
      (creating
        ? input('again', txt('Repeat password', 'أعد كلمة المرور'), true) +
          small(txt('Use 6–12 characters.', 'استخدم من ٦ إلى ١٢ حرفًا.'))
        : '')
    );
  }
  A.notebookLink = function () {
    return (
      '<a class="card row press no-tr" href="#/notebook"><span class="badge s h-gold">' +
      A.icon('shield', 's') +
      '</span><span class="grow"><b>' +
      title() +
      '</b><span class="muted small" style="display:block">' +
      label('day') +
      ' · ' +
      label('note') +
      ' · ' +
      label('will') +
      ' · ' +
      txt('Habits', 'عاداتي') +
      '</span></span>' +
      A.icon('right', 's') +
      '</a>'
    );
  };
  function biometricType() {
    try {
      var bridge = window.AndroidBridge;
      if (bridge && bridge.notebookBio && bridge.notebookBioType) {
        var type = bridge.notebookBioType();
        if (type === 'face' || type === 'touch' || type === 'strong') return type;
      }
    } catch (e) {}
    return '';
  }
  function biometricName(type) {
    return type === 'face' ? 'Face ID' : type === 'touch' ? 'Touch ID' : txt('biometrics', 'البصمة');
  }
  function forgetBiometrics() {
    try {
      if (window.AndroidBridge && window.AndroidBridge.notebookBio)
        window.AndroidBridge.notebookBio('clear', '', '', '', false);
    } catch (e) {}
    localStorage.removeItem(biometricSlot);
  }
  A.eraseNotebook = function () {
    localStorage.removeItem(slot);
    localStorage.removeItem(biometricNo);
    if (window.__native && window.__native.lockNotebook) window.__native.lockNotebook();
    draft = null;
    forgetBiometrics();
  };
  A.V.notebook = function () {
    var root,
      session,
      snapshot,
      pendingBio,
      bioType,
      bioEnabled,
      timer,
      epoch = 0,
      busy = false,
      current = -1,
      kind,
      section = '',
      addingHabit = false,
      editingHabit = null,
      undo = null,
      live = false,
      /* a prompt was shown since the notebook was last open: it is not raised again by itself */
      asked = false,
      askTimer = 0;
    var cancel = btn('home', txt('Cancel', 'إلغاء'), 'ghost'),
      lock = btn('lock', txt('Lock', 'قفل'), 'ghost nb-lock');
    function get(id) {
      return root.querySelector('#' + id);
    }
    function render(body, opts) {
      opts = opts || {};
      var y = opts.keepScroll ? window.scrollY : 0;
      root.innerHTML = '<p role="alert" class="small gold nb-error" id="nbError"></p>' + body;
      if (opts.keepScroll) window.scrollTo(0, y);
      else window.scrollTo(0, 0);
      if (opts.focus) {
        var el = root.querySelector(opts.focus);
        if (el) {
          el.focus({ preventScroll: !!opts.keepScroll });
          if (opts.selectEnd && el.setSelectionRange) {
            var len = el.value.length;
            el.setSelectionRange(len, len);
          }
        }
      }
    }
    function error(msg) {
      var el = get('nbError');
      if (el) el.textContent = msg;
    }
    function touch() {
      clearTimeout(timer);
      timer = setTimeout(close, 180000);
    }
    function biometricSettings() {
      if (!bioEnabled && !bioType) return '';
      var name = biometricName(bioType);
      return btn(
        'bio-settings',
        bioEnabled ? txt('Turn off ' + name, 'إيقاف ' + name) : txt('Set up ' + name, 'إعداد ' + name),
        'ghost'
      );
    }
    function cancelBiometric() {
      if (!pendingBio) return;
      var pending = pendingBio;
      pendingBio = null;
      clearTimeout(pending.timer);
      try {
        // A late setup result might already have reached secure storage.
        if (pending.action === 'enable') forgetBiometrics();
        else window.AndroidBridge.notebookBio('cancel', pending.id, '', '', false);
      } catch (e) {}
      pending.resolve('');
    }
    function requestBiometric(action, secret) {
      return new Promise(function (resolve) {
        var request = uid();
        asked = true;
        pendingBio = { id: request, action: action, resolve: resolve, timer: setTimeout(cancelBiometric, 60000) };
        try {
          window.AndroidBridge.notebookBio(action, request, snapshot.split('.')[1], secret || '', A.ar());
        } catch (e) {
          cancelBiometric();
        }
      });
    }
    function biometricResult(request, result) {
      if (!pendingBio || pendingBio.id !== request) return;
      var pending = pendingBio;
      pendingBio = null;
      clearTimeout(pending.timer);
      pending.resolve(document.hidden || !live ? '' : result);
    }
    /* Biometrics come first: the prompt opens with the page, and on coming back to it. Cancelled once, it waits for
       a tap, so the system sheet can never call itself up again. */
    function ask(wait) {
      clearTimeout(askTimer);
      if (!live || asked || !bioEnabled || !bioType) return;
      askTimer = setTimeout(function () {
        var b = live && !busy && !asked && !session && !document.hidden && root.querySelector('[data-nb="bio-open"]');
        if (b) b.click();
      }, wait);
    }
    function showPassword() {
      var form = get('nbPass'),
        more = root.querySelector('[data-nb="use-pass"]');
      if (!form || !form.hidden) return;
      form.hidden = false;
      if (more) more.remove();
    }
    function bioIcon() {
      return A.icon(bioType === 'face' ? 'face' : 'finger', 's');
    }
    /* with the password in hand, the same step can turn biometrics on: offered wherever the device has them */
    function bioNext() {
      if (!bioType || bioEnabled) return '';
      var on = !localStorage.getItem(biometricNo);
      return (
        '<label class="nb-next"><input type="checkbox" id="bioNext"' +
        (on ? ' checked' : '') +
        '><span class="nb-tick" aria-hidden="true">' +
        A.icon('check', 'xs') +
        '</span><span class="grow"><b>' +
        (bioType === 'strong'
          ? txt('Open with biometrics next time', 'افتحه بالبصمة في المرة القادمة')
          : txt('Open with ', 'افتحه باستخدام ') + biometricName(bioType) + txt(' next time', ' في المرة القادمة')) +
        '</b><small>' +
        txt(
          'Anyone enrolled on this device can open it. Your password still works.',
          'يمكن لكل من سُجّل على هذا الجهاز فتحه، وتبقى كلمة المرور صالحة.'
        ) +
        '</small></span></label>'
      );
    }
    async function enrol(secret, id) {
      try {
        if (id !== epoch || document.hidden) return;
        var status = await requestBiometric('enable', pack(secret));
        if (id !== epoch) return;
        if (document.hidden || localStorage.getItem(slot) !== snapshot) return close();
        if (status !== 'ok') {
          forgetBiometrics();
          localStorage.setItem(biometricNo, '1');
          return;
        }
        localStorage.setItem(biometricSlot, snapshot.split('.')[1]);
        localStorage.removeItem(biometricNo);
        bioEnabled = true;
      } finally {
        secret.fill(0);
      }
    }
    function close() {
      cancelBiometric();
      clearTimeout(askTimer);
      if (session && get('note')) {
        var text = get('note').value,
          original = session.value.entries[current];
        draft =
          text && (!original || text !== original.text)
            ? {
                version: snapshot,
                data: seal('ADKDRAFT1', { index: current, kind: kind, text: text }, session.key, session.salt).catch(
                  function () {
                    return null;
                  }
                )
              }
            : null;
      }
      ++epoch;
      clearTimeout(timer);
      session = snapshot = undo = null;
      current = -1;
      section = '';
      addingHabit = false;
      editingHabit = null;
      busy = false;
      if (!live) return;
      root.replaceChildren();
      if (!window.crypto || !crypto.subtle)
        return render(small(txt('Secure storage is unavailable here.', 'التخزين الآمن غير متاح هنا.')));
      try {
        snapshot = localStorage.getItem(slot);
        bioType = biometricType();
        bioEnabled = !!snapshot && localStorage.getItem(biometricSlot) === snapshot.split('.')[1];
      } catch (e) {
        return render(small(txt('Device storage is unavailable.', 'تعذّر فتح مساحة التخزين.')));
      }
      var first = snapshot === null,
        bio = !!(bioType && bioEnabled);
      render(
        '<div class="card col nb-gate">' +
          '<span class="badge h-gold">' +
          (bio ? bioIcon() : A.icon('shield')) +
          '</span>' +
          (first
            ? small(
                txt(
                  'Encrypted on this device only. Excluded from sync and regular backups. Keep your password safe. It cannot be reset.',
                  'مشفّر على هذا الجهاز فقط، ولا يدخل في المزامنة أو النسخ العادية. احفظ كلمة المرور، فلا يمكن استعادتها.'
                )
              )
            : '<b class="nb-gate-t">' + txt('Your notebook is locked', 'دفترك مقفل') + '</b>') +
          (bio
            ? btn('bio-open', bioIcon() + txt('Unlock with ', 'فتح باستخدام ') + biometricName(bioType), 'pri') +
              btn('use-pass', txt('Use password instead', 'استخدام كلمة المرور'), 'ghost')
            : '') +
          '<div class="col nb-pass" id="nbPass"' +
          (bio ? ' hidden' : '') +
          '>' +
          passwords(first) +
          bioNext() +
          btn('unlock', first ? txt('Create notebook', 'إنشاء الدفتر') : txt('Unlock', 'فتح'), bio ? 'sec' : 'pri') +
          '</div></div>' +
          btn('receive', txt('Open a shared entry', 'فتح تدوينة مشتركة'), 'ghost') +
          (first ? btn('restore', txt('Restore an encrypted backup', 'استعادة نسخة مشفّرة'), 'ghost') : '')
      );
    }
    function habitCard(h, days, today) {
      var done = dayMap(h.days),
        doneToday = !!done[today],
        safeName = A.esc(h.name),
        toggleLabel = doneToday
          ? txt('Unmark ' + h.name + ' for today', 'إلغاء تحديد ' + h.name + ' لليوم')
          : txt('Mark ' + h.name + ' for today', 'تحديد ' + h.name + ' لليوم'),
        editLabel = txt('Edit ' + h.name, 'تعديل ' + h.name),
        weekHtml = days
          .map(function (d, i) {
            var isToday = i === 6,
              marked = !!done[d],
              dayLabel =
                (isToday ? txt('Today, ', 'اليوم، ') : '') +
                A.fmtDate(d, 'short') +
                ' · ' +
                (marked ? txt('Done', 'تم') : txt('Not marked', 'غير محدّد'));
            return (
              '<div class="nb-day' +
              (isToday ? ' is-today' : '') +
              (marked ? ' is-done' : '') +
              '" role="listitem" aria-label="' +
              A.esc(dayLabel) +
              '"><span class="nb-day-lbl" aria-hidden="true">' +
              A.esc(dayShort(d)) +
              '</span><span class="nb-day-dot" aria-hidden="true">' +
              (marked ? A.icon('check', 'xs') : '') +
              '</span></div>'
            );
          })
          .join('');
      return (
        '<article class="card nb-habit' +
        (doneToday ? ' is-done' : '') +
        '" data-habit="' +
        A.esc(h.id) +
        '"><div class="nb-habit-top"><button type="button" class="nb-check' +
        (doneToday ? ' is-done' : '') +
        '" data-nb="habit-toggle" data-id="' +
        A.esc(h.id) +
        '" aria-pressed="' +
        doneToday +
        '" aria-label="' +
        A.esc(toggleLabel) +
        '">' +
        A.icon('check', 's') +
        '</button><div class="nb-habit-meta"><div class="nb-habit-name" dir="auto">' +
        safeName +
        '</div><div class="nb-habit-sub">' +
        (doneToday ? txt('Done today', 'تم اليوم') : txt('Not yet today', 'لم يُحدّد اليوم')) +
        '</div></div><button type="button" class="nb-icon-btn" data-nb="habit-edit" data-id="' +
        A.esc(h.id) +
        '" aria-label="' +
        A.esc(editLabel) +
        '">' +
        A.icon('edit', 's') +
        '</button></div><div class="nb-week" role="list" aria-label="' +
        A.esc(txt('Last 7 days', 'آخر ٧ أيام')) +
        '">' +
        weekHtml +
        '</div></article>'
      );
    }
    function habitsSection() {
      var today = A.today(),
        days = weekDays(today),
        habits = session.value.habits,
        undoHtml = undo
          ? '<div class="nb-undo" role="status" aria-live="polite"><span class="nb-undo-msg" dir="auto">' +
            A.esc(undo.msg) +
            '</span><button type="button" class="nb-undo-act" data-nb="habit-undo">' +
            txt('Undo', 'تراجع') +
            '</button><button type="button" class="nb-undo-x" data-nb="habit-undo-dismiss" aria-label="' +
            A.esc(txt('Dismiss', 'إغلاق')) +
            '">' +
            A.icon('close', 'xs') +
            '</button></div>'
          : '',
        addFormHtml = addingHabit
          ? '<div class="card col nb-habit-form">' +
            textInput(
              'habitName',
              txt('Habit name', 'اسم العادة'),
              '',
              txt('e.g. Read two pages quietly', 'مثال: قراءة صفحتين بهدوء')
            ) +
            '<div class="nb-form-acts">' +
            btn('habit-add', txt('Add habit', 'إضافة العادة'), 'pri sm') +
            btn('habit-cancel', txt('Cancel', 'إلغاء'), 'ghost sm') +
            '</div></div>'
          : '',
        listHtml = habits.length
          ? '<div class="nb-habit-list">' +
            habits
              .map(function (h) {
                return habitCard(h, days, today);
              })
              .join('') +
            '</div>'
          : '';
      return (
        '<section class="nb-sec nb-habits" aria-label="' +
        A.esc(txt('Personal habits', 'عاداتي الخاصة')) +
        '"><div class="nb-head"><div class="nb-head-t"><h2>' +
        sectionName('habits') +
        '</h2></div>' +
        (addingHabit
          ? ''
          : btn('habit-new', A.icon('plus', 'xs') + '<span>' + txt('Add', 'إضافة') + '</span>', 'sec sm nb-add-btn')) +
        '</div>' +
        (habits.length
          ? '<div class="nb-progress" aria-label="' +
            txt('Today', 'اليوم') +
            '">' +
            habits
              .map(function (h) {
                return '<i class="' + (h.days.includes(today) ? 'filled' : '') + '"></i>';
              })
              .join('') +
            '</div><span class="small muted">' +
            A.fmtN(
              habits.filter(function (h) {
                return h.days.includes(today);
              }).length
            ) +
            ' / ' +
            A.fmtN(habits.length) +
            txt(' today', ' اليوم') +
            '</span>'
          : '') +
        undoHtml +
        addFormHtml +
        (!habits.length && !addingHabit
          ? '<p class="muted small">' +
            txt('Choose one small action you can repeat each day.', 'اختر عملاً يسيرًا تكرّره كل يوم.') +
            '</p>'
          : '') +
        listHtml +
        '</section>'
      );
    }
    // Each vignette uses the active palette and follows the trailing edge in RTL.
    function vignette(type) {
      var art;
      if (type === 'will') {
        art =
          '<g transform="rotate(-13 110 66)" stroke-linejoin="round">' +
          '<path fill="#191623" opacity=".35" d="M47 25h111v87H47z"/>' +
          '<path fill="url(#nb-paper)" d="M50 12h96l9 10v80H50Z"/>' +
          '<path fill="none" stroke="#886032" d="M54 16h89l8 8v74H54zM75 29h52m-60 7h68m-68 6h60m-60 6h64"/>' +
          '<path fill="var(--folio)" stroke="var(--trim)" d="M38 37l64 38 65-38v72H38Z"/>' +
          '<path fill="none" stroke="var(--trim)" d="M38 109l49-43m80 43-50-43M44 46l58 35 59-35v57H44z"/>' +
          '<path fill="#963b32" d="M93 73l-5 25 12-8 9 10 3-27z"/>' +
          '<circle cx="102" cy="73" r="15" fill="#7c3027" stroke="#f1bd71"/>' +
          '<path fill="none" stroke="#ffdd9e" d="M94 65h16v16H94zm8-3 11 11-11 11-11-11z"/>' +
          '<circle cx="102" cy="73" r="4" fill="#f1bd71"/></g>';
      } else if (type === 'habits') {
        art =
          '<g fill="none" stroke="var(--trim)" opacity=".55"><circle cx="115" cy="62" r="47"/><circle cx="115" cy="62" r="51" stroke-dasharray="1 5"/></g>' +
          '<path d="M5 120Q66 88 164 91L200 120Z" fill="var(--ridge)"/>' +
          '<path d="M106 112Q91 68 121 21" fill="none" stroke="var(--trim)" stroke-width="2"/>' +
          [
            [103, 100, -60],
            [103, 87, 56],
            [104, 78, -45],
            [107, 66, 51],
            [110, 54, -38],
            [115, 41, 48],
            [119, 29, 22]
          ]
            .map(function (a, i) {
              return (
                '<g transform="translate(' +
                a[0] +
                ' ' +
                a[1] +
                ') rotate(' +
                a[2] +
                ') scale(' +
                (1.1 - i * 0.077) +
                ')"><path d="M0 0Q-21-19 0-40Q20-18 0 0" fill="url(#nb-leaf)" stroke="var(--trim)" stroke-width=".7"/><path d="M0 0v-34M0-12l-7-9M0-18l6-8" stroke="var(--trim)" opacity=".8" fill="none"/></g>'
              );
            })
            .join('') +
          '<path d="M0 120Q144 79 190 102V120Z" fill="var(--bank)"/>';
      } else {
        art =
          '<circle cx="111" cy="43" r="25" fill="var(--trim)" opacity=".09"/><circle cx="111" cy="43" r="17" fill="var(--trim)"/>' +
          '<path fill="var(--ridge)" d="M0 85L55 55 90 70 133 48 164 57 190 24V94H0Z"/>' +
          '<path fill="var(--bank)" d="M0 64Q43 55 89 78Q145 73 190 43V120H0Z"/>' +
          '<path fill="var(--ridge)" d="M0 81H190V120H0Z" opacity=".56"/>' +
          '<path stroke="var(--trim)" opacity=".8" stroke-linecap="round" stroke-width="1.5" d="M96 82h28m-21 3h15m-22 4h21m5 0h5m-26 4h21m-14 5h9m-20 5h15m-6 6h11m25-21h19m-89 4h9"/>' +
          '<path fill="var(--bank)" d="M130 120Q150 97 190 91V120ZM0 85L82 120H0Z"/>';
      }
      return (
        '<svg class="nb-scene" preserveAspectRatio="xMidYMid slice" viewBox="0 0 190 120" aria-hidden="true" focusable="false">' +
        (type === 'will'
          ? '<defs><linearGradient id="nb-paper" x2=".9" y2=".8"><stop stop-color="#fff3cf"/><stop offset="1" stop-color="#cc9557"/></linearGradient></defs>'
          : type === 'habits'
            ? '<defs><linearGradient id="nb-leaf" x2=".8" y2="1"><stop stop-color="var(--trim)"/><stop offset=".55" stop-color="var(--ridge)"/><stop offset="1" stop-color="var(--bank)"/></linearGradient></defs>'
            : '') +
        '<path fill="var(--trim)" d="M56 21l1.2 4.8L62 27l-4.8 1.2L56 33l-1-5-5-1 5-1zm96-11 1.1 4.8L158 16l-5 1-1 5-1-5-5-1 5-1z"/>' +
        '<g fill="var(--trim)"><circle cx="75" cy="13" r="1.5"/><circle cx="139" cy="30" r="1.2"/><circle cx="33" cy="50" r="1.3"/><circle cx="172" cy="24" r="1.6"/></g>' +
        art +
        '</svg>'
      );
    }
    function sectionName(type) {
      return type === 'habits' ? txt('Habit tracker', 'متابعة العادات') : label(type);
    }
    function destination(type, sub) {
      return (
        '<button type="button" class="nb-dest press nb-' +
        type +
        '-art" data-nb="section" data-kind="' +
        type +
        '" aria-pressed="' +
        (section === type) +
        '">' +
        vignette(type) +
        '<span class="nb-copy"><b>' +
        sectionName(type) +
        '</b><small>' +
        A.esc(sub) +
        '</small></span></button>'
      );
    }
    function prompts(type) {
      return type === 'will'
        ? [
            [
              txt('Debts', 'الديون'),
              txt('Who should be repaid, how much and where is the record?', 'لمن الدَّين؟ وما المبلغ وأين الوثيقة؟')
            ],
            [
              txt('Trusts', 'الأمانات'),
              txt('What am I holding, and who should receive it?', 'ما الأمانة التي عندي ولمن أُعيدها؟')
            ],
            [
              txt('Documents', 'الوثائق'),
              txt('Where is my signed will and whom should my family contact?', 'أين وصيتي الموقّعة وبمن تتصل أسرتي؟')
            ]
          ]
        : [
            [txt('Gratitude', 'شكر'), txt('Which blessing did I notice today?', 'ما النعمة التي انتبهت لها اليوم؟')],
            [txt('A lesson', 'درس'), txt('What would I do differently?', 'ما الذي سأفعله بطريقة مختلفة؟')],
            [
              txt('Tomorrow', 'غدًا'),
              txt('What small good deed can I plan for tomorrow?', 'ما العمل الصالح اليسير الذي أنويه لغد؟')
            ]
          ];
    }
    function home(opts) {
      editingHabit = null;
      var entries = session.value.entries,
        habits = session.value.habits,
        today = A.today();
      var done = habits.filter(function (h) {
        return h.days.includes(today);
      }).length;
      var rows = [];
      entries.forEach(function (x, i) {
        var type = x.kind === 'will' ? 'will' : 'day';
        if (type === section) rows.push({ entry: x, index: i });
      });
      rows.sort(function (a, b) {
        return b.entry.day.localeCompare(a.entry.day) || b.index - a.index;
      });
      var nav =
        '<div class="nb-actions">' +
        /* the waṣiyyah first: it is what the notebook is for */
        destination('will', txt('Debts, trusts & records', 'ديون وأمانات ووثائق')) +
        destination(
          'habits',
          habits.length
            ? A.fmtN(done) + ' / ' + A.fmtN(habits.length) + txt(' today', ' اليوم')
            : txt('A week at a glance', 'أسبوع بنظرة')
        ) +
        destination('day', txt('A moment to look back', 'وقفة مع النفس')) +
        '</div>';
      var content = '';
      if (section === 'habits') content = habitsSection();
      else if (section) {
        var will = section === 'will';
        content =
          '<section class="nb-sec nb-archive"><div class="nb-head"><h2>' +
          label(section) +
          '</h2>' +
          (rows.length ? btn(section, A.icon('plus', 'xs') + txt('New', 'جديد'), 'sec sm nb-add-btn') : '') +
          '</div>' +
          (will
            ? '<div class="nb-hint">' +
              A.icon('shield', 's') +
              '<span>' +
              txt(
                'Keep a record of what is owed and where your signed will is held.',
                'دوّن الحقوق ومكان حفظ وصيتك الموقّعة.'
              ) +
              '</span></div>'
            : '<p class="small muted">' +
              txt('What would you like to remember about today?', 'ما الذي تودّ تذكّره من يومك؟') +
              '</p>') +
          (will
            ? '<div class="nb-templates">' +
              prompts('will')
                .map(function (p, i) {
                  return (
                    '<button class="press" type="button" data-nb="starter" data-template="' +
                    i +
                    '">' +
                    A.icon(['table', 'shield', 'book'][i], 's') +
                    '<span>' +
                    p[0] +
                    '</span></button>'
                  );
                })
                .join('') +
              '</div>'
            : '') +
          (rows.length
            ? rows
                .map(function (row) {
                  var x = row.entry;
                  return (
                    '<button type="button" class="card press nb-entry nb-' +
                    section +
                    '-entry" data-nb="edit" data-index="' +
                    row.index +
                    '">' +
                    (will ? '<span class="nb-seal">' + A.icon('mail', 's') + '</span>' : '') +
                    '<span class="grow"><small class="muted">' +
                    A.esc(A.fmtDate(x.day, 'short')) +
                    '</small>' +
                    '<b class="clamp1 nb-entry-title" dir="auto">' +
                    A.esc(x.text.trim().split('\n')[0].slice(0, 96)) +
                    '</b></span>' +
                    A.icon('right', 's') +
                    '</button>'
                  );
                })
                .join('')
            : btn(
                section,
                will ? txt('Start a waṣiyyah note', 'ابدأ بتدوين وصيتك') : txt('Write a reflection', 'اكتب تأملاً'),
                'pri'
              )) +
          '</section>';
      }
      render(
        '<div class="spread nb-bar">' +
          (section
            ? btn('overview', A.icon('left', 's') + txt('Notebook', 'دفتري'), 'ghost sm')
            : '<span class="eyebrow">' + A.esc(A.fmtDate(today, 'short')) + '</span>') +
          lock +
          '</div><div class="nb-cols' +
          (section ? ' nb-inside' : '') +
          '"><div class="nb-menu">' +
          nav +
          '</div>' +
          (content ||
            '<div class="nb-foot">' +
              biometricSettings() +
              btn('backup', A.icon('download', 's') + txt('Encrypted backup', 'نسخة مشفّرة'), 'ghost') +
              '</div>') +
          '</div>',
        opts
      );
    }
    function editHabit(hid) {
      var h = session.value.habits.find(function (x) {
        return x.id === hid;
      });
      if (!h) return home();
      editingHabit = hid;
      addingHabit = false;
      render(
        '<div class="spread nb-bar"><b>' +
          txt('Edit habit', 'تعديل العادة') +
          '</b>' +
          lock +
          '</div><div class="card col">' +
          textInput('habitName', txt('Habit name', 'اسم العادة'), h.name, '') +
          small(
            txt(
              'Private to your notebook. Habits are never included in shared entries.',
              'خاصة بدفترك فقط. لا تُدرج العادات في التدوينات المشتركة.'
            )
          ) +
          btn('habit-save', txt('Save', 'حفظ'), 'pri') +
          cancel +
          '</div>' +
          btn('habit-remove', txt('Remove habit', 'حذف العادة'), 'warn'),
        { focus: '#habitName', selectEnd: true }
      );
    }
    function edit(index, type) {
      current = index;
      kind = type;
      section = kind === 'will' ? 'will' : 'day';
      addingHabit = false;
      editingHabit = null;
      var x = session.value.entries[index],
        will = kind === 'will';
      render(
        '<div class="spread nb-bar"><b>' +
          label(kind) +
          '</b>' +
          lock +
          '</div><div class="card col nb-editor">' +
          (kind === 'note'
            ? ''
            : '<div class="nb-prompts">' +
              prompts(kind)
                .map(function (p, i) {
                  return btn('prompt', p[0], 'sec sm', ' data-prompt="' + i + '" aria-pressed="false"');
                })
                .join('') +
              '</div><p class="muted small" id="nbQuestion" aria-live="polite">' +
              (will
                ? txt('What should my family know?', 'ماذا أريد أن تعرف أسرتي؟')
                : txt('What did I send ahead today?', 'ماذا قدّمت اليوم؟')) +
              '</p>') +
          area('note', A.fmtDate(x ? x.day : A.today(), 'short'), x ? x.text : '') +
          (will
            ? small(txt('Personal notes only · Bukhārī 2738', 'ملاحظات شخصية فقط · البخاري ٢٧٣٨'))
            : kind === 'day'
              ? small(txt('Al-Ḥashr 59:18', 'الحشر ٥٩:١٨'))
              : '') +
          '<div class="nb-editor-actions">' +
          btn('save', txt('Save', 'حفظ'), 'pri') +
          cancel +
          '</div></div>' +
          (x
            ? btn('share', txt('Share this saved entry', 'مشاركة هذه التدوينة المحفوظة')) +
              btn('delete', txt('Delete entry', 'حذف التدوينة'), 'ghost')
            : '')
      );
      if (x) get('note').value = x.text;
    }
    function output(data, personal) {
      render(
        small(
          personal
            ? txt(
                'Full encrypted backup for your own use. Keep it separate from your password.',
                'نسخة كاملة مشفّرة لك فقط. احفظها بعيدًا عن كلمة المرور.'
              )
            : txt(
                'Send this single copy to your trusted person. Give the separate password another way. A sent copy cannot be recalled.',
                'أرسل هذه النسخة المنفردة لشخص تثق به، وبلّغه كلمة مرورها بطريقة أخرى. لا يمكن سحب النسخة المرسلة.'
              )
        ) +
          area('out', personal ? title() : label(kind), data, true) +
          btn('copy', txt('Copy encrypted text', 'نسخ النص المشفّر'), 'pri') +
          btn('home', txt('Done', 'تم'), 'ghost')
      );
    }
    async function save(value, key, salt, id, opts) {
      var next = await seal(vault, serializeVault(value), key, salt);
      if (id !== epoch) return;
      if (next.length > 1500000) throw new DOMException('Full', 'QuotaExceededError');
      if (localStorage.getItem(slot) !== snapshot) {
        close();
        error(txt('Notebook changed. Unlock again.', 'تغيّر الدفتر. افتحه من جديد.'));
        return;
      }
      // Creation or restore always needs a new, explicit opt-in on this installation.
      if (snapshot === null) forgetBiometrics();
      localStorage.setItem(slot, next);
      session = { key: key, salt: salt, value: value };
      snapshot = next;
      if (opts && 'undo' in opts) undo = opts.undo;
      home(opts);
    }
    async function act(b, id) {
      var a = b.dataset.nb,
        pass = get('pass') && get('pass').value;
      if (a === 'lock') return close();
      if (a === 'use-pass') {
        showPassword();
        get('pass').focus();
        return;
      }
      if (a === 'restore' || a === 'receive')
        return render(
          area(
            'packet',
            a === 'restore' ? txt('Encrypted backup', 'النسخة المشفّرة') : txt('Encrypted entry', 'التدوينة المشفّرة'),
            ''
          ) +
            passwords(false) +
            btn(a === 'restore' ? 'import' : 'read', txt('Open', 'فتح'), 'pri') +
            btn('lock', txt('Back', 'رجوع'), 'ghost')
        );
      if (
        get('again') &&
        (Array.from(pass.trim()).length < 6 || Array.from(pass).length > 12 || pass !== get('again').value)
      )
        return error(txt('Enter the same 6–12 characters twice.', 'أدخل كلمة مرور متطابقة من ٦ إلى ١٢ حرفًا.'));
      if (a === 'read' || a === 'import' || a === 'unlock' || a === 'bio-open') {
        /* one derivation serves both: the notebook's key, and the copy the device keeps behind biometrics */
        var enrolling = a === 'unlock' && bioType && !bioEnabled && get('bioNext') && get('bioNext').checked,
          secret = null;
        if (a === 'unlock' && bioType && !bioEnabled && !enrolling) localStorage.setItem(biometricNo, '1');
        if (a === 'unlock' && snapshot === null) {
          var salt = random(16),
            key;
          if (enrolling) {
            secret = await derive(pass, salt, true);
            key = await importKey(secret);
          } else key = await derive(pass, salt);
          if (id === epoch) await save({ entries: [], habits: [] }, key, salt, id);
          if (secret && id === epoch && session) {
            await enrol(secret, id);
            if (id === epoch && session) home();
          }
          if (secret) secret.fill(0);
          return;
        }
        var biometricKey;
        if (enrolling) {
          secret = await derive(pass, unpack(snapshot.split('.')[1]), true);
          if (id !== epoch) return secret.fill(0);
          biometricKey = await importKey(secret);
        }
        if (a === 'bio-open') {
          if (!bioEnabled || !bioType || !snapshot || document.hidden) return close();
          var response = await requestBiometric('unlock');
          if (id !== epoch) return;
          if (!response || response.length !== 44) throw Error();
          var raw = unpack(response);
          try {
            biometricKey = await importKey(raw);
          } finally {
            raw.fill(0);
          }
          if (id !== epoch) return;
        }
        var result;
        try {
          result = await open(
            a === 'read' ? shared : vault,
            a === 'unlock' || a === 'bio-open' ? snapshot : get('packet').value.trim(),
            pass,
            biometricKey
          );
        } catch (err) {
          if (secret) secret.fill(0);
          throw err;
        }
        if (id !== epoch) return;
        if (document.hidden || localStorage.getItem(slot) !== snapshot) return close();
        if (a === 'bio-open') asked = false;
        if (secret) {
          await enrol(secret, id);
          if (id !== epoch) return;
        }
        if (a === 'read') {
          if (!validNote(result.value)) throw Error();
          return render(
            area('single', label(result.value.kind) + ' · ' + result.value.day, result.value.text, true) + lock
          );
        }
        var parsed = parseVault(result.value);
        if (a === 'import' && snapshot === null) return save(parsed, result.key, result.salt, id);

        if (draft && draft.version === snapshot) {
          var data = await draft.data;
          if (id !== epoch) return;
          if (data) {
            var d = (await open('ADKDRAFT1', data, null, result.key)).value;
            if (id !== epoch) return;
            session = { key: result.key, salt: result.salt, value: parsed };
            draft = null;
            edit(d.index, d.kind);
            get('note').value = d.text;
            return;
          }
        }
        draft = null;
        session = { key: result.key, salt: result.salt, value: parsed };
        return home();
      }
      if (!session) return close();
      if (a === 'bio-settings') {
        var name = biometricName(bioType);
        return render(
          '<div class="card col nb-gate"><b>' +
            name +
            '</b>' +
            (bioEnabled
              ? small(
                  txt(
                    'You’ll need your notebook password to unlock it next time.',
                    'ستحتاج إلى كلمة مرور الدفتر لفتحه في المرة القادمة.'
                  )
                ) + btn('bio-off', txt('Turn off', 'إيقاف'), 'warn')
              : small(
                  txt(
                    'Anyone enrolled in biometrics on this device can open your notebook. Keep your password for backups and changes to your biometrics.',
                    'كل من سجّل بصمته على هذا الجهاز يمكنه فتح دفترك. احتفظ بكلمة المرور للنسخ الاحتياطية وعند تغيير البصمة.'
                  )
                ) +
                input('pass', txt('Confirm notebook password', 'أكّد كلمة مرور الدفتر'), false) +
                btn('bio-enable', txt('Enable ', 'تفعيل ') + name, 'pri')) +
            cancel +
            lock +
            '</div>'
        );
      }
      if (a === 'bio-enable' || a === 'bio-off') {
        var enabling = a === 'bio-enable';
        if (enabling === bioEnabled || document.hidden) return close();
        var reply;
        if (enabling) {
          // Derive a short-lived copy only after explicit opt-in. Authenticate it against
          // the current ciphertext before passing the key (never the password) to native.
          get('pass').value = '';
          var secret = await derive(pass, session.salt, true);
          try {
            if (id !== epoch) return;
            await open(vault, snapshot, null, await importKey(secret));
            if (id !== epoch) return;
            if (document.hidden || localStorage.getItem(slot) !== snapshot) return close();
            reply = requestBiometric('enable', pack(secret));
          } finally {
            secret.fill(0);
          }
        } else reply = requestBiometric('clear');
        var status = await reply;
        if (id !== epoch) return;
        if (document.hidden || localStorage.getItem(slot) !== snapshot) return close();
        if (status !== 'ok') {
          if (enabling) forgetBiometrics();
          return error(txt('Couldn’t change biometric unlock. Try again.', 'تعذّر تغيير الفتح بالبصمة. حاول مرة أخرى.'));
        }
        if (enabling) {
          try {
            localStorage.setItem(biometricSlot, pack(session.salt));
          } catch (err) {
            forgetBiometrics();
            throw err;
          }
        } else localStorage.removeItem(biometricSlot);
        bioEnabled = enabling;
        if (enabling) localStorage.removeItem(biometricNo);
        else localStorage.setItem(biometricNo, '1');
        return home({ focus: '[data-nb="bio-settings"]' });
      }
      if (a === 'starter') {
        var sample = +b.dataset.template;
        edit(-1, 'will');
        b = root.querySelector('[data-prompt="' + sample + '"]');
        a = 'prompt';
      }
      if (a === 'prompt') {
        var prompt = prompts(kind)[+b.dataset.prompt];
        root.querySelectorAll('[data-nb="prompt"]').forEach(function (el) {
          el.setAttribute('aria-pressed', String(el === b));
        });
        get('nbQuestion').textContent = prompt[1];
        if (kind === 'will')
          get('note').placeholder = [
            txt('Name · amount · due date · payment record', 'الاسم · المبلغ · الموعد · إثبات السداد'),
            txt('Item · owner · where it is kept · how to return it', 'الأمانة · صاحبها · مكانها · كيفية ردّها'),
            txt('Document · location · person to contact', 'الوثيقة · مكانها · مَن يُتواصل معه')
          ][+b.dataset.prompt];
        get('note').focus();
        return;
      }
      if (a === 'habit-new') {
        addingHabit = true;
        return home({ keepScroll: true, focus: '#habitName' });
      }
      if (a === 'habit-cancel') {
        addingHabit = false;
        return home({ keepScroll: true, focus: '[data-nb="habit-new"]' });
      }
      if (a === 'habit-add') {
        var rawName = get('habitName') ? get('habitName').value.trim() : '';
        if (!rawName) {
          error(txt('Enter a habit name.', 'أدخل اسم العادة.'));
          if (get('habitName')) get('habitName').focus();
          return;
        }
        var nextName = rawName.slice(0, 80),
          newId = uid(),
          added = cloneHabits(session.value.habits).concat([
            { id: newId, name: nextName, created: A.today(), days: [] }
          ]);
        addingHabit = false;
        return save({ entries: session.value.entries, habits: added }, session.key, session.salt, id, {
          keepScroll: true,
          undo: null,
          focus: '[data-nb="habit-toggle"][data-id="' + newId + '"]'
        });
      }
      if (a === 'habit-toggle') {
        var hid = b.dataset.id,
          today = A.today(),
          prev = cloneHabits(session.value.habits),
          nextHabits = cloneHabits(session.value.habits),
          target = nextHabits.find(function (x) {
            return x.id === hid;
          });
        if (!target) return;
        var seen = dayMap(target.days),
          wasDone = !!seen[today];
        if (wasDone) delete seen[today];
        else seen[today] = true;
        target.days = Object.keys(seen).sort().slice(-2000);
        return save({ entries: session.value.entries, habits: nextHabits }, session.key, session.salt, id, {
          keepScroll: true,
          undo: {
            habits: prev,
            msg: wasDone
              ? txt('Unmarked “' + target.name + '” for today.', 'أُلغي تحديد «' + target.name + '» لليوم.')
              : txt('Marked “' + target.name + '” for today.', 'تم تحديد «' + target.name + '» لليوم.')
          },
          focus: '[data-nb="habit-toggle"][data-id="' + hid + '"]'
        });
      }
      if (a === 'habit-edit') return editHabit(b.dataset.id);
      if (a === 'habit-save') {
        var renamed = get('habitName') ? get('habitName').value.trim() : '';
        if (!renamed) {
          error(txt('Enter a habit name.', 'أدخل اسم العادة.'));
          if (get('habitName')) get('habitName').focus();
          return;
        }
        var editedList = cloneHabits(session.value.habits),
          found = editedList.find(function (x) {
            return x.id === editingHabit;
          });
        if (!found) return home();
        found.name = renamed.slice(0, 80);
        editingHabit = null;
        return save({ entries: session.value.entries, habits: editedList }, session.key, session.salt, id, {
          undo: null
        });
      }
      if (a === 'habit-remove') {
        var beforeRemove = cloneHabits(session.value.habits),
          removing = beforeRemove.find(function (x) {
            return x.id === editingHabit;
          });
        if (!removing) return home();
        var kept = beforeRemove.filter(function (x) {
          return x.id !== editingHabit;
        });
        editingHabit = null;
        return save({ entries: session.value.entries, habits: kept }, session.key, session.salt, id, {
          undo: {
            habits: beforeRemove,
            msg: txt('Removed “' + removing.name + '”.', 'حُذفت «' + removing.name + '».')
          },
          focus: '[data-nb="habit-undo"]'
        });
      }
      if (a === 'habit-undo') {
        if (!undo) return;
        var restored = cloneHabits(undo.habits);
        return save({ entries: session.value.entries, habits: restored }, session.key, session.salt, id, {
          keepScroll: true,
          undo: null
        });
      }
      if (a === 'habit-undo-dismiss') {
        undo = null;
        return home({ keepScroll: true });
      }

      var list = session.value.entries.slice(),
        item = list[current];
      if (a === 'home') {
        if (
          get('note') &&
          get('note').value !== (item ? item.text : '') &&
          !window.confirm(txt('Discard your changes?', 'تجاهل التغييرات؟'))
        )
          return;
        editingHabit = null;
        return home();
      }
      if (a === 'overview' || a === 'section') {
        section = a === 'section' ? b.dataset.kind : '';
        addingHabit = false;
        return home();
      }
      if (a === 'edit') return edit(+b.dataset.index, list[+b.dataset.index].kind);
      if (a === 'day' || a === 'will') return edit(-1, a);
      if (a === 'backup') return output(snapshot, true);
      if (a === 'copy') {
        get('out').select();
        return A.copy(get('out').value);
      }
      if (a === 'save') {
        var note = get('note').value;
        if (!note.trim()) return error(txt('Write something first.', 'اكتب شيئًا أولًا.'));
        section = kind === 'will' ? 'will' : 'day';
        list[current < 0 ? list.length : current] = { kind: kind, day: item ? item.day : A.today(), text: note };
        return save({ entries: list, habits: session.value.habits }, session.key, session.salt, id, { undo: null });
      }
      if (!item || !validNote(item)) return;
      if (a === 'delete' && get('note').value !== item.text)
        return error(txt('Save your edits first.', 'احفظ تعديلاتك أولًا.'));
      if (a === 'delete')
        return render(
          small(txt('Permanently delete this entry?', 'حذف التدوينة نهائيًا؟')) +
            btn('remove', txt('Delete', 'حذف'), 'warn') +
            cancel
        );
      if (a === 'remove') {
        list.splice(current, 1);
        return save({ entries: list, habits: session.value.habits }, session.key, session.salt, id, { undo: null });
      }
      if (a === 'share') {
        if (get('note').value !== item.text) return error(txt('Save your edits first.', 'احفظ تعديلاتك أولًا.'));
        return render(
          '<b>' +
            label(kind) +
            ' · ' +
            A.esc(item.day) +
            '</b>' +
            small(
              txt(
                'Choose a different password just for this entry. Your notebook stays private.',
                'اختر كلمة مرور مختلفة لهذه التدوينة وحدها. يبقى دفترك خاصًا.'
              )
            ) +
            passwords(true) +
            btn('seal', txt('Create one encrypted copy', 'إنشاء نسخة مشفّرة واحدة'), 'pri') +
            cancel
        );
      }
      if (a === 'seal') {
        // Reject reuse without keeping a password or a second verifier in memory.
        var same = false;
        try {
          await open(vault, snapshot, pass);
          same = true;
        } catch (e) {}
        if (id !== epoch) return;
        if (same) return error(txt('Choose a different password.', 'اختر كلمة مرور مختلفة.'));
        var oneSalt = random(16),
          one = await seal(shared, item, await derive(pass, oneSalt), oneSalt);
        if (id === epoch) output(one, false);
      }
    }
    function background() {
      if (document.hidden) close();
      else if (!session) ask(250);
    }
    function changed(e) {
      if (e.key === slot || e.key === biometricSlot || e.key === null) close();
    }
    return {
      title: title(),
      tab: 4,
      html:
        A.back('Back', '#/profile') +
        '<header class="top no-tr"><div class="tt"><h1>' +
        title() +
        '</h1></div></header><div id="notebook" class="col no-tr"></div>',
      mount: function (el) {
        root = el.querySelector('#notebook');
        live = true;
        close();
        ask(420);
        root.oninput = touch;
        root.onkeydown = function (e) {
          if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') {
            var id = e.target.id;
            if (id === 'pass') {
              var ag = get('again');
              if (ag && !ag.value) {
                e.preventDefault();
                ag.focus();
                return;
              }
              var submit = root.querySelector(
                '[data-nb="unlock"],[data-nb="import"],[data-nb="read"],[data-nb="seal"],[data-nb="bio-enable"]'
              );
              if (submit) {
                e.preventDefault();
                submit.click();
              }
            } else if (id === 'again') {
              var createBtn = root.querySelector('[data-nb="unlock"],[data-nb="seal"]');
              if (createBtn) {
                e.preventDefault();
                createBtn.click();
              }
            } else if (id === 'habitName') {
              var habitBtn = root.querySelector('[data-nb="habit-add"],[data-nb="habit-save"]');
              if (habitBtn) {
                e.preventDefault();
                habitBtn.click();
              }
            }
          } else if (e.key === 'Escape') {
            if (addingHabit) {
              var cancelAdd = root.querySelector('[data-nb="habit-cancel"]');
              if (cancelAdd) {
                e.preventDefault();
                cancelAdd.click();
              }
            } else if (editingHabit) {
              var cancelEdit = root.querySelector('[data-nb="home"]');
              if (cancelEdit) {
                e.preventDefault();
                cancelEdit.click();
              }
            }
          }
        };
        root.onclick = async function (e) {
          var b = e.target.closest('[data-nb]');
          if (!b) return;
          if (b.dataset.nb === 'lock') return close();
          if (busy) return;
          touch();
          busy = true;
          b.disabled = true;
          var id = epoch;
          error('');
          try {
            await act(b, id);
          } catch (err) {
            if (id === epoch) {
              if (b.dataset.nb === 'bio-open') showPassword();
              error(
                b.dataset.nb === 'bio-open'
                  ? txt(
                      'Notebook locked. Try again or use your password.',
                      'الدفتر مقفل. حاول مجددًا أو استخدم كلمة المرور.'
                    )
                  : err.name === 'QuotaExceededError'
                    ? txt('Storage full. Nothing was saved.', 'مساحة التخزين ممتلئة. لم يُحفظ شيء.')
                    : get('packet')
                      ? txt('Check the password and encrypted text.', 'تحقق من كلمة المرور والنص المشفّر.')
                      : txt('That password didn’t match. Try again.', 'كلمة المرور غير صحيحة. حاول مرة أخرى.')
              );
            }
          } finally {
            if (id === epoch) {
              busy = false;
              b.disabled = false;
            }
          }
        };
        document.addEventListener('visibilitychange', background);
        window.addEventListener('pagehide', close);
        window.addEventListener('storage', changed);
        window.__native.lockNotebook = close;
        window.__native.onNotebookBio = biometricResult;
      },
      unmount: function () {
        live = false;
        close();
        root.replaceChildren();
        delete window.__native.lockNotebook;
        delete window.__native.onNotebookBio;
        document.removeEventListener('visibilitychange', background);
        window.removeEventListener('pagehide', close);
        window.removeEventListener('storage', changed);
      }
    };
  };
})();
