/* Feel: synthesized, non-musical sounds and knob press physics.
   No bells, chimes or melodic tones (Muslim 2113, 2114): only short percussive taps made from
   filtered noise, like a finger on wood. They play only when the user enables sound. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S;
  var ac = null,
    bufs = {};
  function ctx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  /* shaped noise burst, seeded so every tap sounds identical */
  function noise(c, ms, curve) {
    var key = ms + ':' + curve;
    if (bufs[key]) return bufs[key];
    var n = Math.floor((c.sampleRate * ms) / 1000),
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0),
      seed = 7;
    for (var i = 0; i < n; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = ((seed / 2147483647) * 2 - 1) * Math.pow(1 - i / n, curve);
    }
    return (bufs[key] = b);
  }
  function tap(c, t, opts) {
    var src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = noise(c, opts.ms, opts.curve);
    f.type = opts.type;
    f.frequency.value = opts.freq;
    f.Q.value = opts.q;
    g.gain.value = opts.gain;
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t);
  }
  A.fx = {
    /* a crisp key click */
    click: function () {
      if (!S.prefs.sound) return;
      var c = ctx();
      if (!c) return;
      var t = c.currentTime;
      tap(c, t, { ms: 22, curve: 8, type: 'bandpass', freq: 2600, q: 0.9, gain: 0.5 });
      tap(c, t, { ms: 30, curve: 5, type: 'lowpass', freq: 380, q: 0.7, gain: 0.35 });
    },
    /* completion: two soft taps on wood, not a tone */
    done: function () {
      if (!S.prefs.sound) return;
      var c = ctx();
      if (!c) return;
      var t = c.currentTime;
      [0, 0.13].forEach(function (dt, i) {
        tap(c, t + dt, { ms: 70, curve: 4, type: 'lowpass', freq: 520 - i * 80, q: 1.2, gain: 0.55 });
        tap(c, t + dt, { ms: 18, curve: 6, type: 'bandpass', freq: 1500, q: 1, gain: 0.18 });
      });
    }
  };
  /* press physics: sink on touch, spring back with a small overshoot on release */
  A.knob = function (el) {
    if (!el || el._knob) return;
    el._knob = 1;
    var down = function () {
      el.classList.remove('spring');
      el.classList.add('down');
    };
    var up = function () {
      if (!el.classList.contains('down')) return;
      el.classList.remove('down');
      void el.offsetWidth;
      el.classList.add('spring');
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('animationend', function (e) {
      if (e.animationName === 'knobspring') el.classList.remove('spring');
    });
  };
})();

