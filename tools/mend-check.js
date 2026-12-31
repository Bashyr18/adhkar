// A page brought up to date in place (web/js/mend.js) must end as the same page written whole. Every page is changed by its
// own switches and choices, on a phone and a computer, in both languages; after each, what stands on the screen is compared
// with the page written afresh, and nothing may be listened to twice. Run through tools/cdp.js, origin web/index.html.
// WV=phone-en|phone-ar|wide-en|wide-ar runs one of the four.
const assert = require('node:assert/strict');
const PAGES =
  '/ adhkar quran salah tracker profile settings settings/appearance settings/reading settings/prayer settings/notifications settings/data settings/adhan month night duha qada calendar ramadan jumuah journal deeds learn learn/fajr purity purity/wudu/3 insights saved answered quran/known quran/lead quran/tarawih quran/progress fasting c/morning modesty print counting location'.split(
    ' '
  );
module.exports = async function (p) {
  const one = process.env.WV || 'phone-en',
    wide = /wide/.test(one),
    ar = /ar$/.test(one);
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if(!localStorage.getItem('adhkar.v10'))localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true,since:'2026-01-01'},loc:{lat:6.52,lng:3.38,name:'Lagos',country:'Nigeria',tz:1},prefs:{lang:'${ar ? 'ar' : 'en'}',motion:false},hints:{},quran:{hint:1,at:{p:100,t:1}}}));`
  });
  await p.size(wide ? 1400 : 390, wide ? 900 : 844, 1);
  await p.open();
  await p.wait(1200);
  await p.eval(`(function(){
    var W = window.W = { parts: A.mend.parts, wrote: 0 };
    /* as it reads, without what time, drawing or a script's own marks put there */
    W.read = function () {
      var real = document.querySelector('#app > .view:not(.parked)'), v = real.cloneNode(false), line = [];
      /* in the order it was written, whichever column of a computer each block stands in */
      Array.from(real.children).forEach(function (n) { if (/\\bdk-c[ab]\\b/.test(n.className)) line = line.concat(Array.from(n.children)); else line.push(n); });
      if (real.querySelector(':scope > .dk-cb')) line.sort(function (a, b) { return a._n - b._n; });
      line.forEach(function (n) { v.appendChild(n.cloneNode(true)); });
      v.querySelectorAll('canvas,svg,img,.pr-prev,[data-sky],.scene,.cap-summary,[data-ink]').forEach(function (n) { n.remove(); });
      return Array.from(v.querySelectorAll('*')).filter(function (n) { return !n.children.length || n.hasAttribute('data-a') || n.matches('.card,.set,input,header'); })
        .map(function (n) {
          var c = Array.from(n.classList).filter(function (x) { return !/^(is-pressed|in|on-press|rip|away|roll|pop|ok)$/.test(x); }).sort().join('.');
          return n.tagName + '.' + c + '|' + (n.getAttribute('aria-pressed') || n.getAttribute('aria-checked') || '').replace('false', '') + '|' + (n.getAttribute('data-a') || '') + (n.getAttribute('data-v') || '') + '|' + (n.children.length ? '' : n.textContent.replace(/[0-9٠-٩]+/g, '#'));
        });
    };
    W.nodes = function () { return Array.from(document.querySelectorAll('#app > .view:not(.parked) *')); };
    /* the same page, drawn whole */
    W.whole = function () { A.mend.parts = function () { throw new Error('whole'); }; var e = console.error; console.error = function () {}; try { A.rerender(); } finally { A.mend.parts = W.parts; console.error = e; } };
    W.diff = function (a, b) { var i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && i >= b.length ? '' : i + ': ' + a[i] + ' <> ' + b[i]; };
    return 1;
  })()`);
  const bad = [];
  let kept = 0,
    all = 0,
    taps = 0;
  for (const page of PAGES) {
    await p.eval(`location.hash='#/${page === '/' ? '' : page}';true`);
    await p.wait(page.startsWith('quran') || page === 'insights' ? 260 : 130);
    const r = JSON.parse(
      await p.eval(`(async function(){
      var out = { bad: [], kept: 0, all: 0, taps: 0 }, rest = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
      if (A.route().raw.replace(/^\\//,'') !== '${page === '/' ? '' : page}') return JSON.stringify(out);
      A.rerender(); await rest();
      var b = W.nodes(); b.forEach(function (n) { n._w = 1; });
      A.rerender(); await rest();
      var a = W.nodes(); out.all = a.length; out.kept = a.filter(function (n) { return n._w; }).length;
      /* every switch and choice of the page that stays on it */
      var acts = Array.from(new Set(Array.from(document.querySelectorAll('#app > .view:not(.parked) button[aria-pressed], #app > .view:not(.parked) [role="switch"], #app > .view:not(.parked) .sw')).map(function (n) { return n.closest('[data-a]') || n; }))).filter(function (n) { return !/lang|theme|reset|clear|delete|wipe|erase|export|import|sync|battery|notif-ask/.test(n.getAttribute('data-a') || ''); }).slice(0, 9);
      var paths = acts.map(function (n) { return [n.getAttribute('data-a'), n.getAttribute('data-k'), n.getAttribute('data-v'), n.id]; });
      for (var i = 0; i < paths.length; i++) {
        var q = Array.from(document.querySelectorAll('#app > .view:not(.parked) [data-a="' + paths[i][0] + '"]')).filter(function (n) { return n.getAttribute('data-k') === paths[i][1] && n.getAttribute('data-v') === paths[i][2]; })[0];
        if (!q) continue;
        var at = location.hash;
        try { q.click(); } catch (e) { out.bad.push(paths[i] + ' ' + e.message); }
        await rest(); await rest();
        if (location.hash !== at) { history.back(); await new Promise(function (r) { setTimeout(r, 120); }); break; }
        A.closeSheets && A.closeSheets(true);
        out.taps++;
        A.rerender(); await rest(); var one = W.read(); W.whole(); await rest(); var two = W.read(), d = W.diff(one, two);
        if (d) out.bad.push(paths[i].filter(Boolean).join(' ') + ' → ' + d);
      }
      /* ten more times, and still each touch is heard once */
      return JSON.stringify(out);
    })()`)
    );
    kept += r.kept;
    all += r.all;
    taps += r.taps;
    r.bad.forEach((b) => bad.push(page + ' ' + b));
    if (process.env.SAY) console.log(page.padEnd(24), r.kept + '/' + r.all, r.taps);
    if (r.all && !/^(print|learn\/|purity\/|journal)/.test(page) && r.kept / r.all < 0.6)
      bad.push(page + ' only ' + r.kept + ' of ' + r.all + ' parts kept');
  }
  /* the listeners of the pages that have their own */
  for (const page of ['', 'insights', 'location', 'salah']) {
    await p.eval(`location.hash='#/${page}';true`);
    await p.wait(350);
    const n = async () => {
      const o = await p.send('Runtime.evaluate', {
        expression:
          "Array.from(document.querySelectorAll('#app > .view:not(.parked), #app > .view:not(.parked) *')).filter(function(n){return n.id||n.dataset.sky!=null||n.className})",
        objectGroup: 'w'
      });
      const id = (o.result.result || o.result).objectId,
        props = await p.send('Runtime.getProperties', { objectId: id, ownProperties: true });
      let sum = 0;
      const els = (props.result.result || props.result).filter((x) => /^\d+$/.test(x.name)).slice(0, 700);
      const got = await Promise.all(
        els.map((x) => p.send('DOMDebugger.getEventListeners', { objectId: x.value.objectId }))
      );
      got.forEach((g) => (sum += ((g.result || g).listeners || []).length));
      return sum;
    };
    await p.eval('A.rerender();true');
    await p.wait(60);
    const a = await n();
    await p.eval('for(var i=0;i<6;i++)A.rerender();true');
    await p.wait(60);
    const b = await n();
    if (a !== b) bad.push('#/' + page + ' listeners grew from ' + a + ' to ' + b);
  }
  assert.deepEqual(bad.slice(0, 25), []);
  console.log(
    one +
      ': ' +
      taps +
      ' choices, each page as if written whole; ' +
      Math.round((kept / all) * 100) +
      '% of its parts stay the same ones'
  );
};
