/* Room for a finger: node tools/cdp.js tools/touch-check.js <outdir> [port], with CDP_PROFILE and an http CDP_ORIGIN.
   On every screen each control is pressed in thought: outward from its middle until another thing would take the press.
   One that answers over less than MIN px in either direction is listed. W, LG, ROUTES and MIN choose the run. */
const ROUTES = (
  process.env.ROUTES ||
  '|adhkar|quran|quran/progress|quran/hifz|quran/plan|quran/known|quran/lead|quran/tarawih|tracker|tasbih|salah|profile|explore|c/morning|r/morning/0|saved|search|learn|learn/fajr|learn/quiz|purity/wudu|purity/ghusl|insights|qibla|month|night|duha|fajr-sunnah|witr|notebook|qada|location|cities|journal|answered|deeds|modesty|calendar|print|settings|settings/appearance|settings/reading|settings/prayer|settings/notifications|settings/recite|settings/data|settings/device|settings/about|ramadan|jumuah|counting|c/salah/fajr|answers|answers/wudu|women/salah|women/purity|wallpapers|wasiyyah|wasiyyah/family|wasiyyah/other|wasiyyah/other/family|wasiyyah/other/shares|q/50|q/293/learn'
).split('|');
module.exports = async (p) => {
  const ar = process.env.LG === 'ar',
    W = +process.env.W || 390,
    MIN = +process.env.MIN || 40;
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true,gender:'f'},prefs:{lang:'${ar ? 'ar' : 'en'}',theme:'light',motion:false},hints:{hzlook:1,today:1},quran:{hint:1,hifz:{2:[3,'2026-12-20',0],3:[2,'2026-12-20',0]},hz:{on:true,way:'up',size:5,reps:10,now:{set:[[18,1,5]],i:5,c:4,n:10,t:9e15}}}}))`
  });
  await p.size(W, 844, 1);
  await p.open();
  const seen = {};
  let bad = 0,
    asked = 0;
  for (const r of ROUTES) {
    await p.go(r, 380);
    await p.eval('A.closeSheets&&A.closeSheets();1');
    await p.wait(140);
    const out = await p.eval(`(${scan})(${MIN})`);
    asked += out.n;
    for (const x of out.list) {
      if (seen[x.k]) continue;
      seen[x.k] = 1;
      bad++;
      console.log('#/' + r, x.w + 'x' + x.h, x.k, '«' + x.t + '»');
    }
  }
  console.log(
    'touch: %d screens, %d controls, %d under %dpx (%s %d)',
    ROUTES.length,
    asked,
    bad,
    MIN,
    ar ? 'ar' : 'en',
    W
  );
};
async function scan(MIN) {
  const list = [],
    all = [
      ...document.querySelectorAll(
        'button,a[href],[role=button],[role=switch],[role=tab],input,select,summary,label:has(input)'
      )
    ],
    name = (e) =>
      (e.parentElement
        ? e.parentElement.tagName.toLowerCase() +
          '.' +
          String(e.parentElement.className).split(' ').slice(0, 2).join('.') +
          ' > '
        : '') +
      e.tagName.toLowerCase() +
      '.' +
      String(e.className).trim().split(/\s+/).slice(0, 3).join('.') +
      (e.dataset.a ? '[' + e.dataset.a + ']' : '');
  let n = 0;
  for (const e of all) {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.disabled) continue;
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2,
      mine = (a, b) => {
        const h = document.elementFromPoint(a, b);
        return (
          !!h &&
          (h === e ||
            e.contains(h) ||
            (h.closest('label') && h.closest('label').contains(e)) ||
            (e.tagName === 'LABEL' && e.contains(h)))
        );
      };
    if (!mine(x, y)) continue;
    n++;
    const way = (dx, dy) => {
      let d = 0;
      while (d < MIN && mine(x + dx * (d + 1), y + dy * (d + 1))) d++;
      return d;
    };
    const w = Math.max(r.width, way(-1, 0) + way(1, 0) + 1),
      h = Math.max(Math.min(r.height, 99), way(0, -1) + way(0, 1) + 1);
    if (w < MIN || h < MIN)
      list.push({
        k: name(e),
        w: Math.round(w),
        h: Math.round(h),
        t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)
      });
  }
  return { n, list };
}
