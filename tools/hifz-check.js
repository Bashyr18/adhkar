/* What is memorised, kept safe and gone over, and a verse found and seen on its page.
   CDP_PROFILE=dir CDP_ORIGIN=http://localhost:PORT/index.html RUN=en,390,844,dark node tools/cdp.js tools/hifz-check.js OUT PORT
   The three steps end in a locked map; a short press leaves the lock shut and a held one opens it; leaving shuts it again;
   a mark changed can be undone; the review goes from passage to passage; the verse a card is about is lit above it. */
'use strict';
module.exports = async (p) => {
  const [lang, w, h, theme] = (process.env.RUN || 'en,390,844,dark').split(',');
  const ok = (c, m) => {
    if (!c) throw new Error(lang + ' ' + w + ': ' + m);
  };
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__e=[];addEventListener('error',e=>__e.push(e.message));if(!localStorage.getItem('adhkar.v10'))localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Bashir',onboarded:true,since:'2026-01-01'},prefs:{lang:'${lang}',theme:'${theme}',greet:false},hints:{today:1,counting:1,reader:1,qtest:1,greet:new Date().toLocaleDateString('en-CA')},loc:{lat:51.5,lng:-0.12,name:'London',cc:'GB',tz:'Europe/London'}}))`
  });
  await p.size(+w, +h, 1);
  const ev = (s) => p.eval(s),
    until = async (s, m) => {
      for (let i = 0; i < 60; i++) {
        if (await ev(`!!(${s})`)) return;
        await p.wait(80);
      }
      ok(false, m);
    },
    click = async (s) => {
      await until(`document.querySelector(${JSON.stringify(s)})`, 'nothing to press: ' + s);
      await ev(`document.querySelector(${JSON.stringify(s)}).click();1`);
      await p.wait(120);
    },
    fits = async (where) =>
      ok((await ev('document.documentElement.scrollWidth-innerWidth')) <= 0, where + ' is wider than the screen');
  await p.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?' + lang + w + '#/quran' });
  await until(`window.A&&document.querySelector('.qx,.qh-hd')`, 'the Qurʾān did not open');
  await ev(`A.go('#/quran/known');1`);
  await until(`document.querySelector('.q-jr')`, 'the beginning is not offered');
  await click('.q-jrf .pri');
  await until(`document.querySelector('.hz-plan')`, 'who knows nothing yet is not led to a plan');
  await ev(`A.go('#/quran/known');1`);
  await until(`document.querySelector('.q-jr')`, 'the beginning is not offered again');
  await click('[data-a="q-by"][data-v="sura"]');
  await click('[data-a="q-quick"][data-f="78"]');
  await click('[data-scope="s18"]');
  await fits('step one');
  await p.shot('hifz-1-' + lang + w);
  await click('.q-jrf .pri');
  ok((await ev(`document.querySelectorAll('.q-c').length`)) === 38, 'step two asks about what was marked and no more');
  await click('[data-scope="s18"]');
  await fits('step two');
  await click('.q-jrf .pri');
  await click('[data-a="q-pick-n"][data-v="10"]');
  await fits('step three');
  await p.shot('hifz-3-' + lang + w);
  await click('.q-jrf .pri');
  await until(`document.querySelector('.q-lock:not(.open)')`, 'the map is not locked at the end');
  await fits('the page itself');
  const marks = () => ev('JSON.stringify([A.S.quran.hifz,A.S.quran.verses])');
  const was = await marks();
  await click('[data-scope="s110"]');
  ok((await marks()) === was, 'a tap on the locked map changed it');
  await until(`document.querySelector('.sheet [data-a="q-cell-lv"]')`, 'a tap on the map offers nothing');
  await ev('A.closeSheets();1');
  await p.wait(300);
  const press = (ms) =>
    ev(
      `new Promise(r=>{const b=document.querySelector('.q-lock'),f=t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,button:0}));f('pointerdown');setTimeout(()=>{f('pointerup');setTimeout(()=>r(!!document.querySelector('.q-lock.open')),80)},${ms})})`
    );
  ok(!(await press(200)), 'a short press opened the lock');
  ok(await press(800), 'holding the lock did not open it');
  await click('[data-scope="s110"]');
  ok((await marks()) !== was, 'the open map cannot be marked');
  await click('[data-a="q-unmark"]');
  await until(`(r=>r.level===3&&r.part===1)(A.quran.levelOf(603,603,'s110'))`, 'undo did not give the mark back');
  await ev(`A.go('#/');1`);
  await p.wait(300);
  await ev(`A.go('#/quran/known');1`);
  await until(`document.querySelector('.q-lock:not(.open)')`, 'the map stayed open after leaving');
  /* the review, passage by passage, and home */
  await click('.q-go-rv');
  await until(`document.querySelector('.qr.hid .q-w')`, 'the review did not open hidden');
  await ev(`A.quran.go(A.quran.due()[0].to);1`);
  await p.wait(500);
  await click('[data-a="q-done"]');
  await click('[data-a="q-grade"][data-ok="1"]');
  ok(await ev(`!!document.querySelector('.q-slips')`), 'one tap too many graded the passage');
  await p.wait(560);
  await click('.q-slips .chip');
  await click('[data-a="q-grade"][data-ok="1"]');
  await until(`document.querySelector('[data-go]')`, 'the next passage is not offered');
  ok((await ev('A.quran.todayDone().length')) === 5, 'five pages were not kept as reviewed');
  await p.wait(350);
  await p.shot('hifz-next-' + lang + w);
  await click('.sheet:not(.out) [data-go]');
  await until(`/^#\\/q\\/299\\/test/.test(location.hash)`, 'it did not go on to the next passage');
  await p.wait(500);
  await ev(`A.goBack();1`);
  await until(`document.querySelector('.q-lock')`, 'Back from a review does not lead to the page it began on');
  await p.shot('hifz-home-' + lang + w);
  /* the verse a card is about */
  for (const a of +h > 480 ? [10, 19] : []) {
    await ev(`A.go('#/q/'+A.quran.pageOf(18,${a})+'/lookup/18/${a}');1`);
    await until(
      `document.querySelector('.sheet.q-vc')&&document.querySelector('.qr-track .on')`,
      'the verse is not lit'
    );
    await p.wait(650);
    const o = JSON.parse(
      await ev(
        `JSON.stringify((()=>{const r=[...document.querySelectorAll('.qr-track .on')].map(x=>x.getBoundingClientRect()),c=document.querySelector('.sheet.q-vc').getBoundingClientRect();return{top:Math.min(...r.map(x=>x.top)),end:Math.max(...r.map(x=>x.bottom)),card:c.top,bar:document.querySelector('.qr-top').getBoundingClientRect().bottom,blur:getComputedStyle(document.querySelector('.scrim.q-vc')).backdropFilter}})())`
      )
    );
    ok(
      o.top > 0 && o.top < o.card && o.blur === 'none',
      'the verse cannot be seen above its card ' + JSON.stringify(o)
    );
    ok(o.end <= o.card || o.top <= o.bar + 60, 'the card hides the verse though there is room ' + JSON.stringify(o));
    if (a === 19) await p.shot('hifz-verse-' + lang + w);
    await ev('A.closeSheets();A.goBack();1');
    await p.wait(450);
  }
  /* a lesson: counted, left and come back to, said from memory, a word seen where it is touched, and kept */
  await ev(
    `(()=>{const z=A.S.quran.hz;A.quran.setLevel(293,304,0);A.quran.planLessons({way:'up',size:5,reps:10,rest:[]});A.S.hints.hzlook=1;z.now={set:[[18,1,5]],i:0,c:0,n:10,t:1};z.rec=[];A.go('#/q/293/learn')})();1`
  );
  await until(`document.querySelector('.qr.hz .q-w:not(.hzd)')`, 'the lesson did not open');
  const left = () => ev(`document.querySelector('.hz-n b').textContent`),
    key = (a) => ev(`document.querySelector('[data-a="hz-${a}"]').click();1`);
  for (let i = 0; i < 3; i++) await key('count');
  ok(['7', '٧'].includes(await left()), 'three recitations were not counted');
  await ev('A.rerender();1');
  await until(`document.querySelector('.qr.hz .q-w:not(.hzd)')`, 'the lesson did not come back');
  ok(['7', '٧'].includes(await left()), 'the count was lost');
  ok(await ev(`!document.querySelector('.hzh')`), 'a word is hidden while it is to be looked at');
  for (let i = 0; i < 7; i++) await key('count');
  await p.wait(450);
  ok(['5', '٥'].includes(await left()), 'from memory did not follow');
  await until(`document.querySelectorAll('.hzh').length>2`, 'the words are not hidden');
  const o = JSON.parse(
    await ev(
      `JSON.stringify((()=>{const w=[...document.querySelectorAll('.hzh')],r=w[2].getBoundingClientRect(),wide=document.querySelector('.hz-wide'),t=wide?0:document.querySelector('.qr-top').getBoundingClientRect().bottom,f=wide?innerHeight:document.querySelector('.qr-foot').getBoundingClientRect().top;return{n:w.length,x:r.left+r.width/2,y:r.top,top:Math.min(...w.map(x=>x.getBoundingClientRect().top)),end:Math.max(...w.map(x=>x.getBoundingClientRect().bottom)),t,f}})())`
    )
  );
  ok(o.top > o.t && o.end < o.f, 'the verse is under the controls ' + JSON.stringify(o));
  for (const type of ['mousePressed', 'mouseReleased'])
    await p.send('Input.dispatchMouseEvent', { type, x: o.x, y: o.y, button: 'left', clickCount: 1 });
  await p.wait(120);
  ok((await ev(`document.querySelectorAll('.see').length`)) === 1, 'a touch did not show that word alone');
  await p.shot('hifz-lesson-' + lang + w);
  await key('count');
  ok(!(await ev(`document.querySelectorAll('.see').length`)), 'the word stayed after it was said again');
  /* the count held takes one back; the stages and the verses are a touch away; the bars tell where it is */
  const spot = JSON.parse(
      await ev(
        `JSON.stringify((()=>{const r=document.querySelector('.hz-n').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})())`
      )
    ),
    before = await left();
  await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...spot, button: 'left', clickCount: 1 });
  await p.wait(700);
  await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...spot, button: 'left', clickCount: 1 });
  await p.wait(80);
  ok((await left()) !== before && ['5', '٥'].includes(await left()), 'the count held did not take one back');
  await click('.hz-way button:first-child');
  ok(await ev(`!document.querySelector('.hzh')&&A.S.quran.hz.now.i===0`), 'the stage touched did not open');
  await click('[data-a="hz-verse"][data-d="1"]');
  ok(
    await ev(`document.querySelectorAll('.hz-seg button')[1].classList.contains('on')`),
    'the next verse did not open'
  );
  await click('.hz-seg button:first-child');
  ok(await ev(`A.S.quran.hz.now.i===0`), 'the bar touched did not open its verse');
  /* a key held down is one recitation; Backspace takes it back */
  const press1 = (k, repeat) =>
    ev(`document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',bubbles:true,repeat:${!!repeat}}));1`);
  await press1(' ');
  for (let i = 0; i < 20; i++) await press1(' ', true);
  ok(await ev(`A.S.quran.hz.now.i===0&&A.S.quran.hz.now.c===1`), 'a key held down counted more than once');
  await press1('Backspace');
  ok(await ev(`A.S.quran.hz.now.c===0`), 'Backspace did not take one back');
  const small = await ev(
    `[...document.querySelectorAll('.qr-foot button')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden'&&!b.closest('.hz-seg')&&(b.offsetHeight<38||b.offsetWidth<38)).map(b=>b.className+b.offsetWidth+'x'+b.offsetHeight).join()`
  );
  ok(!small, 'too small to touch: ' + small);
  await fits('the lesson');
  let turned = false;
  for (let i = 0; i < 300 && !(await ev(`!!document.querySelector('.sheet [data-ok]')`)); i++) {
    await key('count');
    turned = turned || (await ev(`document.querySelector('.qr').dataset.p`)) === '294';
  }
  if (+w < 700) ok(turned, 'the page did not turn with the lesson');
  /* one tap too many falls on the answer that has just come up under it */
  const answer = async () => {
    await click('.sheet [data-ok="1"]');
    ok(await ev(`!!document.querySelector('.sheet [data-ok="1"]')`), 'a tap too many was taken as the answer');
    await p.wait(560);
    await click('.sheet [data-ok="1"]');
  };
  await answer();
  ok(await ev(`A.S.quran.hz.rec.length===1&&A.quran.verseLevel(18,5)===1`), 'the lesson was not kept');
  await p.wait(400);
  await ev(`A.closeSheets();A.S.quran.hz.rec[0].l=A.shift(A.today(),-1);A.go('#/quran/known');1`);
  await p.wait(300);
  await ev('A.rerender();1');
  await until(`document.querySelector('.hz-begin')`, 'the day has no beginning');
  await fits('the day');
  await click('.hz-begin');
  await until(`document.querySelector('.qr.hz .hzh')`, 'what was learnt lately is not asked for');
  await p.wait(300);
  await key('count');
  await answer();
  ok(await ev(`A.S.quran.hz.rec[0].n===1`), 'the good day was not counted');
  await ev(`A.closeSheets();1`);
  await p.wait(300);
  await ev(`A.go('#/quran/plan');1`);
  await until(`document.querySelector('.hz-sum b')`, 'the plan did not open');
  await fits('the plan');
  await ev(
    `(()=>{const s=document.querySelector('#hzSize');for(let v=0;v<=1000;v++){s.value=v;s.dispatchEvent(new Event('input'));if(document.querySelector('[data-t="size"]').textContent===(A.ar()?'٣ أسطر':'3 lines'))break}})();1`
  );
  await click('[data-a="hz-keep"]');
  ok(await ev(`A.S.quran.hz.size===3&&A.S.quran.hz.on`), 'the plan was not kept');
  /* searching: the field is ready to be typed in, and come back to, it leaves the results in view */
  await ev(`A.go('#/search');1`);
  await until(`document.activeElement&&document.activeElement.id==='q'`, 'the search is not ready to be typed in');
  await ev(`(()=>{const q=document.querySelector('#q');q.value='cave';q.dispatchEvent(new Event('input'))})();1`);
  await until(`document.querySelector('#qr .qf-r')`, 'no verse was found');
  await ev(`document.activeElement.blur();document.querySelector('#qr .qf-r').click();1`);
  await until(`/^#\\/q\\//.test(location.hash)`, 'the verse did not open');
  await p.wait(400);
  await ev('A.closeSheets();A.goBack();1');
  await until(`location.hash==='#/search'&&document.querySelector('#qr .qf-r')`, 'the results are gone');
  await p.wait(200);
  ok(await ev(`document.activeElement.id!=='q'`), 'the keyboard covers the results come back to');
  ok((await ev('JSON.stringify(__e)')) === '[]', 'errors: ' + (await ev('JSON.stringify(__e)')));
  console.log('hifz-check passed', lang, w, theme);
};
