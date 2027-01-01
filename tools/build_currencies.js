/* Writes web/js/currency.js: every currency in use, its sign, how finely it is divided, and whose it is.
   node tools/build_currencies.js

   tools/src/currencies.tsv   country, currency, decimals: ISO 4217 as the Java 17 runtime holds it (java.util.Currency)
   signs and everyday decimals   Unicode CLDR, as Node's Intl holds it
   $, £ and ¥ alone are the dollar of the United States, sterling and the yen. Another country's is written as it is known
   abroad (A$, CA$) or by its three letters, so that one money is never taken for another.
   Kosovo (XK), which ISO 3166 does not list, uses the euro. */
'use strict';
const fs = require('fs'),
  path = require('path');
const by = {};
fs.readFileSync(path.join(__dirname, 'src/currencies.tsv'), 'utf8')
  .trim()
  .split(/\r?\n/)
  .forEach((l) => {
    const [cc, c, d] = l.split('\t');
    (by[c] = by[c] || { d: +d, cc: [] }).cc.push(cc);
  });
const sign = (l, c, how) =>
  new Intl.NumberFormat(l, { style: 'currency', currency: c, currencyDisplay: how })
    .formatToParts(1)
    .find((p) => p.type === 'currency')
    .value.replace(/[‎‏]/g, '');
const SHARED = ['$', '£', '¥', '₩', 'kr', 'C$', 'L', 'K', 'Q', 'P', '⃀' /* the som's, in no phone's letters yet */];
const out = {};
Object.keys(by)
  .sort()
  .forEach((c) => {
    const x = by[c];
    let s = sign('en', c, 'symbol');
    if (s === c) s = x.cc.map((cc) => sign('en-' + cc, c, 'symbol')).find((v) => v !== c && !/^[$£¥]$/.test(v)) || c;
    if (s === c) {
      const n = sign('en', c, 'narrowSymbol');
      if (!SHARED.includes(n)) s = n;
    }
    const a = sign('ar', c, 'symbol').replace(/\.$/, '');
    const cldr = new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions()
      .maximumFractionDigits;
    /* the comma before the decimals, as it is written in half of its lands or more */
    const comma = x.cc.filter((cc) => {
      const l = new Intl.Locale('und-' + cc).maximize();
      const parts = new Intl.NumberFormat(l.language + '-' + l.region).formatToParts(1.5);
      return parts.find((p) => p.type === 'decimal').value === ',';
    });
    out[c] = [s, /[ء-ي]/.test(a) ? a : '', Math.min(x.d, cldr), x.cc.join(' ')].concat(
      comma.length * 2 >= x.cc.length ? 1 : []
    );
  });
fs.writeFileSync(
  path.join(__dirname, '../web/js/currency.js'),
  '/* Written by tools/build_currencies.js. code: [its sign, its sign in Arabic, decimals, the countries that use it, 1 where 1,5 is one and a half] */\nwindow.CURRENCY = {\n' +
    Object.keys(out)
      .map((c) => '  ' + c + ': ' + JSON.stringify(out[c]).replace(/"/g, "'"))
      .join(',\n') +
    '\n};\n'
);
console.log(Object.keys(out).length + ' currencies');
