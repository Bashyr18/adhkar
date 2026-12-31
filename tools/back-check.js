// Back lands where the page was left, for every page long enough to be scrolled; a tab pressed starts at its top.
//   CDP_PROFILE=<a folder of its own> node tools/cdp.js tools/back-check.js <out> <port>
const assert = require('node:assert/strict');
/* a page, and where one goes from it */
const TRIPS = [
  ['#/', '#/salah'],
  ['#/adhkar', '#/c/morning'],
  ['#/c/morning', '#/r/morning/9'],
  ['#/c/sleep', '#/r/sleep/5'],
  ['#/quran', '#/q/477'],
  ['#/salah', '#/qibla'],
  ['#/salah', '#/answers/travel'],
  ['#/tracker', '#/insights'],
  ['#/profile', '#/location'],
  ['#/deeds', '#/r/quick/2'],
  ['#/virtues', '#/deeds'],
  ['#/answers/wudu', '#/purity'],
  ['#/modesty', '#/answers/dress'],
  ['#/days', '#/month'],
  ['#/names', '#/dhikr'],
  ['#/duas', '#/journal'],
  ['#/ramadan', '#/deeds'],
  ['#/search', '#/names']
];
module.exports = async (p) => {
  const ev = p.eval,
    bad = [];
  let done = 0;
  const up = async () => {
    for (let i = 0; i < 100; i++) {
      if (await ev(`!!(window.A&&document.querySelector('#app>.view:not(.parked)'))`)) return;
      await p.wait(100);
    }
  };
  /* a busy computer is given its time */
  const till = async (what) => {
    for (let i = 0; i < 40 && !(await ev(what)); i++) await p.wait(100);
  };
  for (const [w, h, lang] of [
    [390, 844, 'en'],
    [390, 844, 'ar'],
    [1280, 800, 'en']
  ]) {
    await p.size(w, h, 1);
    await p.open('#/');
    await up();
    await ev(
      `A.S.prefs.lang='${lang}';A.S.profile.onboarded=true;A.S.hints.greet=A.today();A.S.hints.sura=1;A.S.loc={name:'Lagos',lat:6.45,lng:3.39,tz:1};A.save();1`
    );
    await p.wait(400);
    await p.send('Page.reload');
    await up();
    await p.wait(500);
    for (const [from, to] of TRIPS) {
      await ev(`location.hash='${from}';1`);
      await p.wait(450);
      const y = await ev(
        `(()=>{const m=document.documentElement.scrollHeight-innerHeight;scrollTo(0,Math.round(Math.min(m,1700)*.8));return Math.round(scrollY)})()`
      );
      await p.wait(120);
      /* what stands in the middle of the screen; content laid out late may move the numbers and not the words */
      const mid = `(()=>{const n=document.elementsFromPoint(innerWidth*.5,innerHeight*.5).find(n=>n.closest('#app>.view:not(.parked)'));return n?n.textContent.replace(/[0-9٠-٩]+/g,'#').replace(/\\s+/g,' ').slice(0,80):''})()`,
        was = await ev(mid);
      if (y < 60) continue;
      await ev(`location.hash='${to}';1`);
      await p.wait(450);
      await till('scrollY<1');
      const top = await ev(`Math.round(scrollY)`),
        at = await ev('location.hash');
      await ev(`A.goBack('#/');1`);
      await p.wait(400);
      await till(`Math.abs(scrollY-${y})<=4`);
      const now = await ev(`Math.round(scrollY)`),
        is = await ev(mid),
        hash = await ev(`location.hash||'#/'`);
      done++;
      const tell = `${w} ${lang} ${from} → ${to}`;
      /* the reader opens over the page beneath, and the timetable at today's row */
      if (top && !/^#\/(r\/|month)/.test(to)) bad.push(`${tell}: a new page began ${top} px down (${at})`);
      if (hash !== from) bad.push(`${tell}: Back led to ${hash}`);
      else if (Math.abs(now - y) > 4 && was !== is) bad.push(`${tell}: left at ${y}, back at ${now}`);
    }
    /* a tab pressed is a new start, though it is the page before this one */
    if (w === 390) {
      await ev(`location.hash='#/quran';1`);
      await p.wait(400);
      await ev('scrollTo(0,900);1');
      await p.wait(120);
      await ev(`document.querySelector('#nav [data-tab="salah"]').click();1`);
      await p.wait(400);
      await ev(`document.querySelector('#nav [data-tab="quran"]').click();1`);
      await p.wait(500);
      if (await ev('scrollY')) bad.push(`${lang}: a tab pressed did not start at its top`);
    }
  }
  bad.forEach((b) => console.log(b));
  assert.equal(bad.length, 0);
  console.log(`Back: ${done} returns, each to the place it was left; tabs start at the top`);
};
