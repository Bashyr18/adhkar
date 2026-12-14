// Run with tools/cdp.js, using a fresh local profile.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(!process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:/.test(process.env.CDP_ORIGIN));
  await p.size(320, 650, 1);
  await p.open();
  const e = p.eval,
    click = async (sel) => {
      await e('document.querySelector(' + JSON.stringify(sel) + ').click();true');
      await p.wait(370);
    };
  await e(
    "A.S.profile.onboarded=true; A.setLocation({lat:6.5244,lng:3.3792,name:'Lagos',cc:'NG',tz:1},true);window.day=A.today();window.t=A.pday(day); Date.now=()=>t.dhuhr+10000;true"
  );
  await p.go('salah');
  await click('[data-a=journey]');
  await p.shot('guide');
  await click('[data-trip]');
  assert.ok(await e("A.travelToday() && !A.canLog(day,'asr')"));
  await p.wait(500);
  await p.shot('pair');
  await p.size(390, 810, 1);
  await e("A.S.prefs.theme='light';A.applyTheme();true");
  await p.wait(500);
  await p.shot('light');
  await p.size(320, 650, 1);
  await click('[data-a=travel-pair]');
  assert.ok(await e('!A.S.prayed[day]'));
  await click('[data-ok]');
  assert.ok(await e("A.S.prayed[day].dhuhr && A.S.prayed[day].asr && !document.querySelector('[data-a=travel-pair]')"));
  await p.shot('joined');
  await click('[data-a=prayed][data-k=asr]');
  assert.ok(await e('A.S.prayed[day].dhuhr && !A.S.prayed[day].asr'));
  await e('window.stamp=A.S.prayed[day].dhuhr;Date.now=()=>t.asr+10000;true');
  await click('[data-a=travel-pair]');
  await click('[data-ok]');
  assert.ok(await e('A.S.prayed[day].dhuhr===stamp && !!A.S.prayed[day].asr'));
  assert.ok(
    await e(
      "(()=>{const b=()=>A.V.salah([]).html.includes('data-a=\"travel-pair\"');Date.now=()=>t.fajr; if(b())return false;Date.now=()=>t.maghrib;if(!b())return false;A.S.prefs.trackPrayers=false;if(b())return false;A.S.prefs.trackPrayers=true;let old=A.prayerExcused;A.prayerExcused=(_,k)=>k==='isha';if(b())return false;A.prayerExcused=old;return true})()"
    )
  );
  await e("A.S.prefs.lang='ar';A.applyLang();A.rerender();true");
  await p.wait(450);
  await click('[data-a=journey]');
  await p.wait(680);
  await p.shot('arabic');
  assert.ok(
    await e(
      "document.querySelector('.sheet').innerText.includes('دليل السفر') && document.documentElement.scrollWidth<=320"
    )
  );
  await click('[data-trip]');
  assert.ok(await e('!A.travelToday() && A.S.prayed[day].asr'));
  assert.deepEqual(p.errs, []);
  console.log('Journey checks passed');
};
