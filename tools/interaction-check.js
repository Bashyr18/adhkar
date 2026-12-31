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
  for (const action of ['next', 'gender', 'name', 'next', 'notif', 'next', 'done']) {
    await settle();
    assert.equal(await ev('document.documentElement.dataset.theme'), 'dark');
    if (action === 'gender') {
      assert.equal(
        await ev("Array.from(document.querySelectorAll('[data-a=ob-gender]'),b=>b.dataset.v).join(',')"),
        'm,f'
      );
      assert.ok(await ev("document.querySelector('[data-a=ob-name]').disabled"));
    }
    const sel = '[data-a="ob-' + action + '"]' + (action === 'gender' ? '[data-v=f]' : '');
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
  await page.wait(1700);
  assert.equal(await ev('document.documentElement.dataset.theme'), 'light');
  assert.ok(await ev("A.S.profile.onboarded&&!document.querySelector('.ob-scene')"), 'complete');
  await ev("A.S.loc={lat:6.52,lng:3.38,name:'Lagos',city:'Lagos',country:'Nigeria',src:'city',tz:1};A.save();true");
  await page.go('settings/notifications');
  await click('[data-rem-quiet] [data-a=quiet-dhikr]');
  assert.ok(
    await ev("A.nudgeQuiet()>Date.now() && !!document.querySelector('[data-rem-quiet] small')"),
    'pause shows its end'
  );
  await click('[data-rem-quiet] [data-a=quiet-dhikr]');
  assert.ok(await ev("!A.nudgeQuiet() && !document.querySelector('[data-rem-quiet] small')"), 'resume clears pause');
  await ev('A.S.prefs.nudge.auto=true;A.pace.rep=()=>900;true');
  await click('[data-a=nudge-test]');
  // The island opens after navigation and two paint frames. Wait for the actual
  // reveal so a busy release builder cannot turn a slow paint into a failed tap.
  const deadline = Date.now() + 6000;
  while (!(await ev("!!document.querySelector('.dnudge.in')")) && Date.now() < deadline) await page.wait(80);
  assert.ok(await ev("!!document.querySelector('.dnudge.in')"), 'preview is visible');
  await settle();
  await page.shot('nudge');
  const tap = async (selector) => {
    const pt = await ev(
      "(()=>{const r=document.querySelector('.dn-island.in " +
        selector +
        "').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()"
    );
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.wait(100);
  };
  const before = await ev('A.S.tasbih.total||0');
  await page.wait(1200);
  assert.ok(await ev("!!document.querySelector('.dn-island.waiting:not(.pacing)')"), 'waits for the first tap');
  assert.equal(await ev('A.S.tasbih.total||0'), before, 'nothing counts before it');
  const width = "document.querySelector('.dn-island').offsetWidth",
    asked = await ev(width);
  await tap('.dn-main');
  assert.ok(await ev("!!document.querySelector('.dn-island.pacing:not(.paused)')"), 'the first tap begins');
  assert.equal(await ev(width), asked, 'the prompt leaves without moving the island');
  await page.shot('begun');
  await tap('.dn-main');
  const total = await ev('A.S.tasbih.total||0');
  assert.ok(await ev("!!document.querySelector('.dn-island.paused')"), 'touch pauses');
  await page.shot('pause');
  await page.wait(1400);
  await ev(
    "window.__before=document.querySelector('.dn-island canvas').toDataURL();window.dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:0,y:9.8,z:0}}));window.dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:5,y:9.8,z:1}}));true"
  );
  const changed = "window.__before!==document.querySelector('.dn-island canvas').toDataURL()";
  const paintBy = Date.now() + 1800;
  while (!(await ev(changed)) && Date.now() < paintBy) await page.wait(60);
  assert.ok(await ev(changed), 'shake scatters the resting particles');
  await page.shot('shake');
  assert.equal(await ev('A.S.tasbih.total||0'), total, 'no credits while paused or shaking');
  await tap('.dn-go');
  await page.wait(940);
  assert.equal(await ev("document.querySelector('.dn-island.in .dn-n i').textContent"), '1', 'resumes with one timer');
  assert.equal(await ev('A.S.tasbih.total||0'), total, 'a beat is guidance only');
  await tap('.dn-go');
  await page.wait(1100);
  assert.equal(await ev('A.S.tasbih.total||0'), total, 'ring pause');
  await ev('A.hideNudge();A.pace.rep=()=>28;A.nudgeNow();true');
  await page.wait(600);
  await tap('.dn-main');
  const until = Date.now() + 5000;
  while (!(await ev("!!document.querySelector('.dnudge.in.review')")) && Date.now() < until) await page.wait(60);
  assert.equal(await ev('A.S.tasbih.total||0'), total, 'completion awaits confirmation');
  await tap('.dn-main');
  await page.wait(350);
  await ev("const review=document.querySelector('.dn-review');review.elements[0].value=19;review.requestSubmit();true");
  assert.equal(await ev('A.S.tasbih.total'), total + 19, 'only the corrected count is credited');
  await page.wait(350);

  await ev("A.hideNudge();A.S.prefs.nudge.auto=false;A.S.prefs.theme='dark';A.applyTheme();A.nudgeNow();true");
  await page.wait(650);
  await ev("for(let i=0;i<5;i++)document.querySelector('.dnudge.in .dn-main').click();true");
  await page.wait(400);
  await page.shot('manual');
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
  assert.equal(await ev('A.S.tasbih.total'), total + 19 + 33);
  // Manual completion holds for 1.4s, then the island settles for another 780ms.
  const closeBy = Date.now() + 3500;
  while ((await ev("!!document.querySelector('.dnudge')")) && Date.now() < closeBy) await page.wait(80);
  assert.ok(await ev("!document.querySelector('.dnudge')"), 'folds away');
  // A paused round must stay put, even when the phone shakes. Reduced motion keeps a static fill.
  await ev("A.S.prefs.lang='ar';A.applyLang();A.S.prefs.nudge.auto=true;A.S.prefs.calm=true;A.nudgeNow();true");
  await page.wait(600);
  await page.shot('arabic-ask');
  await tap('.dn-go');
  await tap('.dn-go');
  await page.shot('arabic-pause');
  assert.ok(await ev("document.documentElement.dir==='rtl' && !!document.querySelector('.dn-island.paused')"));
  await ev("window.__before=document.querySelector('.dn-island canvas').toDataURL();A.scatterNudge();true");
  await page.wait(240);
  assert.ok(
    await ev("window.__before===document.querySelector('.dn-island canvas').toDataURL()"),
    'calm mode is still'
  );
  await ev("A.hideNudge();A.S.prefs.calm=false;A.S.prefs.lang='en';A.applyLang();A.rerender();true");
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
  assert.deepEqual(page.errs, []);
  console.log('Interaction checks passed');
};
