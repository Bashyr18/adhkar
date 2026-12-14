// Disposable profile only. No real notes, passwords, clipboard or network.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(!process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:/.test(process.env.CDP_ORIGIN));
  const ev = p.eval;
  await p.size(320, 640, 1);
  await p.open();
  await ev('A.S.profile.onboarded=true;A.save(true);true');
  await p.go('notebook');
  const click = async (action, fields = {}) => {
    const r =
      await ev(`(async()=>{for(let [id,value] of Object.entries(${JSON.stringify(fields)}))document.getElementById(id).value=value;
 const b=document.querySelector('[data-nb="${action}"]');if(!b) throw Error("Button missing: ${action}"); b.click();
 for(let i=0;i<200&&b.isConnected&&b.disabled;i++)await new Promise(r=>setTimeout(r,45));
 return document.getElementById('nbError').textContent;})()`);
    assert.ok(await ev('document.documentElement.scrollWidth<=320'), action + ' width');
    return r;
  };
  const pass = 'aA1!bB',
    other = 'sH4re-sample',
    note = 'Private entry <b>no markup</b> الحمد لله';
  await p.wait(650);
  await p.shot('locked');
  for (const bad of ['short', '1234567890123', '      ']) assert.ok(await click('unlock', { pass: bad, again: bad }));
  assert.ok(await click('unlock', { pass, again: 'short' }));
  assert.equal(await click('unlock', { pass, again: pass }), '');
  await click('day');
  await p.shot('daily');
  await click('save', { note });
  await click('will');
  await click('save', { note: 'separate private item' });
  assert.ok(
    await ev(
      "!JSON.stringify(localStorage).includes('Private entry')&&!JSON.stringify(A.S).includes('separate private item')"
    )
  );
  await click('backup');
  const backup = await ev('document.getElementById("out").value');
  await click('home');
  await click('edit');
  await click('share');
  for (const bad of ['short', '1234567890123']) assert.ok(await click('seal', { pass: bad, again: bad }));
  assert.ok(await click('seal', { pass, again: pass }));
  assert.equal(await click('seal', { pass: other, again: other }), '');
  const one = await ev('document.getElementById("out").value');
  assert.ok(one.startsWith('ADKITEM1.'));
  await ev('window.__native.lockNotebook();true');
  await click('receive');
  assert.ok(await click('read', { packet: backup, pass }));
  assert.ok(await click('read', { packet: one, pass }));
  assert.ok(await click('read', { packet: one.slice(0, -6) + 'XX' + one.slice(-4), pass: other }));
  assert.equal(await click('read', { packet: one, pass: other }), '');
  assert.equal(await ev('document.getElementById("single").value'), 'separate private item');
  assert.ok(await ev("!document.body.innerText.includes('Private entry')&&!document.querySelector('[data-nb=edit]')"));
  await click('lock');
  assert.ok(await click('unlock', { pass: other }));
  assert.equal(await click('unlock', { pass }), '');
  await p.go('profile');
  await p.go('notebook');
  assert.ok(await ev("!!document.getElementById('pass')"));
  await ev('A.eraseNotebook();window.__native.lockNotebook();true');
  await click('restore');
  assert.ok(await click('import', { packet: one, pass: other }));
  assert.equal(await click('import', { packet: backup, pass }), '');
  assert.equal(await ev("document.querySelectorAll('[data-nb=edit]').length"), 2);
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
  // Legacy ciphertext must still unlock with the complete original password.
  await ev(
    `(async()=>{const utf=x=>new TextEncoder().encode(x), enc=x=>btoa(String.fromCharCode(...new Uint8Array(x))), salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)), seed=await crypto.subtle.importKey("raw",utf("legacy password example"),"PBKDF2",false,["deriveKey"]),key=await crypto.subtle.deriveKey({name:"PBKDF2",iterations:600000,salt,hash:"SHA-256"},seed,{name:"AES-GCM",length:256},false,["encrypt"]),data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf("ADK1")},key,utf("[]"));localStorage.setItem("adhkar.private.v1",["ADK1",enc(salt),enc(iv),enc(data)].join("."));window.__native.lockNotebook();return true})()`
  );
  assert.equal(await click('unlock', { pass: 'legacy password example' }), '');
  assert.deepEqual(p.errs, []);
  console.log('Notebook checks passed');
};
