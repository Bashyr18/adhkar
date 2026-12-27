// Disposable browser profile, synthetic notebook and simulated mobile bridge only.
// Exercises the real WebCrypto and notebook lifecycle. Native hardware needs device tests.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(!process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:/.test(process.env.CDP_ORIGIN));
  const ev = p.eval;
  await p.size(320, 640, 1);
  await p.open();
  await ev('A.S.profile.onboarded=true;A.save(true);true');
  await p.go('');
  assert.ok(await ev('!!document.querySelector("a[href=\\"#/notebook\\"]")'), 'notebook link on Today');
  await p.go('notebook');
  const has = (action) => ev(`!!document.querySelector('[data-nb="${action}"]')`);
  const lock = () => ev('window.__native.lockNotebook();true');
  const click = async (action, fields = {}) => {
    assert.ok(await has(action), action);
    const msg = await ev(`(async () => {
      for (const [id,value] of Object.entries(${JSON.stringify(fields)})) document.getElementById(id).value=value;
      const b=document.querySelector('[data-nb="${action}"]');
      b.click();
      for(let i=0;i<200&&b.isConnected&&b.disabled;i++) await new Promise(r=>setTimeout(r,25));
      if (b.isConnected && b.disabled) throw Error("Button still busy");
      return document.getElementById('nbError').textContent;
    })()`);
    assert.ok(await ev('document.documentElement.scrollWidth<=320'), action + ' width');
    return msg;
  };
  const reflections = () => ev("document.querySelector('[data-nb=section][data-kind=day]').click();true");
  const pass = 'V7!local';
  await click('unlock', { pass, again: pass });
  assert.ok(!(await has('bio-settings')));
  await reflections();
  await click('day');
  await click('save', { note: 'Dummy notebook text' });
  const encrypted = await ev("localStorage.getItem('adhkar.private.v1')");
  await ev(`window.bioMock={type:'face', mode:'normal', calls:[], key:'', salt:'', pending:null};
    window.AndroidBridge={
      notebookBioType:()=>bioMock.type,
      notebookBio:(action,id,salt,key,arabic)=>{
        const m=bioMock;
        m.calls.push(action);
        const done=(value)=>setTimeout(()=>window.__native.onNotebookBio?.(id,value),5);
        if (action==='cancel') return;
        if (action==='clear') { m.key=''; m.salt=''; if (id) done('ok'); return; }
        if (m.mode==='cancel') return done('');
        if (action==='enable') {m.key=key;m.salt=salt;return done('ok');}
        if (action==='unlock') {
          if (m.mode==='late') { m.pending=()=>done(m.key); return; }
          if (m.mode==='wrong') return done(btoa('0'.repeat(32)));
          return done(salt===m.salt?m.key:'');
        }
      }
    };true`);
  await lock();
  assert.ok(!(await has('bio-open')));
  /* where the device has biometrics the password step offers them, ticked; unticked, it is a plain unlock */
  assert.ok(await ev("document.getElementById('bioNext').checked"));
  await ev("document.getElementById('bioNext').checked=false;true");
  await click('unlock', { pass });
  assert.deepEqual(await ev('bioMock.calls'), []);
  await lock();
  assert.ok(!(await ev("document.getElementById('bioNext').checked")), 'no is remembered');
  await ev("document.getElementById('bioNext').checked=true;true");
  assert.equal(await click('unlock', { pass }), '');
  assert.ok(await ev("bioMock.calls.at(-1)==='enable' && !!localStorage.getItem('adhkar.private.bio.v1')"));
  /* biometrics lead: the password waits behind its own button, and the page asks by itself once */
  await lock();
  assert.ok(await ev("document.getElementById('nbPass').hidden"));
  await p.shot('bio-first');
  const asks = () => ev("bioMock.calls.filter(x=>x==='unlock').length");
  await ev("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});bioMock.mode='cancel';true");
  await p.go('');
  await p.go('notebook');
  await p.wait(900);
  assert.equal(await asks(), 1, 'asked on opening');
  assert.ok(!(await ev("document.getElementById('nbPass').hidden")), 'password offered after a cancel');
  await ev("document.dispatchEvent(new Event('visibilitychange'));true");
  await p.wait(500);
  assert.equal(await asks(), 1, 'never asks itself again after a cancel');
  await ev("bioMock.mode='normal';true");
  assert.equal(await click('bio-open'), '');
  await click('bio-settings');
  await click('bio-off');
  await ev('bioMock.calls=[];true');
  await click('bio-settings');
  assert.ok(await click('bio-enable', { pass: 'incorrect' }));
  assert.deepEqual(await ev('bioMock.calls'), []);
  await ev("bioMock.mode='cancel'");
  assert.ok(await click('bio-enable', { pass }));
  assert.ok(await has('bio-enable'));
  await ev("bioMock.mode='normal'");
  assert.equal(await click('bio-enable', { pass }), '');
  assert.ok(
    await ev(`atob(bioMock.key).length===32 && bioMock.salt===localStorage.getItem('adhkar.private.v1').split('.')[1] &&
     [JSON.stringify(localStorage),JSON.stringify(A.S)].every(t=>!t.includes(bioMock.key)&&!t.includes('${pass}'))`)
  );
  await click('backup');
  assert.equal(await ev('document.getElementById("out").value'), encrypted);
  await lock();
  assert.ok(await has('bio-open'));
  await p.shot('face-locked');
  for (const mode of ['cancel', 'wrong']) {
    await ev(`bioMock.mode='${mode}'`);
    assert.ok(await click('bio-open'));
    assert.ok(await has('unlock'));
    assert.ok(!(await has('edit')));
  }
  await ev(`bioMock.mode='late';document.querySelector('[data-nb="bio-open"]').click();
    window.dispatchEvent(new Event('pagehide'));bioMock.pending();true`);
  await p.wait(100);
  assert.ok(await has('unlock'));
  assert.equal(await ev('bioMock.calls.at(-1)'), 'cancel');
  await ev(`bioMock.mode='normal';bioMock.type='strong';true`);
  await lock();
  assert.equal(await click('bio-open'), '');
  await reflections();
  assert.ok(await has('edit'));
  await click('edit');
  await ev("document.getElementById('note').value='unsaved dummy draft';true");
  await lock();
  await click('bio-open');
  assert.equal(await ev("document.getElementById('note').value"), 'unsaved dummy draft');
  await click('save');
  await ev("bioMock.type='';true");
  await lock();
  assert.ok(!(await has('bio-open')));
  assert.equal(await click('unlock', { pass }), '');
  await click('bio-settings');
  await click('bio-off');
  assert.equal(await ev('bioMock.key'), '');
  await ev("bioMock.type='touch';A.S.prefs.lang='ar';A.applyLang();true");
  await p.go('');
  await p.go('notebook');
  assert.equal(await ev('document.documentElement.dir'), 'rtl');
  assert.ok(!(await has('bio-open')));
  assert.ok(!(await ev("document.getElementById('bioNext').checked")));
  await click('unlock', { pass });
  await click('bio-settings');
  await p.shot('touch-setup-ar');
  await click('bio-enable', { pass });
  await lock();
  assert.ok(await has('bio-open'));
  await p.shot('touch-locked-ar');
  await ev('A.eraseNotebook();true');
  assert.ok(
    await ev("!bioMock.key&&!localStorage.getItem('adhkar.private.bio.v1')&&!localStorage.getItem('adhkar.private.v1')")
  );
  await click('restore');
  await click('import', { packet: encrypted, pass });
  await lock();
  assert.ok(!(await has('bio-open')));
  await ev("document.getElementById('bioNext') && (document.getElementById('bioNext').checked=false);true");
  assert.equal(await click('unlock', { pass }), '');
  await reflections();
  assert.ok(await has('edit'));
  assert.deepEqual(p.errs, []);
  console.log('Notebook biometric bridge simulations passed');
};
