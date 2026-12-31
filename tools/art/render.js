/* Renders the app's pictures from their models and saves PNGs; tools/art/pack.py packs them as WebP.
   It needs the graphics card, so it starts its own Edge: node tools/art/render.js <notebook|sections|sky|today|trees|groves|lands|cards|cloud|friday|lantern|greet|jumuah> <outdir> [jobs.json] */
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  http = require('http');
const EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
].find(fs.existsSync);
const set = process.argv[2],
  page =
    {
      jumuah: 'friday',
      jumuahxl: 'friday',
      greetxl: 'greet',
      sections: 'notebook',
      today: 'sky',
      lands: 'sky',
      cards: 'sky',
      trees: 'palm',
      groves: 'palm'
    }[set] || set,
  out = path.resolve(process.argv[3]),
  PORT = 9600 + (process.pid % 300);
/* the five lights of the day, and the place in rain and in snow, by day and by night */
const LIGHTS = ['night', 'blue', 'rise', 'noon', 'set'],
  WEATHER = ['wet', 'wetn', 'snow', 'snown'];
/* which trees stand in each land: '' is the date palm */
const LANDS = {
  '': '',
  sahel: '',
  maghreb: 'maghreb',
  ottoman: 'ottoman',
  mughal: 'south',
  nusantara: 'coco',
  khorasan: 'khorasan',
  cairo: '',
  west: 'cool',
  najd: '',
  gulf: '',
  yemen: '',
  swahili: 'coco',
  china: 'sakura',
  modern: 'cool'
};
const GROVES = {
  maghreb: 'maghreb',
  ottoman: 'ottoman',
  south: 'south',
  coco: 'coco',
  cool: 'cool',
  khorasan: 'khorasan',
  sakura: 'sakura'
};
/* the kinds that are in a grove beyond the five, and those that bear fruit, which is drawn by itself */
const MORE = { ottoman: 1, south: 1, coco: 1, khorasan: 1, sakura: 1 },
  FRUIT = { '': [0, 1, 2], maghreb: [0, 2], south: [1, 2], khorasan: [2, 3] };
const grove = (g) =>
  LIGHTS.concat(WEATHER).flatMap((light) =>
    [0, 1, 2, 3, 4, 5].slice(0, MORE[g] ? 6 : 5).flatMap((i) =>
      ['back', 'front'].concat((FRUIT[g] || []).includes(i) ? 'fruit' : []).map((part) => ({
        name: (g || 'palm') + i + '-' + part + '-' + light,
        args: [light, i, part, 66.4].concat(g ? [g] : [])
      }))
    )
  );
