/* Run with tools/cdp.js in a disposable profile against web/index.html. */
const assert = require('node:assert/strict');
module.exports = async function (page) {
  assert.ok(
    !process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:.*\/web\/index\.html$/.test(process.env.CDP_ORIGIN),
    'Use a disposable CDP_PROFILE and a local web/index.html file'
  );
  const open = page.open;
  const ev = page.eval,
    click = async (sel) => {
      await ev('document.querySelector(' + JSON.stringify(sel) + ').click();true');
      await page.wait(310);
    };
  const settle = async () =>
    ev(
      'document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().endTime<Infinity)try{a.finish()}catch{}});true'
    );
  await page.size(320, 568, 1);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await open();
  await ev('window.__native.onInsets(28,48,0,0);true');
  await click('[data-a=ob-quick]');
  assert.ok(await ev("!!document.querySelector('#obq')&&!document.querySelector('[data-a=pick-city]')"));
  await ev("let city=document.querySelector('#obq');city.value='Lagos';city.dispatchEvent(new Event('input'));true");
  await page.wait(270);
  await click('[data-a=pick-city]');
  assert.ok(await ev("!!document.querySelector('.ob-times')"));
  await click('[data-a=ob-next]');
  await click('[data-a=ob-back]');
  await click('[data-a=ob-back]');
  assert.ok(await ev("!!document.querySelector('[data-a=ob-quick]')"));
  await click('[data-a=ob-quick]');
  await click('[data-a=ob-next]');
  await click('[data-a=ob-notif]');
  assert.ok(await ev("!!document.querySelector('[data-a=ob-done]')&&!A.S.profile.onboarded"));
  await open();
  await ev('window.__native.onInsets(28,48,0,0);true');
  for (const action of ['next', 'name', 'gender', 'next', 'notif', 'next', 'done']) {
    await settle();
    assert.equal(await ev('document.documentElement.dataset.theme'), 'dark');
    const sel = '[data-a="ob-' + action + '"]' + (action === 'gender' ? '[data-v=x]' : '');
    const pos = await ev(
      '(()=>{let b=document.querySelector(' +
        JSON.stringify(sel) +
        '),r=b?.getBoundingClientRect();return [r?.top,r?.bottom,document.documentElement.scrollWidth,b?.textContent]})()'
    );
    console.log('welcome', action, pos);
    assert.ok(pos[0] != null && pos[0] >= 0 && pos[1] <= 521 && pos[2] === 320, 'welcome ' + action);
    if (action === 'name')
      await ev(
        "let field=document.querySelector('#obName');field.value='A'.repeat(40);field.dispatchEvent(new Event('input'));true"
      );
    if (action === 'next' && (await ev("!!document.querySelector('.ob-hero')"))) await page.shot('start');
    if (await ev("!!document.querySelector('[data-a=ob-try]')")) {
      assert.ok(await ev("!document.querySelector('.ct-hand,.ct-ref,.ct-demo')"));
      await page.shot('invitation');
      await click('[data-a=ob-try]');
      assert.ok(
        await ev(
          "!!document.querySelector('.ct[data-k=start] .ct-mini .ct-hand')&&!!document.querySelector('.ct-card .ct-ref')"
        )
      );
      await page.shot('lesson');
      await click('.ct-demo .pace');
    }
    await click(sel);
  }
  await page.wait(600);
  assert.equal(await ev('document.documentElement.dataset.theme'), 'light');
  assert.ok(await ev("A.S.profile.onboarded&&!document.querySelector('.ob-bg')"), 'complete');
  await ev("A.S.loc={lat:6.52,lng:3.38,name:'Lagos',city:'Lagos',country:'Nigeria',src:'city',tz:1};A.save();true");
  await page.go('settings/notifications');
  await click('[data-a=nudge-test]');
  await page.wait(1200);
  await settle();
  assert.ok(await ev("!!document.querySelector('.dnudge.in')"), 'preview is visible');
  await page.shot('nudge');
  const total = await ev('A.S.tasbih.total||0');
  await ev("for(let i=0;i<5;i++)document.querySelector('.dnudge.in .dn-main').click();true");
  await page.size(740, 360, 1);
  await ev('window.__native.onInsets(0,0,52,36);window.__native.onCutout(-1,-1);true');
  await page.wait(400);
  assert.ok(
    await ev(
      "(()=>{const b=document.querySelector('.dnudge.in').getBoundingClientRect();return b.left>=52&&b.right<=704&&document.querySelector('.dn-n').textContent==='5'})()"
    ),
    'rotate during count'
  );
  await page.shot('turned');
  await page.size(280, 653, 1);
  await ev('window.__native.onInsets(30,36,0,0);window.__native.onCutout(24,15);true');
  await page.wait(360);
  await page.shot('fold');
  assert.ok(
    await ev(
      "(()=>{const b=document.querySelector('.dnudge.in').getBoundingClientRect();return b.left>=8&&b.right<=272&&b.top>=30})()"
    ),
    'corner cutout'
  );
  await ev("for(let i=0;i<31;i++)document.querySelector('.dnudge.in .dn-main').click();true");
  assert.equal(await ev('A.S.tasbih.total'), total + 33);
  await page.wait(1900);
  assert.ok(await ev("!document.querySelector('.dnudge')"), 'folds away');
  await page.go('print');
  await click('[data-w=times]');
  for (let w of [320, 390, 740, 320]) {
    await page.size(w, 620, 1);
    await page.wait(400);
    await settle();
    assert.ok(
      await ev(
        "(()=>{let box=document.querySelector('.pr-prev'), paper=document.querySelector('.pr-wrap');return Math.abs(box.clientWidth-paper.getBoundingClientRect().width-24)<2&&[...document.querySelectorAll('.pr-seg')].every(s=>s.scrollWidth<=s.clientWidth)})()"
      ),
      'paper width ' + w
    );
  }
  await page.go('answered');
  await click('.dl-row[data-w]');
  assert.ok(await ev("!!document.querySelector('.dl-row[aria-pressed=true]')"), 'pin');
  await click('.dl-row[aria-pressed=true]');
  assert.ok(await ev("!document.querySelector('.dl-row[aria-pressed=true]')"), 'release');
  await page.size(1366, 768, 1);
  await open('?desk#/desk/pc');
  await settle();
  await page.shot('pc');
  assert.ok(await ev("document.querySelector('#dkPillPrev')?.naturalWidth>0"), 'desktop preview');
  await click('[data-pill-opt=size][data-v=regular]');
  assert.equal(await ev('A.S.prefs.pill.size'), 'regular');
  await click('[data-pill-opt=place][data-v=top]');
  assert.equal(await ev('A.S.prefs.pill.place'), 'top');
  assert.equal(page.errs.length, 0);
  console.log('Interaction checks passed');
};
