/* The clips of the launch film (tools/promo/film.html), each the app itself on a controlled clock (clips.js).
     CLIP_LIST=tools/promo/launch-clips.js CLIPS=toronto,reader node tools/cdp.js tools/promo/clips.js build/film6/clips <port>
   The five places are the app's own sky (A.stage) at one true instant, 12:40 UTC on 25 December 2026, when all five
   prayers are open at once. */
const MOMENT = '2026-12-25T12:40:00Z';
const PLACES = {
  toronto: { name: 'Toronto', country: 'Canada', cc: 'CA', lat: 43.65, lng: -79.38, tz: 'America/Toronto', p: 'fajr' },
  timbuktu: { name: 'Timbuktu', country: 'Mali', cc: 'ML', lat: 16.77, lng: -3.01, tz: 'Africa/Bamako', p: 'dhuhr' },
  istanbul: { name: 'Istanbul', country: 'Türkiye', cc: 'TR', lat: 41.01, lng: 28.98, tz: 'Europe/Istanbul', p: 'asr' },
  samarkand: {
    name: 'Samarkand',
    country: 'Uzbekistan',
    cc: 'UZ',
    lat: 39.65,
    lng: 66.96,
    tz: 'Asia/Samarkand',
    p: 'maghrib'
  },
  jakarta: { name: 'Jakarta', country: 'Indonesia', cc: 'ID', lat: -6.2, lng: 106.85, tz: 'Asia/Jakarta', p: 'isha' }
};
/* where the film breaks its fast */
const CAIRO = { name: 'Cairo', country: 'Egypt', cc: 'EG', lat: 30.04, lng: 31.24, tz: 'Africa/Cairo' };
const place = (p) =>
  `A.S.loc=${JSON.stringify({ lat: p.lat, lng: p.lng, name: p.name, city: p.name, country: p.country, cc: p.cc, src: 'city', tz: p.tz })};`;
/* the sky with nothing over it */
const BARE = `(function(){var s=document.createElement('style');s.textContent=
  'body>*:not(.ob-scene){visibility:hidden!important}body>*:not(.ob-scene) *{visibility:hidden!important}.ob-scene{opacity:1!important}.ob-scene,.ob-scene .sk-view{animation:none!important}.ob-scene .sk-scene,.ob-scene .sk-scene *{transition:none!important}';document.head.appendChild(s)})();`;
const stage = (p, extra) => async (page) => {
  await page.eval(
    `${BARE}${place(p)}${extra || ''}A.stage.to(function(){return Date.now()});A.stage.foot(innerHeight);1`
  );
  await page.adv(2600);
};
const go = (hash, ms, before) => async (p) => {
  await p.eval(`${before || ''};location.hash=${JSON.stringify(hash)};1`);
  await p.adv(ms || 1500);
};
const WIDE = { size: [1600, 900], dpr: 1.6, nobar: true };
const L = (module.exports = {});
for (const k in PLACES) L[k] = { ...WIDE, at: MOMENT, ms: 4400, go: stage(PLACES[k]) };
/* the one day the film follows, a Thursday in Istanbul */
const D = (hm) => Date.parse('2026-12-24T' + hm + ':00+03:00');
/* the stage eases to an hour far off, so it is walked there in steps it takes at once */
const at = (js) =>
  `var w=${js},q=window.__q||Date.now(),d=w>q?55e3:-55e3,to=function(x){__wall(x);A.stage.to(function(){return x})};while(Math.abs(w-q)>55e3)to(q+=d);to(w);window.__q=w;`;
