/* The app in The Field: each part of it is cut from the app itself, on the film's own clock (clip time 0 is film second `t`).
     node tools/cdp.js tools/promo/field/clock.js build/field PORT                     what it keeps time with
     CLIP_LIST=tools/promo/field/app-list.js CDP_ORIGIN=http://localhost:8951/index.html node tools/cdp.js tools/promo/clips.js build/field/app PORT
   The Quran's pages are only in the built app: film `pages` with CDP_ORIGIN at a server for a full bundle.
   The person has no name here, and the place is Fez but for the road. */
const { season } = require('./season');
let clock = { counts: [], way: [] };
try {
  clock = require('../../../build/field/clock.json');
} catch (e) {}
const data = (more) => (at) => {
  const m = season(new Date(at)),
    day = new Date(at).toISOString().slice(0, 10);
  m.profile.name = '';
  m.prefs.theme = 'dark';
  m.prayed[day] = { fajr: 1 };
  m.hints.countTut = 1;
  if (more) more(m, day);
  return m;
};
const go = (hash, ms) => async (p) => {
  await p.eval(`location.hash=${JSON.stringify(hash)};1`);
  await p.adv(ms || 1500);
};
const back = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const L = {
  /* one touch to each count: the moments the birds leave */
  phrase: { t: 7.9, ms: 6900, at: '2027-01-20T07:00:00Z', go: go('#/r/salah/4'), part: '.rd-ar' },
  count: {
    t: 7.9,
    ms: 6900,
    at: '2027-01-20T07:00:00Z',
    go: go('#/r/salah/4'),
    part: '.counter.pace',
    pad: 12,
    frame: `var C=window.__c||(window.__c=${JSON.stringify([8.14, ...clock.counts])}.map(function(s){return (s-7.9)*1000}));
      while(C.length&&T>=C[0]){C.shift();document.querySelector('[data-a="pace-tap"]').click()}`
  },
  /* the day, from after sunrise to ʿAṣr, as the sun crosses the plain */
  day: {
    t: 15,
    ms: 7100,
    at: '2027-01-20T08:10:00Z',
    go: go('#/'),
    part: '.sky',
    frame: `var K=[[0,8.17],[1.4,9.8],[3.4,12.52],[5.4,14.5],[7,15.8]],s=T/1000,i=0;while(i<K.length-2&&s>K[i+1][0])i++;
      var h=K[i][1]+(K[i+1][1]-K[i][1])*Math.min(1,(s-K[i][0])/(K[i+1][0]-K[i][0]));__wall(Date.UTC(2027,0,20)+h*36e5);`,
    after: `(function(){var n=A.now(),k=n.next.k+n.cur,e;if(window.__k!==k){var f=!window.__k;window.__k=k;if(!f){A.rerender();__skip()}}
      if(e=document.querySelector('[data-sky]')){delete e.dataset.painted;A.skyTick(document,n)}})()`
  },
  rain: {
    t: 24.9,
    ms: 5400,
    at: '2027-01-20T16:10:00Z',
    go: async (p) => {
      await p.eval(`(function(){var S=A.S,W=A.wx;S.prefs.weather=true;S.prefs.wxSky='real';S.hints.wx=1;window.AndroidBridge={weather:function(){}};W.refresh(true);delete window.AndroidBridge;
        var n=Math.floor(Date.now()/1000);__native.onWeather(JSON.stringify({current:{time:n,weather_code:63,cloud_cover:100,temperature_2m:12,wind_speed_10m:22,wind_direction_10m:84,precipitation:3},hourly:{time:[-6,-5,-4,-3,-2,-1].map(function(i){return n+i*3600}),weather_code:[61,61,63,63,63,63],precipitation:[1,1,2,2,2,2]}}));A.rerender();return 1})()`);
      await p.adv(900);
    },
    part: '.rain-card'
  },
  /* a page, and the next, and the next, by day */
  pages: {
    t: 30.5,
    ms: 6300,
    at: '2027-04-10T09:30:00Z',
    theme: 'light',
    data: data((m) => {
      m.prefs.theme = 'light';
      m.hints.quranPage = 1;
    }),
    go: go('#/q/582', 2500),
    part: '.q-pg',
    on: [
      [2100, "location.hash='#/q/583'"],
      [4200, "location.hash='#/q/584'"]
    ]
  },
  verse: {
    t: 46.6,
    ms: 1000,
    at: '2027-02-18T21:00:00Z',
    go: async (p) => {
      await go('#/search')(p);
      await p.eval(
        `(function(){var i=document.querySelector('input');i.focus();i.value='hearts find comfort';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
      );
      await p.adv(1500);
    },
    part: '.qf-l'
  },
  month: { t: 52.6, ms: 2600, at: '2027-02-18T21:00:00Z', go: go('#/ramadan'), part: '.rm-hero' },
  night: {
    t: 54.6,
    ms: 3000,
    at: '2027-02-18T21:00:00Z',
    go: go('#/ramadan'),
    part: '.rm-tw',
    less: '.rm-tw>.rm-nights~*',
    on: [
      [
        900,
        `[].slice.call(document.querySelectorAll('.rm-tw button')).filter(function(b){return b.textContent.trim()==='11'})[0].click()`
      ]
    ]
  },
  ask: {
    t: 57.6,
    ms: 3800,
    at: '2027-02-18T22:00:00Z',
    go: go('#/answers'),
    part: '.sr-field',
    frame: `var q='camel milk',n=Math.max(0,Math.min(q.length,Math.floor((T-250)/95)));if(window.__q!==n){window.__q=n;var i=document.querySelector('#faQ');i.value=q.slice(0,n);i.dispatchEvent(new Event('input',{bubbles:true}))}`
  },
  answer: {
    t: 58.9,
    ms: 2600,
    at: '2027-02-18T22:00:00Z',
    go: async (p) => {
      await go('#/answers')(p);
      await p.eval(
        `(function(){var i=document.querySelector('#faQ');i.focus();i.value='camel milk';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
      );
      await p.adv(1200);
    },
    part: '.fa-hero'
  },
  rest: {
    t: 61.2,
    ms: 2900,
    at: '2027-03-24T21:00:00Z',
    data: data((m, day) => {
      m.profile.gender = 'f';
      m.excused = {
        on: true,
        since: back(day, 3),
        days: {},
        ended: {},
        cycles: [
          [112, 106],
          [84, 78],
          [56, 50],
          [28, 22]
        ].map(([a, b]) => ({ from: back(day, a + 3), to: back(day, b + 3) }))
      };
    }),
    go: go('#/'),
    part: '.brk-card'
  },
  road: {
    t: 63.9,
    ms: 2800,
    at: '2027-05-01T13:52:00Z',
    data: data((m, day) => {
      m.travel = { on: true, km: 80, home: { name: 'Fez', lat: 34.0331, lng: -5.0003 }, day };
      m.loc = { ...m.loc, lat: 33.5731, lng: -7.5898, name: 'Casablanca', city: 'Casablanca' };
      m.prayed[day] = { fajr: 1 };
    }),
    go: go('#/salah'),
    part: '.trv-card'
  },
  qibla: {
    t: 68.2,
    ms: 4000,
    at: '2027-05-01T08:00:00Z',
    go: async (p) => {
      await go('#/qibla', 1200)(p);
      await p.eval("(function(){var b=document.querySelector('.qmodes [data-v=compass]');if(b)b.click();return 1})()");
      await p.adv(600);
      await p.eval(`__native.onHeading(${clock.way[156] || 0},3,4,3);1`);
      await p.adv(1500);
    },
    part: '#cmp',
    pad: 16,
    frame: `var W=window.__w||(window.__w=${JSON.stringify(clock.way)});__native.onHeading(W[Math.min(W.length-1,Math.round(156+T*.03))],3,0,0);`
  },
  deed: {
    t: 72,
    ms: 1000,
    at: '2027-05-01T09:10:00Z',
    go: async (p) => {
      await go('#/deeds')(p);
      /* the app's own next reminder, until the one that is short enough to be read here */
      await p.eval(
        `(function(){for(var i=0;i<40&&!/Two words light/.test(document.querySelector('.rem-title').textContent);i++)document.querySelector('[data-a="rem-next"]').click();document.activeElement.blur();return 1})()`
      );
      await p.adv(1200);
    },
    part: '.rem-card'
  }
};
for (const k in L)
  Object.assign(L[k], {
    data: L[k].data || data(),
    theme: L[k].theme || 'dark',
    tz: 'Africa/Casablanca',
    size: [400, 860],
    dpr: 4,
    fps: 30,
    alpha: true,
    nobar: true
  });
module.exports = L;
