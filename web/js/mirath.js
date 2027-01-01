/* The estate engine (ʿilm al-farāʾiḍ).
   Exact fractions throughout (BigInt), so no share is ever rounded until money is counted out, and then by the
   largest remainder so the parts always add up to the whole.

   Order of rights in the estate: the funeral (moderately), then debts to people, then debts to Allah (unpaid zakāh,
   a vowed act, an obligatory ḥajj), then the wasiyyah to non-heirs up to one third of what remains, then the heirs.
   (an-Nisāʾ 4:11-12 "after any bequest or debt"; al-Bukhārī 2742; Abū Dāwūd 2870.)

   Shares: an-Nisāʾ 4:11, 4:12, 4:176; residue to the nearest male agnate (al-Bukhārī 6732); a daughter, a son's
   daughter and a sister (al-Bukhārī 6736). Positions where the Companions differed are options, with the default
   chosen by the strength of its evidence (see brief.md):
     opts.grandfather  'father' (Abū Bakr, Ibn ʿAbbās: he excludes the brothers and sisters, as a father does)
                       'zayd'   (Zayd ibn Thābit, the majority: he shares with them, never below the better of a third
                                 or a sixth; with muʿādah and the akdariyyah)
                       'egypt'  (Egyptian Law 77/1943, 22: he shares as a brother with those who take the residue; beside
                                 sisters alone he takes what their fixed shares leave; never less than a sixth)
     opts.mushtarakah  'none'   (Abū Bakr, ʿAlī: full brothers take only as residuaries; nothing is left, so nothing)
                       'share'  (ʿUmar, Zayd: they share the maternal third as maternal siblings)
     opts.raddSpouse   true     (when no one else inherits and no public treasury is run on the Sharīʿah, the
                                remainder returns to the spouse: a later Ḥanafī and contemporary position; Saudi
                                Personal Status Law 231/2; Egyptian Law 77/1943, 30)
                       'all'    (Moroccan Family Code 349: what is over returns to every sharer, the spouse with them)
     opts.radd         true     (ʿUmar, ʿAlī, Ibn Masʿūd; Abū Ḥanīfah, Aḥmad; the Moroccan Family Code 349 and the
                                 later Shāfiʿīs: what is over returns to the sharers)
                       false    (Zayd; Mālik and ash-Shāfiʿī of old: it goes to the treasury, as in Malaysia today)
     opts.gmWithFather true     (ʿUmar, Ibn Masʿūd; Aḥmad; Saudi law 214/1: the father does not exclude his mother)
                       false    (Zayd, ʿUthmān, ʿAlī; the other three: he does)
     opts.malikiyyah   true     (Mālik only; Moroccan Family Code 362 and 363: with a husband, a mother or grandmother,
                                 two or more maternal siblings and a brother, the grandfather takes all that is left)
   Who held what is from Ibn Qudāmah's al-Mughnī, Kitāb al-Farāʾiḍ, unless another source is named.
   The numbers of a family are passed as counts; the deceased's sex decides whether a husband or wives inherit. */
