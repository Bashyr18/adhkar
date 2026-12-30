// The Qurʾān opens where it was left: after a page is turned, closed, the app closed and opened again, a look elsewhere, a page
// marked as read. Run through tools/cdp.js, origin web/index.html over http, as the app itself has a web address: from a file
// the browser may give a page opened at once after a save the storage as it was before. LG=ar for Arabic.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  const ar = process.env.LG === 'ar';
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.WRONG=[];console.error=function(e){WRONG.push(String(e&&e.stack||e))};if(!localStorage.getItem('adhkar.v10'))localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true},prefs:{lang:'${ar ? 'ar' : 'en'}',motion:false},quran:{hint:1}}));`
  });
  await p.size(390, 844, 1);
  await p.open();
  const ev = p.eval,
    is = async (x, want, why) => assert.deepEqual(await ev(x), want, why);
  const wait = async (c) => {
    for (let i = 0; i < 120; i++) {
      if (await ev(c)) return;
      await new Promise((r) => setTimeout(r, 40));
    }
    assert.fail(c + ' ' + (await ev('JSON.stringify([location.hash,A.S.quran.at,A.S.quran.trail])')));
  };
  const reader = (n) => wait(`!!document.querySelector('.qr') && +document.querySelector('.qr').dataset.p===${n}`);
  const home = async () => {
    await ev("A.acts['q-close']();true");
    await wait("location.hash==='#/quran' && !!document.querySelector('#app>.view:not(.parked) .qh-go')");
  };
  const hero = "document.querySelector('#app>.view:not(.parked) .qh-go').getAttribute('href')";
  const later = (min) => ev(`Date.now=(function(n){return function(){return n()+${min}*6e4}})(Date.now);true`);
  const again = async () => {
    await ev('A.save(true);true');
    const kept = await ev("localStorage.getItem('adhkar.v10')");
    await new Promise((r) => setTimeout(r, 300));
    await p.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `try{window.FOUND=localStorage.getItem('adhkar.v10')}catch(e){}`
    });
    await p.open();
    /* says which it was, should the place ever be lost: the browser's storage, or the app reading it */
    const place = (s) => (/"at":\{[^}]*\}/.exec(s || '') || ['nothing'])[0];
    assert.equal(place(await ev('window.FOUND')), place(kept), 'the browser kept what was saved');
    await wait('!!(window.A&&A.go&&A.quran&&document.querySelector("#app>.view"))');
  };
  await wait('!!(window.A && A.go)');
  await ev("location.hash='#/quran';true");
  await wait("!!document.querySelector('.qh-go')");

  /* opened at page 95, read on to 100, closed: Continue is page 100, and so is its sūrah in the list */
  await ev("A.go('#/q/95');true");
  await reader(95);
  for (let n = 96; n <= 100; n++) await ev(`A.quran.go(${n});true`);
  await is('location.hash', '#/q/100', 'the page is where one is');
  await is('A.S.quran.open', 1);
  await ev('A.rerender();true');
  await reader(100);
  await ev('A.markHidden();A.resume();true');
  await reader(100);
  await home();
  await is(hero, '#/q/100', 'Continue is the last page');
  await is("+document.querySelector('.qx-r.cur').dataset.p", 100, 'and so is its sūrah');
  await is("document.querySelectorAll('.qx-r.cur').length", 1);
  await is('A.S.quran.open', 0);

  /* back from there is not a walk through every page turned */
  await ev("document.querySelector('.qh-go').click();true");
  await reader(100);
  await home();

  /* marked as read from where the sitting began */
  await ev("document.querySelector('.qh-go').click();true");
  await reader(100);
  await ev("A.acts['q-done']();true");
  await is('A.S.quran.days[A.today()]', [95, 96, 97, 98, 99, 100], 'the sitting is whole');
  await home();
  await is(hero, '#/q/101', 'on from what is read');

  /* the app closed in the middle of reading: it opens there; an hour later, on Today, and Continue has the page */
  await ev("A.go('#/q/101');true");
  await reader(101);
  await ev('A.quran.go(102);true');
  await reader(102);
  await ev("A.save(true);sessionStorage.x=1;history.replaceState(null,'','#/');true");
  await again();
  await reader(102);
  await home();
  await ev("A.go('#/q/102');true");
  await reader(102);
  await ev("A.S.quran.at.t-=36e5;A.save(true);history.replaceState(null,'','#/');true");
  await again();
  await is("!!document.querySelector('.qr')", false, 'an hour later the app opens as always');
  await ev("location.hash='#/quran';true");
  await wait("!!document.querySelector('.qh-go')");
  await is(hero, '#/q/102');

  /* a leap elsewhere: both places stay, and the pages leapt over are not marked */
  await ev("A.go('#/q/102');true");
  await reader(102);
  await later(1);
  await ev('A.quran.go(562);true');
  await reader(562);
  await home();
  await is(hero, '#/q/562');
  await is(`!!document.querySelector('.qh-ways a[href="#/q/102"]')`, true, 'the place left is one tap away');
  await ev("A.go('#/q/562');true");
  await reader(562);
  await ev("A.acts['q-done']();true");
  await is('A.S.quran.days[A.today()].filter(function(p){return p>102&&p<562}).length', 0);
  await home();

  /* the page answers the finger and the keys */
  await ev("A.go('#/q/295');true");
  await wait('!!document.querySelector(\'.q-pg:not(.q-wait)[data-p="295"]\')');
  const bars = await ev("document.querySelector('.qr').classList.contains('imm')");
  for (const type of ['mousePressed', 'mouseReleased'])
    await p.send('Input.dispatchMouseEvent', { type, x: 195, y: 420, button: 'left', clickCount: 1 });
  await wait(`document.querySelector('.qr').classList.contains('imm')!==${bars}`);
  await ev("dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));true");
  await reader(296);
  await ev("dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));true");
  await reader(295);
  await home();

  /* a khatm goes on from the page last open */
  await ev("A.quran.begin(30,1,'day');A.go('#/q/1');true");
  await reader(1);
  await ev('A.quran.go(2);A.quran.go(3);A.quran.go(4);true');
  await home();
  await is(hero, '#/q/4');
  await ev("A.go('#/q/khatm');true");
  await reader(4);
  await ev("A.acts['q-done']();true");
  await is('Object.keys(A.S.quran.khatm.read).length', 4);
  await home();
  await is(hero, '#/q/5');
  console.log(
    'Reading place: kept through turning, closing, restarting, leaping and marking' + (ar ? ' (Arabic)' : '')
  );
};
