/* The waṣiyyah's record: what is kept, how far it has come, and when it is spoken of on Today. It stays on this device, apart
   from everything else the app keeps: never in the plain backup, never in sync, never in search. Its pages are v-will.js,
   fetched when they are opened. */
(function () {
  'use strict';
  var A = window.A,
    KEY = 'adhkar.wasiyyah.v1',
    OTHER = 'adhkar.estate.v1',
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
      gf: 'father',
      mu: 'none',
      cur: '',
      own: [],
      due: [],
      debts: [],
      allah: [],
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
      if (k === 'fam') {
        if (v && typeof v === 'object')
          Object.keys(v).forEach(function (p) {
            var n = Math.floor(+v[p]);
            if (/^[a-zA-Z]{3,14}$/.test(p) && n > 0) b.fam[p] = Math.min(n, 30);
          });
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
            return o;
          });
      } else if (typeof b[k] === 'boolean') b[k] = v === true;
      else b[k] = str(v);
    });
    if (b.gf !== 'zayd') b.gf = 'father';
    if (b.mu !== 'share') b.mu = 'none';
    if (b.sex !== 'm' && b.sex !== 'f') b.sex = '';
    return b;
  }
  function read(other) {
    try {
      var raw = localStorage.getItem(other ? OTHER : KEY);
      return raw ? clean(JSON.parse(raw)) : null;
    } catch (e) {
      return null;
    }
  }
  function write(r, other) {
    if (!r.made) r.made = A.today();
    if (!other) r.seen = A.today();
    try {
      localStorage.setItem(other ? OTHER : KEY, JSON.stringify(r));
      return true;
    } catch (e) {
      return false;
    }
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
    erase: function (other) {
      try {
        localStorage.removeItem(other ? OTHER : KEY);
      } catch (e) {}
    }
  };
})();
