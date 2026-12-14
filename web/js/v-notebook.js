/* Separate from A.S, sync, search, reminders, and the plain JSON backup.
   Each shared copy has a fresh salt, independent password and purpose.
   Personal habits stay inside the encrypted vault only and are never shared. */
(function () {
  'use strict';
  var A = window.A,
    slot = 'adhkar.private.v1',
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
  async function derive(pass, salt) {
    var seed = await crypto.subtle.importKey('raw', bytes(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: 600000 },
      seed,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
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
  async function open(type, raw, pass) {
    var parts = raw.split('.');
    if (parts.length !== 4 || parts[0] !== type || parts[1].length !== 24 || parts[2].length !== 16) throw Error();
    var salt = unpack(parts[1]),
      iv = unpack(parts[2]);
    if (salt.length !== 16 || iv.length !== 12) throw Error();
    var key = await derive(pass, salt);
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
  A.eraseNotebook = function () {
    draft = null;
    localStorage.removeItem(slot);
  };
  A.V.notebook = function () {
    var root,
      session,
      snapshot,
      timer,
      epoch = 0,
      busy = false,
      current = -1,
      kind,
      filter = 'all',
      addingHabit = false,
      editingHabit = null,
      undo = null,
      live = false;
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
    function close() {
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
      filter = 'all';
      addingHabit = false;
      editingHabit = null;
      busy = false;
      if (!live) return;
      root.replaceChildren();
      if (!window.crypto || !crypto.subtle)
        return render(small(txt('Secure storage is unavailable here.', 'التخزين الآمن غير متاح هنا.')));
      try {
        snapshot = localStorage.getItem(slot);
      } catch (e) {
        return render(small(txt('Device storage is unavailable.', 'تعذّر فتح مساحة التخزين.')));
      }
      render(
        '<div class="card col">' +
          small(
            snapshot
              ? txt('Unlock on this device.', 'افتح الدفتر على هذا الجهاز.')
              : txt(
                  'Encrypted on this device only. Excluded from sync and regular backups. Keep your password safe. It cannot be reset.',
                  'مشفّر على هذا الجهاز فقط، ولا يدخل في المزامنة أو النسخ العادية. احفظ كلمة المرور، فلا يمكن استعادتها.'
                )
          ) +
          passwords(snapshot === null) +
          btn('unlock', snapshot === null ? txt('Create notebook', 'إنشاء الدفتر') : txt('Unlock', 'فتح'), 'pri') +
          '</div>' +
          btn('receive', txt('Open a shared entry', 'فتح تدوينة مشتركة'), 'ghost') +
          (snapshot === null ? btn('restore', txt('Restore an encrypted backup', 'استعادة نسخة مشفّرة'), 'ghost') : '')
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
          : !addingHabit
            ? '<div class="card col nb-empty">' +
              small(
                txt(
                  'Keep quiet daily habits here, encrypted on this device only.',
                  'تابع عاداتك اليومية بهدوء هنا، مشفّرة على هذا الجهاز فقط.'
                )
              ) +
              '</div>'
            : '';
      return (
        '<section class="nb-sec" aria-label="' +
        A.esc(txt('Personal habits', 'عاداتي الخاصة')) +
        '"><div class="nb-head"><div class="nb-head-t"><h2>' +
        txt('Personal habits', 'عاداتي الخاصة') +
        '</h2><span class="muted small">' +
        txt('Private · one day at a time', 'خاصة · يومًا بيوم') +
        '</span></div>' +
        (addingHabit
          ? ''
          : btn('habit-new', A.icon('plus', 'xs') + '<span>' + txt('Add', 'إضافة') + '</span>', 'sec sm nb-add-btn')) +
        '</div>' +
        undoHtml +
        addFormHtml +
        listHtml +
        '</section>'
      );
    }
    function home(opts) {
      editingHabit = null;
      var items = session.value.entries,
        all = items
          .map(function (x, i) {
            return { entry: x, index: i };
          })
          .reverse()
          .sort(function (x, y) {
            return y.entry.day.localeCompare(x.entry.day);
          }),
        a =
          filter === 'all'
            ? all
            : all.filter(function (row) {
                return row.entry.kind === filter;
              }),
        tabsHtml = all.length
          ? '<div class="nb-tabs" role="tablist" aria-label="' +
            A.esc(txt('Filter entries', 'تصفية التدوينات')) +
            '">' +
            [
              ['all', txt('All', 'الكل')],
              ['day', label('day')],
              ['note', label('note')],
              ['will', label('will')]
            ]
              .map(function (t) {
                var active = filter === t[0];
                return (
                  '<button type="button" class="chip nb-tab' +
                  (active ? ' on' : '') +
                  '" role="tab" aria-selected="' +
                  active +
                  '" data-nb="filter" data-kind="' +
                  t[0] +
                  '">' +
                  t[1] +
                  '</button>'
                );
              })
              .join('') +
            '</div>'
          : '';
      render(
        '<div class="spread nb-bar"><span class="eyebrow">' +
          A.esc(A.fmtDate(A.today(), 'short')) +
          '</span>' +
          lock +
          '</div><div class="nb-cols">' +
          habitsSection() +
          '<section class="nb-sec" aria-label="' +
          A.esc(txt('Reflections, private notes and waṣiyyah', 'التأملات والملاحظات الخاصة والوصية')) +
          '"><div class="nb-head"><div class="nb-head-t"><h2>' +
          txt('Journal & private notes', 'اليوميات والملاحظات الخاصة') +
          '</h2><span class="muted small">' +
          txt('Daily thoughts, gratitude, personal matters & waṣiyyah', 'تأملات وامتنان وشؤون خاصة ووصية') +
          '</span></div></div>' +
          '<div class="nb-actions">' +
          btn('day', label('day'), 'pri') +
          btn('note', label('note')) +
          btn('will', label('will'), 'sec nb-act-wide') +
          '</div>' +
          tabsHtml +
          (a.length
            ? a
                .map(function (row) {
                  var x = row.entry;
                  return (
                    '<button type="button" class="card col press nb-entry" data-nb="edit" data-index="' +
                    row.index +
                    '"><span class="muted small">' +
                    label(x.kind) +
                    ' · ' +
                    A.esc(A.fmtDate(x.day, 'short')) +
                    '</span><b dir="auto" class="clamp1 nb-entry-title">' +
                    A.esc(x.text.slice(0, 96)) +
                    '</b></button>'
                  );
                })
                .join('')
            : all.length
              ? small(txt('No entries in this section yet.', 'لا توجد تدوينات في هذا القسم بعد.'))
              : small(
                  txt(
                    'Start a daily reflection, a private note or a waṣiyyah note.',
                    'ابدأ بتأمل يومي أو ملاحظة خاصة أو وصية.'
                  )
                )) +
          '</section></div>' +
          '<div class="nb-foot">' +
          '<a class="btn ghost" href="#/journal">' +
          txt('My duʿāʾs · supplications & answered requests', 'أدعيتي · الدعاء والاستجابة') +
          '</a>' +
          btn('backup', txt('Back up my notebook', 'نسخ الدفتر احتياطيًا'), 'ghost') +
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
      addingHabit = false;
      editingHabit = null;
      var x = session.value.entries[index],
        will = kind === 'will';
      render(
        '<div class="spread nb-bar"><b>' +
          label(kind) +
          '</b>' +
          lock +
          '</div><div class="card col">' +
          small(
            will
              ? txt(
                  'Who is owed something? Record debts, entrusted belongings and where to find your signed will. These are personal notes.',
                  'مَن له حقّ عليك؟ دوّن ديونك والأمانات ومكان وصيتك الموقّعة. هذه ملاحظات شخصية.'
                ) +
                  ' · ' +
                  txt('Bukhārī 2738', 'البخاري ٢٧٣٨')
              : kind === 'note'
                ? txt(
                    'Personal matters and private reflections kept encrypted on this device only.',
                    'شؤون شخصية وتأملات خاصة محفوظة ومشفّرة على هذا الجهاز فقط.'
                  )
                : txt(
                    'Daily thoughts, gratitude and lessons. What did I send ahead today, and what can I do better tomorrow?',
                    'أفكار يومية وامتنان ودروس. ماذا قدّمت اليوم، وما الذي يمكن أن أحسّنه غدًا؟'
                  ) +
                  ' · ' +
                  txt('Al-Ḥashr 59:18', 'الحشر ٥٩:١٨')
          ) +
          area('note', x ? x.day : A.today(), x ? x.text : '') +
          btn('save', txt('Save', 'حفظ'), 'pri') +
          cancel +
          '</div>' +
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
      if (a === 'read' || a === 'import' || a === 'unlock') {
        if (a === 'unlock' && snapshot === null) {
          var salt = random(16),
            key = await derive(pass, salt);
          if (id === epoch) await save({ entries: [], habits: [] }, key, salt, id);
          return;
        }
        var result = await open(
          a === 'read' ? shared : vault,
          a === 'unlock' ? snapshot : get('packet').value.trim(),
          pass
        );
        if (id !== epoch) return;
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
            var d = (await open('ADKDRAFT1', data, pass)).value;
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
      if (a === 'filter') {
        filter = b.dataset.kind || 'all';
        return home({ keepScroll: true });
      }
      if (a === 'edit') return edit(+b.dataset.index, list[+b.dataset.index].kind);
      if (a === 'day' || a === 'note' || a === 'will') return edit(-1, a);
      if (a === 'backup') return output(snapshot, true);
      if (a === 'copy') {
        get('out').select();
        return A.copy(get('out').value);
      }
      if (a === 'save') {
        var note = get('note').value;
        if (!note.trim()) return error(txt('Write something first.', 'اكتب شيئًا أولًا.'));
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
    }
    function changed(e) {
      if (e.key === slot || e.key === null) close();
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
                '[data-nb="unlock"],[data-nb="import"],[data-nb="read"],[data-nb="seal"]'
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
            if (id === epoch)
              error(
                err.name === 'QuotaExceededError'
                  ? txt('Storage full. Nothing was saved.', 'مساحة التخزين ممتلئة. لم يُحفظ شيء.')
                  : txt('Check the password and encrypted text.', 'تحقق من كلمة المرور والنص المشفّر.')
              );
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
      },
      unmount: function () {
        live = false;
        close();
        root.replaceChildren();
        delete window.__native.lockNotebook;
        document.removeEventListener('visibilitychange', background);
        window.removeEventListener('pagehide', close);
        window.removeEventListener('storage', changed);
      }
    };
  };
})();
