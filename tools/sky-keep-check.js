// Today left open while the hours go by. When the next prayer comes in, or a choice is made, the page is brought up to date
// in place (web/js/mend.js); the sky must stay the same picture, and the sheets of colour on the screen must be the ones
// that are painted (web/js/sky.js). In 14.25.0 they were not, and the sky stood dark from one prayer to the next cold
// start. Run through tools/cdp.js, origin web/index.html. WH=1360x850 for a computer, LANG_=ar for Arabic.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  const at = Date.parse('2027-01-20T10:00:00Z'),
    [w, h] = (process.env.WH || '400x860').split('x').map(Number),
    lang = process.env.LANG_ === 'ar' ? 'ar' : 'en',
    data = {
      v: 10,
      profile: { name: 'Test', onboarded: true, since: '2026-01-01' },
      prefs: { lang },
      loc: { lat: 34.03, lng: -5, name: 'Fez', tz: 'Africa/Casablanca' }
    };
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if(/^http/.test(location.protocol)){(()=>{const D=Date;window.__off=${at}-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+window.__off)}static now(){return D.now()+window.__off}}})();
      localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(data))})}`
  });
  await p.size(w, h, 1);
  await p.send('Emulation.setTimezoneOverride', { timezoneId: 'Africa/Casablanca' });
  await p.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?keep#/' });
  for (let i = 0; i < 60 && !(await p.eval("!!document.querySelector('.sk-view')").catch(() => false)); i++)
    await p.wait(200);
  await p.wait(1500);
  const bad = [],
    look = async (what) => {
      const r = JSON.parse(
        await p.eval(`(function(){var v=document.querySelector('.sk-view'),
          s=[].filter.call(v.querySelectorAll('.sk-plates i'),function(i){return getComputedStyle(i).display!=='none'}),
          r={same:!window.__sky||window.__sky===v,painted:s.length===2&&s.every(function(i){return i.style.getPropertyValue('--k1')}),lit:!!v.querySelector('.sk-stone img')};
          window.__sky=v;return JSON.stringify(r)})()`)
      );
      for (const k in r) if (!r[k]) bad.push(what + ': not ' + k);
    };
  await look('opened');
  let n = 0;
  for (const hours of [1, 2.2, 1.8, 2, 1.5, 9.2, 2]) {
    await p.eval(`window.__off+=${hours * 36e5};1`);
    await p.wait(1500);
    await look('after ' + hours + ' h more');
    await p.eval('A.rerender();1');
    await p.wait(60);
    await look('redrawn after that');
    n += 2;
  }
  assert.deepEqual(bad, []);
  console.log(`${lang} ${w}: the sky stayed the same picture, and painted, through ${n} redraws and a day of prayers`);
};
