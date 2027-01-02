/* The phone's largest text: node tools/cdp.js tools/large-text-check.js <outdir> [port], with CDP_PROFILE and an http CDP_ORIGIN.
   Every screen is opened at 1.5x text. Nothing may make the page wider than the phone, and no button or name may be cut by
   the edge of its own card. W and LG choose the phone and the language. */
const ROUTES =
  '|adhkar|quran|quran/progress|quran/plan|quran/known|tracker|tasbih|salah|explore|c/morning|saved|search|learn|purity/wudu|qibla|month|night|qada|location|calendar|settings|settings/appearance|ramadan|jumuah|answers|women/purity|wallpapers|wasiyyah'.split(
    '|'
  );
module.exports = async (p) => {
  const ar = process.env.LG === 'ar',
    W = +process.env.W || 320,
    state = {
      v: 10,
      profile: { name: 'Test', onboarded: true, gender: 'f' },
      prefs: { lang: ar ? 'ar' : 'en', theme: 'light', motion: false },
      hints: { hzlook: 1, today: 1 },
      quran: { hint: 1, hifz: { 1: [3, '2026-12-20', 9] }, hz: { on: true, way: 's77', size: 5, reps: 10, rest: [] } }
    };
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(state))})`
  });
  await p.size(W, 700, 1);
  await p.open();
  await p.eval(
    `(()=>{const s=document.createElement('style');s.textContent='html{-webkit-text-size-adjust:150%!important;text-size-adjust:150%!important}';document.head.append(s)})();1`
  );
  let bad = 0;
  for (const r of ROUTES) {
    await p.go(r, 500);
    const out = await p.eval(`(() => {
      const o = [], wide = document.documentElement.scrollWidth - ${W};
      if (wide > 1) o.push('the page is ' + wide + ' px wider than the phone');
      for (const c of document.querySelectorAll('#app .card')) {
        const k = c.getBoundingClientRect();
        if (!k.width || c.closest('[data-strip],.hscroll')) continue;
        for (const e of c.querySelectorAll('button,a,b,h3,.qx-ar')) {
          const q = e.getBoundingClientRect();
          if (!q.width || getComputedStyle(e).visibility === 'hidden') continue;
          let s = e.parentElement;
          while (s !== c && !/auto|scroll/.test(getComputedStyle(s).overflowX)) s = s.parentElement;
          if (s !== c || /auto|scroll/.test(getComputedStyle(c).overflowX)) continue;
          if (q.left < k.left - 1 || q.right > k.right + 1)
            o.push('<' + e.tagName.toLowerCase() + ' ' + e.className + '> ' + e.textContent.trim().slice(0, 24) + ' ' + Math.round(k.left - q.left) + '/' + Math.round(q.right - k.right));
        }
      }
      return o.slice(0, 5);
    })()`);
    if (out.length) {
      bad += out.length;
      console.log('#/' + r + '\n  ' + out.join('\n  '));
    }
  }
  console.log(bad ? 'large text: ' + bad + ' to look at' : 'large text: ' + ROUTES.length + ' screens hold at 1.5x');
  if (bad) process.exitCode = 1;
};
