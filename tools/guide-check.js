/* The guide (docs/guide/index.html), checked in a real browser: nothing wider than the screen, every link and button big
   enough for a thumb, every picture and page link there, no more sent at the start than a phone on a slow line can bear,
   every line there in Arabic, the same by day and by night, and the fund's figures the same in fund.json, in the page and
   on the screen, where a sum only being tried never counts as given.
     CDP_ORIGIN=file:///…/docs/guide/index.html node tools/cdp.js tools/guide-check.js build/guide */
const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict');
const GUIDE = path.join(__dirname, '..', 'docs', 'guide');

module.exports = async (page) => {
  let first = 0;
  await page.size(320, 700, 1);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?lang=en' });
  await page.wait(1800);
  const src = JSON.parse(
    await page.eval(
      `JSON.stringify({all:[].map.call(document.images,i=>i.getAttribute('src')).concat(['night','day'].flatMap(t=>['phone','land'].map(w=>'shots/scene/'+w+'-'+t+'.webp'))),
        shots:[].map.call(document.querySelectorAll('[data-p]'),i=>[i.dataset.p,'day' in i.dataset,'still' in i.dataset]),sky:getComputedStyle(document.querySelector('.masjid')).backgroundImage.match(/shots[^"')]*/)[0],
        now:[].filter.call(document.images,i=>i.loading!=='lazy').map(i=>i.currentSrc.split('/').slice(-3).join('/').replace(/^.*guide\\//,'')),
        alt:[].filter.call(document.images,i=>i.getAttribute('alt')==null).length,
        size:[].filter.call(document.images,i=>!i.getAttribute('width')||!i.getAttribute('height')).length})`
    )
  );
  /* each screen in both languages, by day and by night */
  for (const [p, day, still] of src.shots)
    for (const ar of [false, true])
      for (const light of still ? [false] : day ? [true] : [false, true])
        src.all.push(
          `shots/${p.includes('/') ? p + (ar ? '-ar' : '') + (light ? '-light' : '') : `${ar ? (light ? 'ar-light' : 'ar') : light ? 'light' : 'dark'}/${p}`}.webp`
        );
  src.all = [...new Set(src.all)];
  const missing = src.all.filter((s) => !fs.existsSync(path.join(GUIDE, s)));
  assert.deepEqual(missing, [], 'missing pictures');
  assert.equal(src.alt, 0, 'a picture has no alt');
  assert.equal(src.size, 0, 'a picture has no size, so the page would jump');
  assert.ok(!src.all.some((s) => /kahf(?!(-ar)?-light)/.test(s)), 'al-Kahf is pictured by day');
  [src.sky, ...src.now].forEach((s) => {
    const f = [s, s.split('/').slice(1).join('/'), s.split('/').pop()].find(
      (x) => x && fs.existsSync(path.join(GUIDE, x))
    );
    first += fs.statSync(path.join(GUIDE, f)).size;
  });
  /* the page itself is sent compressed */
  first += require('zlib').gzipSync(fs.readFileSync(path.join(GUIDE, 'index.html'))).length;
  assert.ok(first < 200e3, 'the opening weighs ' + Math.round(first / 1024) + ' KB');

  /* the fund */
  const fund = JSON.parse(fs.readFileSync(path.join(GUIDE, 'fund.json'), 'utf8')),
    have = fund.gifts.reduce((n, g) => n + g.usd, 0),
    seen = JSON.parse(
      await page.eval(
        `JSON.stringify({baked:JSON.parse(document.getElementById('fund-data').textContent),have:document.getElementById('f-have').textContent,
          gifts:[].map.call(document.querySelectorAll('#f-gifts .giver:not(.next) b'),b=>b.textContent),ways:document.querySelectorAll('[data-way]').length,parts:document.querySelectorAll('.lab').length})`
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

  for (const lang of ['en', 'ar']) {
    await page.size(390, 844, 1);
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?lang=' + lang });
    await page.wait(1200);
    if (lang === 'ar') {
      const said = JSON.parse(
        await page.eval(`JSON.stringify({dir:document.dir,left:[...document.querySelectorAll('[data-t]')].map(e=>e.innerHTML.replace(/\\s+/g,' ').trim())
          .filter(s=>!/[\u0621-\u064a]/.test(s)&&AR.text[s]!==s),name:[...document.querySelectorAll('[alt]:not([alt=""]),[aria-label]:not(#tongue)')].map(e=>e.getAttribute('alt')||e.getAttribute('aria-label')).filter(s=>!/[\u0621-\u064a]/.test(s)),
          digits:(document.querySelector('.fund').innerText.replace(/M5|GPL-3.0/g,'').match(/[0-9]/g)||[]).length})`)
      );
      assert.deepEqual(
        [said.dir, said.left, said.name, said.digits],
        ['rtl', [], [], 0],
        'not yet in Arabic (docs/guide/ar.js)'
      );
    }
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
          small:[].filter.call(document.querySelectorAll('a.btn,button,.alt,.go,.pill,summary,footer a,.by a'),e=>{const r=e.getBoundingClientRect();return r.height&&r.height<40}).map(e=>e.textContent).slice(0,5),
          dead:[].filter.call(document.querySelectorAll('a[href^="#"]'),a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)})})()`)
      );
      assert.ok(got.wide <= 0, lang + ' ' + w + ' scrolls sideways by ' + got.wide + ' ' + got.out);
      assert.deepEqual([got.out, got.small, got.dead], [[], [], []], lang + ' at ' + w);
    }

    /* nothing on a phone is read by dragging it sideways */
    await page.size(390, 844, 1);
    await page.wait(300);
    assert.deepEqual(
      JSON.parse(
        await page.eval(
          "JSON.stringify([...document.querySelectorAll('body *')].filter(e=>/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className))"
        )
      ),
      [],
      'a part of the page scrolls sideways'
    );
    /* the whole of the track: from nothing to a finished Mac and back, while the money given stays as it is */
    const spend = async (x) => {
      await page.eval(
        `(()=>{const r=document.getElementById('f-try');r.value=${x};r.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
      );
      await page.wait(250);
      return page.eval(
        "['f-have','f-pct'].map(i=>document.getElementById(i).textContent).join(' ')+'|'+document.getElementById('f-stage').dataset.r"
      );
    };
    await page.eval("document.getElementById('f-stage').scrollIntoView({behavior:'instant'});1");
    await page.wait(300);
    const start = await spend(0),
      end = await spend(1e6);
    assert.equal(
      end,
      start.split('|')[0] + '|1.000',
      'the track does not reach the goal, or counts a tried sum as given'
    );
    assert.equal(await spend(0), start, 'the track does not come back');
  }

  /* the other theme, and back */
  const look = () =>
    page.eval(
      "document.documentElement.dataset.theme+getComputedStyle(document.body).color+document.querySelector('.slide img').src"
    );
  const before = await look();
  await page.eval("document.getElementById('theme').click();1");
  await page.wait(1500);
  assert.notEqual(await look(), before, 'day and night look the same');
  await page.eval("document.getElementById('theme').click();1");
  await page.wait(1500);
  assert.equal(await look(), before);

  await page.eval("document.querySelectorAll('details').forEach(d=>d.querySelector('summary').click());1");
  assert.ok(await page.eval("[].every.call(document.querySelectorAll('details'),d=>d.open)"), 'an answer stays shut');
  /* the page closes at night, by the masjid; and an iPhone is led to the fund, in Arabic too */
  await page.eval("scrollTo({top:1e6,behavior:'instant'});1");
  await page.wait(500);
  assert.match(
    await page.eval("getComputedStyle(document.querySelector('.maker .masjid')).backgroundImage"),
    /-night\.webp/,
    'the last picture did not come'
  );
  /* a clock set to an Arab country opens the page in Arabic, and a choice of English there is kept */
  await page.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Riyadh' });
  await page.eval('localStorage.clear();1');
  const tongue = async () => {
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
    await page.wait(1200);
    return page.eval('document.documentElement.lang');
  };
  assert.equal(await tongue(), 'ar', 'Riyadh does not open in Arabic');
  await page.eval("document.getElementById('tongue').click();1");
  await page.wait(1200);
  assert.equal(await tongue(), 'en', 'a choice of English is not kept');
  await page.eval('localStorage.clear();1');
  await page.send('Emulation.setTimezoneOverride', { timezoneId: '' });

  const phone = {
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile Safari/604.1'
  };
  await page.send('Emulation.setUserAgentOverride', phone);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?lang=ar' });
  await page.wait(1200);
  assert.match(
    await page.eval("document.querySelector('.dock .ring').textContent+document.querySelector('.dock .ring').hash"),
    /[\u0621-\u064a].*#mac$/,
    'the iPhone button'
  );
  assert.equal(page.errs.length, 0, page.errs.slice(0, 3).join(' | '));
  console.log('Guide checks passed: ' + src.all.length + ' pictures, ' + Math.round(first / 1024) + ' KB to open');
};
