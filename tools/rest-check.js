/* A page left alone draws nothing. Each page is opened, left until it rests, then watched: anything still asking for
   frames or running an animation is a drain on the battery. A page takes half a minute, so tools/rest-check.sh shares
   them out between several browsers.
     CDP_ORIGIN=file:///…/build/ci-bundle/index.html node tools/cdp.js tools/rest-check.js build/rest [port] */
module.exports = async (page) => {
  const ROUTES = (
    process.env.REST_ROUTES ||
    '/ /adhkar /tracker /salah /night /answered /journal /ramadan /jumuah /calendar /qibla /learn /profile /r/morning/1'
  ).split(' ');
  const SIZES = (process.env.REST_SIZES || '390x844 841x701').split(' ').map((s) => s.split('x').map(Number));
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10', JSON.stringify({ v: 10,
        profile: { name: 'Test', onboarded: true, gender: 'm' },
        loc: { lat: 41, lng: 29, name: 'Istanbul', city: 'Istanbul', country: 'Türkiye', cc: 'TR', src: 'city', tz: 'Europe/Istanbul' },
        prefs: { theme: 'dark', lang: 'en', nudge: { on: false } },
        hints: { counting: 1, tracker: 1, reader: 1, today: 1, trackPrayers: 1, prayed: 1, lastBackupAt: Date.now() } }));
      (function () {
        var real = window.requestAnimationFrame;
        window.__frames = {};
        window.requestAnimationFrame = function (f) {
          return real(function (t) {
            var k = String(f).slice(0, 70).replace(/\\s+/g, ' ');
            if (window.__watch) window.__frames[k] = (window.__frames[k] || 0) + 1;
            f(t);
          });
        };
      })();`
  });
  let bad = 0;
  for (const [w, h] of SIZES) {
    await page.size(w, h, 1);
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
    await page.wait(3000);
    for (const r of ROUTES) {
      await page.eval(`window.__watch=0;location.hash='#${r}';1`);
      await page.wait(+process.env.REST_WAIT || 21000);
      await page.eval('window.__frames={};window.__watch=1;1');
      await page.wait(8000);
      const got = JSON.parse(
        await page.eval(`JSON.stringify({ rest: document.documentElement.classList.contains('rest'), f: window.__frames,
          a: document.getAnimations().filter(function (a) {
            var t = a.effect && a.effect.target;
            return a.playState === 'running' && a.playbackRate && t && t.checkVisibility() && t.getClientRects().length && a.effect.getComputedTiming().endTime === Infinity;
          }).map(function (a) { return a.animationName + ' ' + (a.effect.target.className.baseVal || a.effect.target.className); }) })`)
      );
      const n = Object.values(got.f).reduce((a, b) => a + b, 0),
        ok = n <= 6 && !got.a.length;
      if (!ok) bad++;
      console.log((ok ? 'ok   ' : 'FAIL ') + w + ' #' + r + (ok ? '' : ' ' + JSON.stringify(got)));
    }
  }
  if (bad || page.errs.length) throw Error(bad + ' pages still drawing at rest ' + page.errs.slice(0, 3).join(' | '));
  console.log('Rest checks passed');
};
