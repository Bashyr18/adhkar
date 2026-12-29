/* A month of sample use and a sample notebook, for the filmed clips (tools/promo/clips.js). The same person as the
   guide's screenshots (tools/guide-shots.js). */
function sample(now, g) {
  const iso = (d) =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const done = {},
    prayed = {},
    days = {},
    P = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let total = 0,
    r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 1; i <= 34; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(6, 10, 0, 0);
    const k = iso(d),
      at = d.getTime();
    if (rnd() < 0.93) done[k + '|morning'] = at;
    if (rnd() < 0.82) done[k + '|evening'] = at + 11 * 3600e3;
    if (rnd() < 0.6) done[k + '|sleep'] = at + 16 * 3600e3;
    prayed[k] = {};
    P.forEach((p, j) => {
      if (rnd() < 0.95) {
        prayed[k][p] = 1;
        if (rnd() < 0.7) done[k + '|salah-' + p] = at + j * 3 * 3600e3;
      }
    });
    const n = Math.round(60 + rnd() * 240 + (i % 7 === 2 ? 120 : 0));
    days[k] = n;
    total += n;
  }
  const t = iso(new Date(now));
  prayed[t] = {};
  P.slice(0, g.prayed == null ? 1 : g.prayed).forEach((p) => (prayed[t][p] = 1));
  /* the sample Ramaḍān (1448, from 8 February 2027): every day so far kept but the fourth, tarāwīḥ on all nights but
     one, and a juzʾ a day */
  const extra = {};
  if (g.month) {
    const first = new Date(2027, 1, 8, 12).getTime(),
      day = Math.round((new Date(now).setHours(12, 0, 0, 0) - first) / 864e5) + 1,
      on = (n) => iso(new Date(first + (n - 1) * 864e5));
    const fasts = {},
      skip = {},
      taraweeh = {},
      juz = {};
    for (let n = 1; n <= 29 && n < (new Date(now).getHours() > 18 ? day + 1 : day); n++) {
      if (n === 4) skip[on(n)] = 1;
      else fasts[on(n)] = 'ramadan';
    }
    for (let n = 0; n < 29 && n < day - 1; n++) if (n !== 5) taraweeh[on(n)] = n % 3 ? 8 : 20;
    for (let j = 1; j <= Math.min(30, day); j++) juz[j] = 1;
    extra.fasts = fasts;
    extra.ramadan = { skip, taraweeh, khatm: { juz, done: 0 } };
  }
  return {
    ...extra,
    v: 10,
    profile: { name: 'Bashir', hue: 'gold', since: iso(new Date(now - 40 * 864e5)), onboarded: true, gender: 'm' },
    loc: g.loc || { lat: 6.5244, lng: 3.3792, name: 'Lagos', city: 'Lagos', country: 'Nigeria', src: 'city', tz: 1 },
    prefs: { theme: g.theme, lang: g.ar ? 'ar' : null, count: g.tap ? 'tap' : 'fingers' },
    hints: {
      counting: 1,
      tracker: 1,
      reader: 1,
      today: 1,
      'pace-tap': 1,
      fingers: 1,
      wasiyyahSeen: 1,
      lastBackupAt: now
    },
    saved: ['morning|kursi', 'morning|ikhlas', 'sleep|z-quls'],
    done,
    prayed,
    tasbih: {
      cur: 'subhanallah',
      target: 33,
      days,
      total,
      per: {
        subhanallah: Math.round(total * 0.4),
        alhamdulillah: Math.round(total * 0.35),
        allahuakbar: Math.round(total * 0.25)
      }
    }
  };
}

const PASS = 'sakinah9';
/* seeds an encrypted notebook the way the app writes one, unlocks it and opens a tab */
async function notebook(page, adv, tab, now) {
  const spec = {
    habits: [
      { id: 'h1', name: 'Read two pages of Qurʾān after Fajr', daysBack: [6, 5, 3, 2, 1] },
      { id: 'h2', name: 'Call parents before evening', daysBack: [5, 4, 2, 1] },
      { id: 'h3', name: 'Two rakʿahs of Ḍuḥā', daysBack: [6, 4, 3, 1] }
    ],
    entries: [
      {
        kind: 'will',
        daysBack: 4,
        text: 'Keep our family ties strong, settle any remaining obligations promptly, and carry on the quiet daily remembrance we began together.'
      },
      { kind: 'day', daysBack: 0, text: 'Grateful for a quiet morning after Fajr and unhurried time with the Qurʾān.' },
      { kind: 'day', daysBack: 2, text: 'Visited family today. Keep Friday afternoons clear for this.' }
    ]
  };
  await page.eval(`(async function(){var today=A.today(),spec=${JSON.stringify(spec)};
    var payload={v:2,habits:spec.habits.map(function(h){return {id:h.id,name:h.name,created:A.shift(today,-14),days:h.daysBack.map(function(d){return A.shift(today,-d)}).sort()}}),
      entries:spec.entries.map(function(e){return {kind:e.kind,day:A.shift(today,-e.daysBack),text:e.text}})};
    var enc=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    var seed=await crypto.subtle.importKey('raw',enc.encode('${PASS}'),'PBKDF2',false,['deriveKey']);
    var key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:600000},seed,{name:'AES-GCM',length:256},false,['encrypt']);
    var buf=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:enc.encode('ADK1')},key,enc.encode(JSON.stringify(payload)));
    var pack=function(d){var u=new Uint8Array(d),s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
    localStorage.setItem('adhkar.private.v1',['ADK1',pack(salt),pack(iv),pack(buf)].join('.'));location.hash='#/notebook';return 1})()`);
  await adv(900);
  await page.eval(
    `(function(){var p=document.getElementById('pass');if(p)p.value='${PASS}';var b=document.querySelector('[data-nb="unlock"]');if(b)b.click();return 1})()`
  );
  for (let i = 0; i < 80; i++) {
    await adv(50);
    if (await page.eval("!!document.querySelector('[data-nb=section]')")) break;
    await page.wait(60);
  }
  if (tab) {
    await page.eval(
      `(function(){var e=document.querySelector('[data-nb=section][data-kind=${tab}]');if(e)e.click();return 1})()`
    );
    await adv(900);
  }
}
module.exports = { sample, notebook };
