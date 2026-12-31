/* A page that stays where it is, brought up to date in place. What the page said when it was last written is compared with
   what it says now, and only what differs is touched on the screen: a switch slides, a number changes, and the header, the
   sky and every card beside them are the same ones as before. Writing the whole page again for one tap was seen as a flash,
   lost the place of the finger and of the keyboard, and cost a phone as much as opening the page.
   Three trees: `live` is what stands on the screen, with whatever its own scripts have added; `was` and `now` are the page
   as written, before and after. */
(function () {
  'use strict';
  var A = window.A;

  function list(n) {
    return [].slice.call(n.childNodes);
  }
  function alike(a, b) {
    return a.nodeType === b.nodeType && a.nodeName === b.nodeName;
  }
  /* whether the parts under one node still stand as they were written */
  function whole(live, was) {
    var a = live.childNodes,
      b = was.childNodes;
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (!alike(a[i], b[i])) return false;
    return true;
  }
  /* pictures that draw themselves once and are kept: what they have added is theirs */
  function drawn(n) {
    return (
      n.nodeType === 1 &&
      (n.hasAttribute('data-sky') ||
        n.classList.contains('sk-view') ||
        n.classList.contains('scene') ||
        n.hasAttribute('data-ink'))
    );
  }
  function words(s) {
    return (s || '').split(/\s+/).filter(Boolean);
  }
  function dress(live, was, now) {
    [].slice.call(was.attributes).forEach(function (x) {
      if (now.hasAttribute(x.name) || x.name === 'class') return;
      live.removeAttribute(x.name);
      if (x.name === 'checked') live.checked = false;
    });
    [].slice.call(now.attributes).forEach(function (x) {
      if (was.getAttribute(x.name) === x.value || x.name === 'class') return;
      live.setAttribute(x.name, x.value);
      if (x.name === 'checked') live.checked = true;
      else if (x.name === 'value' && 'value' in live && live !== document.activeElement) live.value = x.value;
    });
    /* the classes its scripts have given it are left on it */
    var a = was.getAttribute('class'),
      b = now.getAttribute('class');
    if (a === b) return;
    var had = words(a),
      has = words(b);
    had.forEach(function (c) {
      if (has.indexOf(c) < 0) live.classList.remove(c);
    });
    has.forEach(function (c) {
      if (had.indexOf(c) < 0) live.classList.add(c);
    });
  }
  /* what a part is, whatever it says: a switch by its name, a card by its kind and where it leads */
  function name(n) {
    if (n.nodeType !== 1) return '#' + n.nodeType;
    var k = n.id || n.getAttribute('data-k') || n.getAttribute('data-v') || n.getAttribute('data-d') || '';
    if (n.classList.contains('set')) {
      var t = n.querySelector('.t');
      if (t) k = t.textContent;
    }
    return (
      n.nodeName +
      '|' +
      (n.getAttribute('class') || '').split(' ')[0] +
      '|' +
      (n.getAttribute('data-a') || '') +
      '|' +
      k
    );
  }
  /* The sky's picture is written with the lights of its hour. Those it takes up and puts away by itself (sky.js): when
     nothing else in it is other than before, the picture stands as it is. */
  function sameSky(live, was, now) {
    if (live.nodeType !== 1 || !live.classList.contains('sk-view') || live.nodeName !== now.nodeName) return false;
    var plain = function (n) {
      n = n.cloneNode(true);
      [].slice.call(n.querySelectorAll('img[data-l]')).forEach(function (i) {
        i.remove();
      });
      return n;
    };
    return plain(was).isEqualNode(plain(now));
  }
  function weave(live, was, now) {
    if (was.isEqualNode(now) || sameSky(live, was, now)) {
      settle(live, was, now);
      return;
    }
    if (live.nodeType !== 1) {
      if (live.nodeValue !== now.nodeValue) live.nodeValue = now.nodeValue;
      return;
    }
    if (!whole(live, was)) {
      live.parentNode.replaceChild(now, live);
      return;
    }
    dress(live, was, now);
    parts(live, was, now);
  }
  /* The same words as before. What a script wrote over them while it worked ("Locating…", a button greyed out) is put
     right; where it has added something of its own the part is written afresh, for it will put it there again. */
  var SAID = ['aria-pressed', 'aria-checked', 'aria-selected', 'disabled'];
  function settle(live, was, now) {
    if (live.nodeType !== 1) {
      if (live.nodeValue !== now.nodeValue) live.nodeValue = now.nodeValue;
      return;
    }
    if (drawn(live)) return;
    if (!whole(live, was)) {
      live.parentNode.replaceChild(now, live);
      return;
    }
    SAID.forEach(function (k) {
      var v = now.getAttribute(k);
      if (live.getAttribute(k) === v) return;
      if (v == null) live.removeAttribute(k);
      else live.setAttribute(k, v);
      if (k !== 'disabled') live.setAttribute('class', now.getAttribute('class') || '');
    });
    var a = list(live),
      b = list(was),
      c = list(now);
    a.forEach(function (n, x) {
      settle(n, b[x], c[x]);
    });
  }
  function parts(live, was, now) {
    var a = list(live),
      b = list(was),
      c = list(now),
      i = 0,
      end = 0;
    /* most often everything stands where it stood */
    if (
      b.length === c.length &&
      b.every(function (n, j) {
        return alike(n, c[j]) && name(n) === name(c[j]);
      })
    ) {
      b.forEach(function (n, j) {
        weave(a[j], n, c[j]);
      });
      return;
    }
    while (i < b.length && i < c.length && name(b[i]) === name(c[i])) {
      weave(a[i], b[i], c[i]);
      i++;
    }
    while (end < b.length - i && end < c.length - i && name(b[b.length - 1 - end]) === name(c[c.length - 1 - end])) {
      var x = b.length - 1 - end;
      weave(a[x], b[x], c[c.length - 1 - end]);
      end++;
    }
    /* between them: what is still there is found again, what has gone is taken away, what is new is set in its place */
    var free = [],
      match = [];
    for (var k = i; k < b.length - end; k++) free.push(k);
    for (k = i; k < c.length - end; k++) {
      var at = -1;
      for (var j = 0; j < free.length && at < 0; j++) if (name(b[free[j]]) === name(c[k])) at = j;
      match.push(at < 0 ? -1 : free.splice(at, 1)[0]);
    }
    free.forEach(function (n) {
      live.removeChild(a[n]);
    });
    /* each part goes before the next of those kept, which moves on when its own turn has come */
    var next = live.childNodes[i] || null;
    match.forEach(function (n, x) {
      var part = c[i + x];
      if (n < 0) return live.insertBefore(part, next);
      if (a[n] === next) next = next.nextSibling;
      else live.insertBefore(a[n], next);
      weave(a[n], b[n], part);
    });
  }

  /* A page's own listeners are given again each time it is brought up to date. Those it gave before to a part that is
     still there are taken back first, so nothing is ever done twice for one touch. */
  function given(view, mount) {
    var E = EventTarget.prototype,
      add = E.addEventListener,
      heard = [],
      eyes = [],
      kinds = ['IntersectionObserver', 'ResizeObserver'].filter(function (k) {
        return !!window[k];
      }),
      watch = {};
    E.addEventListener = function (t, f, o) {
      var on = this || window; /* a bare addEventListener is the window's */
      if (f && on.nodeType === 1 && view.contains(on)) heard.push([on, t, f, o]);
      return add.call(on, t, f, o);
    };
    kinds.forEach(function (k) {
      var P = window[k].prototype;
      watch[k] = P.observe;
      P.observe = function (n) {
        if (view.contains(n)) eyes.push([this, n, k]);
        return watch[k].apply(this, arguments);
      };
    });
    try {
      mount();
    } finally {
      E.addEventListener = add;
      kinds.forEach(function (k) {
        window[k].prototype.observe = watch[k];
      });
      var before = view._given || { heard: [], eyes: [] };
      view._given = {
        heard: before.heard
          .filter(function (o) {
            if (!view.contains(o[0])) return false;
            var again = heard.some(function (n) {
              return n[0] === o[0] && n[1] === o[1] && n[2] !== o[2] && String(n[2]) === String(o[2]);
            });
            if (again) o[0].removeEventListener(o[1], o[2], o[3]);
            return !again;
          })
          .concat(heard),
        eyes: before.eyes
          .filter(function (o) {
            if (!view.contains(o[1])) return false;
            var again = eyes.some(function (n) {
              return n[1] === o[1] && n[2] === o[2] && n[0] !== o[0];
            });
            if (again) o[0].unobserve(o[1]);
            return !again;
          })
          .concat(eyes)
      };
    }
  }
  A.mend = { parts: parts };
  A.given = given;
})();