L.night = { ...WIDE, at: D('03:30'), fps: 30, ms: 6200, go: stage(PLACES.istanbul) };
L.dawn = {
  ...WIDE,
  at: D('06:47'),
  ms: 3400,
  go: stage(PLACES.istanbul),
  frame: at(`${D('06:47')}+${D('08:44') - D('06:47')}*__ease(T,60,3200)`)
};
/* behind the app, blurred: morning, noon, afternoon, dusk, each reached as the film turns to it */
L.day = {
  ...WIDE,
  dpr: 0.8,
  at: D('08:40'),
  fps: 30,
  ms: 23000,
  go: stage(PLACES.istanbul),
  frame: at(
    `(function(f,K){for(var i=1;i<K.length;i++)if(f<K[i][0])return K[i-1][1]+(K[i][1]-K[i-1][1])*__ease(f,K[i-1][0],K[i][0]);return K[K.length-1][1]})(15+T/1000,${JSON.stringify(
      [
        [15, D('08:40')],
        [20.9, D('09:10')],
        [21.9, D('13:15')],
        [25.1, D('13:25')],
        [26.1, D('15:40')],
        [29.2, D('15:50')],
        [30.2, D('16:50')],
        [33.7, D('17:00')],
        [35, D('17:28')],
        [38, D('17:46')]
      ]
    )})`
  )
};
/* every masjid, the same framing, a breath each */
L.lands = {
  ...WIDE,
  at: '2026-12-24T14:10:00Z',
  fps: 30,
  ms: 7500,
  go: async (p) => {
    await stage(PLACES.istanbul)(p);
    /* every land's pictures in hand before the first frame */
    const n = await p.eval('Object.keys(A.land.all).length');
    for (let i = 0; i < n; i++) {
      await p.eval(
        `A.S.prefs.masjid=Object.keys(A.land.all)[${i}]||'classic';A.land.ready().then(function(){A.stage.end();document.querySelectorAll('.ob-scene').forEach(function(e){e.remove()});A.stage.to(function(){return Date.now()});return 1})`
      );
      await p.adv(320);
      await p.wait(350);
    }
  }
};
L.lands.frame = `var K=Object.keys(A.land.all).map(function(k){return k||'classic'}),i=Math.min(K.length-1,Math.floor(T/500));if(window.__i!==i){window.__i=i;A.S.prefs.masjid=K[i];A.stage.end();document.querySelectorAll('.ob-scene').forEach(function(e){e.remove()});A.stage.to(function(){return Date.now()});A.stage.foot(innerHeight);__adv(400);__skip()}`;
const HERE =
  place(PLACES.istanbul) +
  "A.S.prefs.duaLive=false;document.head.insertAdjacentHTML('beforeend','<style>.ans-float{display:none!important}</style>');";
