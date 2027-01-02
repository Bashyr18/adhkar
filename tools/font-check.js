/* No Arabic left in a face that is not the app's own: node tools/cdp.js tools/font-check.js <outdir> [port], with CDP_PROFILE
   and an http CDP_ORIGIN. Every screen is opened in Arabic and the browser is asked which font drew each piece of Arabic. */
const OWN =
  /^(Rubik|Amiri|Amiri Quran|Quicksand|Reem Kufi|Gulzar|Alkalami|Katibeh|Aref Ruqaa)\b|^(QCF|KFGQPC|Mushaf|mushaf|mq|q\d)/i;
const ROUTES = (
  process.env.ROUTES ||
  '|adhkar|quran|quran/progress|quran/hifz|quran/plan|quran/known|quran/lead|quran/tarawih|tracker|tasbih|salah|profile|explore|c/morning|r/morning/0|saved|search|learn|learn/fajr|learn/quiz|purity/wudu|purity/ghusl|insights|qibla|month|night|duha|fajr-sunnah|witr|notebook|qada|location|cities|journal|answered|deeds|modesty|calendar|print|settings|settings/appearance|settings/reading|settings/prayer|settings/notifications|settings/recite|settings/data|settings/device|settings/about|ramadan|jumuah|kahf|counting|c/salah/fajr|answers|answers/wudu|answers/festivals|women/salah|women/purity|wallpapers|wasiyyah|wasiyyah/family|wasiyyah/other|wasiyyah/other/family|wasiyyah/other/shares|about'
).split('|');
module.exports = async (p) => {
  const W = +process.env.W || 390;
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true,gender:'f'},prefs:{lang:'ar',theme:'light',motion:false}}))`
  });
  await p.size(W, 900, 1);
  await p.open();
  await p.send('DOM.enable');
  await p.send('CSS.enable');
  let bad = 0,
    opened = 0,
    asked = 0;
  const seen = {},
    drew = {};
  for (const r of ROUTES) {
    await p.go(r, 420);
    await p.eval('document.fonts.ready.then(()=>1)');
    opened++;
    const n = await p.eval(`(() => {
      const s = document.createElement('style');
      s.textContent = '#app *{content-visibility:visible!important}';
      document.head.append(s);
      let n = 0;
      document.querySelectorAll('[data-fc]').forEach((e) => e.removeAttribute('data-fc'));
      for (const e of document.body.querySelectorAll('*')) {
        if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName) || !e.checkVisibility() || e.closest('.sr')) continue;
        for (const t of e.childNodes)
          if (t.nodeType === 3 && /[\\u0600-\\u06ff\\ufb50-\\ufdff\\ufe70-\\ufefc]/.test(t.data)) { e.setAttribute('data-fc', n++); break; }
      }
      return n;
    })()`);
    if (!n) continue;
    const ask = async (m, x) => (await p.send(m, x)).result,
      { root } = await ask('DOM.getDocument', { depth: 0 }),
      { nodeIds } = await ask('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-fc]' });
    for (const nodeId of nodeIds) {
      const { fonts } = await ask('CSS.getPlatformFontsForNode', { nodeId });
      asked++;
      for (const f of fonts) {
        drew[f.familyName] = (drew[f.familyName] || 0) + f.glyphCount;
        if (OWN.test(f.familyName)) continue;
        const { outerHTML } = await ask('DOM.getOuterHTML', { nodeId }),
          key = f.familyName + outerHTML.slice(0, 60);
        /* the sign ≈ is not a letter: each device has its own */
        if (seen[key] || (f.glyphCount === 1 && outerHTML.includes('≈'))) continue;
        seen[key] = 1;
        bad++;
        console.log('#/' + r, f.familyName, f.glyphCount, outerHTML.replace(/\s+/g, ' ').slice(0, 190));
      }
    }
  }
  console.log(JSON.stringify(drew));
  console.log('fonts: %d screens, %d pieces of Arabic, %d in another face', opened, asked, bad);
  if (bad) process.exitCode = 1;
};