const JOBS = {
  notebook: () =>
    ['brown', 'green', 'indigo', 'rose', 'pearl'].flatMap((leather) =>
      ['dawn', 'day', 'sunset', 'night', 'bright', 'glow'].map((light) => ({
        name: light + '-' + leather,
        args: [light, leather, 720, 600, 1400]
      }))
    ),
  /* the notebook's three sections, each for the dark theme and the light */
  sections: () => {
    const will = [{ p: [-0.9, 4.2, 4.2], t: [0.35, 0.1, 0.15], f: 0.255, x: -0.64, y: 0.02 }, 1],
      sprig = [{ p: [-1.5, 2.5, 5], t: [0.4, 0.85, 0.1], f: 0.32, x: 0.02, y: -0.25, focus: [0.4, 1, 0.3] }, 2],
      open = [{ p: [-1, 3.9, 4], t: [0.42, 0.15, 0.1], f: 0.31, x: 0.02, y: -0.28 }, 3];
    return [
      ['will-dark', 'sunset', 'brown', 900, 464, will],
      ['will-light', 'bright', 'brown', 900, 464, will],
      ['habits-dark', 'dawn', 'green', 720, 660, sprig],
      ['habits-light', 'bright', 'green', 720, 660, sprig],
      ['day-dark', 'night', 'indigo', 720, 660, open],
      ['day-light', 'glow', 'indigo', 720, 660, open]
    ].map((j) => ({ name: j[0], args: [j[1], j[2], j[3], j[4], 1500].concat(j[5]) }));
  },
  sky: () =>
    ['dawn', 'dusk'].flatMap((light) =>
      [
        ['sky', 720, 480, 64],
        ['land', 1200, 800, 300],
        ['clouds', 1600, 400, 128],
        ['mist', 1200, 200, 96]
      ].map((a) => ({ name: light + '-' + a[0], args: [light].concat(a) }))
    ),
  /* the masjid on Today, and the Ḥaram for the first days of Dhul-Ḥijjah, in the five lights the day passes through */
  today: () =>
    ['masjid', 'sand', 'haram', 'court'].flatMap((place) =>
      LIGHTS.concat(
        place === 'masjid' ? WEATHER : place === 'sand' ? WEATHER.concat('mirror', 'mirrorn', 'chart') : []
      ).map((light) => ({
        name: place + '-' + light,
        args: [light, place].concat(place === 'sand' || place === 'court' ? [2400, 585, 110] : [1000, 1038, 170])
      }))
    ),
  /* the palms about the masjid, each in two parts, for the wind to move */
  trees: () => grove(''),
  /* the trees of the other lands, and their shadows: groves first, then tools/art/shape.py, then lands */
  groves: () => Object.values(GROVES).flatMap(grove),
  /* the masjid of each land and the ground it stands on, as LANDS in sky.html; the first has the ground above */
  lands: () =>
    Object.keys(LANDS).flatMap((land) =>
      LIGHTS.concat(WEATHER)
        .map((light) => ({
          name: (land || 'classic') + '_masjid-' + light,
          args: [light, 'masjid', 1120, 1163, 180, land]
        }))
        .concat(
          land
            ? LIGHTS.concat(WEATHER, 'mirror', 'mirrorn').map((light) => ({
                name: land + '_sand-' + light,
                args: [light, 'sand', 2400, 585, 100, land].concat(LANDS[land] ? [{ shape: LANDS[land] }] : [])
              }))
            : []
        )
    ),
  /* the same masjids drawn large, for a card that is saved at its full size: packed with XL=1 pack.py lands */
  cards: () =>
    Object.keys(LANDS).flatMap((land) =>
      ['night', 'rise', 'noon'].map((light) => ({
        name: (land || 'classic') + '_masjid-' + light,
        args: [light, 'masjid', 2160, 2243, 150, land]
      }))
    ),
  /* the clouds that cross it, by day, at sunset and in moonlight */
  cloud: () =>
    ['noon', 'set', 'night', 'storm', 'stormn'].flatMap((light) =>
      ['near', 'far'].map((deep) => ({ name: 'cloud-' + light + '-' + deep, args: [light, deep, 2400, 960, 64] }))
    ),
  /* the lanterns of the Ramaḍān card: two makes, whole and broken, by night and by day; a tassel and two links of chain */
  lantern: () =>
    ['night', 'day'].flatMap((light) =>
      [0, 1]
        .flatMap((kind) => [0, 1].map((broken) => [(broken ? 'broken' : 'whole') + kind, kind, 0, broken, 320, 560]))
        .concat([
          ['tassel', 0, 1, 0, 140, 420],
          ['chain', 0, 2, 0, 120, 240]
        ])
        .map((j) => ({ name: j[0] + '-' + light, args: [light].concat(j.slice(1), 1500) }))
    ),
  /* the card that leads Friday, for the dark theme and the light */
  friday: () => ['dark', 'light'].map((light) => ({ name: light, args: [light, 1200, 800, 700] })),
  /* Jumuʿah among the great days, from the same hall */
  jumuah: () => [
    {
      name: 'jumuah',
      args: ['beams', 1200, 1200, 700, { p: [-0.8, 1.6, 5.9], t: [0.35, 0, 0], f: 0.46, x: 0, y: 0.02 }]
    }
  ],
  /* the great days: the pop-out, the notice and the card to share are cut from one square picture */
  greet: () =>
    ['ramadan', 'fitr', 'adha', 'arafah'].map((day) => ({ name: day, args: [day, 1200, 1200, 700, { pics: GREET }] })),
  /* the same days drawn large, for a card saved at its full size: packed with XL=1 pack.py greet */
  greetxl: () => JOBS.greet().map((x) => ({ name: x.name, args: [x.args[0], 2400, 2400, 420, x.args[4]] })),
  jumuahxl: () => JOBS.jumuah().map((x) => ({ name: x.name, args: [x.args[0], 2400, 2400, 420, x.args[4]] }))
};
/* the app's own pictures that stand behind them */
const GREET = ['cloud-night-far', 'cloud-set-far', 'cloud-set-near', 'masjid-night', 'masjid-rise'];
/* a job may name a grove whose shadows fall on the ground: the picture is sent with it */
const shape = (g) =>
  'data:image/png;base64,' +
  fs.readFileSync(path.join(process.env.ART_SHAPES || out, 'shape-' + g + '.png')).toString('base64');
