// Run with tools/cdp.js on a disposable local profile. Compare painted geometry,
// not just the destination in the address bar.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(process.env.CDP_PROFILE && !process.env.CDP_ATTACH && process.env.CDP_ORIGIN.startsWith('file:'));
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true},prefs:{motion:true,theme:'dark',lang:'en'},hints:{today:1,tracker:1}}))`
  });
  const ev = p.eval;
  await p.size(360, 780, 2);
  await p.open();
  const tap = async (sel) => {
    const pt = await ev(
      `(()=>{const b=document.querySelector('${sel}').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`
    );
    await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
    await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  for (const lang of ['en', 'ar']) {
    await ev(
      `A.S.prefs.lang='${lang}'; A.S.prefs.theme='${lang === 'ar' ? 'light' : 'dark'}';A.applyLang();A.applyTheme();A.save(true);A.rerender();true`
    );
    await p.wait(500);
    await ev(
      `window.audit={bad:0,frames:0,errors:[]};var center=el=>{const r=el.getBoundingClientRect();return r.left+r.width/2};(function sample(){if(!window.audit)return;const a=document.querySelector('#nav [aria-current]'),pill=document.querySelector('#nav .pill');if(a&&pill){audit.frames++;if(Math.abs(center(a)-center(pill))>2||a.dataset.tab!==A.cur().key.split('/')[0]){audit.bad++;if(audit.errors.length<4)audit.errors.push([a.dataset.tab,A.cur().key,center(a),center(pill)])}}requestAnimationFrame(sample)})() ;true`
    );
    for (const tab of [
      'adhkar',
      'today',
      'adhkar',
      'today',
      'adhkar',
      'quran',
      'tracker',
      'adhkar',
      'tracker',
      'adhkar',
      'tracker',
      'today',
      'salah',
      'today'
    ]) {
      await tap('#nav [data-tab=' + tab + ']');
      await p.wait(125);
    }
    await p.wait(350);
    assert.equal(await ev('A.cur().key'), 'today/');
    const results = await ev('(()=>{const x=audit;window.audit=null;return x})()');
    console.log(lang, results);
    await tap('.me-btn');
    await p.wait(180);
    assert.equal(await ev("!!document.querySelector('.drop:not(.out)')"), true);
    await ev('A.handleBack();true');
    await p.wait(150);
    assert.equal(await ev("document.querySelector('.me-btn').getAttribute('aria-expanded')"), 'false');
    await tap('.me-btn');
    await p.wait(180);
    await ev('document.querySelector(\'.drop a[href="#/settings"]\').click();true');
    await p.wait(450);
    assert.equal(await ev('A.cur().key'), 'settings/');
    await p.go('', 500);
    assert.ok(results.frames > 0);
    assert.equal(results.bad, 0);
  }
  console.log('Tab geometry, rapid touch switching and profile menu passed');
};