const PHONE = (o) => ({ size: [360, 780], dpr: 3, theme: 'dark', ...o });
L.today = PHONE({ at: D('08:40'), ms: 3400, go: go('#/', 2600, HERE + "location.hash='#/salah'") });
/* the clock set so that a prayer comes in after so many ms, by the app's own times */
const upTo = (k, ms, first) => async (p) => {
  await first(p);
  await p.eval(`__wall(+A.pday(A.today()).${k}-${ms});__adv(16);1`);
  await p.adv(1200);
  await p.eval(`__wall(+A.pday(A.today()).${k}-${ms});1`);
};
/* the last seconds before Fajr, and Fajr */
L.fajr = PHONE({
  prayed: 0,
  dpr: 4,
  at: D('06:38'),
  ms: 7600,
  go: upTo('fajr', 6500, go('#/', 2600, HERE + "location.hash='#/salah'"))
});
L.qibla = PHONE({
  ...require('./clip-list').qibla,
  at: D('15:40'),
  ms: 4300,
  frame: '__native.onHeading((40+111.6*__ease(T,250,2750)+Math.sin(T/260)*2)%360,3,0,0);'
});
L.qibla.go = ((was) => async (p) => {
  await p.eval(HERE + '1');
  await was(p);
})(L.qibla.go);
/* the muṣḥaf page by day: opens calm, starts live recitation, opens speed/loop/reciter options, scrolls reciters */
L.kahf = PHONE({
  theme: 'light',
  at: '2026-12-25T13:50:00Z',
  ms: 5200,
  go: go('#/kahf', 6500, HERE),
  frame: `if(T>=750&&!window.__k1){window.__k1=1;var r=document.querySelector('.qread');if(r)r.classList.remove('bare');if(A.acts['q-listen'])A.acts['q-listen']();}
    if(T>=1750&&!window.__k2){window.__k2=1;if(A.acts['q-voice'])A.acts['q-voice']();}
    if(T>=2750&&!window.__k3){window.__k3=1;var b=document.querySelector('[data-a="q-reciter"]');if(b)b.click();}
    if(T>3100){var rl=document.querySelector('.q-rp-list');if(rl)rl.scrollTop=340*__ease(T,3100,4950);}`
});
L.memorise = PHONE({
  theme: 'dark',
  fps: 30,
  at: '2026-12-25T13:50:00Z',
  ms: 4800,
  go: async (p) => {
    await p.eval(
      '(function(){' +
        HERE +
        "location.hash='#/quran/known';return (A.chunk?A.chunk('quran'):Promise.resolve()).then(function(){if(A.quran&&A.quran.setLevel){A.quran.setLevel(1,21,3);A.quran.setLevel(293,304,3);A.quran.setLevel(562,604,3);A.quran.setLevel(542,561,2);A.quran.setLevel(22,41,1);}A.rerender();return 1})})()"
    );
    await p.adv(2200);
  },
  frame: `if(T>=550&&!window.__mt){window.__mt=1;var j3=document.querySelector('[data-a="q-know-juz"][data-j="3"],.q-kg button:nth-child(3)');if(j3)__tap(j3);}
    window.scrollTo(0,220*__ease(T,1150,2550));
    if(T>=2800&&!window.__sw){window.__sw=1;var b=document.querySelector('[data-a="q-by"][data-v="sura"]');if(b)b.click();window.scrollTo(0,0);}
    if(T>3050)window.scrollTo(0,190*__ease(T,3050,4600));`
});
L.adhkar = PHONE({
  theme: 'dark',
  fps: 30,
  at: '2026-12-25T21:45:00+01:00',
  tz: 'Europe/Oslo',
  ms: 5200,
  go: async (p) => {
    await p.eval(HERE + "location.hash='#/adhkar';1");
    await p.adv(2200);
  },
  frame: `if(T<2450){window.scrollTo(0,260*__ease(T,500,2300));}else if(!window.__sw){window.__sw=1;location.hash='#/answered';window.scrollTo(0,0);}else if(T>2800){window.scrollTo(0,180*__ease(T,2800,4800));}`
});
L.ramadan = PHONE({
  at: '2027-02-18T15:20:00Z',
  month: true,
  prayed: 3,
  ms: 4400,
  /* the last seconds of the fast */
  tz: 'Africa/Cairo',
  go: upTo('maghrib', 3200, go('#/ramadan', 2600, HERE + place(CAIRO))),
  /* a finger draws the middle lantern aside and lets it go, then glides down to show the tracker */
  frame: `var P=function(k,x){var e=document.querySelector('[data-lamp="1"] .lt-body');if(k==='pointerdown'){var r=e.getBoundingClientRect();window.__lx=r.left+r.width/2;window.__ly=r.top+r.height/2}
    (k==='pointerdown'?e:window).dispatchEvent(new PointerEvent(k,{bubbles:true,cancelable:true,clientX:window.__lx+x,clientY:window.__ly,pointerId:1,isPrimary:true,pointerType:'touch',button:0}))};
    var q=window.__q||0;if(T>500&&!q){P('pointerdown',0);window.__q=1}else if(q===1&&T<1150)P('pointermove',-46*__ease(T,520,1100));else if(q===1){P('pointerup',-46);window.__q=2}
    if(T>3300)window.scrollTo(0,210*__ease(T,3300,4350));`
});
/* everywhere at once: that same moment, in the last of the five */
const SAME = {
  prayed: 4,
  theme: 'dark',
  at: '2026-12-26T12:40:00Z',
  tz: 'Asia/Jakarta',
  ms: 3000,
  go: go('#/', 2600, HERE + place(PLACES.jakarta) + "A.S.prefs.masjid='';location.hash='#/salah'")
};
const TRONDHEIM = { name: 'Trondheim', country: 'Norway', cc: 'NO', lat: 63.43, lng: 10.4, tz: 'Europe/Oslo' };
L.fold = { size: [841, 701], dpr: 2.4, nobar: true, ...SAME };
L.desk = {
  size: [1600, 1000],
  dpr: 1.6,
  desk: true,
  fps: 30,
  prayed: 4,
  theme: 'dark',
  loc: { ...TRONDHEIM, city: 'Trondheim', src: 'city' },
  at: '2026-12-25T21:45:00+01:00',
  tz: 'Europe/Oslo',
  ms: 5200,
  go: async (p) => {
    await p.eval(
      '(function(){' +
        HERE +
        place(TRONDHEIM) +
        "A.S.prefs.masjid='auto';location.hash='#/print';return (A.chunk?A.chunk('print'):Promise.resolve()).then(function(){A.rerender();var w=document.querySelector('[data-a=\"pr-what\"][data-w=\"wasiyyah\"]');if(w)w.click();var d=document.querySelector('details.pr-was-box');if(d)d.open=true;return 1})})()"
    );
    await p.wait(300);
    await p.adv(1600);
    await p.eval('scrollTo(0,0);1');
    await p.adv(400);
  },
  /* live character-by-character typing of an actual Waṣiyyah, updating the A4 PDF sheet live, then smoothly scrolling the rendered A4 PDF */
  frame: `(function(){
    var set=function(k,v){var e=document.querySelector('[data-wf="'+k+'"]');if(!e||e.value===v)return;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
    var s1='Bashir Badmus', s2='Amina Badmus', s3='Wash and shroud according to the Sunnah, pray janāzah at the local masjid without delay.', s4='Settle all remaining trusts promptly and keep our family united upon daily ṣalāh and dhikr.';
    set('name',s1.slice(0,Math.floor(s1.length*__ease(T,100,600))));
    set('custodian',s2.slice(0,Math.floor(s2.length*__ease(T,550,1050))));
    set('janazah',s3.slice(0,Math.floor(s3.length*__ease(T,1000,2200))));
    set('message',s4.slice(0,Math.floor(s4.length*__ease(T,2100,3200))));
    if(T>2350)window.scrollTo(0,680*__ease(T,2350,5050));
  })()`
};
L.hand = PHONE(SAME);
/* parts of the app cut out whole, to stand by themselves in the film */
const PART = (o) => ({ size: [360, 780], dpr: 5, theme: 'dark', alpha: true, nobar: true, fps: 60, ...o });
L.count = PART({
  part: '.dial',
  pad: 14,
  at: '2026-12-24T14:50:00Z',
  ms: 4200,
  tap: true,
  go: go('#/tracker', 1800, HERE),
  frame: `window.__n=window.__n||0;while(window.__n<33&&T>=260+window.__n*98){window.__n++;var e=document.querySelector('[data-a="trk-tap"]');if(e)e.click()}`
});
L.compass = PART({ ...L.qibla, part: '#cmp', less: '.bubble', pad: 26, dpr: 5, alpha: true, nobar: true, ms: 4300 });
L.hours = PART({
  part: '.dl-wrap',
  pad: 8,
  at: '2026-12-24T00:30:00Z',
  enter: true,
  ms: 4700,
  go: async (p) => p.eval(HERE + "location.hash='#/answered';1")
});
for (const k in L) {
  L[k].theme = L[k].theme || 'dark';
  L[k].tz = L[k].tz || 'Europe/Istanbul';
}
