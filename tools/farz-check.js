/* The fiqh of the shares on the page itself: every working adds up, for every kind of family in every school and both
   languages; and one who is not Muslim, one of whom there is no news, a child expected, a house given to one heir, and an heir
   who died before the division are each reckoned as their sources say.
   CDP_PROFILE=dir CDP_ORIGIN=http://localhost:PORT/index.html node tools/cdp.js tools/farz-check.js OUT PORT
   ONLY=en or ONLY=ar: one language, so that the two can run side by side. */
'use strict';
module.exports = async (p) => {
  const e = process.env;
  let bad = 0;
  const ok = (c, m) => {
    if (!c) {
      bad++;
      if (bad < 25) console.log('FAIL', m);
    }
  };
  for (const l of (e.ONLY || 'en,ar').split(',')) {
    const st = {
      v: 10,
      profile: { name: 'Bashir', onboarded: true, since: '2026-01-01', gender: 'm' },
      prefs: { lang: l, theme: 'dark', greet: false, motion: false },
      hints: { today: 1, counting: 1, reader: 1, greet: '2027-01-01' },
      loc: { lat: 51.5, lng: -0.12, name: 'London', cc: 'GB', country: 'United Kingdom', tz: 'Europe/London' }
    };
    await p.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push('rej '+e.reason));localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(st))});`
    });
    await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await p.size(390, 844, 1);
    await p.send('Page.navigate', { url: e.CDP_ORIGIN + '?farz=' + l + '#/wasiyyah/other' });
    await p.wait(1700);
    /* 1. the workings of thousands of families */
    const out = JSON.parse(
      await p.eval(`(()=>{
      const M=Mirath,W=A.will,k=W.kit,F=W.farz,bad=[];let n=0,sums=0,seed=7;
      const rnd=(x)=>{seed=(seed*1103515245+12345)%2147483648;return seed%x};
      const num=(t)=>+String(t).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/[^\\d.\\/−-]/g,'').replace('−','-');
      const schools=['evidence','hanafi','maliki','shafii','hanbali','own'];
      for(let i=0;i<2600;i++){
        const r=W.blank();r.sex=rnd(2)?'m':'f';r.sch=schools[i%6];r.cur='GBP';r.id='t'+i;
        if(r.sch==='own')r.pt={grandfather:['zayd','father','egypt'][rnd(3)],mushtarakah:rnd(2)?'share':'none',gmWithFather:!!rnd(2),radd:!!rnd(2),raddSpouse:[true,false,'all'][rnd(3)],malikiyyah:!!rnd(2)};
        M.ORDER.forEach(x=>{if(rnd(4)===0)r.fam[x]=M.PEOPLE[x][3]==='one'?1:1+rnd(3)});
        if(!rnd(9))r.womb=['child','grand','sib'][rnd(3)];
        Object.keys(r.fam).forEach(x=>{if(!rnd(14))r.lost[x]=1;if(!rnd(12))r.non[x]=1});
        r.own=[{n:'x',v:String(1000+rnd(900000))+'.'+(10+rnd(89))}];r.debts=[{n:'y',v:String(rnd(900))}];r.allah=rnd(3)?[]:[{n:'z',v:String(rnd(300))}];
        k.using(r,()=>{
          if(!k.has())return;n++;
          let res,h;try{res=k.reckon();h=F.working(r)}catch(x){bad.push('threw '+x.message+' '+JSON.stringify(r.fam)+r.sch);return}
          if(/undefined|NaN|null|\\[object/.test(h))bad.push('word '+JSON.stringify(r.fam)+r.sch);
          const d=document.createElement('div');d.innerHTML=h;
          d.querySelectorAll('.wh-t').forEach((t,j)=>{
            const rows=[...t.children],s=t.querySelector('.sum');if(!s||!rows.length)return;
            const v=rows.filter(x=>x!==s).map(x=>num(x.querySelector('b').textContent)||0),all=num(s.querySelector('b').textContent);
            if(/\\//.test(s.textContent))return;
            sums++;const sum=v.reduce((a,b)=>a+b,0);
            if(Math.abs(sum-all)>0.006)bad.push('sum '+j+' '+sum+' '+all+' '+JSON.stringify([r.fam,r.lost,r.womb,r.non,r.sch,r.pt]));
          });
          const pr=M.allocate(res,k.state().net).reduce((a,x)=>a+x.amt,0n);
          if(pr!==k.state().net&&res.groups.length)bad.push('money '+JSON.stringify(r.fam));
          /* one who is not Muslim changes no one's share */
          const q=JSON.parse(JSON.stringify(r));Object.keys(q.non).forEach(x=>{q.fam[x]-=q.non[x];if(q.fam[x]<1)delete q.fam[x]});q.non={};
          k.using(q,()=>{if(k.has()&&!M.same(k.reckon(),res))bad.push('non '+JSON.stringify(r))});
        });
      }
      return JSON.stringify({n,sums,bad:bad.slice(0,12),c:bad.length})})()`)
    );
    ok(!out.c, l + ' ' + out.c + ' of ' + out.n + ' workings\n' + out.bad.join('\n'));
    console.log(l, 'families', out.n, 'sums', out.sums);
    /* 2. the cases, by what is pressed */
    const put = async (all, route) => {
      await p.eval(
        `localStorage.setItem('adhkar.estate.v1',${JSON.stringify(JSON.stringify({ v: 2, at: 0, all }))});location.hash='#/';1`
      );
      await p.wait(250);
      await p.eval(`location.hash='${route}';1`);
      await p.wait(600);
    };
    const click = async (q) => {
      ok(
        await p.eval(
          `(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return 0;e.click();return 1})()`
        ),
        l + ' no ' + q
      );
      await p.wait(330);
    };
    const got = (k) =>
      p.eval(
        `(()=>{const g=A.will.kit.reckon();const x=g.groups.find(x=>x.key==='${k}');return x?Mirath.str(x.share):g.held&&'${k}'==='held'?Mirath.str(g.held):'0'})()`
      );
    const is = async (k, v, m) => ok((await got(k)) === v, l + ' ' + m + ': ' + k + ' ' + (await got(k)) + ' not ' + v);
    /* a son who is not Muslim: the wife has her quarter, the brothers the rest (islamqa.info 246673) */
    await put(
      [{ id: 'a', sex: 'm', fam: { wife: 1, son: 1, fullBrother: 4, fullSister: 1 } }],
      '#/wasiyyah/other/family'
    );
    await is('wife', '1/8', 'a son');
    await click('[data-a=ws-non]');
    await click('.sheet [data-l=son]');
    await is('wife', '1/4', 'the son not Muslim');
    await is('fullBrother', '2/3', 'the son not Muslim');
    await p.eval('A.closeSheets();1');
    await p.wait(300);
    ok(await p.eval(`!!document.querySelector('.wn.on.out[data-k=son]')`), l + ' he stays in the tree');
    /* no news of one of two sons */
    await put([{ id: 'a', sex: 'm', fam: { wife: 1, son: 2, daughter: 1 } }], '#/wasiyyah/other/family');
    await click('[data-a=ws-lost]');
    await click('.sheet [data-l=son][data-i="0"]');
    await is('held', '7/20', 'a missing son');
    ok(await p.eval(`document.querySelectorAll('.sheet:not(.out)').length`), l + ' the sheet stays open');
    await p.eval('A.closeSheets();1');
    await p.wait(300);
    /* a child expected (Ibn Bāz, 7922) */
    await put([{ id: 'a', sex: 'm', fam: { wife: 1, son: 1 } }], '#/wasiyyah/other/family');
    await click('[data-a=ws-womb]');
    await click('.sheet [data-w=grand]');
    await click('.sheet [data-w=child]');
    await is('son', '7/24', 'a child expected');
    await p.eval('A.closeSheets();1');
    await p.wait(300);
    /* a wife, five daughters, four sons; then one daughter dies, leaving a husband and her mother with them (islamqa.info 195378) */
    await put(
      [
        {
          id: 'a',
          name: 'F',
          sex: 'm',
          cur: 'GBP',
          fam: { wife: 1, daughter: 5, son: 4 },
          own: [{ n: 'Land', v: '10400', q: '208 m²', to: 'son.0' }]
        }
      ],
      '#/wasiyyah/other/things'
    );
    const due = await p.eval(`document.querySelector('.wt-s').textContent`);
    ok(l === 'ar' || (/£9,000/.test(due) && /£700/.test(due) && /£1,300/.test(due)), l + ' who takes what ' + due);
    await p.eval(`location.hash='#/wasiyyah/other/shares';1`);
    await p.wait(600);
    await p.eval(`document.querySelector('[data-a=ws-after][data-k=daughter]').click();1`);
    await p.wait(400);
    await click('.sheet [data-i="2"]');
    await p.wait(700);
    ok((await p.eval(`location.hash`)) === '#/wasiyyah/other/family', l + ' her estate opens');
    await click('[data-a=ws-fam][data-k=husband]');
    await click('[data-a=ws-fam][data-k=mother]');
    await p.eval(`A.will.kit.rec().fam.fullBrother=4;A.will.kit.rec().fam.fullSister=4;A.will.kit.again();1`);
    await p.wait(300);
    ok(
      (await p.eval(`String(A.will.kit.state().net)`)) === '70000',
      l + ' what came to her ' + (await p.eval(`String(A.will.kit.state().net)`))
    );
    await is('husband', '1/2', 'the second estate');
    await is('mother', '1/6', 'the second estate');
    await is('fullBrother', '2/9', 'the second estate');
    /* the money of every land: found by its name, its sign right, and not a fils lost */
    await put(
      [{ id: 'a', sex: 'm', cur: 'KWD', fam: { son: 3 }, own: [{ n: 'x', v: '1000.125' }] }],
      '#/wasiyyah/other/money'
    );
    const sums = JSON.parse(
      await p.eval(`(()=>{const k=A.will.kit,o=[];Object.keys(CURRENCY).forEach(c=>{const r=k.rec();r.cur=c;A.will.write(r,true);
        k.using(r,()=>{const st=k.state(),all=Mirath.allocate(k.reckon(),st.net).reduce((a,x)=>a+x.amt,0n);o.push([c,k.cash(st.net),all===st.net])})});return JSON.stringify(o)})()`)
    );
    const show = (c) => sums.find((x) => x[0] === c)[1].replace(/[\u2066-\u2069\u00a0]/g, '');
    ok(sums.length > 150 && sums.every((x) => x[2] && !/undefined|NaN/.test(x[1])), l + ' every currency divides');
    if (l === 'en')
      for (const [c, t] of [
        ['KWD', 'KWD1,000.125'],
        ['GBP', '£1,000.12'],
        ['JPY', '¥1,000'],
        ['NGN', '₦1,000.12'],
        ['INR', '₹1,000.12'],
        ['IDR', 'Rp1,000'],
        ['SAR', 'SAR1,000.12'],
        ['CAD', 'CA$1,000.12'],
        ['SGD', 'SGD1,000.12']
      ])
        ok(show(c) === t, c + ' ' + show(c) + ' not ' + t);
    else ok(show('SAR') === '١٬٠٠٠٫١٢ر.س' || /ر\.س$/.test(show('SAR')), 'ar SAR ' + show('SAR'));
    await p.eval(`A.rerender();1`);
    await p.wait(300);
    await click('[data-a=ws-cur]');
    await p.eval(
      `(()=>{const i=document.querySelector('.ws-find');i.value='${l === 'en' ? 'niger' : 'نيجيريا'}';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
    );
    await p.wait(150);
    ok(
      await p
        .eval(`[...document.querySelectorAll('.ws-curs [data-c]:not([hidden])')].map(x=>x.dataset.c).join()`)
        .then((x) => /NGN/.test(x) && x.length < 12),
      l + ' found by country'
    );
    await click('.ws-curs [data-c=NGN]');
    await p.wait(300);
    ok(
      (await p.eval(`A.will.kit.rec().cur+/₦/.test(document.querySelector('.ws-sum').textContent)`)) === 'NGNtrue',
      l + ' the naira chosen'
    );
    /* the school of the land, one's own, and what changes with it */
    const school = (cc, name) =>
      p.eval(
        `(()=>{A.S.loc.cc='${cc}';A.S.loc.country='${name}';const r=A.will.blank();r.sex='m';return A.will.farz.school(r).k+' '+A.will.farz.school(r).o.grandfather+' '+A.will.farz.school(r).o.radd})()`
      );
    ok((await school('NG', 'Nigeria')) === 'maliki zayd true', l + ' Nigeria');
    ok((await school('SA', 'Saudi Arabia')) === 'hanbali father true', l + ' Saudi Arabia');
    ok((await school('MY', 'Malaysia')) === 'shafii zayd false', l + ' Malaysia');
    ok((await school('TR', 'Turkey')) === 'hanafi father true', l + ' Turkey');
    ok((await school('GB', 'United Kingdom')) === 'evidence father true', l + ' the United Kingdom');
    /* Egypt's own grandfather (77/1943, 22): beside a sister alone her half is hers; beside a brother he is one more */
    await p.eval(`A.S.loc.cc='EG';1`);
    await put([{ id: 'a', sex: 'm', fam: { grandfather: 1, fullSister: 1 } }], '#/wasiyyah/other/shares');
    await is('fullSister', '1/2', 'Egypt');
    await put([{ id: 'a', sex: 'm', fam: { grandfather: 1, fullBrother: 2 } }], '#/wasiyyah/other/shares');
    await is('grandfather', '1/3', 'Egypt');
    ok(
      await p.eval(`/Egyptian law|القانون المصري/.test(document.querySelector('.ws-main').textContent)`),
      l + ' Egyptian law is named'
    );
    /* Morocco (349): what is left over goes to the wife too */
    await p.eval(`A.S.loc.cc='MA';1`);
    await put([{ id: 'a', sex: 'm', fam: { wife: 1, daughter: 1 } }], '#/wasiyyah/other/shares');
    await is('wife', '1/5', 'Morocco');
    await p.eval(`A.S.loc.cc='GB';1`);
    /* an amount is read as it was written */
    for (const [cur, write, want] of [
      ['EUR', '1250,5', '1,250.5'],
      ['EUR', '1.250,50', '1,250.50'],
      ['GBP', '1,250', '1,250'],
      ['GBP', '12,5', '12.5'],
      ['SAR', '١٬٢٥٠٫٥', '1,250.5'],
      ['IDR', '1.250.000', '1,250,000']
    ]) {
      await put([{ id: 'a', sex: 'm', cur, fam: { son: 1 }, own: [{ n: 'x', v: '1,000' }] }], '#/wasiyyah/other/money');
      await p.eval(
        `(()=>{const e=document.querySelector('[data-ws="own.0.v"]');e.focus();window.__w=e.value;e.value=${JSON.stringify(write)};e.dispatchEvent(new Event('input',{bubbles:true}));e.blur();return 1})()`
      );
      const r = await p.eval(
        `__w+' '+A.will.kit.rec().own[0].v+' '+document.querySelector('[data-ws="own.0.v"]').value`
      );
      ok(r === '1000 ' + want + ' ' + want, l + ' ' + cur + ' ' + write + ' read as ' + r);
    }
    /* the one named is the one left out, and what was given goes on belonging to the same people */
    await put(
      [
        {
          id: 'a',
          sex: 'm',
          fam: { son: 3 },
          nm: { son: ['Aa', 'Bb', 'Cc'] },
          own: [{ n: 'House', v: '900', to: 'son.2' }]
        },
        { id: 'b', name: 'Cc', sex: 'm', fam: { son: 1 }, from: { id: 'a', k: 'son', i: 2 } }
      ],
      '#/wasiyyah/other/family'
    );
    await click('[data-a=ws-non]');
    await click('.sheet [data-l=son][data-i="0"]');
    const named = await p.eval(
      `JSON.stringify([A.will.kit.rec().nm.son,A.will.kit.rec().own[0].to,A.will.others().all[1].from.i,A.will.kit.rec().non.son])`
    );
    ok(named === '[["Bb","Cc","Aa"],"son.1",1,1]', l + ' the first son is not Muslim ' + named);
    await click('.sheet [data-l=son][data-i="0"]');
    ok(!(await p.eval(`A.will.kit.rec().non.son||0`)), l + ' and is counted again');
    await p.eval('A.closeSheets();1');
    await p.wait(300);
    /* an estate that gave to another is erased: what it gave stays written there */
    const linked = (await p.eval(`A.will.others().all[1].from.i`)) >= 0;
    await p.eval(`location.hash='#/wasiyyah/other';1`);
    await p.wait(600);
    await click('[data-a=ws-erase]');
    ok(linked && /Cc/.test(await p.eval(`document.querySelector('.sheet').textContent`)), l + ' the other is named');
    await click('.sheet [data-ok]');
    await p.wait(400);
    const left = await p.eval(`JSON.stringify(A.will.others().all.map(x=>[x.id,x.from,x.own.map(y=>y.v)]))`);
    ok(left === '[["b",null,["300"]]]', l + ' what came stays ' + left);
    /* none of the family is Muslim: all of it may be willed, and the page says where it goes */
    await put(
      [
        {
          id: 'a',
          sex: 'm',
          cur: 'GBP',
          fam: { son: 1 },
          non: { son: 1 },
          own: [{ n: 'x', v: '900' }],
          third: [{ n: 'Masjid', v: '100', u: '%' }]
        }
      ],
      '#/wasiyyah/other/shares'
    );
    ok((await p.eval(`String(A.will.kit.state().bequest)`)) === '90000', l + ' all of it is willed');
    ok(await p.eval(`!!document.querySelector('.ws-lone .ws-lines')`), l + ' the page without an heir');
    /* more is owed than there is */
    await put(
      [
        {
          id: 'a',
          sex: 'm',
          cur: 'GBP',
          fam: { son: 1 },
          own: [{ n: 'x', v: '100' }],
          debts: [
            { n: 'P', v: '100' },
            { n: 'Q', v: '200' }
          ]
        }
      ],
      '#/wasiyyah/other/shares'
    );
    ok(
      await p.eval(
        `(()=>{const t=document.querySelector('.ws-main').textContent.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.');return /33\.33/.test(t)&&/66\.67/.test(t)&&/200/.test(t)})()`
      ),
      l + ' each is paid in proportion'
    );
    /* the Ḥanafīs: what is owed to Allah is paid from the third, if it was asked for */
    await put(
      [
        {
          id: 'a',
          sex: 'm',
          sch: 'hanafi',
          cur: 'GBP',
          fam: { son: 1 },
          own: [{ n: 'x', v: '900' }],
          allah: [{ n: 'Z', v: '100' }]
        }
      ],
      '#/wasiyyah/other/money'
    );
    ok((await p.eval(`String(A.will.kit.state().net)`)) === '90000', l + ' not asked for');
    await click('[data-a=ws-willed]');
    ok((await p.eval(`String(A.will.kit.state().net)`)) === '80000', l + ' asked for');
    await put([{ id: 'a', sex: 'm', fam: { grandfather: 1, fullBrother: 1 } }], '#/wasiyyah/other/shares');
    await is('grandfather', '1', 'he comes first');
    await click('[data-a=ws-pt][data-k=grandfather][data-v="1"]');
    await is('grandfather', '1/2', 'they share');
    await click('[data-a=ws-school]');
    await click('.sheet [data-a=ws-sch][data-v=hanafi]');
    await is('grandfather', '1', 'Ḥanafī');
    ok(await p.eval(`document.querySelectorAll('.ws-tbl td').length>=8`), l + ' schools side by side');
    await click('.sheet [data-a=ws-sch][data-v=own]');
    ok(await p.eval(`document.querySelectorAll('.sheet .ws-ch').length>=6`), l + ' each point can be chosen');
    await p.eval('A.closeSheets();1');
    await p.wait(300);
    await put([{ id: 'a', sex: 'm', fam: { grandfather: 1, fullBrother: 1 } }], '#/wasiyyah/other/family');
    await click('[data-a=ws-who]');
    ok(await p.eval(`document.querySelectorAll('.wh-q details').length>=12`), l + ' who is counted');
    await p.eval('A.closeSheets();1');
    const errs = JSON.parse(await p.eval('JSON.stringify(__e)')).filter((x) => !/ResizeObserver/.test(x));
    ok(!errs.length, l + ' ' + errs.join('; '));
  }
  console.log(bad ? 'farz: ' + bad + ' FAILED' : 'farz: all passed');
  if (bad) process.exitCode = 1;
};
