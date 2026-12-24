/* What each clip of the launch film shows, and what is touched in it (see tools/promo/clips.js). */
const go = (hash, ms) => async (p) => {
  await p.eval(`location.hash=${JSON.stringify(hash)};1`);
  await p.adv(ms || 1500);
};
/* Today, from before sunrise to the night: the clock runs, the sky with it, and each prayer is logged as it comes */
const DAY = `
  window.__fit=window.__fit||function(){
    var n=A.now(),s=document.querySelector('[data-sky]'),k=n.next.k+n.cur;
    if(window.__k!==k){var first=!window.__k;window.__k=k;if(!first){A.rerender();__skip();s=document.querySelector('[data-sky]')}}
    if(s){delete s.dataset.painted;A.skyTick(document,n)}};
  var E=function(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2};
  var x=Math.min(1,T/DUR);__wall(FROM+(TO-FROM)*(x*.55+E(x)*.45));
  PRAY.forEach(function(q){if(A.now().now>q[1]&&!q[2]){q[2]=1;var d=A.S.prayed[A.today()]||(A.S.prayed[A.today()]={});d[q[0]]=1;A.rerender();__skip()}});`;
const day = (from, to, dur) =>
  `var FROM=new Date('${from}').getTime(),TO=new Date('${to}').getTime(),DUR=${dur};
   var PRAY=window.__pr||(window.__pr=[['dhuhr','13:05'],['asr','16:25'],['maghrib','18:52'],['isha','20:05']].map(function(a){return [a[0],new Date('${from.slice(0, 10)}T'+a[1]+':00').getTime(),0]}));` +
  DAY;