(function (root) {
  'use strict';

  /* ---------------- fractions ---------------- */
  function gcd(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a;
  }
  function lcm(a, b) {
    return (a / gcd(a, b)) * b;
  }
  function F(n, d) {
    n = BigInt(n);
    d = BigInt(d === undefined ? 1 : d);
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    var g = gcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  var Z = F(0),
    ONE = F(1);
  function add(a, b) {
    return F(a.n * b.d + b.n * a.d, a.d * b.d);
  }
  function sub(a, b) {
    return F(a.n * b.d - b.n * a.d, a.d * b.d);
  }
  function mul(a, b) {
    return F(a.n * b.n, a.d * b.d);
  }
  function div(a, b) {
    return F(a.n * b.d, a.d * b.n);
  }
  function cmp(a, b) {
    var x = a.n * b.d - b.n * a.d;
    return x > 0n ? 1 : x < 0n ? -1 : 0;
  }
  function str(a) {
    return a.d === 1n ? String(a.n) : a.n + '/' + a.d;
  }
  function max(a, b) {
    return cmp(a, b) >= 0 ? a : b;
  }

  /* ---------------- the people ---------------- */
  /* key: [English, Arabic, sex, 'one' (at most one) or 'many'] */
  var PEOPLE = {
    husband: ['Husband', 'الزوج', 'm', 'one'],
    wife: ['Wife', 'الزوجة', 'f', 'four'],
    son: ['Son', 'الابن', 'm'],
    daughter: ['Daughter', 'البنت', 'f'],
    sonSon: ["Son's son", 'ابن الابن', 'm'],
    sonDaughter: ["Son's daughter", 'بنت الابن', 'f'],
    father: ['Father', 'الأب', 'm', 'one'],
    mother: ['Mother', 'الأم', 'f', 'one'],
    grandfather: ['Paternal grandfather', 'الجد لأب', 'm', 'one'],
    gmFather: ["Father's mother", 'الجدة لأب', 'f', 'one'],
    gmMother: ["Mother's mother", 'الجدة لأم', 'f', 'one'],
    fullBrother: ['Full brother', 'الأخ الشقيق', 'm'],
    fullSister: ['Full sister', 'الأخت الشقيقة', 'f'],
    patBrother: ['Paternal half-brother', 'الأخ لأب', 'm'],
    patSister: ['Paternal half-sister', 'الأخت لأب', 'f'],
    matBrother: ['Maternal half-brother', 'الأخ لأم', 'm'],
    matSister: ['Maternal half-sister', 'الأخت لأم', 'f'],
    fullNephew: ["Full brother's son", 'ابن الأخ الشقيق', 'm'],
    patNephew: ["Paternal brother's son", 'ابن الأخ لأب', 'm'],
    fullUncle: ['Paternal uncle (full)', 'العم الشقيق', 'm'],
    patUncle: ["Father's paternal half-brother", 'العم لأب', 'm'],
    fullCousin: ["Full paternal uncle's son", 'ابن العم الشقيق', 'm'],
    patCousin: ["Half paternal uncle's son", 'ابن العم لأب', 'm']
  };
  var ORDER = Object.keys(PEOPLE);

  /* evidence for each kind of share: keys into DATA (Q = Qurʾān verse, H = hadith) */
  var EV = {
    spouse: ['Q:4:12'],
    children: ['Q:4:11'],
    parents: ['Q:4:11'],
    grandmother: [],
    sisters: ['Q:4:176'],
    maternal: ['Q:4:12'],
    residue: ['H:bukhari:6732'],
    withDaughters: ['H:bukhari:6736'],
    radd: ['Q:8:75'],
    umariyyah: ['Q:4:11']
  };

  /* ---------------- the estate ---------------- */
  /* how finely the money is divided: 2 for pence, 3 for the fils of Kuwait or Jordan, 0 where there is nothing smaller */
  var digits = 2;
  function money(x, d) {
    /* to the smallest unit as BigInt; accepts numbers or strings like "1,250.50" */
    if (d === undefined) d = digits;
    var s = String(x === undefined || x === null ? 0 : x).replace(/[,\s]/g, '');
    if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '-') return 0n;
    var neg = s[0] === '-';
    if (neg) s = s.slice(1);
    var p = s.split('.');
    var c = BigInt(p[0] || '0') * 10n ** BigInt(d) + BigInt(((p[1] || '') + '000').slice(0, d) || '0');
    return neg ? -c : c;
  }
  /* An amount as a person writes it, as plain digits with a point: "1.250,50", "1,250.50", "1250,5", "١٬٢٥٠٫٥".
     comma: a land where the comma is the decimal mark. part: never thousands (a percentage). */
  function amount(x, d, comma, part) {
    if (d === undefined) d = digits;
    var s = String(x === undefined || x === null ? '' : x)
        .replace(/[٠-٩]/g, function (c) {
          return c.charCodeAt(0) - 1632;
        })
        .replace(/[۰-۹]/g, function (c) {
          return c.charCodeAt(0) - 1776;
        })
        .replace(/،/g, ',')
        .replace(/[^\d.,٫]/g, ''),
      dot = s.split('.').length - 1,
      com = s.split(',').length - 1,
      at = s.indexOf('٫');
    if (at < 0 && dot && com) {
      at = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
      if (s.indexOf(s[at]) !== at) at = -1;
    } else if (at < 0 && dot + com === 1) {
      at = dot ? s.indexOf('.') : s.indexOf(',');
      var after = s.length - at - 1,
        /* three digits after the only mark: thousands, unless that is how the land writes a decimal */
        whole = dot ? comma && d !== 3 : !comma || d !== 3;
      if (!part && /[1-9]/.test(s.slice(0, at)) && (after === 3 ? whole || !d : after > 3 && !dot && !comma)) at = -1;
    }
    if (at < 0) return s.replace(/\D/g, '');
    var b = s
      .slice(at + 1)
      .replace(/\D/g, '')
      .slice(0, d);
    return (s.slice(0, at).replace(/\D/g, '') || '0') + (b ? '.' + b : '');
  }
  function settle(e) {
    /* e = { assets, funeral, debts, allahDebts, bequest, bequestConsent, allah, short, whole }, money in major units */
    var gross = money(e.assets),
      funeral = money(e.funeral),
      debts = money(e.debts),
      allah = money(e.allahDebts),
      out = { gross: gross, notes: [] };
    if (gross < 0n) gross = 0n;
    out.funeral = funeral > gross ? gross : funeral;
    var left = gross - out.funeral;
    /* debts to people and debts to Allah (unpaid zakāh, a vow, an obligatory ḥajj) are both binding on the estate
       (al-Bukhārī 1852: Allah's debt is no less due). When it cannot pay them all: in proportion (e.short 'equal', the
       Ḥanbalīs); Allah's first ('allah', the Shāfiʿīs); people's first ('people', the Ḥanafīs and Mālikīs).
       e.allah 'third': the Ḥanafīs pay what is owed to Allah only if it was willed, and so within the third. */
    var willed = e.allah === 'third' ? allah : 0n,
      owed;
    if (willed) allah = 0n;
    owed = debts + allah;
    if (owed <= left) {
      out.debts = debts;
      out.allahDebts = allah;
    } else {
      out.short = true;
      if (e.short === 'allah') {
        out.allahDebts = allah < left ? allah : left;
        out.debts = left - out.allahDebts;
      } else if (e.short === 'people') {
        out.debts = debts < left ? debts : left;
        out.allahDebts = left - out.debts;
      } else {
        out.debts = owed > 0n ? (left * debts) / owed : 0n;
        out.allahDebts = left - out.debts;
        out.prorata = true;
      }
    }
    left -= out.debts + out.allahDebts;
    out.insolvent = debts + allah + funeral > gross;
    out.afterDebts = left;
    /* with no heir at all the whole may be left by will (e.whole: the Ḥanafīs and Ḥanbalīs) */
    var third = e.whole ? left : left / 3n,
      req = money(e.bequest) + willed;
    out.third = third;
    out.bequestAsked = req;
    out.willed = willed;
    if (req > left) req = left;
    if (req > third && !e.bequestConsent) {
      out.bequest = third;
      out.bequestCut = true;
    } else out.bequest = req;
    out.net = left - out.bequest;
    return out;
  }

  /* ---------------- the shares ---------------- */
  /* c: counts by key; sex of the deceased 'm' or 'f'; opts as above.
     Returns { groups:[{key,count,kind,share(F),each(F),why,ev}], blocked:[{key,by,why}], base, awl, radd, notes } */
  function solve(c0, sex, opts) {
    opts = opts || {};
    var gfView = opts.grandfather === 'zayd' || opts.grandfather === 'egypt' ? opts.grandfather : 'father';
    var c = {};
    ORDER.forEach(function (k) {
      var v = Math.max(0, Math.floor(+(c0 || {})[k] || 0));
      if (PEOPLE[k][3] === 'one') v = Math.min(v, 1);
      if (k === 'wife') v = Math.min(v, 4);
      c[k] = v;
    });
    if (sex === 'f') c.wife = 0;
    else c.husband = 0;
    var raw = {};
    ORDER.forEach(function (k) {
      raw[k] = c[k];
    });
    var malik = false;
    var settled = false; /* the akdariyyah fixes every share itself */

    var blocked = [],
      notes = [];
    function block(k, by, why) {
      if (c[k]) blocked.push({ key: k, count: c[k], by: by, why: why });
      c[k] = 0;
    }

    /* ---- exclusion (ḥajb) ---- */
    if (c.son) block('sonSon', ['son'], 'A son excludes his own sons and his nephews through his brothers.');
    if (c.son) block('sonDaughter', ['son'], 'A son excludes the daughters of sons.');
    if (c.daughter >= 2 && !c.sonSon)
      block(
        'sonDaughter',
        ['daughter'],
        'Two or more daughters complete the two-thirds, and no son of a son is with them to make them residuaries.'
      );
    if (c.father) block('grandfather', ['father'], 'The father excludes the grandfather.');
    if (c.mother) block('gmMother', ['mother'], 'The mother excludes every grandmother.');
    if (c.mother) block('gmFather', ['mother'], 'The mother excludes every grandmother.');
    if (c.father && !opts.gmWithFather)
      block('gmFather', ['father'], 'The father excludes his own mother (the view of the majority).');
    var maleDesc = c.son + c.sonSon > 0,
      femDesc = c.daughter + c.sonDaughter > 0,
      anyDesc = maleDesc || femDesc;
    var gfBlocksSiblings = c.grandfather && gfView === 'father';
    ['fullBrother', 'fullSister', 'patBrother', 'patSister'].forEach(function (k) {
      if (maleDesc) block(k, [c.son ? 'son' : 'sonSon'], 'A son, or a son of a son, excludes brothers and sisters.');
      else if (c.father) block(k, ['father'], 'The father excludes brothers and sisters.');
      else if (gfBlocksSiblings)
        block(
          k,
          ['grandfather'],
          'The grandfather takes the father’s place and excludes brothers and sisters (the view of Abū Bakr and Ibn ʿAbbās).'
        );
    });
    ['matBrother', 'matSister'].forEach(function (k) {
      if (anyDesc)
        block(
          k,
          ['descendants'],
          'Any child or child of a son excludes maternal brothers and sisters (an-Nisāʾ 4:12: kalālah).'
        );
      else if (c.father) block(k, ['father'], 'The father excludes maternal brothers and sisters.');
      else if (c.grandfather) block(k, ['grandfather'], 'The grandfather excludes maternal brothers and sisters.');
    });
    /* sisters with female descendants become residuaries (ʿaṣabah maʿa al-ghayr) and rank as a brother would */
    var fullSisAsaba = c.fullSister && !c.fullBrother && femDesc && !(c.grandfather && gfView === 'zayd');
    if (c.fullBrother)
      block('patBrother', ['fullBrother'], 'A full brother excludes paternal half-brothers and half-sisters.');
    if (c.fullBrother)
      block('patSister', ['fullBrother'], 'A full brother excludes paternal half-brothers and half-sisters.');
    if (fullSisAsaba) {
      block(
        'patBrother',
        ['fullSister'],
        'A full sister who takes the residue with daughters ranks as a full brother and excludes paternal half-siblings.'
      );
      block(
        'patSister',
        ['fullSister'],
        'A full sister who takes the residue with daughters ranks as a full brother and excludes paternal half-siblings.'
      );
    }
    if (c.fullSister >= 2 && !c.patBrother && !femDesc && !(c.grandfather && gfView === 'zayd'))
      block(
        'patSister',
        ['fullSister'],
        'Two or more full sisters complete the two-thirds, and no paternal half-brother is with them.'
      );
    /* the more distant agnates, in order */
    var AG = ['fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin'];
    var nearer = ['son', 'sonSon', 'father', 'grandfather', 'fullBrother', 'patBrother'];
    var patSisAsaba = c.patSister && !c.patBrother && femDesc && !fullSisAsaba && !(c.grandfather && gfView === 'zayd');
    AG.forEach(function (k, i) {
      if (!c[k]) return;
      var by = nearer.concat(AG.slice(0, i)).filter(function (x) {
        return c[x];
      });
      if (fullSisAsaba) by.push('fullSister');
      if (patSisAsaba) by.push('patSister');
      if (by.length) block(k, by, 'A nearer residuary takes precedence (al-Bukhārī 6732: "to the nearest male").');
    });

    maleDesc = c.son + c.sonSon > 0;
    femDesc = c.daughter + c.sonDaughter > 0;
    anyDesc = maleDesc || femDesc;
    var siblingsAll = 0;
    ['fullBrother', 'fullSister', 'patBrother', 'patSister', 'matBrother', 'matSister'].forEach(function (k) {
      siblingsAll += +(c0 || {})[k] || 0;
    });

    /* ---- fixed shares (furūḍ) ---- */
    var G = []; /* {key,count,kind:'fard'|'asaba'|'fard+asaba', share(F), w (weight per head for 2:1), why, ev} */
    function fard(k, f, why, ev) {
      G.push({ key: k, count: c[k], kind: 'fard', fard: f, share: f, why: why, ev: ev });
    }
    var spouse = null;
    if (c.husband) {
      spouse = 'husband';
      fard(
        'husband',
        anyDesc ? F(1, 4) : F(1, 2),
        anyDesc ? 'A quarter, because the deceased left a child.' : 'A half, because the deceased left no child.',
        EV.spouse
      );
    }
    if (c.wife) {
      spouse = 'wife';
      fard(
        'wife',
        anyDesc ? F(1, 8) : F(1, 4),
        (anyDesc ? 'An eighth' : 'A quarter') +
          (c.wife > 1 ? ', shared equally between the wives' : '') +
          (anyDesc ? ', because the deceased left a child.' : ', because the deceased left no child.'),
        EV.spouse
      );
    }
    var umariyyah = false;
    if (c.mother) {
      if (anyDesc || siblingsAll >= 2)
        fard(
          'mother',
          F(1, 6),
          anyDesc
            ? 'A sixth, because the deceased left a child.'
            : 'A sixth, because the deceased left two or more brothers or sisters (even when they themselves are excluded).',
          EV.parents
        );
      else if (c.father && spouse) {
        umariyyah = true; /* set below once the spouse's share is known */
        fard(
          'mother',
          Z,
          'A third of what remains after the spouse’s share (the ʿUmariyyatān: the ruling of ʿUmar, agreed by the Companions, so that the father takes twice the mother).',
          EV.umariyyah
        );
      } else
        fard(
          'mother',
          F(1, 3),
          'A third, because the deceased left no child and fewer than two brothers or sisters.',
          EV.parents
        );
    }
    var gms = c.gmFather + c.gmMother;
    if (gms) {
      if (c.gmFather)
        fard(
          'gmFather',
          F(1, 6 * gms),
          gms > 1 ? 'The grandmothers share a sixth.' : 'A sixth (the Companions agreed on it for a grandmother).',
          EV.grandmother
        );
      if (c.gmMother)
        fard(
          'gmMother',
          F(1, 6 * gms),
          gms > 1 ? 'The grandmothers share a sixth.' : 'A sixth (the Companions agreed on it for a grandmother).',
          EV.grandmother
        );
    }
    /* father and grandfather */
    var parentKey = c.father ? 'father' : c.grandfather ? 'grandfather' : null;
    var zaydCase =
      c.grandfather &&
      !c.father &&
      gfView !== 'father' &&
      c.fullBrother + c.fullSister + c.patBrother + c.patSister > 0 &&
      !maleDesc;
    if (parentKey && !zaydCase) {
      if (maleDesc)
        fard(parentKey, F(1, 6), 'A sixth, because the deceased left a son (or a son of a son).', EV.parents);
      else if (femDesc)
        G.push({
          key: parentKey,
          count: 1,
          kind: 'fard+asaba',
          fard: F(1, 6),
          share: F(1, 6),
          why: 'A sixth, and the residue after the other shares, because the deceased left only daughters.',
          ev: EV.parents.concat(EV.residue)
        });
    }
    /* under Zayd's method the sisters are not sharers beside him; under the other they are */
    var noFard = zaydCase && gfView === 'zayd';
    /* daughters */
    if (c.daughter && !c.son)
      fard(
        'daughter',
        c.daughter === 1 ? F(1, 2) : F(2, 3),
        c.daughter === 1 ? 'A half: one daughter alone.' : 'Two-thirds, shared by the daughters.',
        EV.children
      );
    /* son's daughters */
    if (c.sonDaughter && !c.sonSon) {
      if (!c.daughter)
        fard(
          'sonDaughter',
          c.sonDaughter === 1 ? F(1, 2) : F(2, 3),
          'They take the place of daughters when there is none: ' + (c.sonDaughter === 1 ? 'a half.' : 'two-thirds.'),
          EV.children
        );
      else if (c.daughter === 1)
        fard(
          'sonDaughter',
          F(1, 6),
          'A sixth, completing the two-thirds with the one daughter (al-Bukhārī 6736).',
          EV.withDaughters
        );
    }
    /* sisters as sharers (not with a brother, not with daughters, not with the grandfather under Zayd's method) */
    if (c.fullSister && !c.fullBrother && !femDesc && !noFard)
      fard(
        'fullSister',
        c.fullSister === 1 ? F(1, 2) : F(2, 3),
        c.fullSister === 1
          ? 'A half: one sister alone (an-Nisāʾ 4:176).'
          : 'Two-thirds, shared by the sisters (an-Nisāʾ 4:176).',
        EV.sisters
      );
    if (c.patSister && !c.patBrother && !femDesc && !noFard) {
      if (!c.fullSister)
        fard(
          'patSister',
          c.patSister === 1 ? F(1, 2) : F(2, 3),
          'They take the place of full sisters when there is none: ' + (c.patSister === 1 ? 'a half.' : 'two-thirds.'),
          EV.sisters
        );
      else if (c.fullSister === 1)
        fard('patSister', F(1, 6), 'A sixth, completing the two-thirds with the one full sister.', EV.sisters);
    }
    /* maternal siblings: equal shares, male and female alike */
    var mats = c.matBrother + c.matSister;
    if (mats) {
      var mf = mats === 1 ? F(1, 6) : F(1, 3);
      ['matBrother', 'matSister'].forEach(function (k) {
        if (c[k])
          G.push({
            key: k,
            count: c[k],
            kind: 'fard',
            fard: mul(mf, F(c[k], mats)),
            share: mul(mf, F(c[k], mats)),
            why:
              mats === 1
                ? 'A sixth (an-Nisāʾ 4:12).'
                : 'They share a third equally, men and women alike (an-Nisāʾ 4:12).',
            ev: EV.maternal,
            equal: true
          });
      });
    }
    if (umariyyah) {
      var sp = G.filter(function (g) {
        return g.key === spouse;
      })[0].share;
      var m = G.filter(function (g) {
        return g.key === 'mother';
      })[0];
      m.fard = m.share = mul(F(1, 3), sub(ONE, sp));
    }

    /* ---- the residue (taʿṣīb) ---- */
    function fixedSum() {
      return G.reduce(function (s, g) {
        return g.kind === 'asaba' ? s : add(s, g.fard);
      }, Z);
    }
    var asaba = null; /* {members:[[key, weight]], why, ev} */
    function pair(m, f, why, ev) {
      var mem = [];
      if (c[m]) mem.push([m, 2]);
      if (c[f]) mem.push([f, 1]);
      asaba = { members: mem, why: why, ev: ev };
    }
    if (c.son)
      pair(
        'son',
        'daughter',
        c.daughter ? 'The residue, a son taking twice a daughter (an-Nisāʾ 4:11).' : 'The residue.',
        EV.children
      );
    else if (c.sonSon)
      pair(
        'sonSon',
        'sonDaughter',
        c.sonDaughter ? 'The residue, a son’s son taking twice a son’s daughter.' : 'The residue.',
        EV.children.concat(EV.residue)
      );
    else if (parentKey && !zaydCase) {
      if (!maleDesc)
        asaba = { members: [[parentKey, 1]], why: femDesc ? null : 'The residue.', ev: EV.residue, attach: femDesc };
    } else if (zaydCase) asaba = { zayd: true };
    else if (c.fullBrother)
      pair(
        'fullBrother',
        'fullSister',
        c.fullSister ? 'The residue, a brother taking twice a sister (an-Nisāʾ 4:176).' : 'The residue.',
        EV.sisters.concat(EV.residue)
      );
    else if (fullSisAsaba)
      asaba = {
        members: [['fullSister', 1]],
        why: 'The residue: sisters with daughters take what is left (al-Bukhārī 6736).',
        ev: EV.withDaughters
      };
    else if (c.patBrother)
      pair(
        'patBrother',
        'patSister',
        c.patSister ? 'The residue, a brother taking twice a sister.' : 'The residue.',
        EV.sisters.concat(EV.residue)
      );
    else if (patSisAsaba)
      asaba = {
        members: [['patSister', 1]],
        why: 'The residue: sisters with daughters take what is left (al-Bukhārī 6736).',
        ev: EV.withDaughters
      };
    else
      AG.some(function (k) {
        if (c[k]) {
          asaba = {
            members: [[k, 1]],
            why: 'The residue, as the nearest male relative through the father (al-Bukhārī 6732).',
            ev: EV.residue
          };
          return true;
        }
      });
    /* a son's daughter alongside a son's son also shares in his residue; with one daughter (½) the son's son and
       his sisters take the rest; with 2+ daughters likewise (they are not excluded when he is with them) */

    /* ---- the grandfather with brothers and sisters, by Zayd's method ---- */
    if (asaba && asaba.zayd) {
      if (gfView === 'zayd') solveZayd();
      else solveEgypt();
    }

    /* Egyptian Law 77/1943, 22. Those who are kept from it by a nearer one are not counted against him. */
    function solveEgypt() {
      var rest = sub(ONE, fixedSum()),
        mem = [];
      if (c.fullBrother) {
        mem.push(['fullBrother', 2]);
        if (c.fullSister) mem.push(['fullSister', 1]);
      } else if (fullSisAsaba) mem.push(['fullSister', 1]);
      else if (c.patBrother) {
        mem.push(['patBrother', 2]);
        if (c.patSister) mem.push(['patSister', 1]);
      } else if (patSisAsaba) mem.push(['patSister', 1]);
      var heads = mem.reduce(function (t, m) {
          return t + c[m[0]] * m[1];
        }, 0),
        share = mem.length ? div(mul(rest, F(2)), F(2 + heads)) : rest,
        least = cmp(share, F(1, 6)) < 0,
        his = least ? F(1, 6) : share,
        left = sub(rest, his);
      G.push({
        key: 'grandfather',
        count: 1,
        kind: least ? 'fard' : 'asaba',
        fard: his,
        share: his,
        why: least
          ? 'A sixth: the least he can take.'
          : mem.length
            ? 'He shares as a brother (Egyptian Law 77/1943, 22).'
            : 'What the sisters’ fixed shares leave (Egyptian Law 77/1943, 22).',
        ev: EV.parents
      });
      if (cmp(left, Z) > 0) distribute(mem, left, 'They share what is left with the grandfather.', EV.sisters);
      else
        mem.forEach(function (m) {
          blocked.push({
            key: m[0],
            count: c[m[0]],
            by: ['grandfather'],
            why: 'Nothing remains for them after the grandfather’s sixth.'
          });
          c[m[0]] = 0;
        });
      asaba = null;
    }

    function solveZayd() {
      /* sharers other than siblings already in G (spouse, mother, grandmothers, daughters, son's daughters) */
      var fixed = fixedSum();
      var rest = sub(ONE, fixed);
      var fb = c.fullBrother,
        fs = c.fullSister,
        pb = raw.patBrother,
        ps = raw.patSister;
      var heads = 2 * (fb + pb) + (fs + ps); /* muʿādah: paternal siblings are counted against the grandfather */
      var share = div(mul(rest, F(2)), F(2 + heads)); /* muqāsamah: he shares as a brother */
      var opts3 = [['sharing as a brother', share]];
      var hasSharers = cmp(fixed, Z) > 0;
      if (hasSharers) {
        opts3.push(['a third of the remainder', mul(rest, F(1, 3))]);
        opts3.push(['a sixth of the whole', F(1, 6)]);
      } else opts3.push(['a third of the whole', F(1, 3)]);
      var best = opts3[0];
      opts3.forEach(function (o) {
        if (cmp(o[1], best[1]) > 0) best = o;
      });
      /* Mālik's exception: without the grandfather the maternal siblings would have taken the third and a brother nothing;
         it is he who keeps them from it, so it is his */
      if (
        opts.malikiyyah &&
        c.husband &&
        (c.mother || gms) &&
        !femDesc &&
        fb + pb &&
        raw.matBrother + raw.matSister > 1
      ) {
        G.push({
          key: 'grandfather',
          count: 1,
          kind: 'asaba',
          fard: rest,
          share: rest,
          why: 'All that is left: he keeps the maternal siblings from it, and the brothers would have had nothing (the mālikiyyah).',
          ev: EV.parents,
          malik: true
        });
        ['fullBrother', 'fullSister', 'patBrother', 'patSister'].forEach(function (k) {
          if (c[k])
            blocked.push({
              key: k,
              count: c[k],
              by: ['grandfather'],
              why: 'The grandfather takes what is left (the mālikiyyah; Moroccan Family Code 362 and 363).'
            });
          c[k] = 0;
        });
        asaba = null;
        malik = true;
        return;
      }
      /* the akdariyyah: husband, mother, grandfather and one sister, nothing left for the grandfather */
      var akdar =
        c.husband &&
        c.mother &&
        !c.wife &&
        fs + ps === 1 &&
        fb + pb === 0 &&
        !femDesc &&
        !gms &&
        !mats &&
        cmp(rest, F(1, 6)) === 0;
      if (akdar) {
        notes.push(
          'The akdariyyah: the sister is given her half and the grandfather his sixth, the case rises from 6 to 9, then the two pool their shares and divide them, he twice her (Zayd ibn Thābit).'
        );
        var sisKey = fs ? 'fullSister' : 'patSister';
        var pool = F(4, 9); /* 1/6 + 1/2 at ʿawl 9: 1 + 3 = 4 of 9 */
        G.forEach(function (g) {
          g.share = mul(g.fard, F(6, 9));
        });
        G.push({
          key: 'grandfather',
          count: 1,
          kind: 'fard+asaba',
          fard: F(1, 6),
          share: mul(pool, F(2, 3)),
          why: 'His sixth and her half are pooled and divided, he taking twice her share (the akdariyyah).',
          ev: EV.parents
        });
        G.push({
          key: sisKey,
          count: 1,
          kind: 'fard+asaba',
          fard: F(1, 2),
          share: mul(pool, F(1, 3)),
          why: 'Her half and his sixth are pooled and divided, she taking half his share (the akdariyyah).',
          ev: EV.sisters
        });
        asaba = null;
        settled = true;
        return 'akdar';
      }
      if (cmp(rest, F(1, 6)) <= 0) {
        /* nothing (or less than a sixth) is left: he still takes his sixth, by ʿawl if needed; siblings fall */
        G.push({
          key: 'grandfather',
          count: 1,
          kind: 'fard',
          fard: F(1, 6),
          share: F(1, 6),
          why: 'A sixth: the least he can take.',
          ev: EV.parents
        });
        ['fullBrother', 'fullSister', 'patBrother', 'patSister'].forEach(function (k) {
          if (c[k])
            blocked.push({
              key: k,
              count: c[k],
              by: ['grandfather'],
              why: 'Nothing remains for them after the grandfather’s sixth (Zayd’s method).'
            });
          c[k] = 0;
        });
        asaba = null;
        return;
      }
      var gfShare = best[1];
      notes.push(
        'The grandfather takes the best for him of ' +
          opts3
            .map(function (o) {
              return o[0];
            })
            .join(', ') +
          ': here ' +
          best[0] +
          ' (Zayd’s method).'
      );
      G.push({
        key: 'grandfather',
        count: 1,
        kind: best[0] === 'sharing as a brother' ? 'asaba' : 'fard',
        fard: gfShare,
        share: gfShare,
        why: 'He takes ' + best[0] + ', the best for him (Zayd ibn Thābit).',
        ev: EV.parents
      });
      var left = sub(rest, gfShare);
      /* what is left goes to the siblings: full siblings first; paternal siblings take only what full sisters leave */
      var mem = [];
      if (fb) {
        if (fb) mem.push(['fullBrother', 2]);
        if (fs) mem.push(['fullSister', 1]);
        distribute(
          mem,
          left,
          'With the grandfather, the brothers and sisters share what he leaves, a brother twice a sister.',
          EV.sisters
        );
        blocked.forEach(function (b) {
          if (b.key === 'patBrother' || b.key === 'patSister')
            b.why = 'Counted against the grandfather (muʿādah), then excluded by the full brother.';
        });
      } else if (fs) {
        var cap = fs === 1 ? F(1, 2) : F(2, 3);
        var fsTake = cmp(left, cap) > 0 && pb + ps ? cap : left;
        G.push({
          key: 'fullSister',
          count: fs,
          kind: 'asaba',
          fard: fsTake,
          share: fsTake,
          why:
            pb + ps
              ? 'Full sisters take up to their share from what the grandfather leaves; the paternal siblings were counted against him and take any surplus (muʿādah).'
              : 'The sisters share what the grandfather leaves.',
          ev: EV.sisters
        });
        var surplus = sub(left, fsTake);
        if (cmp(surplus, Z) > 0) {
          mem = [];
          if (pb) mem.push(['patBrother', 2]);
          if (ps) mem.push(['patSister', 1]);
          distribute(mem, surplus, 'What the full sisters leave after their share (muʿādah).', EV.sisters);
        } else
          ['patBrother', 'patSister'].forEach(function (k) {
            if (c[k])
              blocked.push({
                key: k,
                count: c[k],
                by: ['fullSister'],
                why: 'Counted against the grandfather (muʿādah); nothing is left for them.'
              });
            c[k] = 0;
          });
      } else {
        if (pb) mem.push(['patBrother', 2]);
        if (ps) mem.push(['patSister', 1]);
        distribute(
          mem,
          left,
          'With the grandfather, the brothers and sisters share what he leaves, a brother twice a sister.',
          EV.sisters
        );
      }
      asaba = null;
    }
    function distribute(mem, amount, why, ev) {
      var w = mem.reduce(function (s, m) {
        return s + c[m[0]] * m[1];
      }, 0);
      mem.forEach(function (m) {
        var f = mul(amount, F(c[m[0]] * m[1], w));
        G.push({ key: m[0], count: c[m[0]], kind: 'asaba', fard: f, share: f, why: why, ev: ev, weight: m[1] });
      });
    }

    /* ---- base, ʿawl, residue, radd ---- */
    var awl = null,
      radd = null,
      treasury = null,
      mushtarakah = false;
    var fixedG = G.filter(function (g) {
      return g.kind !== 'asaba';
    });
    var total = fixedSum();
    var base = fixedG.reduce(function (b, g) {
      return lcm(b, g.fard.d);
    }, 1n);
    if (settled) awl = { from: 6n, to: 9n };
    else if (cmp(total, ONE) > 0) {
      /* ʿawl: every fixed share is reduced in proportion */
      awl = { from: base, to: (total.n * base) / total.d };
      G.forEach(function (g) {
        if (g.kind !== 'asaba') g.share = div(g.fard, total);
      });
      if (asaba && asaba.members) {
        if (!asaba.attach)
          asaba.members.forEach(function (m) {
            if (c[m[0]])
              blocked.push({
                key: m[0],
                count: c[m[0]],
                by: ['sharers'],
                why: 'The fixed shares take the whole estate; nothing is left for the residuaries.'
              });
          });
        asaba = null;
      }
    }
    var restAll = sub(
      ONE,
      G.reduce(function (s, g) {
        return add(s, g.share);
      }, Z)
    );
    /* the mushtarakah (Ḥimāriyyah) */
    if (
      asaba &&
      asaba.members &&
      asaba.members[0][0] === 'fullBrother' &&
      cmp(restAll, Z) === 0 &&
      mats >= 2 &&
      c.husband &&
      (c.mother || gms)
    ) {
      if (opts.mushtarakah === 'share') {
        mushtarakah = true;
        notes.push(
          'The mushtarakah: the full brothers and sisters share the maternal third with the maternal siblings as if all were sons of the mother, equally (the ruling of ʿUmar and Zayd).'
        );
        var heads = mats + c.fullBrother + c.fullSister;
        G = G.filter(function (g) {
          return g.key !== 'matBrother' && g.key !== 'matSister';
        });
        ['matBrother', 'matSister', 'fullBrother', 'fullSister'].forEach(function (k) {
          if (c[k])
            G.push({
              key: k,
              count: c[k],
              kind: 'fard',
              fard: F(c[k], 3 * heads),
              share: F(c[k], 3 * heads),
              why: 'They share the third equally, all counted as children of the mother (the mushtarakah).',
              ev: EV.maternal,
              equal: true
            });
        });
        asaba = null;
      } else
        notes.push(
          'The mushtarakah: nothing remains for the full brothers after the shares, so they take nothing (the ruling of Abū Bakr and ʿAlī). ʿUmar and Zayd had them share the maternal third; that view can be chosen in the settings of the estate.'
        );
    }
    if (asaba && asaba.members) {
      if (cmp(restAll, Z) > 0) {
        if (asaba.attach) {
          var pg = G.filter(function (g) {
            return g.key === asaba.members[0][0];
          })[0];
          pg.share = add(pg.share, restAll);
          pg.residue = restAll;
        } else {
          var w = asaba.members.reduce(function (s, m) {
            return s + c[m[0]] * m[1];
          }, 0);
          asaba.members.forEach(function (m) {
            var f = mul(restAll, F(c[m[0]] * m[1], w));
            G.push({
              key: m[0],
              count: c[m[0]],
              kind: 'asaba',
              fard: f,
              share: f,
              why: asaba.why || 'The residue.',
              ev: asaba.ev,
              weight: m[1]
            });
          });
        }
      } else if (!asaba.attach)
        asaba.members.forEach(function (m) {
          if (c[m[0]])
            blocked.push({
              key: m[0],
              count: c[m[0]],
              by: ['sharers'],
              why: 'The fixed shares take the whole estate; nothing is left for the residuaries.'
            });
        });
    }
    restAll = sub(
      ONE,
      G.reduce(function (s, g) {
        return add(s, g.share);
      }, Z)
    );
    if (cmp(restAll, Z) > 0) {
      var raddTo = G.filter(function (g) {
        return g.key !== 'husband' && g.key !== 'wife';
      });
      if (raddTo.length && opts.radd !== false) {
        /* radd: the remainder returns to the sharers (not the spouse) in proportion to their shares */
        var every = opts.raddSpouse === 'all';
        if (every) raddTo = G.slice();
        var spG = G.filter(function (g) {
          return g.key === 'husband' || g.key === 'wife';
        });
        var spShare = spG.length && !every ? spG[0].share : Z;
        var rs = raddTo.reduce(function (s, g) {
          return add(s, g.share);
        }, Z);
        raddTo.forEach(function (g) {
          g.share = mul(sub(ONE, spShare), div(g.share, rs));
          g.radd = true;
        });
        radd = {
          to: raddTo.map(function (g) {
            return g.key;
          }),
          spouse: !!spG.length,
          all: every
        };
      } else if (G.length && !raddTo.length && opts.raddSpouse !== false) {
        G[0].share = ONE;
        G[0].radd = true;
        radd = { to: [G[0].key], spouseOnly: true };
        notes.push(
          'No other heir: the remainder returns to the spouse. Classically it went to the extended relatives (dhawū al-arḥām) or the public treasury (bayt al-māl); where no treasury is run on the Sharīʿah, many later scholars return it to the spouse. If the deceased has extended relatives (a daughter’s children, a sister’s children, maternal uncles and aunts), ask a scholar before dividing.'
        );
      } else {
        treasury = restAll;
        notes.push(
          G.length
            ? 'The remainder goes to the extended relatives (dhawū al-arḥām), nearest first, or, if there are none, to the Muslims’ public treasury (bayt al-māl) or its lawful equivalent. Ask a scholar how to divide it among them.'
            : 'There is no heir by share or residue: the estate goes to the extended relatives (dhawū al-arḥām), nearest first, or, if there are none, to the Muslims’ public treasury. Ask a scholar how to divide it among them.'
        );
      }
    }

    /* merge groups of the same key (a father with a sixth and a residue stays one line) */
    var by = {};
    var groups = [];
    G.forEach(function (g) {
      if (!g.count) return;
      if (by[g.key]) {
        by[g.key].share = add(by[g.key].share, g.share);
        return;
      }
      by[g.key] = g;
      groups.push(g);
    });
    groups.sort(function (a, b) {
      return ORDER.indexOf(a.key) - ORDER.indexOf(b.key);
    });
    groups.forEach(function (g) {
      /* per head: equal shares among those of one kind (a son twice a daughter is already in the group split) */
      g.each = div(g.share, F(g.count));
    });

    /* the final base (taṣḥīḥ): the least number that gives everyone a whole number of parts */
    var fin = groups.reduce(function (b, g) {
      return lcm(b, g.each.d);
    }, 1n);
    if (treasury) fin = lcm(fin, treasury.d);
    groups.forEach(function (g) {
      g.parts = (g.share.n * fin) / g.share.d;
      g.partsEach = (g.each.n * fin) / g.each.d;
    });
    var sum = groups.reduce(function (s, g) {
      return add(s, g.share);
    }, treasury || Z);
    return {
      groups: groups,
      blocked: blocked,
      notes: notes,
      base: base,
      awl: awl,
      radd: radd,
      treasury: treasury,
      malikiyyah: malik,
      final: fin,
      mushtarakah: mushtarakah,
      umariyyah: umariyyah,
      ok: cmp(sum, ONE) === 0 || (!groups.length && !!treasury),
      sum: sum
    };
  }

  /* one sum among those owed it, in proportion, to the last unit */
  function among(total, owed) {
    var all = owed.reduce(function (t, x) {
      return t + x;
    }, 0n);
    if (all <= 0n) return owed;
    if (total > all) total = all;
    var out = owed.map(function (x) {
        return (total * x) / all;
      }),
      left = out.reduce(function (t, x) {
        return t - x;
      }, total);
    owed
      .map(function (x, i) {
        return [(total * x) % all, i];
      })
      .sort(function (a, b) {
        return a[0] === b[0] ? a[1] - b[1] : a[0] < b[0] ? 1 : -1;
      })
      .forEach(function (x) {
        if (left > 0n) {
          out[x[1]] += 1n;
          left--;
        }
      });
    return out;
  }
  /* each share as a whole percentage, a hundred together */
  function percents(res) {
    var f = res.groups
        .map(function (g) {
          return [g.key, g.share];
        })
        .concat(res.treasury ? [['treasury', res.treasury]] : [], res.held ? [['held', res.held]] : []),
      d = f.reduce(function (b, x) {
        return lcm(b, x[1].d);
      }, 1n),
      n = among(
        100n,
        f.map(function (x) {
          return (100n * x[1].n * d) / x[1].d;
        })
      ),
      out = {};
    f.forEach(function (x, i) {
      out[x[0]] = x[1].n ? Number(n[i]) : null;
    });
    return out;
  }

  /* money for each person: floor, then the leftover minor units by largest remainder (ties: listed order) */
  function allocate(res, net) {
    net = BigInt(net);
    var rows = [];
    res.groups.forEach(function (g) {
      for (var i = 0; i < g.count; i++) rows.push({ key: g.key, i: i, f: g.each });
    });
    if (res.treasury) rows.push({ key: 'treasury', i: 0, f: res.treasury });
    if (res.held) rows.push({ key: 'held', i: 0, f: res.held });
    var used = 0n;
    rows.forEach(function (r) {
      var x = net * r.f.n;
      r.amt = x / r.f.d;
      r.rem = x % r.f.d;
      r.remF = F(r.rem, r.f.d);
      used += r.amt;
    });
    var left = net - used;
    var order = rows.slice().sort(function (a, b) {
      return -cmp(a.remF, b.remF);
    });
    for (var k = 0; left > 0n && k < order.length; k++, left--) order[k].amt += 1n;
    return rows;
  }

  /* ---------------- when something is not yet known ---------------- */
  /* A child not yet born, or an heir of whom there is no news: the estate is reckoned for everything that could turn out,
     each heir is given now the least that is theirs in all of it, and the rest is held until it is known.
     Unborn: none alive, one or two, boys or girls (Aḥmad and Muḥammad ibn al-Ḥasan hold for two: al-Mughnī; Ibn Bāz,
     fatwa 7922; Saudi law 240). Missing: alive, or dead before the deceased (Moroccan Family Code 326; Saudi law 238).
     un = { womb: 'child' | 'grand' | 'sib', lost: { key: how many of them } } */
  var WOMB = { child: ['son', 'daughter'], grand: ['sonSon', 'sonDaughter'], sib: ['fullBrother', 'fullSister'] };
  function hold(c0, sex, opts, un) {
    var cases = [c0 || {}],
      pair = WOMB[un && un.womb],
      lost = (un && un.lost) || {};
    function plus(c, k, n) {
      var o = Object.assign({}, c);
      o[k] = Math.max(0, (o[k] || 0) + n);
      return o;
    }
    Object.keys(lost).forEach(function (k) {
      var n = Math.min(lost[k], (c0 || {})[k] || 0),
        out = [];
      cases.forEach(function (c) {
        for (var i = 0; i <= n; i++) out.push(plus(c, k, -i));
      });
      cases = out;
    });
    if (pair)
      cases = cases.reduce(function (out, c) {
        return out.concat(
          [
            [0, 0],
            [1, 0],
            [0, 1],
            [2, 0],
            [1, 1],
            [0, 2]
          ].map(function (x) {
            return plus(plus(c, pair[0], x[0]), pair[1], x[1]);
          })
        );
      }, []);
    var all = cases.map(function (c) {
        return solve(c, sex, opts);
      }),
      groups = [],
      blocked = [],
      used = Z;
    ORDER.forEach(function (k) {
      var n = ((c0 || {})[k] || 0) - Math.min(lost[k] || 0, (c0 || {})[k] || 0),
        min = null,
        top = null,
        from = null;
      if (n < 1 || (k === 'wife' && sex === 'f') || (k === 'husband' && sex !== 'f')) return;
      n = PEOPLE[k][3] === 'one' ? 1 : k === 'wife' ? Math.min(n, 4) : n;
      all.forEach(function (r) {
        var g = r.groups.filter(function (x) {
            return x.key === k;
          })[0],
          e = g ? g.each : Z;
        if (!min || cmp(e, min) < 0) {
          min = e;
          from = g;
        }
        if (!top || cmp(e, top) > 0) top = e;
      });
      if (!top.n) {
        blocked.push(
          all[0].blocked.filter(function (b) {
            return b.key === k;
          })[0] || { key: k, count: n, by: ['descendants'], why: '' }
        );
        return;
      }
      used = add(used, mul(min, F(n)));
      groups.push({
        key: k,
        count: n,
        kind: from ? from.kind : 'wait',
        fard: from ? from.fard : Z,
        share: mul(min, F(n)),
        each: min,
        most: top,
        sure: cmp(min, top) === 0,
        why: '',
        ev: from ? from.ev : []
      });
    });
    var held = sub(ONE, used),
      fin = groups.reduce(function (b, g) {
        return lcm(b, g.each.d);
      }, held.d);
    groups.forEach(function (g) {
      g.parts = (g.share.n * fin) / g.share.d;
      g.partsEach = (g.each.n * fin) / g.each.d;
    });
    return {
      groups: groups,
      blocked: blocked,
      notes: [],
      base: fin,
      final: fin,
      awl: null,
      radd: null,
      treasury: null,
      held: held.n ? held : null,
      cases: cases.length,
      waiting: true,
      ok: true,
      sum: ONE
    };
  }

  /* ---------------- the schools, where they differ in what is reckoned here ----------------
     grandfather, mushtarakah, the father's mother, what is left over: al-Mughnī; islamqa.info 240582 and 496015.
     Mālikīs of today return what is over to the sharers (Moroccan Family Code 349, which leaves out no spouse), and so do
     the later Shāfiʿīs where there is no rightly run treasury (Mughnī al-Muḥtāj).
     A will for the whole where there is no heir: Dār al-Iftāʾ 22098. Debts to Allah: see settle(). */
  var SCHOOLS = {
    evidence: { grandfather: 'father', mushtarakah: 'none', short: 'equal', whole: true },
    hanafi: { grandfather: 'father', mushtarakah: 'none', allah: 'third', short: 'people', whole: true },
    maliki: { grandfather: 'zayd', mushtarakah: 'share', malikiyyah: true, short: 'people', whole: false },
    shafii: { grandfather: 'zayd', mushtarakah: 'share', short: 'allah', whole: false },
    hanbali: { grandfather: 'zayd', mushtarakah: 'none', gmWithFather: true, short: 'equal', whole: true }
  };
  Object.keys(SCHOOLS).forEach(function (k) {
    SCHOOLS[k] = Object.assign(
      { gmWithFather: false, radd: true, raddSpouse: true, malikiyyah: false, allah: 'estate' },
      SCHOOLS[k]
    );
  });
  function compare(c, sex, un) {
    var out = {};
    Object.keys(SCHOOLS).forEach(function (k) {
      out[k] = un ? hold(c, sex, SCHOOLS[k], un) : solve(c, sex, SCHOOLS[k]);
    });
    return out;
  }
  /* do two reckonings give everyone the same? */
  function same(a, b) {
    function f(r) {
      return (
        r.groups
          .map(function (g) {
            return g.key + str(g.share);
          })
          .join() +
        (r.treasury ? str(r.treasury) : '') +
        (r.held ? str(r.held) : '')
      );
    }
    return f(a) === f(b);
  }

  var api = {
    F: F,
    add: add,
    sub: sub,
    mul: mul,
    div: div,
    cmp: cmp,
    str: str,
    gcd: gcd,
    lcm: lcm,
    money: money,
    amount: amount,
    digits: function (d) {
      if (d !== undefined) digits = d;
      return digits;
    },
    settle: settle,
    solve: solve,
    hold: hold,
    compare: compare,
    same: same,
    SCHOOLS: SCHOOLS,
    allocate: allocate,
    among: among,
    percents: percents,
    PEOPLE: PEOPLE,
    ORDER: ORDER
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Mirath = api;
})(typeof window !== 'undefined' ? window : this);
