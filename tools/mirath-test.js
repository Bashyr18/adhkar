/* Proof for the estate engine: textbook cases with known answers, then invariants over random families. */
'use strict';
const M = require('../web/js/mirath.js');
let pass = 0,
  fail = 0;
function shares(res) {
  const o = {};
  res.groups.forEach((g) => (o[g.key] = M.str(g.share)));
  if (res.treasury) o.treasury = M.str(res.treasury);
  return o;
}
function check(name, heirs, sex, want, opts, extra) {
  const r = M.solve(heirs, sex, opts);
  const got = shares(r);
  const ok = JSON.stringify(sortObj(got)) === JSON.stringify(sortObj(want)) && r.ok && (!extra || extra(r));
  if (ok) pass++;
  else {
    fail++;
    console.log(
      'FAIL',
      name,
      '\n  want',
      JSON.stringify(want),
      '\n  got ',
      JSON.stringify(got),
      r.ok ? '' : '(does not sum to 1)',
      r.notes
    );
  }
}
function sortObj(o) {
  return Object.keys(o)
    .sort()
    .reduce((a, k) => ((a[k] = o[k]), a), {});
}

/* --- the Qurʾānic basics --- */
check('son + daughter', { son: 1, daughter: 1 }, 'm', { son: '2/3', daughter: '1/3' });
check('two sons, three daughters', { son: 2, daughter: 3 }, 'm', { son: '4/7', daughter: '3/7' });
check('one daughter alone: radd', { daughter: 1 }, 'm', { daughter: '1' });
check('husband + daughter + full brother', { husband: 1, daughter: 1, fullBrother: 1 }, 'f', {
  husband: '1/4',
  daughter: '1/2',
  fullBrother: '1/4'
});
check('wife + son', { wife: 1, son: 1 }, 'm', { wife: '1/8', son: '7/8' });
check('two wives + father', { wife: 2, father: 1 }, 'm', { wife: '1/4', father: '3/4' });
check('mother + father', { mother: 1, father: 1 }, 'm', { mother: '1/3', father: '2/3' });
check('father + daughter (fard + residue)', { father: 1, daughter: 1 }, 'm', { daughter: '1/2', father: '1/2' });
check('father + mother + son', { father: 1, mother: 1, son: 1 }, 'm', { father: '1/6', mother: '1/6', son: '2/3' });
check(
  'mother reduced by two blocked brothers',
  { father: 1, mother: 1, fullBrother: 2 },
  'm',
  { mother: '1/6', father: '5/6' },
  null,
  (r) => r.blocked.length === 1
);
check('mother not reduced by one brother', { mother: 1, fullBrother: 1 }, 'm', { mother: '1/3', fullBrother: '2/3' });
/* ʿUmariyyatān */
check('ʿumariyyah: wife, mother, father', { wife: 1, mother: 1, father: 1 }, 'm', {
  wife: '1/4',
  mother: '1/4',
  father: '1/2'
});
check('ʿumariyyah: husband, mother, father', { husband: 1, mother: 1, father: 1 }, 'f', {
  husband: '1/2',
  mother: '1/6',
  father: '1/3'
});
check('with grandfather instead: mother a third of the whole', { husband: 1, mother: 1, grandfather: 1 }, 'f', {
  husband: '1/2',
  mother: '1/3',
  grandfather: '1/6'
});
/* Ibn Masʿūd's case (al-Bukhārī 6736) */
check('daughter, son’s daughter, sister', { daughter: 1, sonDaughter: 1, fullSister: 1 }, 'm', {
  daughter: '1/2',
  sonDaughter: '1/6',
  fullSister: '1/3'
});
check('two daughters exclude son’s daughters', { daughter: 2, sonDaughter: 2, fullBrother: 1 }, 'm', {
  daughter: '2/3',
  fullBrother: '1/3'
});
check('son’s son brings his sisters in', { daughter: 2, sonSon: 1, sonDaughter: 1 }, 'm', {
  daughter: '2/3',
  sonSon: '2/9',
  sonDaughter: '1/9'
});
check('son’s daughters alone take as daughters', { sonDaughter: 2, fatherX: 0 }, 'm', { sonDaughter: '1' });
/* sisters */
check('husband + full sister', { husband: 1, fullSister: 1 }, 'f', { husband: '1/2', fullSister: '1/2' });
check(
  'ʿawl: husband + two full sisters',
  { husband: 1, fullSister: 2 },
  'f',
  { husband: '3/7', fullSister: '4/7' },
  null,
  (r) => r.awl && r.awl.from === 6n && r.awl.to === 7n
);
check('ʿawl to 8: husband, sister, mother', { husband: 1, fullSister: 1, mother: 1 }, 'f', {
  husband: '3/8',
  fullSister: '3/8',
  mother: '1/4'
});
check('full sister + paternal sister (completion)', { fullSister: 1, patSister: 1, fullUncle: 1 }, 'm', {
  fullSister: '1/2',
  patSister: '1/6',
  fullUncle: '1/3'
});
check('two full sisters exclude paternal sisters', { fullSister: 2, patSister: 1, fullUncle: 1 }, 'm', {
  fullSister: '2/3',
  fullUncle: '1/3'
});
check('paternal brother rescues his sisters', { fullSister: 2, patSister: 1, patBrother: 1 }, 'm', {
  fullSister: '2/3',
  patBrother: '2/9',
  patSister: '1/9'
});
check('sister with daughters is a residuary', { daughter: 2, fullSister: 1, patBrother: 1 }, 'm', {
  daughter: '2/3',
  fullSister: '1/3'
});
check('maternal siblings share equally', { matBrother: 1, matSister: 1, fullUncle: 1 }, 'm', {
  matBrother: '1/6',
  matSister: '1/6',
  fullUncle: '2/3'
});
check('maternal siblings excluded by a daughter', { daughter: 1, matBrother: 2, fullBrother: 1 }, 'm', {
  daughter: '1/2',
  fullBrother: '1/2'
});
/* the minbariyyah (ʿAlī on the pulpit): wife, two daughters, father, mother: 24 rises to 27 */
check(
  'minbariyyah',
  { wife: 1, daughter: 2, father: 1, mother: 1 },
  'm',
  { wife: '1/9', daughter: '16/27', father: '4/27', mother: '4/27' },
  null,
  (r) => r.awl && r.awl.from === 24n && r.awl.to === 27n && !r.blocked.some((b) => b.key === 'father')
);
/* radd */
check('radd: mother + daughter', { mother: 1, daughter: 1 }, 'm', { mother: '1/4', daughter: '3/4' });
check('radd with a wife', { wife: 1, mother: 1, daughter: 1 }, 'm', { wife: '1/8', mother: '7/32', daughter: '21/32' });
check('radd: grandmothers share', { gmFather: 1, gmMother: 1 }, 'm', { gmFather: '1/2', gmMother: '1/2' });
check('spouse alone (radd to spouse)', { wife: 1 }, 'm', { wife: '1' });
check('spouse alone, classical (treasury)', { wife: 1 }, 'm', { wife: '1/4', treasury: '3/4' }, { raddSpouse: false });
check('no heirs at all', {}, 'm', { treasury: '1' });
/* grandmothers and grandfather */
check('father excludes his mother, not the mother’s mother', { father: 1, gmFather: 1, gmMother: 1 }, 'm', {
  gmMother: '1/6',
  father: '5/6'
});
check('grandfather excludes siblings (Abū Bakr)', { grandfather: 1, fullBrother: 2 }, 'm', { grandfather: '1' });
check(
  'grandfather excludes maternal siblings in every view',
  { grandfather: 1, matBrother: 1 },
  'm',
  { grandfather: '1' },
  { grandfather: 'zayd' }
);
/* Zayd's method */
check(
  'zayd: grandfather + brother share',
  { grandfather: 1, fullBrother: 1 },
  'm',
  { grandfather: '1/2', fullBrother: '1/2' },
  { grandfather: 'zayd' }
);
check(
  'zayd: grandfather + 3 brothers takes a third',
  { grandfather: 1, fullBrother: 3 },
  'm',
  { grandfather: '1/3', fullBrother: '2/3' },
  { grandfather: 'zayd' }
);
check(
  'zayd: with a wife, best of three',
  { wife: 1, grandfather: 1, fullBrother: 1 },
  'm',
  { wife: '1/4', grandfather: '3/8', fullBrother: '3/8' },
  { grandfather: 'zayd' }
);
check(
  'akdariyyah',
  { husband: 1, mother: 1, grandfather: 1, fullSister: 1 },
  'f',
  { husband: '1/3', mother: '2/9', grandfather: '8/27', fullSister: '4/27' },
  { grandfather: 'zayd' }
);
check(
  'muʿādah: full brother, paternal brother',
  { grandfather: 1, fullBrother: 1, patBrother: 1 },
  'm',
  { grandfather: '1/3', fullBrother: '2/3' },
  { grandfather: 'zayd' }
);
check(
  'muʿādah: full sister, paternal brother',
  { grandfather: 1, fullSister: 1, patBrother: 1 },
  'm',
  { grandfather: '2/5', fullSister: '1/2', patBrother: '1/10' },
  { grandfather: 'zayd' }
);
/* the mushtarakah */
check('mushtarakah, Abū Bakr', { husband: 1, mother: 1, matBrother: 2, fullBrother: 1 }, 'f', {
  husband: '1/2',
  mother: '1/6',
  matBrother: '1/3'
});
check(
  'mushtarakah, ʿUmar',
  { husband: 1, mother: 1, matBrother: 2, fullBrother: 1 },
  'f',
  { husband: '1/2', mother: '1/6', matBrother: '2/9', fullBrother: '1/9' },
  { mushtarakah: 'share' }
);
/* the four schools */
{
  const cmpS = (h, sex, want) => {
    const r = M.compare(h, sex);
    Object.keys(want).forEach((k) => {
      const got = shares(r[k]);
      if (JSON.stringify(sortObj(got)) === JSON.stringify(sortObj(want[k]))) pass++;
      else
        (fail++,
          console.log('FAIL school', k, JSON.stringify(h), JSON.stringify(got), 'want', JSON.stringify(want[k])));
    });
  };
  cmpS({ grandfather: 1, fullBrother: 1 }, 'm', {
    hanafi: { grandfather: '1' },
    maliki: { grandfather: '1/2', fullBrother: '1/2' },
    hanbali: { grandfather: '1/2', fullBrother: '1/2' }
  });
  cmpS({ father: 1, gmFather: 1, mother: 0, son: 1 }, 'm', {
    hanafi: { father: '1/6', son: '5/6' },
    hanbali: { father: '1/6', gmFather: '1/6', son: '2/3' }
  });
  cmpS({ mother: 1, daughter: 1 }, 'm', {
    hanafi: { mother: '1/4', daughter: '3/4' },
    maliki: { mother: '1/4', daughter: '3/4' } /* Moroccan Family Code 349 */
  });
  cmpS({ husband: 1, mother: 1, matBrother: 2, fullBrother: 1 }, 'f', {
    hanafi: { husband: '1/2', mother: '1/6', matBrother: '1/3' },
    shafii: { husband: '1/2', mother: '1/6', matBrother: '2/9', fullBrother: '1/9' }
  });
}
/* published cases, as their sources give them */
{
  const S = M.SCHOOLS,
    of = (k, more) => Object.assign({}, S[k], more);
  check(
    'Morocco 361, akdariyyah',
    { husband: 1, mother: 1, grandfather: 1, fullSister: 1 },
    'f',
    { husband: '1/3', mother: '2/9', grandfather: '8/27', fullSister: '4/27' },
    S.maliki
  );
  check(
    'Morocco 362, mālikiyyah',
    { husband: 1, mother: 1, grandfather: 1, patBrother: 2, matBrother: 2 },
    'f',
    { husband: '1/2', mother: '1/6', grandfather: '1/3' },
    S.maliki
  );
  check(
    'Morocco 363, and with a full brother',
    { husband: 1, gmMother: 1, grandfather: 1, fullBrother: 1, matSister: 2 },
    'f',
    { husband: '1/2', gmMother: '1/6', grandfather: '1/3' },
    S.maliki
  );
  check(
    'the same with ash-Shāfiʿī: he shares',
    { husband: 1, mother: 1, grandfather: 1, patBrother: 1, matBrother: 2 },
    'f',
    { husband: '1/2', mother: '1/6', grandfather: '1/6', patBrother: '1/6' },
    S.shafii
  );
  check(
    'Morocco 364, kharqāʾ',
    { mother: 1, grandfather: 1, fullSister: 1 },
    'm',
    { mother: '1/3', grandfather: '4/9', fullSister: '2/9' },
    S.maliki
  );
  check(
    'Morocco 365, mushtarakah, a head each',
    { husband: 1, mother: 1, matBrother: 2, fullBrother: 1, fullSister: 1 },
    'f',
    { husband: '1/2', mother: '1/6', matBrother: '1/6', fullBrother: '1/12', fullSister: '1/12' },
    S.maliki
  );
  check(
    'Morocco 367, mubāhalah',
    { husband: 1, mother: 1, fullSister: 1 },
    'f',
    { husband: '3/8', mother: '1/4', fullSister: '3/8' },
    S.maliki
  );
  check(
    'Morocco 368, minbariyyah',
    { wife: 1, daughter: 2, father: 1, mother: 1 },
    'm',
    { wife: '1/9', daughter: '16/27', father: '4/27', mother: '4/27' },
    S.maliki
  );
  check(
    'Saudi 212: the grandfather excludes, the mother a third of all',
    { husband: 1, mother: 1, grandfather: 1, fullBrother: 1 },
    'f',
    { husband: '1/2', mother: '1/3', grandfather: '1/6' },
    S.evidence
  );
  check(
    'Saudi 214: the father does not exclude his mother',
    { father: 1, gmFather: 1, son: 1 },
    'm',
    { father: '1/6', gmFather: '1/6', son: '2/3' },
    S.hanbali
  );
  check(
    'surplus to the treasury',
    { mother: 1, daughter: 1 },
    'm',
    { mother: '1/6', daughter: '1/2', treasury: '1/3' },
    of('shafii', { radd: false })
  );
  check('two wives, five sons, a daughter (islamqa.info 125916)', { wife: 2, son: 5, daughter: 1 }, 'm', {
    wife: '1/8',
    son: '35/44',
    daughter: '7/88'
  });
  check(
    'a husband who is also one of three cousins, one a maternal brother (al-Mughnī: 11, 5, 2 of 18)',
    { husband: 1, matBrother: 1, fullCousin: 3 },
    'f',
    { husband: '1/2', matBrother: '1/6', fullCousin: '1/3' }
  );
  const held = (name, h, sex, un, want) => {
    const r = M.hold(h, sex, S.evidence, un),
      got = shares(r);
    if (r.held) got.held = M.str(r.held);
    if (JSON.stringify(sortObj(got)) === JSON.stringify(sortObj(want))) pass++;
    else (fail++, console.log('FAIL held', name, JSON.stringify(got), 'want', JSON.stringify(want)));
  };
  held('Ibn Bāz 7922: one son and an unborn child', { son: 1 }, 'm', { womb: 'child' }, { son: '1/3', held: '2/3' });
  held(
    'Ibn Bāz 7922: a wife too',
    { wife: 1, son: 1 },
    'm',
    { womb: 'child' },
    { wife: '1/8', son: '7/24', held: '7/12' }
  );
  held(
    'a missing son',
    { wife: 1, son: 2, daughter: 1 },
    'm',
    { lost: { son: 1 } },
    { wife: '1/8', son: '7/20', daughter: '7/40', held: '7/20' }
  );
  held(
    'nobody else is changed',
    { wife: 1, son: 1, father: 1 },
    'm',
    { lost: { daughter: 1 } },
    { wife: '1/8', father: '1/6', son: '17/24' }
  );
  /* what is owed, when it is more than there is; and what is owed to Allah */
  const st = (o) =>
    M.settle(Object.assign({ assets: '90', debts: '100', allahDebts: '50', funeral: '0', bequest: '0' }, o));
  const eq = (name, a, b) => (String(a) === String(b) ? pass++ : (fail++, console.log('FAIL', name, String(a), b)));
  eq('in proportion', [st({ short: 'equal' }).debts, st({ short: 'equal' }).allahDebts], '6000,3000');
  eq('Allah’s first', [st({ short: 'allah' }).debts, st({ short: 'allah' }).allahDebts], '4000,5000');
  eq('people’s first', [st({ short: 'people' }).debts, st({ short: 'people' }).allahDebts], '9000,0');
  const w = M.settle({ assets: '300', debts: '0', allahDebts: '80', bequest: '50', allah: 'third' });
  eq('within the third', [w.allahDebts, w.third, w.bequest, w.net], '0,10000,10000,20000');
  eq('no heir: all of it', M.settle({ assets: '300', bequest: '300', whole: true }).bequest, 30000);
}
/* distant agnates */
check('nephew before uncle', { fullNephew: 1, fullUncle: 2 }, 'm', { fullNephew: '1' });
check('paternal brother before full nephew', { patBrother: 1, fullNephew: 1 }, 'm', { patBrother: '1' });
check('cousin last', { wife: 1, fullCousin: 3 }, 'm', { wife: '1/4', fullCousin: '3/4' });
check('sister with daughters excludes the nephew', { daughter: 1, fullSister: 1, fullNephew: 1 }, 'm', {
  daughter: '1/2',
  fullSister: '1/2'
});

