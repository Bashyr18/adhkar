// Disposable profile only. No real notes, passwords, clipboard or network.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(!process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:/.test(process.env.CDP_ORIGIN));
  const ev = p.eval;
  await p.size(320, 640, 1);
  await p.open();
  await ev('A.S.profile.onboarded=true;A.save(true);true');
  // Small deeds and bottom nav remain unchanged with no duplicate tracker routes.
  const navHrefs = await ev("Array.from(document.querySelectorAll('#nav a')).map(a=>a.getAttribute('href'))");
  assert.deepEqual(navHrefs, ['#/', '#/adhkar', '#/quran', '#/tracker', '#/salah']);
  assert.equal(await ev('typeof A.V.deeds'), 'function');
  await p.go('');
  assert.ok(await ev('!!document.querySelector("a[href=\\"#/notebook\\"]")'), 'notebook link on Today');

  await p.go('notebook');
  const click = async (action, fields = {}, selector) => {
    const sel = selector || `[data-nb="${action}"]`;
    const r =
      await ev(`(async()=>{for(let [id,value] of Object.entries(${JSON.stringify(fields)})){/* a busy computer may still be opening it */for(let i=0;i<100&&!document.getElementById(id);i++)await new Promise(r=>setTimeout(r,50));document.getElementById(id).value=value}
 const b=document.querySelector(${JSON.stringify(sel)});if(!b) throw Error(${JSON.stringify('Button missing: ' + sel)}); b.click();
 for(let i=0;i<200&&b.isConnected&&b.disabled;i++)await new Promise(r=>setTimeout(r,45));
 return document.getElementById('nbError').textContent;})()`);
    assert.ok(await ev('document.documentElement.scrollWidth<=320'), action + ' width');
    return r;
  };
  const pass = 'aA1!bB',
    other = 'sH4re-sample',
    note = 'Private entry <b>no markup</b> الحمد لله',
    habit1 = 'Read 2 pages <b>safely</b>',
    habit2 = 'Evening walk',
    habit2Renamed = 'Quiet evening walk';

  await p.wait(650);
  await p.shot('locked');
  // New passwords must be at least 6 chars (long passphrases supported).
  for (const bad of ['short', '      ']) assert.ok(await click('unlock', { pass: bad, again: bad }));
  assert.ok(await click('unlock', { pass, again: 'short' }));
  assert.equal(await click('unlock', { pass, again: pass }), '');

  const section = async (kind) => {
    if (await ev("!!document.querySelector('[data-nb=overview]')")) await click('overview');
    return click('section', {}, '[data-nb=section][data-kind=' + kind + ']');
  };
  await p.shot('overview');
  await section('habits');
  // Habit tracker: validation, custom name via keyboard Enter, 7-day history, check today, undo, edit/remove.
  await click('habit-new');
  assert.ok(await click('habit-add', { habitName: '   ' }));
  await ev(
    `(async()=>{const i=document.getElementById('habitName');i.value=${JSON.stringify(habit1)};i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,120));return true;})()`
  );
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 1);
  assert.equal(await ev("document.querySelector('.nb-habit-name').textContent"), habit1);
  assert.equal(await ev("document.querySelectorAll('.nb-habit-name b').length"), 0);
  assert.equal(await ev("document.querySelectorAll('[data-habit] .nb-day').length"), 7);
  assert.equal(await ev("document.querySelector('[data-nb=habit-toggle]').getAttribute('aria-pressed')"), 'false');

  await click('habit-new');
  assert.equal(await click('habit-add', { habitName: habit2 }), '');
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 2);

  // Check today -> undo banner -> undo -> direct check/uncheck -> check today again.
  const firstId = await ev("document.querySelectorAll('[data-habit]')[0].dataset.habit");
  const secondId = await ev("document.querySelectorAll('[data-habit]')[1].dataset.habit");
  await click('habit-toggle', {}, `[data-nb="habit-toggle"][data-id="${firstId}"]`);
  assert.equal(
    await ev(`document.querySelector('[data-nb="habit-toggle"][data-id="${firstId}"]').getAttribute('aria-pressed')`),
    'true'
  );
  assert.equal(await ev(`document.querySelectorAll('[data-habit="${firstId}"] .nb-day.is-today.is-done').length`), 1);
  assert.ok(await ev("!!document.querySelector('[data-nb=habit-undo]')"));

  // Touch target >= 44px on mobile interactive controls + balanced action button heights.
  const minTargets = await ev(`(() => {
    const sels = ['.nb-check', '.nb-icon-btn', '.nb-add-btn', '.nb-undo-act', '.nb-lock'];
    return sels.map(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { s, w: Math.round(r.width), h: Math.round(r.height) };
    });
  })()`);
  for (const t of minTargets) assert.ok(t.w >= 44 && t.h >= 44, `${t.s} too small: ${t.w}x${t.h}`);
  await click('overview');
  const actHeights = await ev(
    "Array.from(document.querySelectorAll('.nb-actions .nb-dest')).map(b=>Math.round(b.getBoundingClientRect().height))"
  );
  assert.equal(actHeights.length, 3);
  assert.ok(Math.abs(actHeights[1] - actHeights[2]) <= 2, `Action heights mismatch: ${actHeights.join(' vs ')}`);
  for (const h of actHeights) assert.ok(h >= 44, `Action height too small: ${h}`);
  await section('habits');
  await p.shot('habits-undo-en');

  // No streak pressure wording.
  assert.ok(await ev("!/streak|in a row/i.test(document.getElementById('notebook').innerText)"));

  // Undo check today.
  await click('habit-undo');
  assert.equal(
    await ev(`document.querySelector('[data-nb="habit-toggle"][data-id="${firstId}"]').getAttribute('aria-pressed')`),
    'false'
  );
  assert.equal(await ev("!!document.querySelector('[data-nb=habit-undo]')"), false);

  // Direct toggle check -> direct toggle uncheck -> check again.
  await click('habit-toggle', {}, `[data-nb="habit-toggle"][data-id="${firstId}"]`);
  assert.equal(
    await ev(`document.querySelector('[data-nb="habit-toggle"][data-id="${firstId}"]').getAttribute('aria-pressed')`),
    'true'
  );
  await click('habit-toggle', {}, `[data-nb="habit-toggle"][data-id="${firstId}"]`);
  assert.equal(
    await ev(`document.querySelector('[data-nb="habit-toggle"][data-id="${firstId}"]').getAttribute('aria-pressed')`),
    'false'
  );
  await click('habit-toggle', {}, `[data-nb="habit-toggle"][data-id="${firstId}"]`);

  // Another day of the week can be marked, in place, and taken back.
  const past = `[data-nb="habit-day"][data-id="${firstId}"]:nth-child(3)`;
  await ev('window.__banner=document.querySelector(".nb-banner");true');
  await click('habit-day', {}, past);
  assert.equal(await ev(`document.querySelector('${past}').getAttribute('aria-pressed')`), 'true');
  assert.ok(await ev('window.__banner===document.querySelector(".nb-banner")'), 'only the habit is drawn again');
  await click('habit-day', {}, past);
  assert.equal(await ev(`document.querySelector('${past}').getAttribute('aria-pressed')`), 'false');

  // Edit habit name and remove + undo remove.
  await click('habit-edit', {}, `[data-nb="habit-edit"][data-id="${secondId}"]`);
  await p.shot('habit-edit-en');
  assert.ok(await click('habit-save', { habitName: '   ' }));
  assert.equal(await click('habit-save', { habitName: habit2Renamed }), '');
  assert.equal(
    await ev(`document.querySelector('[data-habit="${secondId}"] .nb-habit-name').textContent`),
    habit2Renamed
  );
  await click('habit-edit', {}, `[data-nb="habit-edit"][data-id="${secondId}"]`);
  await click('habit-remove');
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 1);
  assert.ok(await ev("!!document.querySelector('[data-nb=habit-undo]')"));
  await click('habit-undo');
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 2);

  // Temporary habit removed permanently.
  await click('habit-new');
  await click('habit-add', { habitName: 'Temp habit' });
  const tempId = await ev("document.querySelectorAll('[data-habit]')[2].dataset.habit");
  await click('habit-edit', {}, `[data-nb="habit-edit"][data-id="${tempId}"]`);
  await click('habit-remove');
  await click('habit-undo-dismiss');
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 2);

  // Dedicated workspaces, each with its own entry list.
  await section('day');
  await click('day');
  await p.shot('daily');
  await click('save', { note });
  await click('day');
  await click('save', { note: 'Private personal matter note' });
  /* from one section straight to the next, by its tab: the tabs stay and the page under them changes */
  await ev("window.__tabs=document.querySelector('.nb-tabs');true");
  await click('section', {}, '[role=tab][data-kind=will]');
  assert.ok(
    await ev(
      "window.__tabs===document.querySelector('.nb-tabs') && document.querySelector('[role=tab][aria-selected=true]').dataset.kind==='will'"
    )
  );
  /* what the waṣiyyah already holds is opened there, and never asked for a second time here */
  assert.deepEqual(
    JSON.parse(
      await ev("JSON.stringify([].map.call(document.querySelectorAll('.nb-templates a'),a=>a.getAttribute('href')))")
    ),
    ['#/wasiyyah/money', '#/wasiyyah/trusts', '#/wasiyyah/papers']
  );
  await click('will');
  await p.shot('waṣiyyah');
  await click('prompt', { note: 'draft survives changing prompts' });
  assert.equal(await ev("document.getElementById('note').value"), 'draft survives changing prompts');
  await click('save', { note: 'separate private item' });
  assert.equal(await ev("document.querySelectorAll('[data-nb=edit]').length"), 1);
  await section('day');
  assert.equal(await ev("document.querySelectorAll('[data-nb=edit]').length"), 2);
  assert.ok(await ev("document.querySelector('.nb-entry-title').textContent.includes('Private personal matter note')"));
  // Back leaves the section first, and only then the notebook.
  await ev('window.__native.onBack();true');
  assert.ok(await ev("!!document.querySelector('.nb-actions') && location.hash==='#/notebook'"));
  // Privacy: neither entries nor habits appear in plaintext storage or A.S / A.S.deeds.
  assert.ok(
    await ev(
      `(()=>{const ls=JSON.stringify(localStorage), st=JSON.stringify(A.S); return !ls.includes('Private entry')&&!st.includes('separate private item')&&!ls.includes('Read 2 pages')&&!st.includes('Read 2 pages')&&!ls.includes('Quiet evening walk')&&!st.includes('Quiet evening walk')&&Object.keys(A.S.deeds||{}).length===0;})()`
    )
  );

  // Full encrypted backup preserves entries and habits; shared copy contains ONLY the single note.
  await click('backup');
  const backup = await ev('document.getElementById("out").value');
  await click('home');
  await section('will');
  await click('edit');
  await click('share');
  for (const bad of ['short', '      ']) assert.ok(await click('seal', { pass: bad, again: bad }));
  assert.ok(await click('seal', { pass, again: pass }));
  assert.equal(await click('seal', { pass: other, again: other }), '');
  const one = await ev('document.getElementById("out").value');
  assert.ok(one.startsWith('ADKITEM1.'));
  // Verify decrypted shared copy payload never carries habits or other entries.
  const sharedKeys = await ev(`(async()=>{
    const parts=${JSON.stringify(one)}.split('.'),
      unp=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),
      utf=s=>new TextEncoder().encode(s),
      seed=await crypto.subtle.importKey('raw',utf(${JSON.stringify(other)}),'PBKDF2',false,['deriveKey']),
      key=await crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,salt:unp(parts[1]),hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['decrypt']),
      plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unp(parts[2]),additionalData:utf('ADKITEM1')},key,unp(parts[3])),
      obj=JSON.parse(new TextDecoder().decode(plain));
    return {keys:Object.keys(obj).sort(), text:obj.text, raw:new TextDecoder().decode(plain)};
  })()`);
  assert.deepEqual(sharedKeys.keys, ['day', 'kind', 'text']);
  assert.equal(sharedKeys.text, 'separate private item');
  assert.ok(!sharedKeys.raw.includes('Read 2 pages') && !sharedKeys.raw.includes('habits'));

  await ev('window.__native.lockNotebook();true');
  await click('receive');
  assert.ok(await click('read', { packet: backup, pass }));
  assert.ok(await click('read', { packet: one, pass }));
  assert.ok(await click('read', { packet: one.slice(0, -6) + 'XX' + one.slice(-4), pass: other }));
  // A crafted ADKITEM1 containing a habit object must be rejected.
  const fakeHabitShare = await ev(`(async()=>{
    const utf=x=>new TextEncoder().encode(x), enc=x=>btoa(String.fromCharCode(...new Uint8Array(x))),
      salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12)),
      seed=await crypto.subtle.importKey('raw',utf(${JSON.stringify(other)}),'PBKDF2',false,['deriveKey']),
      key=await crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,salt,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt']),
      data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf('ADKITEM1')},key,utf(JSON.stringify({id:'abc',name:'Secret habit',created:'2026-01-01',days:[]})));
    return ['ADKITEM1',enc(salt),enc(iv),enc(data)].join('.');
  })()`);
  assert.ok(await click('read', { packet: fakeHabitShare, pass: other }));
  assert.equal(await click('read', { packet: one, pass: other }), '');
  assert.equal(await ev('document.getElementById("single").value'), 'separate private item');
  assert.ok(
    await ev(
      "!document.body.innerText.includes('Private entry')&&!document.body.innerText.includes('Read 2 pages')&&!document.querySelector('[data-nb=edit]')&&!document.querySelector('[data-habit]')"
    )
  );
  await click('lock');
  assert.ok(await click('unlock', { pass: other }));
  assert.equal(await click('unlock', { pass }), '');
  await p.go('');
  await p.go('notebook');
  assert.ok(await ev("!!document.getElementById('pass')"));

  // Erase & restore full encrypted backup (restores both entries and habits).
  await ev('A.eraseNotebook();window.__native.lockNotebook();true');
  await click('restore');
  assert.ok(await click('import', { packet: one, pass: other }));
  assert.equal(await click('import', { packet: backup, pass }), '');
  await section('day');
  assert.equal(await ev("document.querySelectorAll('[data-nb=edit]').length"), 2);
  await section('habits');
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 2);
  assert.equal(
    await ev(`document.querySelector('[data-nb="habit-toggle"][data-id="${firstId}"]').getAttribute('aria-pressed')`),
    'true'
  );

  await section('will');
  // Delete entries (will + note), keep draft across lock, lock on pagehide.
  await click('edit');
  await click('delete');
  await click('remove');
  await section('day');
  await click('edit');
  await click('delete');
  await click('remove');
  await click('edit');
  assert.equal(await ev("document.getElementById('note').value"), note);
  await ev("document.getElementById('note').value='unfinished';window.__native.lockNotebook();true");
  await click('unlock', { pass });
  assert.equal(await ev("document.getElementById('note').value"), 'unfinished');
  await ev("window.dispatchEvent(new Event('pagehide'));true");
  assert.ok(await ev("!document.getElementById('note')&&!!document.getElementById('pass')"));

  // Seed rich dummy multi-day 7-day history for EN & Arabic RTL small-width screenshots.
  await ev(`(async()=>{
    const t=A.today(), s=n=>A.shift(t,n),
      payload={
        v:2,
        entries:[
          {kind:'day',day:t,text:'Quiet gratitude after Fajr and a calm morning.'},
          {kind:'note',day:s(-1),text:'Personal matters and quiet notes for the week.'},
          {kind:'will',day:s(-2),text:'Personal note on family trusts and records.'}
        ],
        habits:[
          {id:'h1',name:'Read two pages of Qurʾān',created:s(-6),days:[s(-6),s(-4),s(-3),s(-1),t]},
          {id:'h2',name:'Ten minutes of quiet walk',created:s(-6),days:[s(-5),s(-2)]},
          {id:'h3',name:'قراءة ورد المساء بهدوء',created:s(-5),days:[s(-4),s(-1),t]}
        ]
      },
      utf=x=>new TextEncoder().encode(x), enc=x=>btoa(String.fromCharCode(...new Uint8Array(x))),
      salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12)),
      seed=await crypto.subtle.importKey('raw',utf(${JSON.stringify(pass)}),'PBKDF2',false,['deriveKey']),
      key=await crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,salt,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt']),
      data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf('ADK1')},key,utf(JSON.stringify(payload)));
    localStorage.setItem('adhkar.private.v1',['ADK1',enc(salt),enc(iv),enc(data)].join('.'));
    window.__native.lockNotebook();
    return true;
  })()`);
  assert.equal(await click('unlock', { pass }), '');
  await section('day');
  assert.ok(await ev("document.body.innerText.includes('Personal matters')"));
  await section('habits');
  assert.equal(await ev('document.querySelectorAll(\'[data-habit="h1"] .nb-day.is-done\').length'), 5);
  assert.equal(await ev('document.querySelectorAll(\'[data-habit="h2"] .nb-day.is-done\').length'), 2);
  await p.wait(300);
  await p.shot('habits-en', true);

  // Arabic RTL at 320px width.
  await ev("A.setLang('ar');true");
  await p.go('notebook', 600);
  assert.equal(await ev('document.documentElement.dir'), 'rtl');
  assert.ok(await ev('document.documentElement.scrollWidth<=320'), 'rtl locked width');
  await p.shot('locked-ar-rtl');
  assert.equal(await click('unlock', { pass }), '');
  assert.ok(await ev('document.documentElement.scrollWidth<=320'), 'rtl unlocked width');
  await p.shot('overview-ar');
  await section('habits');
  const rtlTargets = await ev(`(() => {
    return ['.nb-check', '.nb-icon-btn', '.nb-add-btn', '.nb-lock'].map(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { s, w: Math.round(r.width), h: Math.round(r.height) };
    });
  })()`);
  for (const t of rtlTargets) assert.ok(t.w >= 44 && t.h >= 44, `RTL ${t.s} too small: ${t.w}x${t.h}`);
  await p.wait(300);
  await p.shot('habits-ar-rtl', true);
  await ev("A.setLang('en');true");
  await p.go('notebook', 400);
  for (let i = 0; i < 40 && !(await ev('!!window.__native.lockNotebook')); i++) await p.wait(150);

  // Legacy ciphertext (empty [] and populated [entry]) must still unlock with the complete original >12-char password.
  await ev(
    `(async()=>{const utf=x=>new TextEncoder().encode(x), enc=x=>btoa(String.fromCharCode(...new Uint8Array(x))), salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)), seed=await crypto.subtle.importKey("raw",utf("legacy password example"),"PBKDF2",false,["deriveKey"]),key=await crypto.subtle.deriveKey({name:"PBKDF2",iterations:600000,salt,hash:"SHA-256"},seed,{name:"AES-GCM",length:256},false,["encrypt"]),data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf("ADK1")},key,utf('[{"kind":"day","day":"2026-01-01","text":"legacy note"}]'));localStorage.setItem("adhkar.private.v1",["ADK1",enc(salt),enc(iv),enc(data)].join("."));window.__native.lockNotebook();return true})()`
  );
  assert.equal(await click('unlock', { pass: 'legacy password example' }), '');
  await section('day');
  assert.equal(await ev("document.querySelectorAll('[data-nb=edit]').length"), 1);
  assert.equal(await ev("document.querySelectorAll('[data-habit]').length"), 0);
  assert.deepEqual(p.errs, []);
  console.log('Notebook checks passed');
};
