/* Separate from A.S, sync, search, reminders, and the plain JSON backup.
   Each shared copy has a fresh salt, independent password and purpose.
   Personal habits stay inside the encrypted vault only and are never shared. */
(function () {
  'use strict';
  var A = window.A,
    slot = 'adhkar.private.v1',
    biometricSlot = 'adhkar.private.bio.v1', // only the public salt of the opted-in notebook
    biometricNo = 'adhkar.private.nobio', // they said no once: the offer is no longer ticked for them
    draftSlot = 'adhkar.private.draft.v1', // unfinished writing, sealed with the notebook's own key
    vault = 'ADK1',
    shared = 'ADKITEM1',
    DOW_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    DOW_AR = ['أح', 'اث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
  // Unfinished writing outlives a lock, and the app being closed: always encrypted, here and on the device.
  var draft,
    draftGeneration = 0;
  function txt(en, ar) {
    return A.ar() ? ar : en;
  }
  function title() {
    return txt('Private notebook', 'دفتري الخاص');
  }
  function label(kind) {
    return kind === 'will'
      ? txt('Waṣiyyah notes', 'ملاحظات الوصية')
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
  function monthShort(day) {
    /* as the app writes the date, without the weekday and the number */
    return A.fmtDate(day, 'short')
      .replace(/^[^,،]*[,،]\s*/, '')
      .replace(/[\d٠-٩]+\s*/, '');
  }
  function monthOf(day) {
    /* the month alone, and its year once that is over */
    var name = A.fmtDate(day)
      .replace(/^[^,،]*[,،]\s*/, '')
      .replace(/[\d٠-٩]+\s*/, '');
    return day.slice(0, 4) === A.today().slice(0, 4)
      ? name
      : name + ' ' + (A.ar() ? A.arDigits(day.slice(0, 4)) : day.slice(0, 4));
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
          small(
            txt(
              'Use at least 6 characters (12+ recommended for backups).',
              'استخدم ٦ أحرف على الأقل (يُستحسن ١٢ فأكثر للنسخ الاحتياطية).'
            )
          )
        : '')
    );
  }
  A.notebookLink = function () {
    return (
      '<a class="card row press no-tr" href="#/notebook"><span class="badge b-s h-gold">' +
      A.icon('lock', 's') +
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
        if (type === 'face' || type === 'touch' || type === 'strong' || type === 'hello') return type;
      }
    } catch (e) {}
    return '';
  }
  function biometricName(type) {
    return type === 'face'
      ? 'Face ID'
      : type === 'touch'
        ? 'Touch ID'
        : type === 'hello'
          ? 'Windows Hello'
          : txt('biometrics', 'البصمة');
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
    /* a draft still being sealed must not land after it */
    draftGeneration++;
    localStorage.removeItem(draftSlot);
    draft = null;
    forgetBiometrics();
  };
  /* which state of the notebook a draft was written over */
  function mark(snapshot) {
    return snapshot.slice(-40);
  }
  A.V.notebook = function (args) {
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
      want = args && (args[0] === 'will' || args[0] === 'day' || args[0] === 'habits') ? args[0] : '',
      addingHabit = false,
      editingHabit = null,
      undo = null,
      undoTimer = 0,
      live = false,
      /* a prompt was shown since the notebook was last open: it is not raised again by itself */
      asked = false,
      askTimer = 0,
      keepTimer = 0;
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
      focusOn(opts);
    }
    function focusOn(opts) {
      var el = opts.focus && root.querySelector(opts.focus);
      if (!el) return;
      el.focus({ preventScroll: !!opts.keepScroll });
      if (opts.selectEnd && el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
    }
    function error(msg) {
      var el = get('nbError');
      if (el) el.textContent = msg;
    }
    function unfinished() {
      var note = session && get('note'),
        was = note && session.value.entries[current];
      return note && note.value && (!was || note.value !== was.text) ? note.value : '';
    }
    function sealDraft(text) {
      var generation = ++draftGeneration,
        over = mark(snapshot);
      return seal('ADKDRAFT1', { index: current, kind: kind, text: text }, session.key, session.salt)
        .then(function (data) {
          if (generation !== draftGeneration) return null;
          localStorage.setItem(draftSlot, over + '|' + data);
          return data;
        })
        .catch(function () {
          return null;
        });
    }
    /* a moment after each pause in the writing */
    function keepDraft() {
      clearTimeout(keepTimer);
      keepTimer = setTimeout(function () {
        var text = unfinished();
        if (text) sealDraft(text);
        else if (session) {
          draftGeneration++;
          localStorage.removeItem(draftSlot);
        }
      }, 800);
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
        txt('Your password still works.', 'وتبقى كلمة المرور صالحة.') +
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
        var text = unfinished();
        clearTimeout(keepTimer);
        draft = text ? { version: snapshot, data: sealDraft(text) } : null;
      }
      ++epoch;
      clearTimeout(timer);
      clearTimeout(undoTimer);
      session = snapshot = undo = null;
      current = -1;
      section = '';
      addingHabit = false;
      editingHabit = null;
      busy = false;
      if (!live) return;
      root.closest('.view').classList.remove('nb-in');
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
        '<div class="card col nb-gate nb-locked">' +
          '<div class="nk nb-cover"><img src="' +
          A.notebookArt(A.now()) +
          '" alt=""></div><span class="badge h-gold">' +
          (bio ? bioIcon() : A.icon('lock')) +
          '</span>' +
          (want === 'will' ? '<span class="nb-dest-pill">' + label('will') + '</span>' : '') +
          (first
            ? small(
                txt(
                  'Encrypted on this device only. Your password cannot be reset.',
                  'مشفّر على هذا الجهاز فقط. لا يمكن استعادة كلمة المرور.'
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
    var SECTIONS = ['will', 'habits', 'day'],
      ICONS = { will: 'mail', habits: 'leaf', day: 'book' };
    function sectionName(type) {
      return type === 'habits' ? txt('Habit tracker', 'متابعة العادات') : label(type);
    }
    /* the sections as still lifes on the same desk: a sealed letter, a sprig with seven leaves, an open journal */
    function picture(type) {
      return 'img/desk/' + type + '-' + (A.isLight() ? 'light' : 'dark') + '.webp';
    }
    function marks(list, day) {
      return list.filter(function (h) {
        return h.days.includes(day);
      }).length;
    }
    function rowsOf(type) {
      var rows = [];
      session.value.entries.forEach(function (x, i) {
        if ((x.kind === 'will' ? 'will' : 'day') === type) rows.push({ entry: x, index: i });
      });
      return rows.sort(function (a, b) {
        return b.entry.day.localeCompare(a.entry.day) || b.index - a.index;
      });
    }
    function summary(type) {
      var today = A.today();
      if (type === 'habits') {
        var habits = session.value.habits;
        return habits.length
          ? A.fmtN(marks(habits, today)) + txt(' of ', ' من ') + A.fmtN(habits.length) + txt(' today', ' اليوم')
          : txt('Small deeds, kept up', 'عمل يسير كل يوم');
      }
      var rows = rowsOf(type);
      if (!rows.length)
        return type === 'will'
          ? txt('Kept under your lock', 'محفوظة خلف قفلك')
          : txt('A moment to look back', 'وقفة مع النفس');
      var last = rows[0].entry.day,
        when = last === today ? txt('today', 'اليوم') : A.fmtDate(last, 'short');
      return type === 'will'
        ? A.plural(rows.length, 'note') + ' · ' + when
        : last === today
          ? txt('Written today', 'كتبت اليوم')
          : txt('Last written ', 'آخر تدوين: ') + when;
    }
    /* the week in seven leaves, each as full as its day */
    function week() {
      var habits = session.value.habits;
      return (
        '<span class="nb-leaves" data-live="week" aria-hidden="true">' +
        (habits.length
          ? weekDays(A.today())
              .map(function (d) {
                return '<i style="--f:' + (marks(habits, d) / habits.length).toFixed(2) + '"></i>';
              })
              .join('')
          : '') +
        '</span>'
      );
    }
    function count(type) {
      return '<small' + (type === 'habits' ? ' data-live="count"' : '') + '>' + A.esc(summary(type)) + '</small>';
    }
    function face(type) {
      return '<img src="' + picture(type) + '" data-pic="' + type + '" alt="" decoding="async" draggable="false">';
    }
    function sectionEyebrow(type) {
      return type === 'will'
        ? txt('Islamic will', 'حقوق وأمانات')
        : type === 'habits'
          ? txt('Daily deeds', 'أعمال يومية')
          : txt('Journal', 'يوميات');
    }
    function destination(type) {
      return (
        '<button type="button" class="nb-dest nb-pic nb-pic-' +
        type +
        '" data-nb="section" data-kind="' +
        type +
        '">' +
        face(type) +
        '<span class="nb-dest-go" aria-hidden="true">' +
        A.icon('right', 'xs') +
        '</span><span class="nb-copy">' +
        (type === 'habits' ? week() : '<span class="nb-dest-ey">' + A.esc(sectionEyebrow(type)) + '</span>') +
        '<b>' +
        sectionName(type) +
        '</b>' +
        count(type) +
        '</span></button>'
      );
    }
    function tabs() {
      return (
        '<div class="nb-tabs" role="tablist" aria-label="' +
        title() +
        '" style="--i:' +
        SECTIONS.indexOf(section) +
        '"><i aria-hidden="true"></i>' +
        SECTIONS.map(function (type) {
          var on = type === section;
          return (
            '<button type="button" role="tab" data-nb="section" data-kind="' +
            type +
            '" aria-selected="' +
            on +
            '" tabindex="' +
            (on ? 0 : -1) +
            '">' +
            A.icon(ICONS[type], 's') +
            '<span>' +
            (type === 'habits'
              ? txt('Habits', 'العادات')
              : type === 'day'
                ? txt('Reflections', 'التأملات')
                : label(type)) +
            '</span></button>'
          );
        }).join('') +
        '</div>'
      );
    }
    /* each section opens under its own picture, with what it holds and the one thing to do there */
    function banner(type, action) {
      return (
        '<header class="nb-pic nb-banner nb-pic-' +
        type +
        '">' +
        face(type) +
        '<span class="nb-copy"><h2>' +
        sectionName(type) +
        '</h2>' +
        count(type) +
        '</span>' +
        action +
        '</header>'
      );
    }
    function addButton(action, name) {
      return btn(action, A.icon('plus', 'xs') + '<span>' + name + '</span>', 'pri sm nb-add-btn');
    }
    function checkButton(h, done) {
      return (
        '<button type="button" class="nb-check' +
        (done ? ' is-done' : '') +
        '" data-nb="habit-toggle" data-id="' +
        A.esc(h.id) +
        '" aria-pressed="' +
        done +
        '" aria-label="' +
        A.esc(
          done
            ? txt('Unmark ' + h.name + ' for today', 'إلغاء تحديد ' + h.name + ' لليوم')
            : txt('Mark ' + h.name + ' for today', 'تحديد ' + h.name + ' لليوم')
        ) +
        '">' +
        A.icon('check', 's') +
        '</button>'
      );
    }
    function habitRow(h) {
      var done = h.days.includes(A.today());
      return (
        '<div class="nb-line' +
        (done ? ' is-done' : '') +
        '" data-row="' +
        A.esc(h.id) +
        '">' +
        checkButton(h, done) +
        '<span class="nb-habit-name" dir="auto">' +
        A.esc(h.name) +
        '</span></div>'
      );
    }
    function habitCard(h) {
      var today = A.today(),
        days = weekDays(today),
        done = dayMap(h.days),
        kept = days.filter(function (d) {
          return done[d];
        }).length;
      return (
        '<article class="card nb-habit' +
        (done[today] ? ' is-done' : '') +
        '" data-habit="' +
        A.esc(h.id) +
        '"><div class="nb-habit-top">' +
        checkButton(h, !!done[today]) +
        '<div class="nb-habit-meta"><div class="nb-habit-name" dir="auto">' +
        A.esc(h.name) +
        '</div><div class="nb-habit-sub">' +
        (kept
          ? A.fmtN(kept) + txt(' of the last 7 days', ' من آخر ٧ أيام')
          : txt('Not marked this week', 'لم يُحدّد هذا الأسبوع')) +
        '</div></div><button type="button" class="nb-icon-btn" data-nb="habit-edit" data-id="' +
        A.esc(h.id) +
        '" aria-label="' +
        A.esc(txt('Edit ' + h.name, 'تعديل ' + h.name)) +
        '">' +
        A.icon('edit', 's') +
        '</button></div><div class="nb-week" role="group" aria-label="' +
        txt('Last 7 days. Tap a day to mark it', 'آخر ٧ أيام. اضغط على اليوم لتحديده') +
        '">' +
        days
          .map(function (d) {
            var marked = !!done[d];
            return (
              '<button type="button" class="nb-day' +
              (d === today ? ' is-today' : '') +
              (marked ? ' is-done' : '') +
              '" data-nb="habit-day" data-id="' +
              A.esc(h.id) +
              '" data-day="' +
              d +
              '" aria-pressed="' +
              marked +
              '" aria-label="' +
              A.esc((d === today ? txt('Today, ', 'اليوم، ') : '') + A.fmtDate(d, 'short')) +
              '"><span class="nb-day-lbl" aria-hidden="true">' +
              dayShort(d) +
              '</span><span class="nb-day-dot" aria-hidden="true">' +
              (marked ? A.icon('check', 'xs') : '') +
              '</span></button>'
            );
          })
          .join('') +
        '</div></article>'
      );
    }
    /* five weeks of one habit, today last: a missed mark can be set right */
    function month(h) {
      var today = A.today(),
        done = dayMap(h.days),
        kept = 0,
        cells = '';
      for (var i = 34; i >= 0; i--) {
        var d = A.shift(today, -i),
          on = !!done[d];
        kept += on;
        cells +=
          '<button type="button" class="nb-cell' +
          (on ? ' is-done' : '') +
          (i ? '' : ' is-today') +
          '" data-nb="habit-day" data-id="' +
          A.esc(h.id) +
          '" data-day="' +
          d +
          '" aria-pressed="' +
          on +
          '" aria-label="' +
          A.esc((i ? '' : txt('Today, ', 'اليوم، ')) + A.fmtDate(d, 'short')) +
          '">' +
          A.fmtN(+d.slice(8)) +
          '</button>';
      }
      return (
        '<section class="card nb-month"><div class="spread"><h2 class="eyebrow">' +
        txt('The last five weeks', 'آخر خمسة أسابيع') +
        '</h2><small>' +
        A.plural(kept, 'day') +
        '</small></div><div class="nb-cells">' +
        weekDays(today)
          .map(function (d) {
            return '<span aria-hidden="true">' + dayShort(d) + '</span>';
          })
          .join('') +
        cells +
        '</div></section>'
      );
    }
    function habitsSection() {
      var habits = session.value.habits;
      return (
        banner('habits', addingHabit ? '' : addButton('habit-new', txt('Add', 'إضافة'))) +
        (addingHabit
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
          : '') +
        (habits.length
          ? '<div class="nb-list">' + habits.map(habitCard).join('') + '</div>'
          : addingHabit
            ? ''
            : '<p class="nb-none">' +
              txt('Choose one small action you can repeat each day.', 'اختر عملاً يسيرًا تكرّره كل يوم.') +
              '</p>')
      );
    }
    function entryCard(row) {
      var x = row.entry,
        parts = x.text.trim().split('\n'),
        rest = parts.slice(1).join(' ').trim(),
        d = x.day.split('-');
      return (
        '<button type="button" class="card nb-entry nb-' +
        section +
        '-entry" data-nb="edit" data-index="' +
        row.index +
        '"><span class="nb-date"><b>' +
        A.fmtN(+d[2]) +
        '</b><small>' +
        A.esc(monthShort(x.day)) +
        '</small></span><span class="grow"><b class="clamp1 nb-entry-title" dir="auto">' +
        A.esc(parts[0].slice(0, 96)) +
        '</b>' +
        (rest ? '<small class="clamp1" dir="auto">' + A.esc(rest.slice(0, 140)) + '</small>' : '') +
        '</span>' +
        A.icon('right', 's') +
        '</button>'
      );
    }
    function byMonth(rows) {
      var last = '',
        many = rows[0].entry.day.slice(0, 7) !== rows[rows.length - 1].entry.day.slice(0, 7);
      return rows
        .map(function (row) {
          var m = row.entry.day.slice(0, 7),
            head = many && m !== last ? '<h3 class="eyebrow nb-mon">' + A.esc(monthOf(row.entry.day)) + '</h3>' : '';
          last = m;
          return head + entryCard(row);
        })
        .join('');
    }
    function finder() {
      return (
        '<label class="nb-find">' +
        A.icon('search', 's') +
        '<input id="nbFind" type="search" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
        txt('Find an entry', 'ابحث في التدوينات') +
        '" aria-label="' +
        txt('Find an entry', 'ابحث في التدوينات') +
        '"></label><p class="nb-none" id="nbNone" hidden>' +
        txt('Nothing found', 'لا نتائج') +
        '</p>'
      );
    }
    function plain(t) {
      return t
        .normalize('NFD')
        .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
        .replace(/[ʿʾ’'`]/g, '')
        .toLowerCase();
    }
    function look() {
      var q = plain(get('nbFind').value.trim()),
        any = false;
      root.querySelectorAll('.nb-entry').forEach(function (el) {
        var hit = !q || plain(session.value.entries[+el.dataset.index].text).includes(q);
        el.hidden = !hit;
        any = any || hit;
      });
      root.querySelectorAll('.nb-mon').forEach(function (h) {
        h.hidden = !!q;
      });
      get('nbNone').hidden = any;
    }
    function entriesSection() {
      var will = section === 'will',
        rows = rowsOf(section),
        list = prompts(section),
        ask = A.dow(A.today()) % list.length;
      return (
        banner(section, addButton(section, will ? txt('New', 'جديد') : txt('Write', 'اكتب'))) +
        (will
          ? /* a debt or a trust is written once, in the waṣiyyah itself, where it is counted before the shares */
            '<div class="nb-templates">' +
            list
              .map(function (p, i) {
                return (
                  '<a href="#/wasiyyah/' +
                  ['money', 'trusts', 'papers'][i] +
                  '"><span class="nb-tpl-ic">' +
                  A.icon(['table', 'lock', 'book'][i], 's') +
                  '</span><span>' +
                  p[0] +
                  '</span></a>'
                );
              })
              .join('') +
            '</div><a class="card nb-print-bar press" href="#/wasiyyah"><span class="nb-tpl-ic">' +
            A.icon('notebook', 's') +
            '</span><span class="grow"><b>' +
            txt('Write your waṣiyyah', 'اكتب وصيتك') +
            '</b><small>' +
            txt('Step by step, with each heir’s share', 'خطوة خطوة، مع نصيب كل وارث') +
            '</small></span>' +
            A.icon('right', 's') +
            '</a>'
          : '<button type="button" class="card nb-ask" data-nb="starter" data-template="' +
            ask +
            '"><span class="grow"><small>' +
            txt('A question for today', 'سؤال اليوم') +
            '</small><b>' +
            list[ask][1] +
            '</b></span><span class="nb-ask-ic" aria-hidden="true">' +
            A.icon('edit', 's') +
            '</span></button>') +
        (rows.length
          ? (rows.length > 5 ? finder() : '') + '<div class="nb-list">' + byMonth(rows) + '</div>'
          : will
            ? '<p class="nb-none">' +
              txt('Anything more that you want kept under lock.', 'ما تريد حفظه خلف القفل فوق ذلك.') +
              '</p>'
            : '')
      );
    }
    function undoBar() {
      return undo
        ? '<div class="nb-undo" role="status" aria-live="polite"><span class="nb-undo-msg" dir="auto">' +
            A.esc(undo.msg) +
            '</span><button type="button" class="nb-undo-act" data-nb="habit-undo">' +
            txt('Undo', 'تراجع') +
            '</button><button type="button" class="nb-undo-x" data-nb="habit-undo-dismiss" aria-label="' +
            txt('Dismiss', 'إغلاق') +
            '">' +
            A.icon('close', 'xs') +
            '</button></div>'
        : '';
    }
    /* the way back stays for ten seconds, over the page instead of pushing it down */
    function showUndo() {
      var old = root.querySelector('.nb-undo');
      if (old) old.remove();
      clearTimeout(undoTimer);
      if (!undo) return;
      root.insertAdjacentHTML('beforeend', undoBar());
      undoTimer = setTimeout(function () {
        undo = null;
        showUndo();
      }, 10000);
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
    function overview() {
      var habits = session.value.habits,
        today = A.today(),
        doneN = habits.length ? marks(habits, today) : 0;
      return (
        '<div class="nb-actions">' +
        /* the waṣiyyah first: it is what the notebook is for */
        SECTIONS.map(destination).join('') +
        '</div>' +
        (habits.length
          ? '<section class="card nb-today" aria-label="' +
            txt('Today’s habits', 'عادات اليوم') +
            '"><div class="nb-today-head"><h2 class="eyebrow">' +
            txt('Today’s habits', 'عادات اليوم') +
            '</h2><span class="nb-today-pill' +
            (doneN === habits.length ? ' is-all' : '') +
            '">' +
            A.fmtN(doneN) +
            ' / ' +
            A.fmtN(habits.length) +
            '</span></div>' +
            habits.map(habitRow).join('') +
            '</section>'
          : '') +
        '<div class="nb-foot">' +
        biometricSettings() +
        '<div class="nb-foot-row">' +
        '<a class="btn ghost nb-foot-btn" href="#/wasiyyah">' +
        A.icon('notebook', 's') +
        '<span>' +
        txt('Waṣiyyah', 'الوصية') +
        '</span></a>' +
        btn('backup', A.icon('download', 's') + txt('Encrypted backup', 'نسخة مشفّرة'), 'ghost nb-foot-btn') +
        '</div><p class="nb-vault-note">' +
        A.icon('lock', 'xs') +
        '<span>' +
        txt('Encrypted on this device only', 'مشفّر على هذا الجهاز فقط') +
        '</span></p></div>'
      );
    }
    /* Opens the overview or a section. From one section to the next only the page below the tabs changes, so the tabs
       slide and nothing above them moves. */
    function home(opts) {
      opts = opts || {};
      editingHabit = null;
      clearTimeout(keepTimer);
      localStorage.removeItem(draftSlot);
      var body = !section ? overview() : section === 'habits' ? habitsSection() : entriesSection(),
        shell = section && root.querySelector('.nb-shell:not([data-in="home"])'),
        from = shell ? SECTIONS.indexOf(shell.dataset.in) : -1,
        to = SECTIONS.indexOf(section);
      root.closest('.view').classList.toggle('nb-in', !!section);
      if (shell) {
        var page = shell.querySelector('.nb-body');
        shell.dataset.in = section;
        shell.querySelector('.nb-tabs').style.setProperty('--i', to);
        shell.querySelectorAll('[role="tab"]').forEach(function (t) {
          var on = t.dataset.kind === section;
          t.setAttribute('aria-selected', on);
          t.tabIndex = on ? 0 : -1;
        });
        page.innerHTML = body;
        page.className = 'nb-body' + (from === to ? '' : to > from ? ' nb-next-in' : ' nb-prev-in');
        error('');
        focusOn(opts);
        if (from !== to && !opts.keepScroll) window.scrollTo(0, 0);
      } else
        render(
          '<div class="spread nb-bar">' +
            (section
              ? btn('overview', A.icon('left', 's') + txt('Notebook', 'دفتري'), 'ghost sm')
              : '<div class="nb-bar-date"><span class="eyebrow">' +
                A.esc(A.fmtDate(A.today(), 'short')) +
                '</span><small>' +
                A.esc(A.hijriText(A.today())) +
                '</small></div>') +
            lock +
            '</div><div class="nb-shell" data-in="' +
            (section || 'home') +
            '">' +
            (section ? tabs() : '') +
            '<div class="nb-body' +
            (opts.keepScroll ? '' : ' nb-rise') +
            '">' +
            body +
            '</div></div>',
          opts
        );
      showUndo();
    }
    /* a mark changes one habit and the figures beside it: nothing else on the page is drawn again */
    function marked(hid, focus) {
      var h = session.value.habits.find(function (x) {
          return x.id === hid;
        }),
        old = Array.from(root.querySelectorAll(section ? '[data-habit]' : '[data-row]')).find(function (el) {
          return (el.dataset.habit || el.dataset.row) === hid;
        });
      if (h && editingHabit === hid) {
        root.querySelector('.nb-month').outerHTML = month(h);
        showUndo();
        var cell = root.querySelector(focus);
        if (cell) {
          cell.classList.add('pop');
          cell.focus({ preventScroll: true });
        }
        return;
      }
      if (!h || !old) return home({ keepScroll: true });
      old.outerHTML = section ? habitCard(h) : habitRow(h);
      root.querySelectorAll('[data-live]').forEach(function (el) {
        el.outerHTML = el.dataset.live === 'week' ? week() : count('habits');
      });
      showUndo();
      var b = root.querySelector(focus);
      if (b) {
        b.classList.add('pop');
        b.focus({ preventScroll: true });
      }
    }
    function editHabit(hid) {
      var h = session.value.habits.find(function (x) {
        return x.id === hid;
      });
      if (!h) return home();
      editingHabit = hid;
      addingHabit = false;
      render(
        '<div class="spread nb-bar">' +
          btn('home', A.icon('left', 's') + txt('Back', 'رجوع'), 'ghost sm') +
          '<span class="nb-bar-end">' +
          lock +
          btn('habit-save', txt('Save', 'حفظ'), 'pri sm') +
          '</span></div><div class="card col">' +
          textInput('habitName', txt('Habit name', 'اسم العادة'), h.name, '') +
          small(txt('Habits are never shared.', 'لا تُشارك العادات أبدًا.')) +
          '</div>' +
          month(h) +
          btn('habit-remove', txt('Remove habit', 'حذف العادة'), 'warn'),
        {}
      );
    }
    /* the sheet is as long as what is written on it (browsers without field-sizing) */
    function fit(note) {
      if (!note || (window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'))) return;
      note.style.height = 'auto';
      note.style.height = note.scrollHeight + 'px';
    }
    function wordStatus(text) {
      var trimmed = (text || '').trim(),
        words = trimmed ? trimmed.split(/\s+/).length : 0;
      if (!words) return '';
      return A.fmtN(words) + (words === 1 ? txt(' word', ' كلمة') : txt(' words', ' كلمات'));
    }
    function updateMeta() {
      var el = get('nbMeta'),
        note = get('note');
      if (!el || !note) return;
      el.textContent = wordStatus(note.value);
    }
    function edit(index, type) {
      current = index;
      kind = type;
      section = kind === 'will' ? 'will' : 'day';
      addingHabit = false;
      editingHabit = null;
      root.closest('.view').classList.add('nb-in');
      var x = session.value.entries[index],
        will = kind === 'will';
      render(
        '<div class="spread nb-bar">' +
          btn('home', A.icon('left', 's') + txt('Back', 'رجوع'), 'ghost sm') +
          '<span class="nb-bar-end">' +
          lock +
          btn('save', txt('Save', 'حفظ'), 'pri sm') +
          '</span></div><div class="nb-editor nb-sheet nb-rise"><div class="nb-sheet-top"><div class="grow">' +
          '<span class="nb-kind-pill">' +
          A.icon(will ? 'mail' : 'book', 'xs') +
          '<span>' +
          A.esc(label(kind)) +
          '</span></span><b>' +
          A.esc(A.fmtDate(x ? x.day : A.today())) +
          '</b><small>' +
          A.esc(A.hijriText(x ? x.day : A.today())) +
          '</small></div>' +
          (x
            ? '<div class="nb-sheet-acts"><button type="button" class="nb-icon-btn" data-nb="share" aria-label="' +
              txt('Share this saved entry', 'مشاركة هذه التدوينة المحفوظة') +
              '">' +
              A.icon('share', 's') +
              '</button><button type="button" class="nb-icon-btn" data-nb="delete" aria-label="' +
              txt('Delete entry', 'حذف التدوينة') +
              '">' +
              A.icon('trash', 's') +
              '</button></div>'
            : '') +
          '</div>' +
          (kind === 'note'
            ? ''
            : '<div class="nb-prompt-strip"><p class="nb-question" id="nbQuestion" aria-live="polite">' +
              (will
                ? txt('What should my family know?', 'ماذا أريد أن تعرف أسرتي؟')
                : txt('What did I send ahead today?', 'ماذا قدّمت اليوم؟')) +
              '</p><div class="nb-prompts">' +
              prompts(kind)
                .map(function (p, i) {
                  return btn('prompt', p[0], 'sec sm', ' data-prompt="' + i + '" aria-pressed="false"');
                })
                .join('') +
              '</div></div>') +
          area('note', '<span class="sr">' + label(kind) + '</span>', x ? x.text : '') +
          '<div class="nb-sheet-foot">' +
          (kind === 'note'
            ? '<span></span>'
            : '<span class="nb-sheet-ref">' +
              (will
                ? txt('Personal notes only · Bukhārī 2738', 'ملاحظات شخصية فقط · البخاري ٢٧٣٨')
                : txt('Al-Ḥashr 59:18', 'الحشر ٥٩:١٨')) +
              '</span>') +
          '<span class="nb-sheet-meta" id="nbMeta" aria-live="polite">' +
          A.esc(wordStatus(x ? x.text : '')) +
          '</span></div></div>'
      );
      if (x) get('note').value = x.text;
      fit(get('note'));
      updateMeta();
      if (!x && matchMedia('(pointer: fine)').matches) get('note').focus({ preventScroll: true });
    }
    function output(data, personal) {
      render(
        small(
          personal
            ? txt('Encrypted. Keep it apart from your password.', 'مشفّرة. احفظها بعيدًا عن كلمة المرور.')
            : txt(
                'Send this to your trusted person, and its password another way. It cannot be recalled.',
                'أرسلها لشخص تثق به، وكلمة مرورها بطريقة أخرى. لا يمكن سحبها بعد الإرسال.'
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
      if (opts && opts.mark) marked(opts.mark, opts.focus);
      else if (opts && opts.enter) enter();
      else home(opts);
    }
    function enter() {
      var target = want;
      want = '';
      if (target === 'will') {
        section = 'will';
        if (!rowsOf('will').length) return edit(-1, 'will');
        return home();
      }
      if (target === 'day' || target === 'habits') section = target;
      return home();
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
        (Array.from(pass.trim()).length < 6 || Array.from(pass).length > 256 || pass !== get('again').value)
      )
        return error(
          txt(
            'Enter the same password (at least 6 characters) twice.',
            'أدخل كلمة مرور متطابقة من ٦ أحرف على الأقل مرتين.'
          )
        );
      if (a === 'read' || a === 'import' || a === 'unlock' || a === 'seal') {
        if (get('pass')) get('pass').value = '';
        if (get('again')) get('again').value = '';
      }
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
          if (id === epoch) await save({ entries: [], habits: [] }, key, salt, id, { enter: !secret });
          if (secret && id === epoch && session) {
            await enrol(secret, id);
            if (id === epoch && session) enter();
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

        var kept = localStorage.getItem(draftSlot),
          cut = kept ? kept.indexOf('|') : -1,
          data = draft ? await draft.data : cut > 0 ? kept.slice(cut + 1) : null,
          same = draft ? draft.version === snapshot : cut > 0 && kept.slice(0, cut) === mark(snapshot),
          d = null;
        draft = null;
        if (id !== epoch) return;
        if (data)
          try {
            d = (await open('ADKDRAFT1', data, null, result.key)).value;
          } catch (e) {
            /* it belongs to another notebook */
          }
        if (id !== epoch) return;
        if (d) {
          session = { key: result.key, salt: result.salt, value: parsed };
          edit(same ? d.index : -1, d.kind);
          get('note').value = d.text;
          fit(get('note'));
          return;
        }
        session = { key: result.key, salt: result.salt, value: parsed };
        return enter();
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
                    'Anyone enrolled in biometrics on this device can open your notebook. Keep your password too.',
                    'كل من سجّل بصمته على هذا الجهاز يمكنه فتح دفترك. احتفظ بكلمة المرور أيضًا.'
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
        edit(-1, section);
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
      if (a === 'habit-toggle' || a === 'habit-day') {
        var hid = b.dataset.id,
          today = A.today(),
          day = b.dataset.day || today,
          prev = cloneHabits(session.value.habits),
          nextHabits = cloneHabits(session.value.habits),
          target = nextHabits.find(function (x) {
            return x.id === hid;
          });
        if (!target) return;
        var seen = dayMap(target.days),
          wasDone = !!seen[day],
          when = day === today ? txt('today', 'اليوم') : A.fmtDate(day, 'short');
        if (wasDone) delete seen[day];
        else seen[day] = true;
        target.days = Object.keys(seen).sort().slice(-2000);
        A.N.haptic('tick');
        return save({ entries: session.value.entries, habits: nextHabits }, session.key, session.salt, id, {
          mark: hid,
          undo: {
            habits: prev,
            msg: wasDone
              ? txt('Unmarked “' + target.name + '” · ', 'أُلغي تحديد «' + target.name + '» · ') + when
              : txt('Marked “' + target.name + '” · ', 'حُدّدت «' + target.name + '» · ') + when
          },
          focus:
            '[data-nb="' +
            a +
            '"][data-id="' +
            (window.CSS && CSS.escape ? CSS.escape(hid) : String(hid).replace(/["\\]/g, '\\$&')) +
            '"]' +
            (a === 'habit-day' ? '[data-day="' + day + '"]' : '')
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
        return showUndo();
      }

      var list = session.value.entries.slice(),
        item = list[current];
      if (a === 'home') {
        if (get('note') && get('note').value !== (item ? item.text : '')) {
          A.confirm(
            txt('Discard your changes?', 'تجاهل التغييرات؟'),
            txt('Your unsaved edits will be lost.', 'ستُفقد التعديلات غير المحفوظة.'),
            txt('Discard', 'تجاهل'),
            function () {
              editingHabit = null;
              home();
            },
            true
          );
          return;
        }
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
            small(txt('Choose a different password for this entry.', 'اختر كلمة مرور مختلفة لهذه التدوينة.')) +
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
    /* back leaves a section, an entry or a form before it leaves the notebook */
    function stepBack() {
      var b = root.querySelector(session ? '[data-nb="home"],[data-nb="overview"]' : '[data-nb="lock"]');
      if (b) b.click();
      return !!b;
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
      tab: 0,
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
        A.stepBack = stepBack;
        SECTIONS.forEach(function (type) {
          new Image().src = picture(type);
        });
        root.oninput = function (e) {
          touch();
          if (e.target.id === 'note') {
            fit(e.target);
            updateMeta();
            keepDraft();
          } else if (e.target.id === 'nbFind') look();
        };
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
          } else if (/^Arrow(Left|Right)$/.test(e.key) && e.target.getAttribute('role') === 'tab') {
            var step = (e.key === 'ArrowRight') === (document.documentElement.dir !== 'rtl') ? 1 : 2,
              tab = root.querySelectorAll('[role="tab"]')[(SECTIONS.indexOf(section) + step) % 3];
            e.preventDefault();
            tab.focus();
            tab.click();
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
                      : session
                        ? txt('That didn’t work. Nothing was changed.', 'تعذّر ذلك. لم يتغيّر شيء.')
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
        A.stepBack = null;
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
