/* The waṣiyyah, as a person uses it, in both languages: begun from Today, the family, the money, a third, the shares; sealed,
   wiped, opened again from the sealed file, and set on paper.
   CDP_PROFILE=dir CDP_ORIGIN=http://localhost:PORT/index.html node tools/cdp.js tools/will-check.js OUT PORT */
'use strict';
module.exports = async (p) => {
  const e = process.env;
  let bad = 0;
  for (const l of ['en', 'ar']) {
    const ok = (c, m) => {
      if (!c) {
        bad++;
        console.log('FAIL', l, m);
      }
    };
    const st = {
      v: 10,
      profile: { name: 'Bashir', onboarded: true, since: '2026-01-01', gender: 'm' },
      prefs: { lang: l, theme: 'dark', greet: false },
      hints: { today: 1, counting: 1, reader: 1, greet: '2027-01-01' },
      loc: { lat: 51.5, lng: -0.12, name: 'London', cc: 'GB', tz: 'Europe/London' }
    };
    await p.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push('rej '+e.reason));localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(st))});`
    });
    await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await p.size(390, 844, 2);
    await p.send('Page.navigate', { url: e.CDP_ORIGIN + '?will=' + l + '#/' });
    await p.wait(1800);
    await p.eval(
      `localStorage.removeItem('adhkar.wasiyyah.v1');localStorage.removeItem('adhkar.estate.v1');A.rerender();1`
    );
    await p.wait(600);
    const click = async (q) => {
      const r = await p.eval(
        `(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return 0;e.click();return 1})()`
      );
      ok(r, 'no ' + q);
      await p.wait(260);
    };
    const type = async (q, v) => {
      await p.eval(
        `(()=>{const e=document.querySelector(${JSON.stringify(q)});e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`
      );
      await p.wait(60);
      await p.eval(`document.activeElement.blur();1`);
    };
    const go = async (h) => {
      await p.eval(`location.hash='${h}';1`);
      await p.wait(700);
    };
    const txt = (q) => p.eval(`(document.querySelector(${JSON.stringify(q)})||{}).textContent||''`);
    ok(await p.eval(`!!document.querySelector('.wasiyyah-card[data-at=begin]')`), 'today card');
    await click('[data-a=wasiyyah-open]');
    await p.wait(700);
    ok((await p.eval('location.hash')) === '#/wasiyyah', 'opens');
    await go('#/wasiyyah/family');
    await p.eval('scrollTo(0,100);1');
    const y = await p.eval('scrollY');
    await click('[data-a=ws-fam][data-k=wife]');
    await click('[data-a=ws-fam][data-k=son]');
    await click('[data-a=ws-n][data-k=son][data-n="2"]');
    await click('[data-a=ws-fam][data-k=daughter]');
    ok(Math.abs((await p.eval('scrollY')) - y) < 3, 'page kept its place ' + y + ' ' + (await p.eval('scrollY')));
    ok(/[7٧]/.test(await txt('.wn[data-k=son] .wn-v')), 'live share ' + (await txt('.wn[data-k=son] .wn-v')));
    await go('#/wasiyyah/money');
    await click('.ws-q [data-a=ws-add][data-k=own]');
    ok(
      await p.eval(`document.activeElement.dataset.ws==='own.0.v'`),
      'focus on amount ' + (await p.eval('document.activeElement.outerHTML.slice(0,80)'))
    );
    await type('[data-ws="own.0.v"]', '120000.5');
    ok((await p.eval(`document.querySelector('[data-ws="own.0.v"]').value`)) === '120,000.5', 'grouped');
    await click('.ws-q [data-a=ws-add][data-k=debts]');
    await type('[data-ws="debts.0.v"]', '20000.50');
    if (l === 'en') ok(/100,000/.test(await txt('[data-live=total]')), 'total ' + (await txt('[data-live=total]')));
    await click('[data-a=ws-cur]');
    await p.wait(400);
    await click('[data-c=NGN]');
    await p.wait(700);
    ok(/₦/.test(await txt('[data-live=total]')), 'currency');
    await go('#/wasiyyah/third');
    await click('[data-a=ws-add][data-k=third]');
    await type('[data-ws="third.0.v"]', '40');
    ok(await p.eval(`!!document.querySelector('.ws-g.over')`), 'over a third');
    await type('[data-ws="third.0.v"]', '25');
    ok(await p.eval(`!document.querySelector('.ws-g.over')`), 'within a third');
    await go('#/wasiyyah/trusts');
    await click('[data-a=ws-none]');
    await p.wait(500);
    ok((await p.eval('location.hash')) === '#/wasiyyah/third', 'none goes on');
    await go('#/wasiyyah/shares');
    ok((await p.eval(`document.querySelectorAll('details.ws-h').length`)) === 3, 'three heirs');
    if (l === 'en') ok(/75,000/.test(await txt('.ws-big .wr-m')), 'net ' + (await txt('.ws-big .wr-m')));
    await p.eval(`document.querySelectorAll('details.ws-h').forEach(d=>d.open=true);1`);
    await p.wait(300);

    await click('[data-a=ws-ev]');
    await p.wait(600);
    ok((await txt('.ws-ev')).length > 60, 'evidence');
    await p.eval('A.closeSheets();1');
    await p.wait(500);
    /* seal it, wipe it, open it again */
    await p.eval(
      `URL.createObjectURL=b=>{b.text().then(t=>{window.__f=t});return '#'};HTMLAnchorElement.prototype.click=function(){};1`
    );
    await go('#/wasiyyah');
    await click('[data-a=ws-seal]');
    await p.wait(500);
    await p.eval(
      `document.querySelector('#wsP1').value='date palm 7';document.querySelector('#wsP2').value='date palm 7';1`
    );

    await click('.sheet [data-go]');
    for (let i = 0; i < 15 && !(await p.eval('!!window.__f')); i++) await p.wait(300);
    ok(await p.eval('!!window.__f'), 'sealed');
    ok(await p.eval(`__f.indexOf('120,000')<0&&__f.indexOf('ADHKAR-WASIYYAH-V1')>0`), 'nothing plain in the file');
    await p.wait(700);
    const before = await p.eval(`localStorage.getItem('adhkar.wasiyyah.v1')`);
    await p.eval(`A.will.erase();A.rerender();__native.onImport(__f);1`);
    await p.wait(900);
    await p.eval(`document.querySelector('#wsP1').value='wrong one';1`);
    await click('.sheet [data-go]');
    await p.wait(1500);
    ok(
      await p.eval(`!localStorage.getItem('adhkar.wasiyyah.v1')&&!!document.querySelector('#wsP1')`),
      'wrong word refused'
    );
    await p.eval(`document.querySelector('#wsP1').value='date palm 7';1`);
    await click('.sheet [data-go]');
    for (let i = 0; i < 25 && !(await p.eval(`!!document.querySelector('.sheet [data-do=mine]')`)); i++)
      await p.wait(200);
    await click('.sheet [data-do=mine]');
    await p.wait(500);
    const after = await p.eval(`localStorage.getItem('adhkar.wasiyyah.v1')`);
    ok(after === before, 'came back the same\n' + before + '\n' + after);
    await go('#/print/wasiyyah');
    await p.wait(1200);
    ok(
      (await p.eval(`document.querySelectorAll('.pr-wrap .pp-page').length`)) === 3,
      'three pages ' + (await p.eval(`document.querySelectorAll('.pr-wrap .pp-page').length`))
    );
    await p.size(900, 3600, 1);
    await p.wait(900);
    await click('[data-a=pr-was][data-v="1"]');
    await p.wait(700);
    ok((await p.eval(`document.querySelectorAll('.pr-wrap .pp-page').length`)) === 2, 'blank two');
    const errs = JSON.parse(await p.eval('JSON.stringify(__e)')).filter((x) => !/ResizeObserver/.test(x));
    ok(!errs.length, errs.join('; '));
  }
  await p.eval(
    `localStorage.setItem('adhkar.estate.v1',JSON.stringify({v:2,at:0,all:[{id:'a1',name:'A name that is rather long for a small telephone',sex:'m',fam:{wife:3,daughter:2,mother:1,grandfather:1,fullBrother:4,matSister:2},nm:{wife:['Another rather long name']},own:[{n:'A house by the river in the old town',v:'987654321.55',q:'12000 m²',to:'wife.0'}],debts:[{n:'Loan',v:'4200'}]},{id:'b2',name:'Second',sex:'f',fam:{son:1}}]}));1`
  );
  for (const [w, h] of [
    [320, 640],
    [390, 844],
    [820, 1180],
    [1360, 850]
  ])
    for (const r of [
      '',
      '/me',
      '/family',
      '/money',
      '/trusts',
      '/third',
      '/janazah',
      '/papers',
      '/shares',
      '/other',
      '/other/family',
      '/other/money',
      '/other/shares',
      '/other/things'
    ]) {
      await p.size(w, h, 1);
      await p.eval(`location.hash='#/wasiyyah${r}';1`);
      await p.wait(180);
      const o = await p.eval('document.documentElement.scrollWidth-innerWidth');
      if (o > 0) {
        bad++;
        console.log('FAIL wider than the screen', w, r, o);
      }
    }
  console.log(bad ? 'will: ' + bad + ' FAILED' : 'will: all passed');
  if (bad) process.exitCode = 1;
};