/* --- money: parts always sum to the net estate --- */
{
  const r = M.solve({ wife: 3, daughter: 2, father: 1, mother: 1 }, 'm');
  const rows = M.allocate(r, 1000001n);
  const tot = rows.reduce((s, x) => s + x.amt, 0n);
  if (tot === 1000001n) pass++;
  else (fail++, console.log('FAIL allocate', tot));
}
{
  const s = M.settle({ assets: '120000', funeral: 2000, debts: '18,000.50', allahDebts: 0, bequest: 50000 });
  if (
    s.bequest === M.money('33333.16') &&
    s.bequestCut &&
    s.net === M.money('120000') - M.money('2000') - M.money('18000.50') - M.money('33333.16')
  )
    pass++;
  else (fail++, console.log('FAIL settle', s));
}
{
  /* debts beyond the estate: people and Allah paid in proportion, nothing to the heirs, no bequest */
  const s = M.settle({ assets: 10000, funeral: 1000, debts: 6000, allahDebts: 6000, bequest: 500 });
  if (
    s.debts === M.money(4500) &&
    s.allahDebts === M.money(4500) &&
    s.net === 0n &&
    s.bequest === 0n &&
    s.prorata &&
    s.insolvent
  )
    pass++;
  else (fail++, console.log('FAIL settle prorata', s));
  const t = M.settle({ assets: 10000, funeral: 0, debts: 3000, allahDebts: 1000, bequest: 0 });
  if (t.debts === M.money(3000) && t.allahDebts === M.money(1000) && !t.prorata && t.net === M.money(6000)) pass++;
  else (fail++, console.log('FAIL settle full', t));
}