/* The light that moves under the floating dhikr. No images or WebGL context to keep alive. */
(function () {
  'use strict';
  var A = window.A,
    tau = Math.PI * 2;
  /* a colour at its own hue with nothing left of it: a canvas fades towards 'transparent' through black, which shows as
     a grey smudge on a light face */
  function gone(color) {
    var m = /^rgb\(([^)]+)\)$/.exec(color);
    if (m) return 'rgba(' + m[1].split(/[\s,]+/).join(',') + ',0)';
    if (/^#[0-9a-f]{6}$/i.test(color)) return color + '00';
    m = /^color\(srgb ([^/)]+)\)$/.exec(color);
    return m ? 'color(srgb ' + m[1] + ' / 0)' : 'transparent';
  }
  function flare(c, x, y, r, color) {
    var glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, gone(color));
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function ribbon(c, w, h, ink, light, phase, tilt, pulse, count) {
    c.save();
    c.fillStyle = ink;
    for (var i = 0; i < 790; i++) {
      var t = (i * 0.61803399) % 1,
        trail = i % 3,
        angle = t * tau,
        y =
          0.77 +
          0.1 * Math.sin(angle * 1.6 + trail * 0.67 + tilt + phase) +
          0.05 * Math.sin(angle * 3 + trail) +
          0.11 * Math.sin(i * 323.1) -
          pulse * 0.26 * (1 - t),
        near = Math.max(0, 1 - Math.abs(t - count / 33) * 12),
        sweep = Math.max(0, Math.cos(angle - phase * 1.45));
      c.globalAlpha = (light ? 0.085 : 0.18) * (0.35 + 0.65 * t) * (1 + near * 1.6 + sweep * sweep * 0.85);
      c.fillRect(t * w, h * y, 0.9, 0.9);
    }
    c.restore();
  }
  /* the island's grains, still: for a picture of the desktop pill */
  A.dustBand = function (c, w, h, ink, progress) {
    islandDust(c).draw(w, h, ink, document.documentElement.dataset.theme === 'light', 1, progress * 33, 0, true);
  };
  /* The dust in the glass. Each grain has a place of its own, drifts about it and is held there by a soft spring: a
     movement of the hand carries it along, a flick or a fingertip throws it, the edge of the glass turns it back, and it
     settles home. The same seeds through a rotation, the same numbers as StarDust.java; none of it is ever a count. */
  function islandDust(c, small) {
    var seed = 431,
      size = small ? 270 : 510,
      data = new Float32Array(size * 5),
      at = new Float32Array(size * 2),
      go = new Float32Array(size * 4); /* how far from its place, and how fast */
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (var i = 0; i < data.length; i += 5) {
      data[i] = random();
      var y = random();
      data[i + 1] = random() < 0.24 ? y * y * 0.46 : 1 - y * y * 0.88;
      data[i + 2] = random() * tau;
      data[i + 3] = random();
      data[i + 4] = random();
    }
    var stir = 0,
      ax = 0,
      ay = 0,
      W = 0,
      H = 0,
      progress = 0,
      stars = {},
      rtl = document.documentElement.dir === 'rtl';
    /* where each grain belongs at this moment of the drift */
    function home(w, h, phase) {
      for (var n = 0; n < size; n++) {
        var i = n * 5,
          a = data[i + 2] + phase * (0.5 + data[i + 3]);
        at[n * 2] = data[i] * w + Math.sin(a) * 8;
        at[n * 2 + 1] = data[i + 1] * h + Math.cos(a * 1.4) * 3;
      }
    }
    function soft(a) {
      return a / (1 + Math.abs(a) / 12);
    }
    function step(w, h, dt) {
      var parts = Math.max(1, Math.ceil(dt / 0.017)),
        s = dt / parts,
        fast = 0;
      for (var n = 0; n < size; n++) {
        var i = n * 5,
          j = n * 4,
          depth = data[i + 3],
          k = 30 + 22 * data[i + 4],
          drag = 5.2 + 1.6 * (1 - depth),
          light = 0.35 + depth,
          x = go[j],
          y = go[j + 1],
          vx = go[j + 2],
          vy = go[j + 3],
          hx = at[n * 2],
          hy = at[n * 2 + 1];
        for (var p = 0; p < parts; p++) {
          vx += (ax * light - k * x - drag * vx) * s;
          vy += (ay * light - k * y - drag * vy) * s;
          x += vx * s;
          y += vy * s;
        }
        /* one that lives just past the edge has its own place for a wall */
        var l = Math.min(0, hx),
          r = Math.max(w, hx),
          t = Math.min(0, hy),
          b = Math.max(h, hy);
        if (hx + x < l) {
          x = l - hx;
          vx = Math.abs(vx) * 0.5;
        } else if (hx + x > r) {
          x = r - hx;
          vx = -Math.abs(vx) * 0.5;
        }
        if (hy + y < t) {
          y = t - hy;
          vy = Math.abs(vy) * 0.5;
        } else if (hy + y > b) {
          y = b - hy;
          vy = -Math.abs(vy) * 0.5;
        }
        go[j] = x;
        go[j + 1] = y;
        go[j + 2] = vx;
        go[j + 3] = vy;
        fast = Math.max(fast, Math.abs(vx) + Math.abs(vy) + 4 * (Math.abs(x) + Math.abs(y)));
      }
      var fade = Math.exp(-14 * dt);
      ax *= fade;
      ay *= fade;
      stir = fast < 5 ? 0 : Math.max(0.02, stir * Math.exp(-1.9 * dt));
      if (!stir) go.fill(0);
    }
    /* the brightest few are stars in their own soft light, drawn once and set down */
    function star(color) {
      if (stars[color]) return stars[color];
      var px = 56,
        m = px / 2,
        s = document.createElement('canvas'),
        q = s.getContext('2d');
      s.width = s.height = px;
      q.globalAlpha = document.documentElement.dataset.theme === 'light' ? 0.24 : 0.5;
      flare(q, m, m, m, color);
      q.globalAlpha = 1;
      q.fillStyle = color;
      q.beginPath();
      for (var i = 0; i < 4; i++) {
        var a = (tau / 4) * i;
        q.lineTo(m + px * 0.3 * Math.cos(a), m + px * 0.3 * Math.sin(a));
        q.lineTo(m + px * 0.066 * Math.cos(a + tau / 8), m + px * 0.066 * Math.sin(a + tau / 8));
      }
      q.fill();
      return (stars[color] = s);
    }
    return {
      astir: function () {
        return stir > 0;
      },
      /* the hand moved: the dust is left a little behind */
      sway: function (x, y) {
        ax = soft(rtl ? -x : x) * -560;
        ay = soft(y) * -360;
        stir = Math.min(1, stir + Math.min(0.12, (Math.abs(x) + Math.abs(y)) * 0.02));
      },
      /* a flick: all of it, each grain its own way but on the whole against the hand */
      flick: function (x, y, firm) {
        var far = Math.max(0.01, Math.hypot(x, y)),
          dx = (rtl ? x : -x) / far,
          dy = -y / far;
        for (var n = 0; n < size; n++) {
          var i = n * 5,
            g = (150 + 470 * data[i + 3]) * firm,
            a = data[i + 4] * tau + data[i + 2];
          go[n * 4 + 2] += g * (0.55 * dx + 0.8 * Math.cos(a));
          go[n * 4 + 3] += g * 0.5 * (0.55 * dy + 0.8 * Math.sin(a));
        }
        stir = 1;
      },
      /* a fingertip, from 0 to 1 across and down: what lies near it is pushed away, less the further it is */
      press: function (x, y) {
        x = (rtl ? 1 - x : x) * W;
        y *= H;
        for (var n = 0; n < size; n++) {
          var i = n * 5,
            dx = at[n * 2] + go[n * 4] - x,
            dy = at[n * 2 + 1] + go[n * 4 + 1] - y,
            a = Math.atan2(dy, dx) + (data[i + 4] - 0.5) * 1.1,
            g = (140 + 430 * data[i + 3]) * (0.12 + 0.88 / (1 + (dx * dx + dy * dy) / 3600));
          go[n * 4 + 2] += g * Math.cos(a);
          go[n * 4 + 3] += g * 0.6 * Math.sin(a);
        }
        stir = 1;
      },
      reduce: function () {
        size = Math.min(size, 270);
      },
      draw: function (w, h, ink, light, phase, count, dt, still) {
        W = w;
        H = h;
        home(w, h, phase);
        if (stir && !still && dt) step(w, h, dt);
        progress += (count / 33 - progress) * (still ? 1 : 1 - Math.exp(-9 * dt));
        var edge = progress * w,
          shine = still ? 0 : stir,
          teal = light ? '#006f73' : '#70e3d5';
        c.save();
        if (rtl) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        // A shallow pool of light advances under the type. Keep its leading edge soft.
        if (edge > 0) {
          var wash = c.createLinearGradient(0, 0, 0, h);
          wash.addColorStop(0, gone(ink));
          wash.addColorStop(0.52, gone(ink));
          wash.addColorStop(1, ink);
          c.fillStyle = wash;
          c.globalAlpha = light ? 0.18 : 0.24;
          c.beginPath();
          c.moveTo(0, h);
          c.lineTo(0, h * 0.5);
          c.lineTo(Math.max(0, edge - 18), h * 0.5);
          c.quadraticCurveTo(edge, h * 0.6, edge, h);
          c.fill();
          c.globalAlpha = light ? 0.24 : 0.47;
          flare(c, edge, h, h * 0.46, ink);
        }
        for (var n = 0; n < size; n++) {
          var i = n * 5,
            depth = data[i + 3],
            x = at[n * 2] + (still ? 0 : go[n * 4]),
            y = at[n * 2 + 1] + (still ? 0 : go[n * 4 + 1]);
          if (y < 0 || y > h || x < 0 || x > w) continue;
          var bright = progress > 0 ? Math.max(0, 1 - Math.abs(x - edge) / 26) : 0;
          var rim = Math.abs((2 * y) / h - 1);
          var r = (0.48 + depth * depth * 0.99) * (1 + bright * 0.48 + shine * 0.25);
          c.globalAlpha = Math.min(
            0.95,
            (light ? 0.62 : 1) *
              (0.1 + rim * rim * 0.67) *
              (0.5 + 0.5 * data[i + 4] + bright + shine * 0.6 + (x < edge ? 0.55 : 0)) *
              (0.82 + 0.18 * Math.sin(phase * (0.8 + data[i + 4]) + data[i + 2] * 3))
          );
          var color = data[i + 4] < 0.23 ? teal : ink;
          if (depth > 0.942 && rim > 0.48) {
            c.globalAlpha = Math.min(1, c.globalAlpha * 1.25);
            c.drawImage(star(color), x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2);
            continue;
          }
          c.fillStyle = color;
          if (r < 0.62) c.fillRect(x - r / 2, y - r / 2, r, r);
          else {
            c.beginPath();
            c.arc(x, y, r * 0.56, 0, tau);
            c.fill();
          }
        }
        c.restore();
      }
    };
  }
  A.weave = function (host) {
    if (!host || !window.CanvasRenderingContext2D) return;
    var canvas = document.createElement('canvas'),
      c = canvas.getContext('2d');
    if (!c) return;
    canvas.className = 'weave';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    var small = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 2,
      still = window.matchMedia('(prefers-reduced-motion: reduce)'),
      dust = host.classList.contains('dn-island') ? islandDust(c, small) : null,
      paused = false,
      settle = 0,
      stopped = false,
      pointer = { x: 0.5, y: 0.5, tapX: 0.5, tapY: 0.5, force: 0 },
      release = 0,
      target = 0,
      last = 0,
      frame = 0,
      tilt = 0,
      aim = 0,
      velocity = 0,
      count = 0,
      phase = 0,
      pulse = 0,
      w,
      h,
      ink,
      light,
      slow = 0,
      surface = host;
    function draw(dt) {
      c.clearRect(0, 0, w, h);
      if (dust) dust.draw(w, h, ink, light, phase, count, dt || 0, quiet());
      else ribbon(c, w, h, ink, light, phase, tilt, pulse, count);
    }
    function refresh() {
      if (stopped || !A.live(host)) return;
      /* the island is small enough to be drawn as sharp as the screen is */
      var d = Math.min(Math.max(1.5, devicePixelRatio || 1), small ? 2 : dust ? 4 : 2.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width === Math.round(w * d) && canvas.height === Math.round(h * d) && ink) return;
      if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d);
      if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      ink = getComputedStyle(host.querySelector('.dn-ar') || host).color;
      light = document.documentElement.dataset.theme === 'light';
      draw();
    }
    function quiet() {
      return (
        still.matches || !A.S.prefs.motion || A.S.prefs.calm || document.documentElement.classList.contains('calm')
      );
    }
    function tick(now) {
      frame = 0;
      if (stopped || document.hidden || !A.live(host) || quiet()) return;
      var dt = Math.min(0.06, (now - last) / 1000);
      /* every frame while something is astir, and half of them for a slow drift */
      if (dt >= (dust && dust.astir() ? 0.01 : dust && !small ? 0.03 : 0.05)) {
        last = now;
        if (now > release) aim = target = 0;
        velocity += ((aim - tilt) * 65 - velocity * 12) * dt;
        tilt += velocity * dt;
        pulse = Math.max(0, pulse - dt * 1.16);
        pointer.force += (target - pointer.force) * (1 - Math.exp(-10 * dt));
        phase += dt * (0.8 + Math.abs(velocity) * 0.15 + pulse * 0.44);
        var start = performance.now();
        draw(dt);
        if (performance.now() - start > 8 && ++slow >= 3) {
          if (dust) dust.reduce();
          small = true;
          slow = 0;
        }
      }
      /* the island's band keeps drifting for as long as it is on screen, not only after a touch or a count */
      if (!paused || now < settle || (dust && dust.astir())) frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (stopped || quiet() || document.hidden || !w || !h) return;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function lean(e) {
      if (quiet() || !w || !h) return;
      if (e.type === 'pointerleave' || e.type === 'pointercancel' || e.type === 'pointerup') {
        aim = target = 0;
      } else {
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointer.x = (e.clientX - rect.left) / rect.width;
        pointer.y = (e.clientY - rect.top) / rect.height;
        aim = Math.max(-1, Math.min(1, pointer.x * 2 - 1));
        target = 1;
        release = performance.now() + 240;
        if (e.type === 'pointerdown') {
          if (dust) dust.press(pointer.x, pointer.y);
          pointer.tapX = pointer.x;
          pointer.tapY = pointer.y;
          pulse = 1;
        }
      }
      wake();
    }
    /* m/s² across and down the screen, and how firm a flick it was (IslandShake.java has the same bounds) */
    function stir(x, y, firm) {
      if (!dust || stopped || quiet()) return;
      dust.sway(x, y);
      if (firm) dust.flick(x, y, firm);
      settle = performance.now() + 1700;
      wake();
    }
    var nextShake = 0,
      base = null;
    function motion(e) {
      var lin = e.acceleration,
        v = lin && (lin.x != null || lin.y != null || lin.z != null) ? lin : e.accelerationIncludingGravity;
      if (!v) return;
      var x = v.x || 0,
        y = v.y || 0,
        z = v.z || 0;
      if (v !== lin) {
        /* gravity is what stays the same */
        if (!base) return void (base = [x, y, z]);
        var g = base;
        g[0] += (x - g[0]) * 0.08;
        g[1] += (y - g[1]) * 0.08;
        g[2] += (z - g[2]) * 0.08;
        x -= g[0];
        y -= g[1];
        z -= g[2];
      }
      var far = Math.sqrt(x * x + y * y + z * z),
        now = performance.now(),
        firm = 0;
      if (far < 0.35) return;
      if (far >= 3.6 && now >= nextShake) {
        nextShake = now + 420;
        firm = 0.3 + 0.7 * Math.min(1, (far - 3.6) / 12.4);
      }
      var turn = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      if (turn === 90) stir(-y, -x, firm);
      else if (turn === 180) stir(-x, y, firm);
      else if (turn === 270 || turn === -90) stir(y, x, firm);
      else stir(x, -y, firm);
    }
    var sense = dust && !quiet() && (!A.N.has || window.ADHKAR_IOS);
    if (sense) window.addEventListener('devicemotion', motion);
    var observer = window.ResizeObserver && new ResizeObserver(refresh);
    if (observer) observer.observe(canvas);
    else window.addEventListener('resize', refresh);
    var events = ['pointermove', 'pointerdown', 'pointerleave', 'pointerup', 'pointercancel'];
    events.forEach(function (event) {
      surface.addEventListener(event, lean, { passive: true });
    });
    refresh();
    wake();
    return {
      stir: stir,
      scatter: function () {
        stir(6, 0, 0.7);
      },
      pause: function (value) {
        paused = value;
        if (!paused) wake();
      },
      beat: function (n) {
        count = n;
        // The next animation frame already paints the new count. Still mode has no frame.
        if (quiet()) return draw();
        pulse = 1;
        wake();
      },
      stop: function () {
        stopped = true;
        if (sense) window.removeEventListener('devicemotion', motion);
        cancelAnimationFrame(frame);
        if (observer) observer.disconnect();
        else window.removeEventListener('resize', refresh);
        events.forEach(function (event) {
          surface.removeEventListener(event, lean);
        });
      }
    };
  };
})();