let jobs = process.argv[4] ? JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) : JOBS[set]();
/* a set may be shared out: PART=0/2 draws the first half of it */
if (process.env.PART) {
  const [i, n] = process.env.PART.split('/').map(Number);
  jobs = jobs.filter((_, k) => Math.floor((k * n) / jobs.length) === i);
}
jobs = jobs.filter((x) => !fs.existsSync(path.join(out, x.name + '.png')) || !process.env.RESUME);
const pics = (list) =>
  Object.fromEntries(
    list.map((k) => [
      'today/' + k,
      'data:image/webp;base64,' +
        fs.readFileSync(path.join(__dirname, '../../web/img/today', k + '.webp')).toString('base64')
    ])
  );
jobs.forEach((x) => (x.args = x.args.map((a) => (a && a.shape ? shape(a.shape) : a && a.pics ? pics(a.pics) : a))));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (u) =>
  new Promise((ok, no) =>
    http
      .get(u, (r) => {
        let s = '';
        r.on('data', (d) => (s += d)).on('end', () => ok(JSON.parse(s)));
      })
      .on('error', no)
  );
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const file =
    'file:///' +
    path
      .join(__dirname, page + '.html')
      .replace(/\\/g, '/')
      .replace(/ /g, '%20');
  const ch = spawn(
    EDGE,
    [
      '--headless=new',
      '--no-first-run',
      /* a clean browser of its own: no synced add-ons, no tabs left from an earlier run */
      '--disable-extensions',
      '--disable-sync',
      /* a laptop would otherwise give it the slower graphics chip */
      '--force-high-performance-gpu',
      /* the long programs are made ready in seconds this way, not minutes */
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--ignore-gpu-blocklist',
      '--remote-debugging-port=' + PORT,
      '--user-data-dir=' + path.join(process.env.TEMP, 'adhkar-art', String(process.pid)),
      file
    ],
    { stdio: 'ignore' }
  );
  let t;
  for (let i = 0; i < 240 && !t; i++) {
    await wait(250);
    t = await json(`http://127.0.0.1:${PORT}/json`).then(
      (l) => l.find((x) => x.url.includes(page + '.html')),
      () => null
    );
  }
  if (!t) {
    ch.kill();
    throw Error('Edge did not open the page');
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = {};
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (pend[d.id]) pend[d.id](d);
  };
  const send = (method, params) =>
    new Promise((r) => ((pend[++id] = r), ws.send(JSON.stringify({ id, method, params }))));
  await wait(500);
  /* the graphics process may start twice, and the page's canvas is lost with the first of them */
  const lost = async () => {
    const r = await send('Runtime.evaluate', {
      expression: "typeof gl!=='undefined'&&gl.isContextLost()",
      returnByValue: true
    });
    if (!r.result.result.value) return false;
    await send('Page.reload', {});
    await wait(1500);
    return true;
  };
  for (let i = 0; i < 6 && (await lost()); i++);
  try {
    for (const j of jobs) {
      const s = Date.now();
      const draw = () =>
        send('Runtime.evaluate', {
          expression: 'render(...' + JSON.stringify(j.args) + ').then((s) => (window.OUT = s).length)',
          awaitPromise: true,
          returnByValue: true
        });
      let r = await draw();
      for (let i = 0; i < 4 && typeof r.result.result.value !== 'number' && (await lost()); i++) r = await draw();
      /* a large picture is read back in pieces: the connection takes only so much at once */
      const len = r.result.result.value;
      let v = len;
      if (typeof len === 'number') {
        v = '';
        for (let at = 0; at < len; at += 2e6)
          v += (await send('Runtime.evaluate', { expression: `OUT.slice(${at}, ${at + 2e6})`, returnByValue: true }))
            .result.result.value;
      }
      if (typeof v !== 'string') throw Error(JSON.stringify(r.result.exceptionDetails || r).slice(0, 1500));
      fs.writeFileSync(path.join(out, j.name + '.png'), Buffer.from(v.split(',')[1], 'base64'));
      console.log(j.name, Math.round((Date.now() - s) / 100) / 10 + 's');
    }
  } finally {
    await send('Browser.close');
    ch.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
