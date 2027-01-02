/* Run with tools/cdp.js against web/index.html in a fresh, disposable profile. */
const assert = require('node:assert/strict');
module.exports = async function (p) {
  assert.ok(
    !process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:.*\/index\.html$/.test(process.env.CDP_ORIGIN)
  );
  const ev = p.eval;
  const resize = async (width, height) => {
    await p.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      screenWidth: width,
      screenHeight: height,
      mobile: true,
      deviceScaleFactor: 1
    });
    await p.wait(240);
  };
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await resize(360, 740);
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
    localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Bashir',onboarded:true},loc:{lat:6.5244,lng:3.3792,name:'Lagos',city:'Lagos',country:'Nigeria',src:'city',tz:1},prefs:{theme:'dark',lang:'en'},hints:{counting:1,tracker:1,reader:1,today:1,'pace-tap':1,fingers:1,lastBackupAt:Date.now()}}));
    window.ADHKAR_WEB_AUDIO=true;
    window.Audio=class {
      play(){this.paused=false;return Promise.resolve()}
      pause(){this.paused=true}
    };
  `
  });
  await p.open();
  await ev('window.__native.onInsets(28,32,0,0);true');
  const frame = () => ev('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))');
  const scroll = async (y) => {
    await ev('scrollTo(0,' + y + ');true');
    await frame();
  };
  const routes =
    '|adhkar|quran|quran/progress|quran/known|quran/lead|quran/tajwid|quran/tarawih|tracker|tasbih|salah|profile|explore|c/morning|saved|search|learn|learn/fajr|learn/quiz|purity/wudu/3|insights|qibla|month|night|duha|fajr-sunnah|witr|notebook|qada|location|journal|answered|deeds|modesty|calendar|print|settings|settings/notifications|ramadan|jumuah|kahf|counting|settings/reading|settings/data|settings/prayer|settings/device|settings/about|c/salah/fajr'.split(
      '|'
    );
  for (const [w, h, ar] of [
    [360, 740, false],
    [800, 360, false],
    [320, 568, true]
  ]) {
    await resize(w, h);
    await ev(
      "A.S.prefs.theme='" +
        (ar ? 'light' : 'dark') +
        "';A.applyTheme();A.S.prefs.lang='" +
        (ar ? 'ar' : 'en') +
        "';A.applyLang();A.S.prefs.motion=false;A.applyTheme();A.rerender();true"
    );
    for (const route of routes) {
      if (process.env.TRACE_MOBILE) console.log(w, route);
      await p.go(route, 150);
      if (route === 'search') {
        await ev("var q=document.querySelector('#q');q.value='a';q.dispatchEvent(new Event('input'));q.blur();true");
        await p.wait(300);
      }
      await frame();
      let key = w + ' ' + (route || 'today');
      if (route === 'print') {
        assert.ok(
          await ev("!!document.querySelector('.pr-prev') && !document.querySelector('.sky')"),
          key + ' print view loaded (not fallback Today)'
        );
      }
      if (!route) await ev('document.fonts.ready.then(()=>true)');
      const first = await ev("document.querySelector('.view > .top')?.nextElementSibling?.offsetTop");
      await scroll(100000);
      const state = await ev(`(()=>{
        const v=document.querySelector('#app .view'),t=v.querySelector(':scope > .top,.cap-summary,.sr-bar');
        const b=v.querySelector(':scope > .back'),r=t?.getBoundingClientRect();
        const actions=t?[...t.querySelectorAll('button,a')].filter(a=>a.getClientRects().length && getComputedStyle(a).visibility!=='hidden'):[];
        const month=v.querySelector('.mt th');
        return {bare:v.parentElement.classList.contains('bare'),cap:v.dataset.cap,fold:v.classList.contains('compact'),y:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,
        first:v.querySelector(':scope > .top')?.nextElementSibling?.offsetTop,top:r?.top,back:b?.getBoundingClientRect().top,
        bad:actions.filter(e=>!e.closest('[data-more]')).filter(e=>{let a=e.getBoundingClientRect();return a.left<0||a.right>innerWidth+1}).map(e=>e.outerHTML.slice(0,60)),
        covered:month && month.getBoundingClientRect().top<r.bottom,
        title:document.title};
      })()`);
      assert.ok(!state.title.includes('Something went wrong') && state.overflow <= 1, key + JSON.stringify(state));
      if (state.bare) {
        assert.ok(!state.cap, key);
        continue;
      }
      assert.ok(state.cap, key + JSON.stringify(state));
      if (state.y > 205) {
        assert.ok(
          state.fold &&
            Math.abs(state.top - 32) < 2 &&
            (!state.back || Math.abs(state.back - 32) <= 5) &&
            !state.bad.length &&
            !state.covered,
          key + JSON.stringify(state)
        );
      }
      if (first && state.first)
        assert.ok(
          Math.abs(first - state.first) <= 2,
          key + ' header changed content position ' + first + ' vs ' + state.first
        );
      if (['', 'r/morning/0', 'month', 'search', 'profile', 'c/morning', 'tracker'].includes(route))
        await p.shot(w + '-' + (route.replaceAll('/', '-') || 'today'));
      if (route === 'answered') {
        await ev("document.querySelector('[data-a=page-top]').click();true");
        await frame();
        assert.equal(await ev('scrollY'), 0);
      }
      if (!route) {
        await ev('document.querySelector(\'header a[href="#/search"]\').click();true');
        await frame();
        assert.equal(await ev('location.hash'), '#/search', 'header action after scroll');
        await p.go('', 150);
        await scroll(0);
        assert.ok(await ev("!document.querySelector('.view.compact')"), 'expanded');
      }
    }
    console.log('passed', w, routes.length);
  }
  // The actual translation, recording and references stay below the Arabic.
  // Count at any hour: outside its window the reader rightly shows "reading only" in place of the counter.
  await ev('window.__gate=A.adhkarGate;A.adhkarGate=()=>({open:true});true');
  for (const [width, height, lang] of [
    [320, 640, 'ar'],
    [360, 740, 'en'],
    [800, 360, 'en'],
    [280, 620, 'en']
  ]) {
    await resize(width, height);
    await ev("A.S.prefs.lang='" + lang + "';A.applyLang();A.S.prefs.tr=true;A.S.prefs.en=true;true");
    await p.go('c/evening', 200);
    await p.go('r/evening/0', 380);
    const reader = await ev(`(()=>{
      const page=document.querySelector('.rd-page');
      const buttons=[...page.querySelectorAll('.au-rate,.au-learn')];
      const dock=[...document.querySelectorAll('.rd-dock .ib,.rd-dock .counter')].map(x=>x.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
      const rate=buttons[0], rect=rate.getBoundingClientRect(), range=document.createRange();
      range.selectNodeContents(rate);
      const label=range.getBoundingClientRect();
      return {jump:!!page.querySelector('.rd-jump'),sections: ${lang === 'ar' ? "!page.querySelector('.tx-tr') && !page.querySelector('.tx-en') && ['.rd-src','.au'].every(k=>page.querySelector(k))" : "['.tx-tr','.tx-en','.rd-src','.au'].every(k=>page.querySelector(k))"},
        centered:Math.abs(rect.left+rect.width/2-label.left-label.width/2)<2,
        fits:dock.length===3 && dock.every((b,i)=>b.left>=0&&b.right<=innerWidth+1&&b.width>=44&&(!i||b.left>=dock[i-1].right)) && page.scrollWidth<=page.clientWidth+1 && buttons.length===2 && buttons.every(b=>b.offsetWidth>=44 && b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1)};
    })()`);
    assert.deepEqual(
      reader,
      { jump: false, sections: true, centered: true, fits: true },
      width + ' reader ' + JSON.stringify(reader)
    );
    if (width === 800) assert.ok(await ev("document.querySelector('#rdB').clientHeight>145"));
    if (width === 360) await p.shot('reader-top');
    await ev("document.querySelector('.reader .au').scrollIntoView({block:'center'});true");
    await frame();
    await p.shot('reader-' + width);
  }
  await p.go('c/morning', 300);
  // Exercise the transport with motion enabled, after the reduced-motion layout matrix.
  await ev("A.S.prefs.lang='en';A.applyLang();A.S.prefs.motion=true;A.S.prefs.theme='dark';A.applyTheme();true");
  await resize(320, 640);
  await p.go('r/morning/0', 450);
  const au = 'document.querySelector(".reader .au")';
  await ev(au + '.scrollIntoView({block:"center"});true');
  const click = async (a) => {
    await ev(au + '.querySelector("[data-a=' + a + ']").click();true');
    await frame();
  };
  const pos = () => ev(au + '.querySelector("circle.v").style.strokeDashoffset');
  await click('au-toggle');
  await ev('__native.onAudioPos(0,1,4200,12000,true);true');
  const mark = await pos();
  assert.ok(+mark > 60 && +mark < 70);
  await click('au-toggle');
  await click('au-rate');
  assert.equal(await pos(), mark);
  assert.equal(await ev(au + '.dataset.state'), 'paused');
  await p.shot('paused');
  await click('au-toggle');
  await ev('__native.onAudioState("paused");true');
  assert.equal(await pos(), mark);
  await ev('__native.onAudioState("playing");true');
  assert.equal(await pos(), mark);
  await click('au-learn');
  await ev('__native.onAudioEnd();true');
  assert.equal(await ev(au + '.dataset.state'), 'turn');
  await click('au-toggle');
  assert.equal(await ev(au + '.dataset.state'), 'play');
  await ev('A.audio.stop();true');
  assert.equal(await ev(au + '.querySelector("[data-au-time]").textContent'), '');
  await p.go('c/morning', 300);
  await ev('A.adhkarGate=()=>({open:true});A._readerIntent={guided:true};true');
  await p.go('r/morning/0', 750);
  assert.equal(await ev(au + '.dataset.state'), 'play');
  await ev('__native.onAudioPos(0,1,4200,12000,true);document.querySelector("#rdB").scrollTop=200;true');
  await click('au-toggle');
  await ev("document.querySelector('[data-a=rd-save]').click();true");
  assert.equal(await ev(au + '.dataset.state'), 'paused');
  assert.equal(await pos(), mark);
  assert.ok(await ev("document.querySelector('#rdB').scrollTop>0"));
  const count = () => ev("A.cnt(A.today(),A.colKey('morning',null), A.items('morning')[0].id)");
  /* by default it is recited along with, without a silence; a pause to repeat in is there for whoever asks for it */
  assert.equal(await ev('!!A.S.prefs.hfWait'), false);
  await ev('A.S.prefs.hfWait=true;true');
  const initial = await count();
  await p.shot('handsfree');
  await click('au-toggle');
  await ev('__native.onAudioEnd();true');
  await p.wait(180);
  assert.equal(await ev(au + '.dataset.state'), 'turn');
  await ev('__native.onAudioPos(0,1,12000,12000,true);true');
  assert.equal(await ev(au + '.dataset.state'), 'turn');
  assert.ok(await ev(au + '.querySelector("[data-au-time]").textContent.endsWith(" s")'));
  await p.shot('turn');
  await resize(800, 360);
  await p.shot('landscape');
  assert.ok(await ev("document.querySelector('#rdB').clientHeight>145"));
  await click('au-toggle');
  await p.wait(640);
  assert.ok(await ev("location.hash.endsWith('/1')"));
  await resize(360, 740);
  assert.equal(await count(), initial);
  await p.shot('next');
  await ev("document.querySelector('[data-a=rd-guided-stop]').click();true");
  assert.ok(await ev("!A.audio.guided()&&!document.querySelector('.reader .rd-guided-bar')"));
  /* what was recited is counted only when you say so */
  assert.ok(await ev("!!document.querySelector('.confirm-actions [data-ok]')"));
  assert.equal(await count(), initial);
  await p.shot('asked');
  await ev("document.querySelector('.confirm-actions [data-ok]').click();true");
  await p.wait(400);
  assert.equal(await count(), 1);
  /* a dhikr said three times is recited three times; a phone call holds the pause; a hundred is one long recitation */
  await ev("document.querySelector('.rd-hf').click();true");
  await p.wait(600);
  const turn = () => ev('window.__native.onAudioEnd();A.audio.skipTurn();window.__native.onSessionBeat();true');
  for (let i = 0; i < 2; i++) {
    await turn();
    await p.wait(60);
    assert.ok(await ev("location.hash.endsWith('/1')"), 'still on the same dhikr after ' + (i + 1));
  }
  await ev('window.__native.onAudioEnd();window.__native.onAudioState("paused");true');
  assert.ok(await ev('A.audio.held()'));
  await ev('window.__native.onAudioState("playing");true');
  assert.ok(await ev('!A.audio.held()'));
  await ev('A.audio.skipTurn();window.__native.onSessionBeat();true');
  await p.wait(400);
  assert.ok(await ev("location.hash.endsWith('/2')"), 'on to the next after the third');
  await ev("document.querySelector('[data-a=rd-guided-stop]').click();true");
  await p.wait(200);
  await ev("document.querySelector('.confirm-actions [data-a=sheet-close]').click();true");
  await p.wait(400);
  assert.equal(await ev("A.cnt(A.today(),A.colKey('morning',null), A.items('morning')[1].id)"), 0);
  await p.go('profile', 300);
  await scroll(500);
  await resize(800, 1000);
  assert.ok(
    await ev("document.documentElement.classList.contains('has-rail')&&!document.querySelector('.view[data-cap]')")
  );
  await resize(360, 740);
  await frame();
  assert.ok(await ev("!!document.querySelector('.view[data-cap]')"));
  assert.deepEqual(p.errs, []);
  /* the keyboard opening or the screen turning resizes the page: Today keeps its one column and its spaces */
  await ev("A.go('#/');true");
  await p.wait(400);
  await resize(360, 520);
  await p.wait(420);
  await resize(360, 740);
  await p.wait(420);
  assert.ok(await ev("!document.querySelector('.view.dk-two')"), 'a phone stays in one column after a resize');
  /* the small menu hangs from its button: a fold opened moves the button, and the menu does not stay behind */
  await ev("document.querySelector('.view:not(.parked) [data-a=me]').click();true");
  await frame();
  assert.ok(await ev("!!document.querySelector('.drop')"), 'the menu opens');
  await resize(360, 560);
  assert.ok(await ev("!!document.querySelector('.drop')"), 'the keyboard leaves the menu open');
  await resize(673, 740);
  assert.ok(await ev("!document.querySelector('.drop,.drop-pane')"), 'a fold opened closes the menu');
  /* a page that opens on a wait (its data still loading) has its header as soon as it is written */
  await resize(360, 740);
  await ev("A.go('#/quran/tajwid');true");
  await p.wait(1500);
  assert.ok(
    await ev(
      "(function(){var v=document.querySelector('#app>.view:not(.parked)'),b=v.querySelector('.cap-extra');return v.dataset.cap==='quran'&&!!v.querySelector('.tj-hero')&&!!b&&getComputedStyle(b).display==='none'})()"
    ),
    'the Tajwīd page has its header, and nothing of its small form while it stands at the top'
  );
  console.log('Mobile header and recitation checks passed');
};
