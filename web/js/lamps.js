/* The three lanterns of the Ramaḍān card. Each is a chain with a lantern on it and a tassel under that: three weights, one
   hanging from the next. They feel a finger, each other, the edge of the card, and the phone itself, whose own sensor says
   which way is down. Struck too hard, the glass goes and the candle with it; the next day another hangs in its place.
   Nothing runs while they are at rest: the slight sway is CSS, and the loop starts with a touch or a movement. */
(function () {
  'use strict';
  var A = window.A;
  /* x: where it hangs, l: its chain, w: how wide it is, in pixels; make: which of the two lanterns */
  var SET = [
      { x: 0, l: 9, w: 31, make: 1 },
      { x: 37, l: 25, w: 41, make: 0 },
      { x: 84, l: 3, w: 29, make: 1 }
    ],
    WIDE = 113,
    /* pixels to a metre: a lantern is some forty centimetres tall, which sets how slowly it swings */
    G = 9.8 * 205,
    KEY = 'adhkar.lamps',
    less = matchMedia('(prefers-reduced-motion: reduce)'),
    lamps = SET.map(function (s) {
      return Object.assign({ a: 0, va: 0, b: 0, vb: 0, c: 0, vc: 0, harm: 0, held: null }, s);
    }),
    down = 0 /* which way is down, from the foot of the screen */,
    pull = 1 /* and how strongly */,
    raf = 0,
    last = 0,
    calm = 0,
    box = null,
    seen = false,
    lastHit = 0;

  function still() {
    var P = A.S.prefs;
    return !P.motion || P.calm || less.matches;
  }
  /* those broken today; yesterday's have been seen to */
  function broken() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY)) || {};
      return o.day === A.today() ? o.gone || [] : [];
    } catch (e) {
      return [];
    }
  }
  A.lanterns = function () {
    var gone = broken();
    return (
      '<div class="lanterns" aria-hidden="true">' +
      lamps
        .map(function (p, i) {
          return (
            '<div class="lt' +
            (gone.indexOf(i) >= 0 ? ' gone' : '') +
            '" data-lamp="' +
            i +
            '" style="left:' +
            p.x +
            'px;width:' +
            p.w +
            'px;--l:' +
            p.l +
            'px"><i class="lt-sway"><i class="lt-arm" style="' +
            turn(p.a) +
            '"><i class="lt-body m' +
            p.make +
            '" style="' +
            turn(p.b - p.a) +
            '"><u></u><i class="lt-tas" style="' +
            turn(p.c - p.b) +
            '"></i><b></b></i></i></i></div>'
          );
        })
        .join('') +
      '</div>'
    );
  };
  /* to the right is positive here; the page turns the other way */
  function turn(r) {
    return 'transform:rotate(' + (-r * 57.2958).toFixed(2) + 'deg)';
  }

  function find() {
    var all = document.querySelectorAll('.lanterns');
    for (var i = 0; i < all.length; i++) if (all[i].offsetParent) return all[i];
    return null;
  }
  function draw() {
    if (!box || !A.live(box)) box = find();
    if (!box) return;
    lamps.forEach(function (p, i) {
      var arm = box.children[i] && box.children[i].firstChild.firstChild;
      if (!arm) return;
      arm.style.cssText = turn(p.a);
      arm.firstChild.style.cssText = turn(p.b - p.a);
      arm.firstChild.children[1].style.cssText = turn(p.c - p.b);
    });
  }
  /* the middle of a lantern, from the corner of their box */
  function mid(p) {
    return [p.x + p.w / 2 + Math.sin(p.a) * p.l + Math.sin(p.b) * p.w, Math.cos(p.a) * p.l + Math.cos(p.b) * p.w];
  }
  function step(dt) {
    var g = G * pull;
    lamps.forEach(function (p) {
      var L = p.w * 1.02;
      if (p.held) {
        /* it goes where the finger takes it, as far as the chain allows */
        var to = Math.max(-1.15, Math.min(1.15, p.held.to)),
          v = (to - p.b) * 26;
        p.vb += (v - p.vb) * Math.min(1, dt * 30);
        p.va += ((to * 0.96 - p.a) * 26 - p.va) * Math.min(1, dt * 30);
      } else {
        /* the chain is light and the lantern heavy: the lantern swings from the end of the chain and takes it along */
        var aa = -(g / (p.l + L)) * Math.sin(p.a - down) * 0.9 - (p.a - p.b) * (g / (p.l + 12)) * 0.55 - p.va * 1.1,
          ab = -(g / (L * 1.18)) * Math.sin(p.b - down) - aa * (p.l / (L * 1.6)) - p.vb * 0.62;
        p.va += aa * dt;
        p.vb += ab * dt;
      }
      p.a += p.va * dt;
      p.b += p.vb * dt;
      /* the tassel is light and drags in the air */
      var ac =
        -(g / (p.w * 0.5)) * Math.sin(p.c - down) -
        p.vb * p.vb * Math.sin(p.c - p.b) -
        p.vc * 3.4 -
        (p.vc - p.vb) * 1.6;
      p.vc += ac * dt;
      p.c += p.vc * dt;
      p.a = Math.max(-1.3, Math.min(1.3, p.a));
      p.b = Math.max(-1.45, Math.min(1.45, p.b));
      p.c = Math.max(-1.6, Math.min(1.6, p.c));
      p.harm = Math.max(0, p.harm - dt * 0.35);
    });
    /* glass on glass: they part as they met, a little of it lost, and it is felt */
    for (var i = 0; i < 2; i++) {
      var p = lamps[i],
        q = lamps[i + 1],
        m = mid(p),
        n = mid(q),
        gap = (p.w + q.w) * 0.44 - Math.abs(n[0] - m[0]),
        near = Math.abs(n[1] - m[1]) < (p.w + q.w) * 0.72;
      if (!near || gap <= 0) continue;
      var way = n[0] > m[0] ? 1 : -1,
        speed = (p.vb * p.w - q.vb * q.w) * way;
      p.b -= (way * gap * 0.5) / p.w;
      q.b += (way * gap * 0.5) / q.w;
      if (speed <= 0) continue;
      var j = speed * 0.82;
      p.vb -= (way * j) / p.w;
      q.vb += (way * j) / q.w;
      if (speed > 90) hit(speed);
      if (speed > 210) {
        hurt(i, speed / 420);
        hurt(i + 1, speed / 420);
      }
    }
  }
  /* the edge of the card is a wall, on the side they hang nearest to */
  function wall() {
    var rtl = A.ar();
    lamps.forEach(function (p) {
      var x = mid(p)[0],
        over = rtl ? p.w * 0.44 - 8 - x : x + p.w * 0.44 - WIDE - 8,
        way = rtl ? 1 : -1;
      if (over <= 0) return;
      p.b += (way * over) / p.w;
      if (p.vb * way >= 0) return;
      if (Math.abs(p.vb * p.w) > 90) hit(Math.abs(p.vb * p.w));
      p.vb *= -0.35;
    });
  }
  function hit(speed) {
    var t = performance.now();
    if (t - lastHit < 90) return;
    lastHit = t;
    A.N.haptic(speed > 260 ? 'soft' : 'tick');
  }
  function loop(t) {
    raf = 0;
    if (!box || !A.live(box)) box = find();
    if (!box || document.hidden) return;
    var dt = Math.min(0.034, (t - last) / 1000 || 0.016);
    last = t;
    for (var n = Math.ceil(dt / 0.006), i = 0; i < n; i++) {
      step(dt / n);
      wall();
    }
    draw();
    var e = lamps.reduce(function (s, p) {
      return (
        s +
        (p.held ? 9 : 0) +
        Math.abs(p.va) +
        Math.abs(p.vb) +
        Math.abs(p.vc) * 0.4 +
        Math.abs(Math.sin(p.b - down)) * 2 +
        Math.abs(p.a - down)
      );
    }, 0);
    calm = e < 0.05 ? calm + dt : 0;
    if (calm < 0.25) raf = requestAnimationFrame(loop);
  }
  function wake() {
    if (raf || still()) return;
    calm = 0;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  /* ---------- breaking ---------- */
  function hurt(i, by) {
    var p = lamps[i],
      gone = broken();
    if (gone.indexOf(i) >= 0) return;
    p.harm += by;
    if (p.harm < 5) return;
    gone = gone.concat(i);
    try {
      localStorage.setItem(KEY, JSON.stringify({ day: A.today(), gone: gone }));
    } catch (e) {}
    p.harm = 0;
    var el = box && box.children[i];
    if (!el) return;
    el.classList.add('gone', 'going');
    A.N.haptic('done');
    fall(el, p);
    if (gone.length === 1) A.toast(A.ar() ? 'يُعلَّق غيره غدًا' : 'A new one is hung tomorrow', 'moonstar');
  }
  var GLASS = ['#ffb347', '#ffcf7a', '#e8862c', '#c9302f', '#2f9d86', '#ffd998'];
  /* the pieces come down as pieces do: thrown a little, turning, one small bounce on the foot of the card, then swept away */
  function fall(el, p) {
    var card = el.closest('.rm-hero');
    if (!card) return;
    var c = card.getBoundingClientRect(),
      r = el.querySelector('.lt-body').getBoundingClientRect(),
      x0 = r.left - c.left + r.width / 2,
      y0 = r.top - c.top + r.height * 0.5,
      floor = c.height - 5;
    for (var i = 0; i < 16; i++) {
      var s = document.createElement('i'),
        size = 3 + Math.random() * 5.5,
        vx = (Math.random() - 0.5) * 150 + p.vb * p.w * 0.45,
        vy = -40 - Math.random() * 90,
        x = (Math.random() - 0.5) * r.width * 0.5,
        y = (Math.random() - 0.5) * r.height * 0.24,
        spin = (Math.random() - 0.5) * 1500,
        tip = Math.random() * 900,
        frames = [],
        t = 0,
        up = 0,
        pts = [0, 1, 2, 3].map(function (k) {
          var a = (k + Math.random() * 0.8) * 1.57;
          return (50 + Math.cos(a) * 50).toFixed(0) + '% ' + (50 + Math.sin(a) * 50).toFixed(0) + '%';
        });
      s.className = 'lt-bit';
      s.style.cssText =
        'left:' +
        x0 +
        'px;top:' +
        y0 +
        'px;width:' +
        size +
        'px;height:' +
        (size * (0.8 + Math.random())).toFixed(1) +
        'px;--c:' +
        GLASS[i % GLASS.length] +
        ';clip-path:polygon(' +
        pts.join(',') +
        ')';
      for (; t < 1.7; t += 1 / 30) {
        frames.push({
          transform:
            'translate(' +
            x.toFixed(1) +
            'px,' +
            y.toFixed(1) +
            'px) rotate(' +
            (spin * Math.min(t, 1.1)).toFixed(0) +
            'deg) rotateX(' +
            (up > 1 ? 68 : tip * t).toFixed(0) +
            'deg)'
        });
        vy += (1750 * 1) / 30;
        x += vx / 30;
        y += vy / 30;
        if (y0 + y > floor) {
          y = floor - y0;
          vy *= up ? 0 : -0.24;
          vx *= up ? 0.4 : 0.5;
          up++;
        }
      }
      card.appendChild(s);
      s.animate(frames, { duration: 1700, fill: 'forwards' });
      s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 4200 + i * 60, fill: 'forwards' }).onfinish =
        (function (n) {
          return function () {
            n.remove();
          };
        })(s);
    }
    /* and a thread of smoke from the candle */
    for (i = 0; i < 5; i++) {
      var k = document.createElement('i'),
        sway = i % 2 ? 7 : -6;
      k.className = 'lt-smoke';
      k.style.cssText = 'left:' + x0 + 'px;top:' + (r.top - c.top + r.height * 0.42) + 'px';
      card.appendChild(k);
      k.animate(
        [
          { opacity: 0, transform: 'translate(-50%,0) scale(.35)' },
          { opacity: 0.5, transform: 'translate(calc(-50% + ' + sway * 0.4 + 'px),-16px) scale(.7)', offset: 0.25 },
          { opacity: 0, transform: 'translate(calc(-50% + ' + sway + 'px),-62px) scale(2.1)' }
        ],
        { duration: 2300, delay: 220 + i * 330, easing: 'ease-out', fill: 'both' }
      ).onfinish = (function (n) {
        return function () {
          n.remove();
        };
      })(k);
    }
  }

  /* ---------- the finger ---------- */
  function angle(p, e) {
    var r = box.getBoundingClientRect();
    return Math.atan2(e.clientX - r.left - p.x - p.w / 2, Math.max(14, e.clientY - r.top));
  }
  document.addEventListener(
    'pointerdown',
    function (e) {
      var el = e.target.closest && e.target.closest('[data-lamp]');
      if (!el || still() || (e.pointerType === 'mouse' && e.button)) return;
      box = el.parentNode;
      ready(box);
      var i = +el.dataset.lamp,
        p = lamps[i],
        at = angle(p, e),
        r = el.querySelector('.lt-body').getBoundingClientRect(),
        side = e.clientX < r.left + r.width / 2 ? 1 : -1,
        moved = false,
        id = e.pointerId,
        off = p.b - at;
      e.stopPropagation();
      A.N.haptic('tick');
      function move(v) {
        if (v.pointerId !== id) return;
        var now = angle(p, v);
        if (!moved && Math.abs(now - at) < 0.07) return;
        moved = true;
        p.held = { to: now + off };
        wake();
      }
      function end(v) {
        if (v.pointerId !== id) return;
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', end);
        removeEventListener('pointercancel', end);
        p.held = null;
        if (moved) hurt(i, Math.min(1.6, Math.abs(p.vb) / 9));
        else {
          /* a tap pushes it away from the side it was touched on */
          p.vb += side * 5.2;
          p.va += side * 1.6;
          hurt(i, 1);
        }
        wake();
      }
      addEventListener('pointermove', move, { passive: true });
      addEventListener('pointerup', end);
      addEventListener('pointercancel', end);
    },
    { passive: true }
  );
  /* the pointer of a computer brushes past them */
  document.addEventListener(
    'pointermove',
    function (e) {
      if (e.pointerType !== 'mouse' || e.buttons || !e.target.closest) return;
      var el = e.target.closest('[data-lamp]');
      if (!el || still()) return;
      box = el.parentNode;
      var p = lamps[+el.dataset.lamp];
      p.vb += Math.max(-1.4, Math.min(1.4, (e.movementX || 0) * 0.05));
      wake();
    },
    { passive: true }
  );

  /* ---------- the phone itself ---------- */
  var IOS = !!window.ADHKAR_IOS || /iP(hone|ad)/.test(navigator.userAgent);
  function moved(e) {
    var v = e.accelerationIncludingGravity;
    if (!v || v.x == null || still()) return;
    var s = IOS ? -1 : 1,
      o = ((screen.orientation && screen.orientation.angle) || 0) % 360,
      x = v.x * s,
      y = v.y * s,
      t = x;
    /* the sensor's sides are the phone's; turn them to the picture's */
    if (o === 90) {
      x = -y;
      y = t;
    } else if (o === 270) {
      x = y;
      y = -t;
    } else if (o === 180) {
      x = -x;
      y = -y;
    }
    /* lying flat there is no down on the glass: they rest as they are drawn */
    var to = Math.atan2(-x, Math.max(5, Math.abs(y))),
      force = Math.max(0.6, Math.min(3, Math.hypot(x, Math.max(5, y)) / 9.8));
    to = Math.max(-0.9, Math.min(0.9, to));
    if (!raf && Math.abs(to - down) < 0.035 && Math.abs(force - pull) < 0.22) return;
    down += (to - down) * 0.6;
    pull += (force - pull) * 0.6;
    wake();
  }
  var eye =
    window.IntersectionObserver &&
    new IntersectionObserver(function (l) {
      listen((sight = l[l.length - 1].isIntersecting));
    });
  var sight = false;
  /* the sensor is read only while they are in sight */
  function listen(on) {
    on = on && !document.hidden && !still() && !document.documentElement.classList.contains('rest');
    if (on === seen) return;
    seen = on;
    window[on ? 'addEventListener' : 'removeEventListener']('devicemotion', moved);
  }
  /* nor while the app rests: each reading wakes the page */
  document.addEventListener('app-rest', function () {
    listen(false);
  });
  document.addEventListener('app-wake', function () {
    if (sight) listen(true);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) listen(false);
    else if (box && A.live(box) && box.offsetParent) listen(true);
  });
  var watched = null;
  function ready(el) {
    if (el === watched) return;
    watched = box = el;
    if (eye) {
      eye.disconnect();
      if (el) eye.observe(el);
      else listen(false);
    }
  }
  /* the page's own second hand tells when the card has come or gone */
  A.lampsTick = function () {
    var el = watched && A.live(watched) && watched.offsetParent ? watched : find();
    if (el !== watched) ready(el);
  };
})();
