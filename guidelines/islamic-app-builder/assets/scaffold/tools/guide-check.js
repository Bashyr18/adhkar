/* The guide (docs/guide/index.html), checked in a real browser: nothing wider than the screen, every link and button big
   enough for a thumb, every picture and page link there, no more sent at the start than a phone on a slow line can bear, and
   the fund's figures the same in fund.json, in the page and on the screen.
     CDP_ORIGIN=file:///…/docs/guide/index.html node tools/cdp.js tools/guide-check.js build/guide */
const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict');
const GUIDE = path.join(__dirname, '..', 'docs', 'guide');

module.exports = async (page) => {
  let first = 0;
  await page.size(320, 700, 1);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await page.wait(1800);
  const src = JSON.parse(
    await page.eval(
      `JSON.stringify({all:[].map.call(document.images,i=>i.getAttribute('src')).concat([].map.call(document.querySelectorAll('source'),s=>s.srcset)),
        now:[].filter.call(document.images,i=>i.loading!=='lazy').map(i=>i.currentSrc.split('/').slice(-3).join('/').replace(/^.*guide\\//,'')),
        alt:[].filter.call(document.images,i=>i.getAttribute('alt')==null).length,
        size:[].filter.call(document.images,i=>!i.getAttribute('width')||!i.getAttribute('height')).length})`
    )
  );
  const missing = src.all.filter((s) => !fs.existsSync(path.join(GUIDE, s)));
  assert.deepEqual(missing, [], 'missing pictures');
  assert.equal(src.alt, 0, 'a picture has no alt');
  assert.equal(src.size, 0, 'a picture has no size, so the page would jump');
  assert.ok(!src.all.some((s) => /kahf(?!-light)/.test(s)), 'al-Kahf is pictured by day');
  src.now.forEach((s) => {
    const f = [s, s.split('/').slice(1).join('/'), s.split('/').pop()].find(
      (x) => x && fs.existsSync(path.join(GUIDE, x))
    );
    first += fs.statSync(path.join(GUIDE, f)).size;
  });
  for (const f of ['index.html', 'mac.js']) first += fs.statSync(path.join(GUIDE, f)).size;
  assert.ok(first < 200e3, 'the opening weighs ' + Math.round(first / 1024) + ' KB');

  /* the fund */
  const fund = JSON.parse(fs.readFileSync(path.join(GUIDE, 'fund.json'), 'utf8')),
    have = fund.gifts.reduce((n, g) => n + g.usd, 0),
    seen = JSON.parse(
      await page.eval(
        `JSON.stringify({baked:JSON.parse(document.getElementById('fund-data').textContent),have:document.getElementById('f-have').textContent,
          gifts:[].map.call(document.querySelectorAll('#f-gifts b'),b=>b.textContent),ways:document.querySelectorAll('[data-way]').length,parts:document.querySelectorAll('.lab').length})`
      )
    );
  assert.deepEqual(seen.baked, fund, 'the page holds an old copy of fund.json: run python tools/fund.py check');
  assert.equal(parseFloat(seen.have.replace(/[$,]/g, '')), Math.round(have * 100) / 100, 'the total shown');
  assert.deepEqual(
    seen.gifts,
    fund.gifts.map((g) => g.name),
    'the gifts, in the order they came'
  );
  assert.equal(seen.parts, fund.parts.length);
  if (!fund.give.length) assert.equal(seen.ways, 0, 'a give button with nowhere to go');

  for (const [w, h] of [
    [280, 650],
    [320, 640],
    [360, 740],
    [390, 844],
    [430, 932],
    [667, 375],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [2200, 1200]
  ]) {
    await page.size(w, h, 1);
    await page.wait(300);
    /* a phone widens its own page to hold what sticks out, so everything is held against the width that was asked for */
    const got = JSON.parse(
      await page.eval(`(()=>{const held=e=>{for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement)if(getComputedStyle(q).overflowX!=='visible')return true;return false};
        return JSON.stringify({wide:Math.max(innerWidth,document.documentElement.scrollWidth)-${w},
        out:[].filter.call(document.querySelectorAll('body *'),e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>${w}+1||r.left<-1)&&!held(e)}).map(e=>e.id||e.className||e.tagName).slice(0,5),
        small:[].filter.call(document.querySelectorAll('a.btn,button,.chip,.jump a,.alt,.go,summary,footer a,.by a'),e=>{const r=e.getBoundingClientRect();return r.height&&r.height<40}).map(e=>e.textContent).slice(0,5),
        dead:[].filter.call(document.querySelectorAll('a[href^="#"]'),a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)})})()`)
    );
    assert.ok(got.wide <= 0, w + ' scrolls sideways by ' + got.wide + ' ' + got.out);
    assert.deepEqual([got.out, got.small, got.dead], [[], [], []], 'at ' + w);
  }

  /* every dollar of the ruler: from nothing to a finished Mac and back */
  await page.size(390, 844, 1);
  const spend = async (x) => {
    await page.eval(`document.getElementById('f-ruler').scrollLeft=${x};1`);
    await page.wait(250);
    return page.eval("document.getElementById('f-pct').textContent+'|'+document.querySelectorAll('.lab.lit').length");
  };
  const start = await spend(0);
  assert.equal(await spend(1e6), '100%|' + fund.parts.length, 'the ruler does not reach the goal');
  assert.equal(await spend(0), start, 'the ruler does not come back');

  await page.eval("document.querySelectorAll('details').forEach(d=>d.querySelector('summary').click());1");
  assert.ok(await page.eval("[].every.call(document.querySelectorAll('details'),d=>d.open)"), 'an answer stays shut');
  assert.equal(page.errs.length, 0, page.errs.slice(0, 3).join(' | '));
  console.log('Guide checks passed: ' + src.all.length + ' pictures, ' + Math.round(first / 1024) + ' KB to open');
};
