/* Room around words: node tools/cdp.js tools/gap-check.js <outdir> [port], with CDP_PROFILE and an http CDP_ORIGIN.
   Every screen is opened and each line of text measured against the box it sits in and the box it sits beside. A line nearer
   than the least gap is listed with its place. W (width), LG (en, ar) and TH (light, dark) choose the run; ROUTES sweeps a few. */
const ROUTES = (
  process.env.ROUTES ||
  '|adhkar|quran|quran/progress|quran/known|quran/lead|quran/tajwid|quran/tarawih|tracker|tasbih|salah|profile|explore|c/morning|r/morning/0|saved|search|learn|learn/fajr|learn/quiz|purity/wudu|purity/ghusl|insights|qibla|month|night|duha|fajr-sunnah|witr|notebook|qada|location|cities|journal|answered|deeds|modesty|calendar|print|settings|settings/appearance|settings/reading|settings/prayer|settings/notifications|settings/recite|settings/data|settings/device|settings/about|ramadan|jumuah|kahf|counting|c/salah/fajr|answers/wudu|answers/festivals|answers/principles|women/salah|women/purity|virtues'
).split('|');
module.exports = async (p) => {
  const ar = process.env.LG === 'ar',
    W = +process.env.W || 390,
    th = process.env.TH || 'light';
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true,gender:'f'},prefs:{lang:'${ar ? 'ar' : 'en'}',theme:'${th}',motion:false}}))`
  });
  await p.size(W, 900, 1);
  await p.open();
  const seen = {};
  let bad = 0,
    opened = 0;
  for (const r of ROUTES) {
    await p.go(r, 420);
    const at = await p.eval('A.closeSheets&&A.closeSheets();location.hash');
    if (seen[at]) continue;
    seen[at] = 1;
    opened++;
    await p.wait(260);
    const rows = await p.eval(`(${scan})()`);
    for (const x of rows || []) {
      const k = x.what + x.cls;
      if (seen[k]) continue;
      seen[k] = 1;
      bad++;
      console.log(at, x.what, x.gap + 'px', x.cls, '«' + x.text + '»');
    }
  }
  console.log('gaps: %d screens, %d to look at (%s %d %s)', opened, bad, ar ? 'ar' : 'en', W, th);
};
function scan() {
  /* parts the browser has not drawn yet have no true size, and a bar that floats over the page is not beside its words */
  const all = document.createElement('style');
  all.textContent = '#app *{content-visibility:visible!important}.pr-go{position:static!important}';
  document.head.append(all);
  const out = [],
    app = document.getElementById('app'),
    boxes = [],
    lines = [],
    name = (e) =>
      e.tagName.toLowerCase() +
      (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''),
    clear = (c) => !c || c === 'transparent' || /, 0\)$/.test(c);
  for (const e of app.querySelectorAll('*')) {
    if (e.closest('svg,[hidden],.qr-track') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      continue;
    const s = getComputedStyle(e),
      r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (
      (parseFloat(s.borderTopWidth) && !clear(s.borderTopColor) && parseFloat(s.borderBottomWidth)) ||
      (!clear(s.backgroundColor) && parseFloat(s.borderTopLeftRadius) > 5)
    )
      if (r.width > 60 && r.height > 24) boxes.push([e, r]);
    for (const n of e.childNodes)
      if (n.nodeType === 3 && n.nodeValue.trim().length > 1) {
        const g = document.createRange();
        g.selectNodeContents(n);
        const b = g.getBoundingClientRect(),
          fs = parseFloat(s.fontSize),
          trim = Math.max(0, (Math.min(...[...g.getClientRects()].map((q) => q.height)) - fs) / 2);
        if (b.width > 8)
          lines.push([
            e,
            { left: b.left, right: b.right, top: b.top + trim * 0.6, bottom: b.bottom - trim * 0.6 },
            n.nodeValue.trim().slice(0, 34)
          ]);
      }
  }
  for (const [e, t, text] of lines) {
    const own = boxes.filter(([b]) => b.contains(e)).pop();
    if (own) {
      const [b, r] = own,
        side = Math.min(t.left - r.left, r.right - t.right),
        cut = e.scrollWidth > e.clientWidth + 1;
      if (side < (r.height > 40 ? 8 : 5) && side > -3 && !cut)
        out.push({ what: 'side', gap: side.toFixed(1), cls: name(b), text });
      const v = Math.min(t.top - r.top, r.bottom - t.bottom);
      if (v < 3 && v > -3) out.push({ what: 'top or foot', gap: v.toFixed(1), cls: name(b), text });
    }
    for (const [b, r] of boxes) {
      if (b.contains(e) || e.contains(b)) continue;
      const across = Math.min(t.right, r.right) - Math.max(t.left, r.left);
      if (across < 20) continue;
      const gap = Math.max(r.top - t.bottom, t.top - r.bottom);
      if (gap < 6 && gap > -2) out.push({ what: 'beside', gap: gap.toFixed(1), cls: name(e) + ' / ' + name(b), text });
    }
  }
  return out;
}
