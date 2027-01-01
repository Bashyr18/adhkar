// What keeps the app quick, told by what it does and not by a clock, so it holds on any machine:
// a tab made old by a save is brought up to date and not written again; typing never waits for the answer to the letter
// before; and what listens to a page is not given twice. Run through tools/cdp.js, origin web/index.html.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{
      if(!localStorage.getItem('adhkar.v10'))localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true,since:'2026-01-01'},loc:{lat:6.52,lng:3.38,name:'Lagos',country:'Nigeria',tz:1},prefs:{lang:'${process.env.LANG_ === 'ar' ? 'ar' : 'en'}',motion:true},hints:{today:1,tracker:1},quran:{hint:1,at:{p:100,t:1}}}));
      window.__tilt=0;const on=window.addEventListener,off=window.removeEventListener,had=new Set();
      window.addEventListener=function(t,f,o){if(t==='deviceorientation'&&!had.has(f)){had.add(f);__tilt++}return on.call(this,t,f,o)};
      window.removeEventListener=function(t,f,o){if(t==='deviceorientation'&&had.delete(f))__tilt--;return off.call(this,t,f,o)};
      const add=EventTarget.prototype.addEventListener;window.__heard=new WeakMap();
      EventTarget.prototype.addEventListener=function(t,f,o){const n=this||window;if(n.nodeType===1&&n.classList.contains('ink'))__heard.set(n,(__heard.get(n)||0)+1);return add.call(this,t,f,o)};
    })()`
  });
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.size(390, 844, 1);
  await p.open();
  await p.eval(`(()=>{
    window.view=()=>document.querySelector('#app > .view:not(.parked)');
    window.tab=(t)=>{document.querySelector('#nav [data-tab="'+t+'"]').click()};
    window.said=()=>{const v=view().cloneNode(true);v.querySelectorAll('canvas,svg,img,[data-sky],.scene,.cap-summary,[data-ink]').forEach(n=>n.remove());return v.textContent.replace(/[0-9٠-٩]+/g,'#').replace(/\\s+/g,' ')};
    window.whole=()=>{const f=A.mend.parts,e=console.error;A.mend.parts=()=>{throw Error('whole')};console.error=()=>{};try{A.rerender()}finally{A.mend.parts=f;console.error=e}};
    return 1})()`);
  /* a busy computer may still be writing the first page */
  for (let i = 0; i < 100 && !(await p.eval(`!!document.querySelector('#nav [data-tab="salah"]')&&!!view()`)); i++)
    await p.wait(100);
  const bad = [];

  /* 1. each tab: seen, left, and pressed again after a prayer has been logged elsewhere */
  for (const t of ['today', 'adhkar', 'quran', 'salah']) {
    const other = t === 'salah' ? 'adhkar' : 'salah';
    await p.eval(`tab('${other}');1`);
    await p.wait(150);
    await p.eval(`tab('${t}');1`);
    await p.wait(400);
    const r = JSON.parse(
      await p.eval(`(async()=>{
        const rest=ms=>new Promise(r=>setTimeout(r,ms)), b=[...view().querySelectorAll('*')];b.forEach(n=>n._w=1);
        tab('${other}');await rest(60);
        const k=A.shift(A.today(),-1);A.S.prayed[k]=Object.assign({},A.S.prayed[k],{fajr:1});A.S.nights[k]={dhikr:true,pray:true,rak:8,witr:false};A.save();
        tab('${t}');const a=[...view().querySelectorAll('*')],kept=a.filter(n=>n._w).length;await rest(30);
        const one=said();whole();await rest(30);const two=said();let i=0;while(i<one.length&&one[i]===two[i])i++;
        return JSON.stringify({all:a.length,kept,later:view().querySelectorAll('.unlaid').length,same:one===two,at:one.slice(Math.max(0,i-30),i+40)+' <> '+two.slice(i,i+40)})})()`)
    );
    console.log(t.padEnd(8), r.kept + ' of ' + r.all + ' parts stayed');
    if (r.kept / r.all < 0.6) bad.push(t + ' was written again after a save: ' + r.kept + ' of ' + r.all);
    if (!r.same) bad.push(t + ' is not what it would be written whole: ' + r.at);
    if (r.later) bad.push(t + ' has parts still held back');
  }

  /* 2. left alone, the waiting tabs are brought up to date and laid out, and none of their parts is lost */
  await p.eval(`tab('today');1`);
  await p.wait(5200);
  const waiting = JSON.parse(
    await p.eval(
      `JSON.stringify([...document.getElementById('app').children].filter(n=>n.classList.contains('parked')).map(n=>[n.children.length,n.querySelectorAll('.unlaid').length]))`
    )
  );
  if (waiting.length < 4) bad.push('only ' + waiting.length + ' tabs were made ready');
  if (waiting.some((x) => !x[0] || x[1])) bad.push('a waiting tab is not laid out: ' + JSON.stringify(waiting));

  /* 3. the name in ink hears a finger once, however often the page is returned to */
  for (let i = 0; i < 4; i++) {
    await p.eval(`tab('quran');1`);
    await p.wait(650);
    await p.eval(`tab('salah');1`);
    await p.wait(80);
  }
  await p.eval(`tab('quran');1`);
  await p.wait(700);
  const heard = await p.eval(`__heard.get(document.querySelector('#app > .view:not(.parked) .ink'))||0`);
  if (heard > 7) bad.push('the name in ink listens ' + heard + ' times over');

  /* 4. five letters typed while each answer takes 120 ms: they are not each made to wait for an answer */
  await p.eval(`location.hash='#/search';1`);
  await p.wait(900);
  const asked = await p.eval(`(async()=>{
    const rest=ms=>new Promise(r=>setTimeout(r,ms)),q=document.querySelector('#q'),f=A.searchAll;let n=0;
    A.searchAll=function(x){n++;const t=performance.now();while(performance.now()-t<120);return f.call(this,x)};
    q.value='s';q.dispatchEvent(new Event('input'));await rest(400);n=0;
    for(const w of ['sl','sle','slee','sleep','sleeps']){q.value=w;q.dispatchEvent(new Event('input'));await rest(90)}
    await rest(700);A.searchAll=f;
    return [n,document.querySelector('#qr').textContent.length]})()`);
  if (asked[0] > 2) bad.push('typing was held up by ' + asked[0] + ' searches for five letters');
  if (asked[1] < 40) bad.push('the search was not answered once the typing rested');
  /* 5. a page looked at and not touched: the tabs waiting behind it, and what moves on it, never make the page draw itself
     again and again. Once resting, neither does Today. */
  await p.send('Performance.enable');
  const count = async (ms) => {
    const read = async () =>
      Object.fromEntries((await p.send('Performance.getMetrics')).result.metrics.map((m) => [m.name, m.value]));
    const a = await read();
    await p.wait(ms);
    const b = await read();
    return { styles: ((b.RecalcStyleCount - a.RecalcStyleCount) * 1000) / ms, lays: b.LayoutCount - a.LayoutCount };
  };
  await p.eval(`location.hash='#/';location.reload();1`);
  await p.wait(1500);
  await p.eval(`location.hash='#/tasbih/salawat';1`);
  await p.wait(7500);
  const count1 = await count(1000);
  if (count1.styles > 20) bad.push('a still counter draws the page ' + Math.round(count1.styles) + ' times a second');
  await p.eval(`location.hash='#/quran';1`);
  await p.wait(1200);
  const roll = count(1500);
  await p.eval(
    `(()=>{const s=document.scrollingElement,t=performance.now();requestAnimationFrame(function k(){const q=(performance.now()-t)/1200;s.scrollTop=q*5000;if(q<1)requestAnimationFrame(k)})})();1`
  );
  const lays = (await roll).lays;
  if (lays > 20) bad.push('the sūrahs are laid out ' + lays + ' times over as they scroll');
  /* the name on the Qurʾān's page leans with the phone; the sensor is let go while the app rests, and heard again at a touch */
  await p.eval(`document.scrollingElement.scrollTop=0;1`);
  await p.wait(500);
  const tilt = [await p.eval('__tilt')];
  await p.eval(`document.documentElement.classList.add('rest');document.dispatchEvent(new Event('app-rest'));1`);
  tilt.push(await p.eval('__tilt'));
  await p.eval(`A.wake();1`);
  tilt.push(await p.eval('__tilt'));
  if (tilt.join() !== '1,0,1') bad.push('the tilt sensor, in use, at rest, touched: ' + tilt.join());
  await p.eval(`location.hash='#/';1`);
  await p.wait(17000);
  const count2 = await count(1000);
  if (count2.styles > 12) bad.push('Today at rest draws itself ' + Math.round(count2.styles) + ' times a second');
  console.log('still', Math.round(count1.styles), 'scroll', lays, 'rest', Math.round(count2.styles));
  assert.deepEqual(bad, []);
  console.log('Speed checks passed');
};