/* --- invariants over random families --- */
let seed = 7;
function rnd(n) {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed % n;
}
const keys = M.ORDER;
for (let t = 0; t < 20000; t++) {
  const h = {};
  const sex = rnd(2) ? 'm' : 'f';
  keys.forEach((k) => {
    if (rnd(4) === 0) h[k] = 1 + rnd(3);
  });
  ['grandfather', 'zayd'].forEach(() => {});
  const opts = {
    grandfather: ['zayd', 'father', 'egypt'][rnd(3)],
    mushtarakah: rnd(2) ? 'share' : 'none',
    raddSpouse: rnd(3) !== 0
  };
  let r;
  try {
    r = M.solve(h, sex, opts);
  } catch (e) {
    fail++;
    console.log('THROW', JSON.stringify(h), sex, opts, e.stack);
    break;
  }
  const bad = [];
  if (!r.ok) bad.push('sum ' + M.str(r.sum));
  r.groups.forEach((g) => {
    if (M.cmp(g.share, M.F(0)) <= 0) bad.push('non-positive ' + g.key);
    if (r.blocked.some((b) => b.key === g.key)) bad.push('paid and blocked ' + g.key);
  });
  /* a male residuary takes twice his sister in the same pair */
  [
    ['son', 'daughter'],
    ['sonSon', 'sonDaughter'],
    ['fullBrother', 'fullSister'],
    ['patBrother', 'patSister']
  ].forEach(([m, f]) => {
    const gm = r.groups.find((g) => g.key === m),
      gf = r.groups.find((g) => g.key === f);
    if (
      gm &&
      gf &&
      gm.kind === 'asaba' &&
      gf.kind === 'asaba' &&
      M.cmp(gm.each, M.mul(gf.each, M.F(2))) !== 0 &&
      !r.mushtarakah
    )
      bad.push('2:1 broken ' + m);
  });
  if (r.groups.some((g) => g.key === 'husband') && sex === 'm') bad.push('husband of a man');
  if (bad.length) {
    fail++;
    if (fail < 15)
      console.log('INVARIANT', bad.join('; '), JSON.stringify(h), sex, JSON.stringify(opts), JSON.stringify(shares(r)));
  } else pass++;
  const rows = M.allocate(r, BigInt(rnd(10000000)));
}
/* amounts as they are written: [written, decimals, a land of decimal commas, a percentage, read] */
[
  ['1250,5', 2, 1, 0, '1250.5'],
  ['1250,5', 2, 0, 0, '1250.5'],
  ['1,25', 2, 0, 0, '1.25'],
  ['1,250', 2, 0, 0, '1250'],
  ['1,250', 2, 1, 0, '1250'],
  ['1.250,50', 2, 1, 0, '1250.50'],
  ['1.250,50', 2, 0, 0, '1250.50'],
  ['1,250.50', 2, 1, 0, '1250.50'],
  ['1.250', 2, 1, 0, '1250'],
  ['1.250', 2, 0, 0, '1.25'],
  ['1.250', 3, 1, 0, '1.250'],
  ['1,250', 3, 1, 0, '1.250'],
  ['1,250', 3, 0, 0, '1250'],
  ['1.250.000', 0, 1, 0, '1250000'],
  ['1,250,000', 2, 0, 0, '1250000'],
  ['1,250,000.5', 2, 0, 0, '1250000.5'],
  ['١٬٢٥٠٫٥', 2, 0, 0, '1250.5'],
  ['۱۲۵۰٫۵', 2, 0, 0, '1250.5'],
  ['١٢٥٠،٥', 2, 0, 0, '1250.5'],
  ['1250.', 2, 0, 0, '1250'],
  ['0,5', 2, 0, 0, '0.5'],
  [',5', 2, 0, 0, '0.5'],
  ['33,333', 2, 0, 1, '33.33'],
  ['33,3', 2, 1, 1, '33.3'],
  ['0,250', 2, 1, 0, '0.25'],
  ['', 2, 0, 0, ''],
  ['1 250 000', 2, 1, 0, '1250000'],
  ['£1,250', 2, 0, 0, '1250'],
  ['1,250000', 2, 0, 0, '1250000'],
  ['1250,5', 0, 1, 0, '1250'],
  ["1'250.50", 2, 1, 0, '1250.50']
].forEach(([x, d, c, p, w]) => {
  const g = M.amount(x, d, !!c, !!p);
  if (g === w) pass++;
  else {
    fail++;
    console.log('AMOUNT', x, d, c, p, 'read', g, 'not', w);
  }
});
/* a hundred together */
[
  { son: 3 },
  { wife: 1, son: 1, daughter: 1 },
  { husband: 1, fullSister: 2, mother: 1 },
  { daughter: 6, wife: 3, mother: 1 }
].forEach((h) => {
  const n = Object.values(M.percents(M.solve(h, h.husband ? 'f' : 'm', {}))).reduce((a, b) => a + b, 0);
  if (n === 100) pass++;
  else {
    fail++;
    console.log('PERCENT', JSON.stringify(h), n);
  }
});
console.log((fail ? 'mirath: FAILED ' + fail + ', passed ' : 'mirath: all passed, ') + pass);
process.exit(fail ? 1 : 0);
