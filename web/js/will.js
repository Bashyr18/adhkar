/* The waṣiyyah's record: what is kept, how far it has come, and when it is spoken of on Today. It stays on this device, apart
   from everything else the app keeps: never in the plain backup, never in sync, never in search. Its pages are v-will.js,
   fetched when they are opened. */
(function () {
  'use strict';
  var A = window.A,
    KEY = 'adhkar.wasiyyah.v1',
    OTHER = 'adhkar.estate.v1',
    MOST = 40,
    PARTS = ['me', 'family', 'money', 'trusts', 'third', 'janazah', 'papers'];
  function blank() {
    return {
      v: 1,
      made: '',
      seen: '',
      none: {},
      name: '',
      sex: '',
      custodian: '',
      relation: '',
      phone: '',
      backup: '',
      guardian: '',
      fam: {},
      nm: {},
      sch: '',
      pt: {},
      womb: '',
      lost: {},
      non: {},
      id: '',
      from: null,
      cur: '',
      own: [],
      due: [],
      debts: [],
      allah: [],
      willed: false,
      funeral: '',
      trusts: [],
      third: [],
      consent: false,
      bury: '',
      wash: '',
      lead: '',
      wishes: '',
      docs: '',
      message: '',
      hint: ''
    };
  }
  /* the school followed ('' is that of the country), and where one's own choice may differ point by point */
  var SCHOOL = ['', 'evidence', 'hanafi', 'maliki', 'shafii', 'hanbali', 'own'],
    POINT = {
      grandfather: ['father', 'zayd', 'egypt'],
      mushtarakah: ['none', 'share'],
      gmWithFather: [false, true],
      radd: [true, false],
      raddSpouse: [true, false, 'all'],
      malikiyyah: [false, true],
      allah: ['estate', 'third'],
      short: ['equal', 'allah', 'people'],
      whole: [true, false]
    };
  function str(v, n) {
    return typeof v === 'string' ? v.slice(0, n || 4000) : '';
  }
  /* whatever was read, a file from elsewhere included, comes out in this shape and no other */
  function clean(x) {
    var b = blank();
    if (!x || typeof x !== 'object' || Array.isArray(x)) return b;
    Object.keys(b).forEach(function (k) {
      var v = x[k];
      if (k === 'v') return;
      if (k === 'fam' || k === 'lost' || k === 'non') {
        if (v && typeof v === 'object')
          Object.keys(v).forEach(function (p) {
            var n = Math.floor(+v[p]);
            if (/^[a-zA-Z]{3,14}$/.test(p) && n > 0) b[k][p] = Math.min(n, 30);
          });
      } else if (k === 'nm') {
        if (v && typeof v === 'object')
          Object.keys(v).forEach(function (p) {
            if (/^[a-zA-Z]{3,14}$/.test(p) && Array.isArray(v[p]))
              b.nm[p] = v[p].slice(0, 30).map(function (n) {
                return str(n, 60);
              });
          });
      } else if (k === 'pt') {
        Object.keys(POINT).forEach(function (p) {
          if (v && POINT[p].indexOf(v[p]) >= 0) b.pt[p] = v[p];
        });
      } else if (k === 'from') {
        if (v && typeof v === 'object' && /^\w{1,16}$/.test(v.id) && /^[a-zA-Z]{3,14}$/.test(v.k))
          b.from = { id: v.id, k: v.k, i: Math.max(0, Math.min(29, Math.floor(+v.i) || 0)) };
      } else if (k === 'none') {
        PARTS.forEach(function (p) {
          if (v && v[p]) b.none[p] = 1;
        });
      } else if (Array.isArray(b[k])) {
        if (Array.isArray(v))
          b[k] = v.slice(0, 200).map(function (i) {
            i = i || {};
            var o = { n: str(i.n, 120), v: str(i.v, 24) };
            if (k === 'trusts') {
              o.who = str(i.who, 120);
              o.at = str(i.at, 200);
            }
            if (k === 'third') o.u = i.u === '%' ? '%' : '';
            if (k === 'own') {
              o.q = str(i.q, 40);
              o.to = /^[a-zA-Z]{3,14}\.\d{1,2}$/.test(i.to) ? i.to : '';
            }
            return o;
          });
      } else if (typeof b[k] === 'boolean') b[k] = v === true;
      else b[k] = str(v);
    });
    if (SCHOOL.indexOf(b.sch) < 0) b.sch = '';
    if (['child', 'grand', 'sib'].indexOf(b.womb) < 0) b.womb = '';
    if (!/^\w{1,16}$/.test(b.id)) b.id = '';
    if (b.sex !== 'm' && b.sex !== 'f') b.sex = '';
    return b;
  }
  /* The estates of others are a list, for an heir may die before the first is divided and leave one of their own. */
  function others() {
    var x = null;
    try {
      x = JSON.parse(localStorage.getItem(OTHER));
    } catch (e) {}
    var all = (x && Array.isArray(x.all) ? x.all : x ? [x] : []).slice(0, MOST).map(clean);
    return { at: Math.max(0, Math.min(all.length - 1, Math.floor(x && +x.at) || 0)), all: all };
  }
  function put(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  }
  function read(other) {
    if (other) {
      var o = others();
      return o.all[o.at] || null;
    }
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? clean(JSON.parse(raw)) : null;
    } catch (e) {
      return null;
    }
  }
  function write(r, other) {
    if (!r.made) r.made = A.today();
    if (!other) {
      r.seen = A.today();
      return put(KEY, r);
    }
    var o = others();
    if (!r.id) r.id = newId();
    if (!o.all.length) o.all = [r];
    else o.all[o.at] = r;
    return put(OTHER, { v: 2, at: o.at, all: o.all });
  }
  function newId() {
    return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  }
  function pick(i) {
    var o = others();
    return put(OTHER, { v: 2, at: i, all: o.all });
  }
  function add(r) {
    var o = others();
    if (o.all.length >= MOST) return false;
    r.id = newId();
    r.made = A.today();
    o.all.push(r);
    return put(OTHER, { v: 2, at: o.all.length - 1, all: o.all });
  }
  /* estates that follow from one another are in one money, for nothing here is exchanged */
  function money(r, c) {
    var o = others(),
      ids = [r.id].concat(r.from ? r.from.id : []),
      n = 0;
    while (n !== ids.length) {
      n = ids.length;
      o.all.forEach(function (x) {
        if (ids.indexOf(x.id) < 0 && (!x.from || ids.indexOf(x.from.id) < 0)) return;
        x.cur = c;
        [x.id, x.from && x.from.id].forEach(function (i) {
          if (i && ids.indexOf(i) < 0) ids.push(i);
        });
      });
    }
    return put(OTHER, { v: 2, at: o.at, all: o.all });
  }
  /* One of several of a kind is taken out of the count, put into it, or changes places with another: the names, what each
     was given and the estates that follow from theirs go with them. to(i) is the new place of i, or -1. */
  function move(r, other, k, to) {
    var old = r.nm[k] || [],
      nm = [];
    old.forEach(function (n, i) {
      var j = to(i);
      if (j >= 0) nm[j] = n;
    });
    for (var i = 0; i < nm.length; i++) nm[i] = nm[i] || '';
    if (nm.length) r.nm[k] = nm;
    else delete r.nm[k];
    r.own.forEach(function (x) {
      var p = (x.to || '').split('.');
      if (p[0] === k) {
        var j = to(+p[1]);
        x.to = j < 0 ? '' : k + '.' + j;
      }
    });
    if (!other || !r.id) return;
    var o = others(),
      any = false;
    o.all.forEach(function (x) {
      if (!x.from || x.from.id !== r.id || x.from.k !== k) return;
      var j = to(x.from.i);
      if (j === x.from.i) return;
      any = true;
      x.from.i = j < 0 ? 29 : j;
    });
    if (any) put(OTHER, { v: 2, at: o.at, all: o.all });
  }
  /* the estates that take from this one */
  function after(id) {
    return id
      ? others().all.filter(function (x) {
          return x.from && x.from.id === id;
        })
      : [];
  }
  function some(list) {
    return list.some(function (i) {
      return (i.n || '').trim() || (i.v || '').trim();
    });
  }
  function filled(r, p) {
    switch (p) {
      case 'me':
        return !!(r.name.trim() && r.custodian.trim());
      case 'family':
        return Object.keys(r.fam).length > 0;
      case 'money':
        return some(r.own) || some(r.due) || some(r.debts) || some(r.allah);
      case 'trusts':
        return some(r.trusts);
      case 'third':
        return some(r.third);
      case 'janazah':
        return !!(r.bury + r.wash + r.lead + r.wishes).trim();
      default:
        return !!(r.docs + r.message).trim();
    }
  }
  function done(r, p) {
    return !!r.none[p] || filled(r, p);
  }
  function count(r) {
    return PARTS.filter(function (p) {
      return done(r, p);
    }).length;
  }
  function days(from) {
    return /^\d{4}-\d\d-\d\d$/.test(from || '') ? Math.round((Date.parse(A.today()) - Date.parse(from)) / 864e5) : 1e4;
  }
  /* What Today may say of it. Not in the first days of using the app; put off, it is quiet for thirty days; left half done, it
     is offered again after a week; once whole, a lunar year later it is asked whether it still holds. */
  function ask() {
    var S = A.S,
      h = S.hints || {};
    if (!S.profile.onboarded || S.prefs.wasiyyahReminder === false) return '';
    if (h.willLater && days(h.willLater) < 30) return '';
    var r = read();
    if (!r || !count(r)) return days(S.profile.since) >= 3 ? 'begin' : '';
    if (count(r) < PARTS.length) return days(r.seen) >= 7 ? 'go' : '';
    return days(r.seen) >= 354 ? 'still' : '';
  }
  /* the same record open in two windows: the one that did not write takes up what was written */
  window.addEventListener('storage', function (e) {
    if ((e.key !== KEY && e.key !== OTHER) || !/^#\/wasiyyah/.test(location.hash)) return;
    A.render({ keep: true, preserveSheets: true });
  });
  A.will = {
    PARTS: PARTS,
    blank: blank,
    clean: clean,
    read: read,
    write: write,
    filled: filled,
    done: done,
    count: count,
    ask: ask,
    others: others,
    pick: pick,
    money: money,
    add: add,
    /* one's own, or the estate that is open; those that came from it stay, as estates of their own */
    move: move,
    after: after,
    /* sums: what had come from it to each of those, by its id, now written down in them */
    erase: function (other, sums) {
      if (other && other !== 'all') {
        var o = others(),
          id = (o.all[o.at] || {}).id;
        o.all.forEach(function (x) {
          if (!x.from || x.from.id !== id) return;
          x.from = null;
          if (sums && sums[x.id]) x.own.unshift(Object.assign({ n: '', v: '', q: '', to: '' }, sums[x.id]));
        });
        o.all.splice(o.at, 1);
        if (o.all.length) return put(OTHER, { v: 2, at: Math.max(0, o.at - 1), all: o.all });
      }
      try {
        localStorage.removeItem(other ? OTHER : KEY);
      } catch (e) {}
    }
  };
})();
