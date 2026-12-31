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
const go = (hash, ms, then) => async (p) => {
  await p.eval(`location.hash=${JSON.stringify(hash)};1`);
  await p.adv(ms || 1500);
  /* its pictures take their own time to come, whatever the clock says */
  await p.wait(900);
  await p.adv(160);
  if (then) {
    await p.eval(then + ';1');
    await p.adv(ms || 1500);
  }
};
/* a fingertip on it (clips.js) */
const tap = (q) => `__tap(${JSON.stringify(q)})`,
  named = (q, t) =>
    `[].slice.call(document.querySelectorAll('${q}')).filter(function(b){return b.textContent.trim()==='${t}'&&b.offsetParent})[0]`,
  look = (t) => `__tap(${named('.sheet button', t)})`,
  YEAR = named('[data-a="pr-what"]', 'Year') + '.click()';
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
  /* a page, and the next, and the next, by day; then the last one hides its words and gives them back a verse at a time, as one who
     learns it by heart asks it to */
  pages: {
    t: 30.5,
    ms: 7300,
    at: '2027-04-10T09:30:00Z',
    theme: 'light',
    data: data((m) => {
      m.prefs.theme = 'light';
      m.hints.quranPage = 1;
    }),
    go: go('#/q/582', 2500),
    part: '.q-pg',
    on: [
      [1500, "location.hash='#/q/583'"],
      [3000, "location.hash='#/q/584'"],
      [4200, "A.acts['q-hide']();document.querySelectorAll('.toast').forEach(function(e){e.remove()})"],
      /* the first few slowly, then all the rest: the page is whole again before it goes */
      ...Array.from({ length: 30 }, (_, i) => [
        i < 6 ? 4600 + i * 150 : 5400 + (i - 6) * 34,
        `document.querySelectorAll('.qr-track [data-s="79"][data-a="${17 + i}"]').forEach(function(x){x.classList.add('see')})`
      ])
    ]
  },
  /* the whole Quran in thirty days, on one touch */
  plan: {
    t: 33.4,
    ms: 3900,
    at: '2027-04-10T09:30:00Z',
    go: go('#/quran', 2500),
    part: '.qh-a>:first-child',
    on: [[1100, tap('[data-a="q-begin"][data-d="30"]')]]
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
  month: { t: 52.6, ms: 4700, at: '2027-02-18T21:00:00Z', go: go('#/ramadan'), part: '.rm-hero' },
  fast: {
    t: 53,
    ms: 4400,
    at: '2027-02-18T21:00:00.400Z',
    go: go('#/ramadan'),
    part: '.rm-now',
    on: [[1000, tap('[data-a="rm-fast"]')]]
  },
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
        `__tap([].slice.call(document.querySelectorAll('.rm-tw button')).filter(function(b){return b.textContent.trim()==='11'})[0])`
      ]
    ]
  },
  ask: {
    t: 57.6,
    ms: 3800,
    at: '2027-02-18T22:00:00Z',
    go: go('#/answers/fast'),
    part: '.sr-field',
    frame: `var q='forgetting',n=Math.max(0,Math.min(q.length,Math.floor((T-250)/95)));if(window.__q!==n){window.__q=n;var i=document.querySelector('#faQ');i.value=q.slice(0,n);i.dispatchEvent(new Event('input',{bubbles:true}))}`
  },
  answer: {
    t: 58.9,
    ms: 2600,
    at: '2027-02-18T22:00:00Z',
    go: async (p) => {
      await go('#/answers/fast')(p);
      await p.eval(
        `(function(){var i=document.querySelector('#faQ');i.focus();i.value='forgetting';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
      );
      await p.adv(1200);
    },
    part: '.fa-hero',
    on: [[900, "__tap('.fa-hero',{dry:1})"]]
  },
  /* opened under the finger, with who said it; then made a picture to send, by night, at dawn, by day */
  open: {
    t: 59.9,
    ms: 5400,
    at: '2027-02-18T22:00:00Z',
    go: async (p) => {
      await go('#/answers/fast')(p);
      await p.eval(
        `(function(){var i=document.querySelector('#faQ');i.focus();i.value='forgetting';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur();return 1})()`
      );
      await p.adv(1200);
    },
    whole: true,
    on: [
      [100, "document.querySelector('.fa-hero').click()"],
      [1300, tap('[data-a="fa-share"]')],
      [3000, look('Dawn')],
      [4000, look('Day')]
    ]
  },
  rest: {
    t: 61.2,
    ms: 5000,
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
    part: '.brk-card',
    less: '.brk-ask',
    on: [[3300, "__tap('.brk-card .btn.sec',{dry:1})"]]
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
    part: '.trv-card',
    on: [[2000, "__tap('.trv-log',{dry:1})"]]
  },
  /* the year on one sheet of paper: the page in the app, and the paper itself */
  print: {
    t: 72,
    ms: 2200,
    at: '2027-01-20T14:10:00Z',
    go: go('#/print', 1500, YEAR),
    whole: true,
    frame:
      'var y=document.scrollingElement;window.__h=window.__h||y.scrollHeight-innerHeight;y.scrollTop=window.__h*__ease(T,150,1050)',
    on: [[1200, '__tap(\'[data-a="pr-go"]\',{dry:1})']]
  },
  paper: {
    t: 72,
    ms: 34,
    at: '2027-01-20T14:10:00Z',
    go: go('#/print', 1500, YEAR),
    part: '.pr-prev .pp-page',
    size: [900, 1300]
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
  },
  tick: {
    t: 72.3,
    ms: 2600,
    at: '2027-05-01T09:10:00Z',
    /* the row takes along the card it stands on */
    go: go(
      '#/deeds',
      1500,
      `(function(){var r=document.querySelector('.li.deed:has(.chk[data-id="twowords"])'),e=r,c;while((e=e.parentElement)&&(c=getComputedStyle(e)).backgroundColor==='rgba(0, 0, 0, 0)'&&c.backgroundImage==='none');
        var s=document.createElement('style');s.textContent='.li.deed{border:0!important;border-radius:20px!important;padding-inline:14px!important;background:'+c.backgroundImage+','+c.backgroundColor+'!important}';document.head.appendChild(s)})()`
    ),
    part: '.li.deed:has(.chk[data-id="twowords"])',
    on: [[900, tap('.li.deed .chk[data-id="twowords"]')]]
  }
};
/* the whole app on a screen, for the ones that stand in the film (stage.js) */
const HOUR = [
    [19, 13.1],
    [20, 14.1],
    [21.2, 15.6],
    [22.2, 17.62],
    [23, 18.6],
    [23.8, 19.2],
    [25.4, 20.7]
  ],
  SIZE = {
    phone: { size: [400, 860], dpr: 4 },
    tablet: { size: [1112, 834], dpr: 2.5 },
    desk: { size: [1360, 850], dpr: 2.2, desk: true }
  };
for (const k in SIZE) {
  const all = { ...SIZE[k], whole: true, alpha: false };
  /* the same hour on all three, from noon to the night */
  L['sync-' + k] = {
    ...all,
    t: 19,
    ms: 6400,
    at: '2027-01-20T13:06:00Z',
    go: go('#/', 2500),
    frame: `var K=${JSON.stringify(HOUR)},s=19+T/1000,i=0;while(i<K.length-2&&s>K[i+1][0])i++;
      __wall(Date.UTC(2027,0,20)+(K[i][1]+(K[i+1][1]-K[i][1])*Math.min(1,(s-K[i][0])/(K[i+1][0]-K[i][0])))*36e5);`,
    /* the band of the day on a wide screen is drawn with the page */
    after: k === 'phone' ? L.day.after : `if(Math.round(T*.03)%3===0){A.rerender();__skip()}` + L.day.after
  };
}
const NIGHTS = data((m, day) => {
    m.ramadan = { skip: {}, taraweeh: {}, khatm: { juz: {}, done: 0 }, fitr: {} };
    m.fasts = {};
    for (let i = 1; i <= 10; i++) {
      m.fasts[back(day, i)] = 'ramadan';
      m.ramadan.taraweeh[back(day, i)] = 11;
      m.ramadan.khatm.juz[i] = Date.parse(back(day, 11 - i) + 'T20:00:00Z');
    }
    m.ramadan.taraweeh[back(day, 11)] = 11;
  }),
  LAST = 'document.scrollingElement',
  down = (steps) =>
    `var S=${JSON.stringify(steps)},y=S[0][2],i;for(i=0;i<S.length;i++)if(T>=S[i][0])y+=(S[i][3]-S[i][2])*__ease(T,S[i][0],S[i][1]);${LAST}.scrollTop=y;`,
  night11 = `(function(){__tap([].slice.call(document.querySelectorAll('.rm-tw button')).filter(function(b){return b.textContent.trim()==='11'})[0])})()`;
/* an evening of it: the fast is kept, tarawih prayed, a juz read, and the days that were fasted */
L.ramadan = {
  ...SIZE.phone,
  whole: true,
  alpha: false,
  t: 105,
  ms: 6500,
  at: '2027-02-18T21:00:00.400Z',
  data: NIGHTS,
  go: go('#/ramadan', 2500),
  frame: down([
    [1750, 2500, 0, 430],
    [3350, 4100, 430, 800],
    [4950, 5700, 800, 1240]
  ]),
  on: [
    [1150, tap('[data-a="rm-fast"]')],
    [2700, night11],
    [
      4250,
      `__tap([].slice.call(document.querySelectorAll('.view button,main button')).filter(function(b){return b.textContent.trim()==='11'&&b.getBoundingClientRect().top>60&&b.getBoundingClientRect().top<innerHeight-120&&!b.closest('.rm-tw')})[0])`
    ]
  ]
};
/* Cairo, the last seconds before Maghrib, and Maghrib */
L.iftar = {
  ...SIZE.phone,
  whole: true,
  alpha: false,
  t: 119.2,
  ms: 5500,
  at: '2027-02-18T15:40:00Z',
  tz: 'Africa/Cairo',
  data: (at) => {
    const m = NIGHTS(at);
    m.loc = {
      lat: 30.0444,
      lng: 31.2357,
      name: 'Cairo',
      city: 'Cairo',
      country: 'Egypt',
      cc: 'EG',
      src: 'city',
      tz: 'Africa/Cairo'
    };
    return m;
  },
  go: async (p) => {
    await go('#/ramadan', 1500)(p);
    await p.eval('__wall(A.pday(A.today()).maghrib-4600);A.rerender();1');
    await p.adv(1000);
  },
  on: [[4100, tap('[data-a="rm-fast"]')]]
};
/* the end: the same person's app on a computer and in the hand, from one place in it to the next */
const TOUR = {
  'end-desk': [
    [3000, '#/quran'],
    [5000, '#/ramadan'],
    [7000, '#/salah'],
    [8600, '#/']
  ],
  'end-phone': [
    [2700, '#/q/582'],
    [4700, '#/ramadan'],
    [6700, '#/adhkar'],
    [8400, '#/']
  ]
};
for (const k in TOUR)
  L[k] = {
    ...(k === 'end-desk' ? SIZE.desk : SIZE.phone),
    whole: true,
    alpha: false,
    t: 194.2,
    ms: 16600,
    at: '2027-02-18T17:12:00Z',
    data: (at) => {
      const m = NIGHTS(at);
      m.profile.name = 'Bashir';
      m.hints.quranPage = m.hints.sura = 1;
      return m;
    },
    /* the page as it is by day, and its one hint already read */
    go: go('#/', 2500, 'A.S.quran.hint=1;A.S.quran.night="off"'),
    on: TOUR[k].map(([ms, h]) => [ms, `location.hash='${h}'`])
  };
for (const k in L)
  Object.assign(L[k], {
    data: L[k].data || data(),
    theme: L[k].theme || 'dark',
    tz: L[k].tz || 'Africa/Casablanca',
    size: L[k].size || [400, 860],
    dpr: L[k].dpr || 4,
    fps: 30,
    alpha: L[k].alpha !== false,
    nobar: L[k].alpha !== false
  });
module.exports = L;
