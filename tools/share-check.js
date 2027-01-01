// Every mark that shares a card, pressed: the card must open and be drawn, its title and source in the language of the app,
// and the mark must lie within the screen with a finger's room. Run through tools/cdp.js, origin web/index.html.
// LANG_=ar for Arabic, W=320 for a small phone.
const assert = require('node:assert/strict');
const PAGES =
  '/ jumuah deeds answered duha sunnah/fajr guide/m guide/s learn learn/sahw learn/jumuah ramadan tasbih/salawat tracker women modesty answers qada month night'.split(
    ' '
  );
module.exports = async function (p) {
  const ar = process.env.LANG_ === 'ar',
    w = +(process.env.W || 390),
    at = Date.parse('2027-01-01T11:20:00Z'),
    bad = [],
    seen = new Set();
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const D=Date,o=${at}-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+o)}static now(){return D.now()+o}};window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));
    localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true,since:'2026-01-01'},prefs:{lang:'${ar ? 'ar' : 'en'}',greet:false},hints:{greet:'2027-01-01'},loc:{lat:51.5,lng:-0.12,name:'London',tz:'Europe/London'}}))})()`
  });
  await p.size(w, 800, 1);
  await p.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await p.wait(2500);
  for (const page of PAGES) {
    const r = JSON.parse(
      await p.eval(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),out=[];
      location.hash='#/${page === '/' ? '' : page}';await wait(700);
      document.querySelectorAll('#app details, main details, details').forEach(d=>d.open=true);await wait(60);
      const ms=[...document.querySelectorAll('.sh-mk')];
      for(const m of ms){const r=m.getBoundingClientRect();if(r.width&&(r.left<0||r.right>innerWidth+.5||Math.abs(r.width-30)>1.5))out.push({id:m.dataset.id,bad:'lies at '+Math.round(r.left)+'..'+Math.round(r.right)});}
      const list=ms.map(m=>({a:m.dataset.a,id:m.dataset.id,t:m.dataset.t||''})),done=window.__done=window.__done||{};
      for(const x of list){const k=x.a+x.id+x.t;if(done[k])continue;done[k]=1;
        const m=[...document.querySelectorAll('.sh-mk')].find(b=>b.dataset.id===x.id&&(b.dataset.t||'')===x.t);if(!m){out.push({id:x.id,bad:'gone'});continue}
        m.click();let c=null;for(let i=0;i<30&&!(c=document.querySelector('.sheet:not(.out) .shareprev canvas, .sheet:not(.out) .shareprev img'));i++)await wait(50);
        const card=x.a==='day-card'?A.cardFor(x.id,'',x.t):null,o={id:x.id,t:card&&card.title,ref:card&&card.text().split('\\n\\n').slice(-2)[0]};
        if(!c)o.bad='no card';out.push(o);
        document.querySelectorAll('.sheet:not(.out) [data-a="sheet-close"]').forEach(b=>b.click());await wait(260);}
      return JSON.stringify({n:ms.length,out,e:__e.splice(0),hash:location.hash,ov:document.documentElement.scrollWidth-innerWidth})})()`)
    );
    if (r.e.length) bad.push(page + ' error ' + r.e[0]);
    if (r.ov > 0) bad.push(page + ' is ' + r.ov + 'px too wide');
    for (const x of r.out) {
      seen.add(x.id);
      if (x.bad) bad.push(page + ' ' + x.id + ': ' + x.bad);
      if (ar && /[A-Za-z]{3}/.test((x.t || '') + ' ' + (x.ref || '').replace(/https?:\S+/g, '')))
        bad.push(page + ' ' + x.id + ' not in Arabic: ' + x.t + ' | ' + x.ref);
      if (!ar && x.t && /[؀-ۿ]/.test(x.t)) bad.push(page + ' ' + x.id + ' not in English: ' + x.t);
    }
    console.log(page, r.n, 'marks', r.out.length, 'pressed');
  }
  /* another masjid for the card: a stroke turns it there and back, and Today's own is left alone */
  const turn = JSON.parse(
    await p.eval(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),out=[],P=A.S.prefs,hero=P.masjid,land=A.land.id(),n=Object.keys(A.land.all).length;
      A.openCardSheet(A.cardFor('h-bukhari:880','','Ghusl'));await wait(900);
      const box=document.querySelector('.sheet:not(.out) .shareprev'),key=document.querySelector('.sheet:not(.out) [data-place]');
      const stroke=async dx=>{const e=(t,x)=>box.dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,pointerId:1,button:0,clientX:x,clientY:300}));e('pointerdown',200);e('pointermove',200+dx/2);e('pointermove',200+dx);e('pointerup',200+dx);await wait(500)};
      await stroke(-90);const one=P.cardMasjid;if(!one)out.push('a stroke did not turn the masjid');
      await stroke(90);if(P.cardMasjid)out.push('a stroke back did not return to the masjid of Today');
      await stroke(14);if(P.cardMasjid)out.push('a small movement turned it');
      for(let i=0;i<n;i++)key.click();await wait(900);if(P.cardMasjid)out.push('all of them do not come round');
      key.click();await wait(700);if(P.masjid!==hero||A.land.id()!==land)out.push('the masjid of Today changed');
      if(document.querySelectorAll('.sheet:not(.out) .shareprev canvas').length!==1)out.push('not one picture');
      delete P.cardMasjid;A.save();return JSON.stringify(out.concat(__e.splice(0)))})()`)
  );
  bad.push(...turn);
  assert.deepEqual(bad, []);
  assert.ok(seen.size > 30, 'marks found: ' + seen.size);
  console.log('share-check: ' + seen.size + ' cards opened and drawn');
};
