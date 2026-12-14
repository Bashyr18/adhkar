/* Separate from A.S, sync, search, reminders, and the plain JSON backup.
   Each shared copy has a fresh salt, independent password and purpose. */
(function () {
  'use strict';
  var A = window.A,
    slot = 'adhkar.private.v1',
    vault = 'ADK1',
    shared = 'ADKITEM1';
  // Keep unfinished writing across a screen lock, encrypted in memory only.
  var draft;
  function txt(en, ar) {
    return A.ar() ? ar : en;
  }
  function title() {
    return txt('Private notebook', 'دفتري الخاص');
  }
  function label(kind) {
    return kind === 'will' ? txt('Waṣiyyah', 'الوصية') : txt('Daily journal', 'يومياتي');
  }
  function bytes(str) {
    return new TextEncoder().encode(str);
  }
  function random(n) {
    return crypto.getRandomValues(new Uint8Array(n));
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
  function valid(x) {
    return (
      x &&
      (x.kind === 'day' || x.kind === 'will') &&
      typeof x.text === 'string' &&
      x.text.length <= 12000 &&
      /^\d{4}-\d\d-\d\d$/.test(x.day)
    );
  }
  function btn(action, name, style) {
    return '<button type="button" class="btn ' + (style || 'sec') + '" data-nb="' + action + '">' + name + '</button>';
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
      label('will') +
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
      live = false;
    var cancel = btn('home', txt('Cancel', 'إلغاء'), 'ghost'),
      lock = btn('lock', txt('Lock', 'قفل'), 'ghost');
    function get(id) {
      return root.querySelector('#' + id);
    }
    function render(body) {
      root.innerHTML = body + '<p role="alert" class="small gold" id="nbError"></p>';
      window.scrollTo(0, 0);
    }
    function error(msg) {
      get('nbError').textContent = msg;
    }
    function touch() {
      clearTimeout(timer);
      timer = setTimeout(close, 180000);
    }
    function close() {
      if (session && get('note')) {
        var text = get('note').value,
          original = session.value[current];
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
      session = snapshot = null;
      current = -1;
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
    function home() {
      var items = session.value,
        a = items
          .map(function (x, i) {
            return { entry: x, index: i };
          })
          .reverse()
          .sort(function (a, b) {
            return b.entry.day.localeCompare(a.entry.day);
          });
      render(
        '<div class="spread"><span class="eyebrow">' +
          A.esc(A.today()) +
          '</span>' +
          lock +
          '</div>' +
          '<div class="grid2">' +
          btn('day', label('day'), 'pri') +
          btn('will', label('will')) +
          '</div>' +
          (a.length
            ? a
                .map(function (row) {
                  var x = row.entry;
                  return (
                    '<button type="button" class="card col press" style="text-align:start;gap:6px" data-nb="edit" data-index="' +
                    row.index +
                    '"><span class="muted small">' +
                    label(x.kind) +
                    ' · ' +
                    x.day +
                    '</span><b dir="auto" class="clamp1" style="max-width:100%">' +
                    A.esc(x.text.slice(0, 96)) +
                    '</b></button>'
                  );
                })
                .join('')
            : small(txt('Choose a journal entry or a waṣiyyah note to begin.', 'ابدأ بتدوين يومياتك أو وصيتك.'))) +
          btn('backup', txt('Back up my notebook', 'نسخ الدفتر احتياطيًا'), 'ghost')
      );
    }
    function edit(index, type) {
      current = index;
      kind = type;
      var x = session.value[index],
        will = kind === 'will';
      render(
        '<div class="spread"><b>' +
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
              : txt(
                  'What did I send ahead today? What could I do better tomorrow?',
                  'ماذا قدّمت اليوم؟ وما الذي يمكن أن أحسّنه غدًا؟'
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
    async function save(value, key, salt, id) {
      var next = await seal(vault, value, key, salt);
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
      home();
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
          if (id === epoch) await save([], key, salt, id);
          return;
        }
        var result = await open(
          a === 'read' ? shared : vault,
          a === 'unlock' ? snapshot : get('packet').value.trim(),
          pass
        );
        if (id !== epoch) return;
        if (a === 'read') {
          if (!valid(result.value)) throw Error();
          return render(
            area('single', label(result.value.kind) + ' · ' + result.value.day, result.value.text, true) + lock
          );
        }
        if (!Array.isArray(result.value) || !result.value.every(valid)) throw Error();
        if (a === 'import' && snapshot === null) return save(result.value, result.key, result.salt, id);

        if (draft && draft.version === snapshot) {
          var data = await draft.data;
          if (id !== epoch) return;
          if (data) {
            var d = (await open('ADKDRAFT1', data, pass)).value;
            if (id !== epoch) return;
            session = result;
            draft = null;
            edit(d.index, d.kind);
            get('note').value = d.text;
            return;
          }
        }
        draft = null;
        session = result;
        return home();
      }
      if (!session) return close();
      var list = session.value.slice(),
        item = list[current];
      if (a === 'home') {
        if (
          get('note') &&
          get('note').value !== (item ? item.text : '') &&
          !window.confirm(txt('Discard your changes?', 'تجاهل التغييرات؟'))
        )
          return;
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
        list[current < 0 ? list.length : current] = { kind: kind, day: item ? item.day : A.today(), text: note };
        return save(list, session.key, session.salt, id);
      }
      if (!item) return;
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
        return save(list, session.key, session.salt, id);
      }
      if (a === 'share') {
        if (get('note').value !== item.text) return error(txt('Save your edits first.', 'احفظ تعديلاتك أولًا.'));
        return render(
          '<b>' +
            label(kind) +
            ' · ' +
            item.day +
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
