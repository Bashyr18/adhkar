/* The guide's pictures, checked: in each theme and language the page asks for, every image it would show exists.
     CDP_ORIGIN=file:///…/docs/guide/index.html node tools/cdp.js tools/guide-check.js x
   A picture removed while the guide still asks for it (its path is built in code, so a search will not find it)
   shows here as missing. */
const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict');
const GUIDE = path.join(__dirname, '..', 'docs', 'guide');

async function checkNavigation(page) {
  // Use hit testing so another fixed element cannot silently cover the menu.
  async function tap(selector) {
    const point = await page.eval(`(() => {
      const el = document.querySelector('${selector}');
      const r = el.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2;
      return el.contains(document.elementFromPoint(x, y)) && { x, y };
    })()`);
    assert.ok(point, 'Unreachable control ' + selector);
    for (const type of ['mousePressed', 'mouseReleased'])
      await page.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
  for (const [w, h] of [
    [280, 650],
    [320, 700],
    [390, 844],
    [667, 320],
    [768, 1024]
  ]) {
    await page.size(w, h, 1);
    await page.eval("scrollTo({top:1600,behavior:'instant'});true");
    await page.wait(600);
    assert.ok(
      await page.eval(`['.mark','.guide-get','#theme','#guideMore'].every(sel => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.height >= 44 && r.width >= 44;
    }) && !document.querySelector('#guideTools').offsetHeight`),
      'Header at ' + w
    );
    await tap('#guideMore');
    assert.equal(await page.eval("document.querySelectorAll('#guideTools a').length"), 5);
    assert.equal(await page.eval("document.querySelectorAll('#nnBtns button').length"), 6);
    assert.ok(
      await page.eval(`[...document.querySelectorAll('.dlp-t')].every(t => {
        const text = t.getBoundingClientRect();
        const action = t.parentElement.querySelector('.dlp-go').getBoundingClientRect();
        return t.scrollWidth <= t.clientWidth + 1 && (text.right <= action.left || text.bottom <= action.top);
      })`),
      'Download text at ' + w
    );
    for (const l of ['en', 'ar']) {
      await tap('#lang [data-l="' + l + '"]');
      assert.equal(await page.eval('state.lang'), l);
      assert.ok(
        await page.eval(`Array.from(document.querySelectorAll('#nnBtns button')).every(btn => {
        btn.click();
        return ['nnSim','nnPill','nnBtns'].every(id => {
          const e = document.getElementById(id);
          return e.scrollWidth <= e.clientWidth + 1;
        });
      })`),
        'Clipped widget at ' + w + '/' + l
      );
      await tap('#guideMore');
    }
    assert.ok(
      await page.eval(`Array.from(document.querySelectorAll('#guideTools a')).every(a => {
      const menu = document.querySelector('#guideTools');
      menu.scrollTop = a.offsetTop;
      const r = a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(r.left + 16, r.top + r.height / 2));
    })`),
      'Overlapping menu at ' + w
    );
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape' });
    assert.ok(
      await page.eval("!document.querySelector('#guideTools').offsetHeight && document.activeElement.id==='guideMore'")
    );
    await tap('#guideMore');
    await tap('#theme');
    assert.ok(await page.eval("!document.querySelector('#guideTools').offsetHeight"));
    await page.wait(450);
  }
  await tap('.guide-get');
  await page.wait(650);
  assert.equal(await page.eval('location.hash'), '#get');
  await tap('#guideMore');
  await page.size(1440, 900, 1);
  await page.wait(350);
  assert.ok(
    await page.eval(`!document.querySelector('#guideMore').offsetWidth &&
    [...document.querySelectorAll('#guideTools a')].every(a => a.offsetWidth)`)
  );
  assert.ok(
    await page.eval(`['now & next','wasiyyah','أذكار'].every(q => {
    const input = document.querySelector('#qjumpIn');
    input.value = q;
    input.dispatchEvent(new Event('input'));
    const hit = document.querySelector('#qjumpRes a');
    return hit && (q !== 'now & next' || hit.hash === '#nnSim');
  })`)
  );
  console.log('Guide navigation, widget and quick search passed');
}

module.exports = async (page) => {
  await page.size(1440, 900, 1);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await page.wait(2500);
  const missing = new Set(),
    seen = new Set();
  for (const theme of ['dark', 'light'])
    for (const lang of ['en', 'ar']) {
      await page.eval(
        `(function(){if(state.theme!=='${theme}')document.getElementById('theme').click();var l=document.querySelector('#lang [data-l="${lang}"]');if(l)l.click();return state.theme+state.lang})()`
      );
      await page.wait(700);
      const srcs = JSON.parse(
        await page.eval(
          `JSON.stringify([].map.call(document.querySelectorAll('img'),function(i){return i.getAttribute('src')}).concat([].map.call(document.querySelectorAll('[data-base]'),function(p){return p.querySelector('img')&&p.querySelector('img').getAttribute('src')})))`
        )
      );
      srcs.forEach((s) => {
        if (!s || /^(https?:|data:)/.test(s)) return;
        seen.add(s);
        if (!fs.existsSync(path.join(GUIDE, s.split('?')[0]))) missing.add(theme + '/' + lang + ': ' + s);
      });
    }
  await checkNavigation(page);
  assert.equal(page.errs.length, 0, page.errs.slice(0, 5).join(' | '));
  console.log(
    missing.size ? 'MISSING\n' + [...missing].join('\n') : 'every picture present: ' + seen.size + ' distinct'
  );
  assert.equal(missing.size, 0);
};
