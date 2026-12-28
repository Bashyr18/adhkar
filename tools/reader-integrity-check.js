// Run via tools/cdp.js against a local development, bundled or standalone copy.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  const ev = p.eval;
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true},prefs:{lang:'en',theme:'light',motion:false},quran:{hint:1}}));`
  });
  await p.size(320, 680, 2);
  await p.open();
  const wait = async (expr) => {
    for (let i = 0; i < 150; i++) {
      if (await ev(expr)) return;
      await p.wait(60);
    }
    assert.fail(expr);
  };
  const go = async (route) => {
    await ev("A.go('#/" + route + "');true");
    await p.wait(450);
  };
  const click = async (sel) => ev('document.querySelector(' + JSON.stringify(sel) + ').click();true');
  const geometry = async () =>
    assert.ok(
      await ev(`(()=>{
    const t=document.querySelector('.qr-track'), b=document.querySelector('#qrDone');
    const slide=t.children[Math.round(-t.scrollLeft/t.clientWidth)];
    const pages=Array.from(slide.querySelectorAll('.q-pg:not(.q-wait):not(.q-open)'));
    const expected=975*parseFloat(getComputedStyle(t).getPropertyValue('--u'));
    const span=b.querySelector('span');
    const oneLine=!span||span.getBoundingClientRect().height<=24;
    return oneLine&&b.scrollWidth<=b.clientWidth+1&&pages.length>0&&pages.every(el=>Math.abs(el.getBoundingClientRect().width-expected)<1);
  })()`),
      'Page glyphs fit their measured paper and the action label fits its button'
    );
  await p.size(1180, 820, 1);
  await go('q/600');
  await wait('document.querySelectorAll(\'.qr.two .q-pg[data-p="600"] .q-e\').length>0');
  await p.wait(500);
  await geometry();
  await go('quran');
  await p.size(360, 640, 2);
  await go('q/600');
  await wait("!!document.querySelector('.qr .q-pg .q-e')");
  await geometry();
  await go('quran');
  await p.size(320, 680, 2);
  await go('q/1');
  await wait("!!document.querySelector('.q-ink')?.naturalWidth");
  assert.ok(
    await ev("Array.from(document.querySelectorAll('.q-ill,.q-ink')).every(i=>i.naturalWidth>0)"),
    'opening artwork'
  );
  await go('quran');
  await go('q/604');
  await wait("document.querySelector('.q-pg[data-p] .q-e')?.ariaLabel?.length>3");
  assert.ok(await ev("document.fonts.check('30px QP604')"));
  await wait("!!document.querySelector('.q-pg:not([inert]) .q-e[aria-describedby]')");
  assert.equal(
    await ev("document.querySelector('.q-pg:not([inert]) .q-e .sr').textContent===QURAN_TEXT['112:1']"),
    true
  );
  await geometry();
  await p.shot('reader320');
  const stats = await ev(
    `(()=>{let sync=0,rev=A.rev;const old=A.N.sync; A.N.sync=()=>sync++;for(let i=0;i<10;i++){A.acts['q-night']();A.flushState()}A.N.sync=old;return {sync,rev:A.rev-rev}})()`
  );
  console.log('ten dim changes', JSON.stringify(stats));
  assert.deepEqual(stats, { sync: 0, rev: 0 });
  await go('quran');
  await go('q/604/lookup/113/1');
  await wait("!!document.querySelector('.sheet .q-acts')");
  assert.ok(await ev("document.querySelector('.sheet').textContent.includes('Mustafa Khattab')"));
  await ev('A.closeSheets();true');
  await p.wait(400);
  await go('quran');
  await go('q/100');
  await ev("A.quran.begin(30,100,'day'); A.quran.go(140); true");
  await p.wait(300);
  assert.equal(await ev('A.S.quran.at.f'), 140);
  await click('#qrDone');
  assert.equal(await ev('A.quran.khatm().read'), 1);
  await ev('A.quran.go(141); A.quran.go(142);true');
  await p.wait(300);
  await click('#qrDone');
  await wait("!!document.querySelector('.qr-range')");
  await ev("const form=document.querySelector('.qr-range');form.elements[0].value=142;form.requestSubmit();true");
  await p.wait(400);
  assert.deepEqual(await ev('A.S.quran.days[A.today()]'), [140, 142]);
  await go('quran');
  await go('q/604/lookup/112/1');
  await wait("!!document.querySelector('.sheet .q-acts')");
  assert.equal(await ev('A.quran.place()'), 143, 'lookup retains separate reading place');
  assert.equal(
    await ev("!!document.querySelector('#toast [data-a=q-undo]')"),
    false,
    'a previous sitting cannot obscure the lookup'
  );
  await ev('A.closeSheets();true');
  await p.wait(400);
  await p.size(1180, 840, 1);
  await p.wait(400);
  await click('[data-a=q-mean]');
  await wait("!!document.querySelector('.qr-side')");
  assert.equal(await ev('A.quran.ui.at()'), 604);
  assert.equal(
    await ev("!!document.querySelector('.sheet:not(.out)')"),
    false,
    'resize does not reopen a dismissed lookup'
  );
  await p.shot('reader-wide');
  await p.size(360, 780, 2);
  await p.wait(450);
  assert.equal(await ev("!!document.querySelector('.qr-side')"), false);
  assert.equal(await ev('A.quran.place()'), 143);
  await go('quran');
  await go('q/142');
  assert.equal(await ev('A.quran.place()'), 142, 'deliberately reopening the completed page starts a new sitting');
  await ev(
    'A.flushState(); A.S.prefs.motion=true; window.savedSync=A.N.sync;window.nSync=0;A.N.sync=()=>nSync++; A.quran.go(143);true'
  );
  await p.wait(950);
  assert.deepEqual(
    await ev(
      'A.flushState();A.N.sync=savedSync;[nSync,A.quran.place(),A.S.quran.at.f,JSON.parse(localStorage.getItem("adhkar.v10")).quran.at.p]'
    ),
    [0, 143, 142, 143],
    'animated page turns retain the start and persist without rescheduling'
  );
  await ev('A.S.prefs.motion=false;true');
  await go('quran');
  await ev("A.S.prefs.lang='ar';A.S.prefs.theme='dark'; A.applyLang();A.applyTheme();A.save(true);true");
  await go('q/604');
  await p.wait(400);
  await p.shot('reader-ar');
  await p.size(1100, 780, 1);
  await p.wait(300);
  await click('[data-a=q-mean]');
  await wait("!!document.querySelector('.qr-side')");
  await p.shot('reader-ar-wide');
  assert.ok(
    await ev(
      "Math.abs(document.querySelector('.qr-side').getBoundingClientRect().right-document.querySelector('.qr-track').getBoundingClientRect().left)<2"
    ),
    'RTL panes meet'
  );
  console.log('Reading integrity, lookup, confirmation, two-pane, Arabic and standalone assets passed');
};