module.exports = {
  day: { at: '2026-12-15T05:50:00', ms: 7600, go: go('#/'), frame: day('2026-12-15T05:50:00', '2026-12-15T21:10:00', 6900), after: '__fit()' },
  reader: {
    tap: true,
    at: '2026-12-15T06:20:00',
    ms: 5200,
    go: go('#/r/morning/0'),
    on: [
      [900, "__tap('[data-a=\"rd-next\"]')"],
      [1900, "__tap('[data-a=\"rd-count\"]')"],
      [2700, "__tap('[data-a=\"rd-count\"]')"],
      [3500, "__tap('[data-a=\"rd-count\"]')"]
    ]
  },
  hands: {
    at: '2026-12-15T06:20:00',
    ms: 7000,
    go: async (p) => {
      await p.eval("A._readerIntent={guided:true};location.hash='#/r/morning/1';1");
      await p.adv(1500);
    },
    frame: 'if(T<3600)__native.onAudioPos(0,1,600+T*3.1,12000,true);',
    on: [[3620, '__native.onAudioEnd()']]
  },
  island: {
    at: '2026-12-15T14:20:00',
    size: [400, 150],
    dpr: 5,
    alpha: true,
    nobar: true,
    enter: true,
    ms: 7200,
    go: async (p) => {
      await p.eval(`A.S.prefs.nudge.auto=false;__native.onInsets(32,0);var s=document.createElement('style');
        s.textContent='html,body{background:transparent!important}body>*:not(.dnudge){visibility:hidden!important}body>*:not(.dnudge) *{visibility:hidden!important}';document.head.appendChild(s);1`);
      await p.adv(300);
      await p.eval('A.nudgeNow();1');
    },
    frame: `window.__n=window.__n||0;var at=function(i){return 1100+i*118};
      while(window.__n<33&&T>=at(window.__n)){window.__n++;var b=document.querySelector('.dn-main');if(b)b.click()}`,
    on: [[5350, 'A.scatterNudge()']]
  },
  salah: {
    at: '2026-12-15T16:10:00',
    ms: 5200,
    go: go('#/salah'),
    frame: 'window.scrollTo(0,300*__ease(T,700,3200));'
  },
  qibla: {
    at: '2026-12-15T16:10:00',
    ms: 5000,
    go: async (p) => {
      await p.eval("var s=document.createElement('style');s.textContent='.bubble{visibility:hidden!important}';document.head.appendChild(s);location.hash='#/qibla';1");
      await p.adv(1200);
      await p.eval("(function(){var b=document.querySelector('.qmodes [data-v=compass]');if(b)b.click();return 1})()");
      await p.adv(600);
      await p.eval('__native.onHeading(330,3,4,3);1');
      await p.adv(1200);
    },
    frame: `var x=__ease(T,250,2900),q=A.qibla?A.qibla(A.S.loc):63;if(typeof q!=='number')q=63;
      __native.onHeading((330+(q+360-330)*x+Math.sin(T/260)*3*(1-x)*x*4)%360,3,6*(1-x),-8*(1-x));`
  },
  insights: { at: '2026-12-15T20:40:00', ms: 5000, enter: true, go: async (p) => p.eval("location.hash='#/insights';1"), frame: 'window.scrollTo(0,420*__ease(T,1700,4200));' },
  tracker: {
    tap: true,
    at: '2026-12-15T20:40:00',
    ms: 4200,
    go: go('#/tracker'),
    frame: `window.__n=window.__n||0;if(T>400+window.__n*96&&window.__n<33){window.__n++;var e=document.querySelector('[data-a="trk-tap"]');if(e){if(window.__n===1)__tap(e,{dry:1});e.click()}}`
  },
  learn: {
    at: '2026-12-15T16:10:00',
    ms: 6000,
    go: async (p) => {
      await p.eval("location.hash='#/learn/fajr';1");
      await p.adv(1400);
    },
    on: [1200, 2300, 3400, 4500].map((t) => [t, "__tap('[data-a=\"lp-next\"],[data-a=\"lp-start\"]')"])
  },
  wudu: { at: '2026-12-15T16:10:00', ms: 5200, go: go('#/purity/wudu/1'), on: [900, 2000, 3100, 4200].map((t) => [t, "__tap('[data-a=\"pu-next\"]')"]) },
  answered: { at: '2026-12-15T16:40:00', ms: 4600, enter: true, go: async (p) => p.eval("location.hash='#/answered';1"), frame: 'window.scrollTo(0,260*__ease(T,2400,4200));' },
  duas: { at: '2026-12-15T16:40:00', ms: 3600, go: go('#/journal'), frame: 'window.scrollTo(0,200*__ease(T,900,3200));' },
  notebook: {
    at: '2026-12-15T20:40:00',
    ms: 5200,
    go: (p) => p.notebook('habits'),
    on: [
      [900, "__tap('[data-nb=\"habit-toggle\"][data-id=h1]')"],
      [1900, "__tap('[data-nb=\"habit-toggle\"][data-id=h2]')"],
      [2900, "__tap('[data-nb=\"habit-toggle\"][data-id=h3]')"]
    ]
  },
  friday: { at: '2026-11-20T09:30:00', ms: 4800, go: go('#/'), frame: 'window.scrollTo(0,330*__ease(T,1700,4200));' },
  kahf: {
    at: '2026-11-20T09:30:00',
    theme: 'light',
    ms: 4800,
    go: go('#/kahf', 7000),
    on: [[1900, "__tap('[data-a=\"kf-mode\"][data-m=tr]')"]]
  },
  /* the last ninety minutes of a fast, down to ifṭār */
  ramadan: {
    at: '2027-02-18T15:20:00',
    month: true,
    ms: 5600,
    go: go('#/'),
    frame: `var x=__ease(T,700,4000);__wall(new Date('2027-02-18T15:20:00').getTime()+x*(new Date('2027-02-18T18:57:52').getTime()-new Date('2027-02-18T15:20:00').getTime())+Math.max(0,T-4000));__beat();var n=A.now(),s=document.querySelector('[data-sky]');if(s){delete s.dataset.painted;A.skyTick(document,n)}`
  },
  fasts: {
    at: '2027-02-28T19:40:00',
    month: true,
    ms: 5200,
    go: async (p) => {
      await p.eval("window.__f=Object.keys(A.S.fasts).sort();window.__all=JSON.parse(JSON.stringify(A.S.fasts));A.S.fasts={};window.__sk=A.S.ramadan.skip;A.S.ramadan.skip={};location.hash='#/ramadan';1");
      await p.adv(1600);
      await p.eval(`window.__top=function(){var e=document.querySelector('.rm-fasts'),h=e.previousElementSibling;return ((h&&h.classList.contains('sec')?h:e).getBoundingClientRect().top)+scrollY-86};window.scrollTo(0,__top());1`);
      await p.adv(300);
    },
    frame: `window.__i=window.__i||0;while(window.__i<window.__f.length&&T>=350+window.__i*120){var k=window.__f[window.__i++];A.S.fasts[k]='ramadan';for(var q in window.__sk)if(q<k)A.S.ramadan.skip[q]=1;A.rerender();__skip();}window.scrollTo(0,__top()+410*__ease(T,3300,4900));`
  },
  ten: { at: '2027-03-01T21:00:00', month: true, ms: 4200, go: go('#/') },
  night: { at: '2026-12-16T03:20:00', ms: 4600, go: go('#/night'), frame: 'window.scrollTo(0,160*__ease(T,1500,4200));' },
  last: {
    at: '2026-12-16T03:20:00',
    ms: 5000,
    go: async (p) => {
      await p.eval("A.S.prayed[A.today()]={};location.hash='#/salah';1");
      await p.adv(600);
      await p.eval("location.hash='#/';1");
      await p.adv(1600);
    }
  },
  ar: { at: '2026-12-15T18:20:00', ar: true, ms: 4200, go: go('#/') },
  light: { at: '2026-12-15T09:20:00', theme: 'light', ms: 4200, go: go('#/') },
  desk: {
    at: '2026-12-15T05:50:00', desk: true, size: [1600, 1000], dpr: 1.6, ms: 6600, go: go('#/'),
    frame: day('2026-12-15T05:50:00', '2026-12-15T19:10:00', 6200), after: '__fit()'
  }
};
for (const k in module.exports) if (!module.exports[k].theme) module.exports[k].theme = 'dark';
