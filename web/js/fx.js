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

/* A shallow dome of light around the eight-point mark. Two folded surfaces, a
   diffuse halo and a few near stars share one projection. No images or WebGL
   context to keep alive. The native Windows face takes a single still. */
(function () {
  'use strict';
  var A = window.A,
    tau = Math.PI * 2;
  function flare(c, x, y, r, color) {
    var glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'transparent');
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Bake geometry and pigment once. One reusable pixel buffer lets 24k points
     share a draw call, avoiding a style change and canvas call per particle. */
  function sky(c, small, step) {
    // Two diffuse currents at different depths. No emblem or traced shape.
    var budget = small ? 9600 : 24000,
      count = budget,
      motion,
      activeUntil = 0,
      cloud = new Float32Array(count * 6),
      seed = 1847,
      buffer,
      pixels,
      width,
      height,
      ratio;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (var i = 0; i < cloud.length; i += 6) {
      var a = random() * tau,
        u = random(),
        side = random() > 0.5 ? 1 : -1,
        scatter = (random() + random() + random() - 1.5) * (random() < 0.24 ? 0.47 : 0.056),
        fold = Math.cos(2 * a + side * u * 2.45),
        radius = 0.35 + 0.58 * u + scatter * 0.85 + 0.06 * fold,
        bend = Math.sin(Math.PI * u);
      cloud[i] = Math.cos(a) * radius;
      cloud[i + 1] = Math.sin(a) * radius;
      cloud[i + 2] = side * bend * (0.12 + 0.065 * fold) + scatter;
      cloud[i + 3] = random();
      cloud[i + 4] = random();
      cloud[i + 5] = side * bend;
    }
    var lights = new Float32Array(4 * 100);
    function resize(d) {
      ratio = d;
      motion = null;
      activeUntil = 0;
      count = Math.min(budget, Math.max(3400, Math.round((c.canvas.height / d) * 63)));
      width = c.canvas.width;
      height = c.canvas.height;
      buffer = c.createImageData(width, height);
      pixels = buffer.data;
    }
    function draw(phase, tilt, pointer, pulse, dt) {
      if (!pixels) return;
      var cx = width / 2,
        cy = height / 2,
        r = Math.min(width * 0.38, height * 0.46),
        pitch = 0.84 + 0.08 * Math.sin(phase + step) + tilt * 0.16,
        cp = Math.cos(pitch),
        sp = Math.sin(pitch),
        sn = Math.sin(phase * 0.26),
        cs = Math.cos(phase * 0.26),
        wave = Math.sin(phase * 1.6) * 0.028,
        reach = 0.52 * r,
        front = (1 - pulse) * 1.65 * r,
        nl = 0;
      /* Integrate the exact damped spring over this frame. Positions stay
         continuous across swipes, even at the low-power frame rate. */
      var live = pointer.force > 0.01 || pulse > 0.01;
      activeUntil = live ? 1.1 : Math.max(0, activeUntil - dt);
      if (live && !motion) motion = new Float32Array(count * 4);
      var responding = motion && activeUntil > 0,
        decay = Math.exp(-7 * dt),
        co = Math.cos(11 * dt) * decay,
        si = (Math.sin(11 * dt) * decay) / 11;
      pixels.fill(0);
      for (var i = 0; i < count * 6; i += 6) {
        var across = cloud[i] * cs - cloud[i + 1] * sn,
          axis = cloud[i] * sn + cloud[i + 1] * cs,
          up = cloud[i + 2] + cloud[i + 5] * wave,
          z = axis * sp + up * cp,
          scale = r / (1.17 - 0.32 * z),
          x = cx + (across + z * tilt * 0.16) * scale * 1.48,
          y = cy + (axis * cp - up * sp - 0.08 + across * (0.18 + tilt * 0.09)) * scale,
          lum = cloud[i + 3],
          hue = cloud[i + 4],
          energy = 0;
        if (responding) {
          var k = (i / 6) * 4,
            ox = motion[k],
            oy = motion[k + 1],
            vx = motion[k + 2],
            vy = motion[k + 3],
            tx = 0,
            ty = 0;
          if (live) {
            var dx = x - pointer.x * width,
              dy = y - pointer.y * height,
              distance = Math.sqrt(dx * dx + dy * dy) + 1,
              swirl = Math.max(0, 1 - distance / reach) * pointer.force,
              waveX = x - pointer.tapX * width,
              waveY = y - pointer.tapY * height,
              waveR = Math.sqrt(waveX * waveX + waveY * waveY) + 1,
              ripple = Math.max(0, 1 - Math.abs(waveR - front) / (0.24 * r)) * pulse,
              push = (swirl * 0.16 * r) / distance,
              surge = (ripple * 0.26 * r) / waveR;
            tx = dx * push - dy * swirl * 0.94 + waveX * surge;
            ty = dy * push + dx * swirl * 0.94 + waveY * surge;
            energy = swirl + ripple;
          }
          var ax = ox - tx,
            ay = oy - ty;
          x += motion[k] = tx + ax * co + (vx + 7 * ax) * si;
          y += motion[k + 1] = ty + ay * co + (vy + 7 * ay) * si;
          motion[k + 2] = vx * co - (7 * vx + 170 * ax) * si;
          motion[k + 3] = vy * co - (7 * vy + 170 * ay) * si;
        }
        if (x < 1 || y < 1 || x >= width - 2 || y >= height - 2) continue;
        var edge = Math.min(1, (x * 4) / cx, ((width - x) * 4) / cx, (y * 6) / cy, ((height - y) * 6) / cy),
          alpha = edge * (0.52 + 0.24 * z) * (40 + 210 * lum * lum + 135 * energy),
          cool = hue < 0.26,
          hot = lum > 0.85 || energy > 0.4,
          red = hot ? 255 : cool ? 96 : 236,
          green = hot ? 239 : cool ? 204 : 174,
          blue = hot ? 202 : cool ? 201 : 84,
          ix = 4 * ((x | 0) + (y | 0) * width);
        /* A sharp core and a subpixel halo on brighter, nearer grains. */
        pixels[ix] = red;
        pixels[ix + 1] = green;
        pixels[ix + 2] = blue;
        pixels[ix + 3] += alpha;
        if (lum + z * 0.18 + energy * 0.25 > 0.86 && ratio > 1.1) {
          for (var j = 1; j < 4; j++) {
            var at = ix + 4 * ((j & 1) + (j >> 1) * width);
            pixels[at] = red;
            pixels[at + 1] = green;
            pixels[at + 2] = blue;
            pixels[at + 3] += alpha * 0.53;
          }
        }
        if (lum > 0.9987 && nl < lights.length) {
          lights[nl++] = x / ratio;
          lights[nl++] = y / ratio;
          lights[nl++] = edge * (0.68 + z * 0.3);
          lights[nl++] = hue;
        }
      }
      c.putImageData(buffer, 0, 0);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (var k = 0; k < nl; k += 4) {
        var sx = lights[k],
          sy = lights[k + 1],
          strength = lights[k + 2];
        c.globalAlpha = strength * 0.6;
        flare(c, sx, sy, 5 + strength * 5, lights[k + 3] < 0.26 ? '#56bfc9' : '#fbd188');
        c.globalAlpha = strength;
        c.fillStyle = '#fff8e9';
        c.fillRect(sx - 0.85, sy - 0.85, 1.7, 1.7);
        if (lights[k + 3] > 0.82) {
          c.fillRect(sx - 0.38, sy - 5, 0.76, 10);
          c.fillRect(sx - 5, sy - 0.38, 10, 0.76);
        }
      }
      c.restore();
    }
    return {
      resize: resize,
      draw: draw,
      reduce: function () {
        budget = Math.max(3400, Math.floor(count * 0.75));
        count = Math.min(count, budget);
      }
    };
  }

  /* The notification has a much smaller budget. A wave of light travels
     along the count. Keep the text area quiet, even on a light surface. */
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
  A.lightBand = function (c, w, h, ink, progress) {
    ribbon(c, w, h, ink, document.documentElement.dataset.theme === 'light', 1, 0, 0, progress * 33);
  };
  // Reuse the same seeds through rotation. A tap pushes grains away from the
  // fingertip; a shake releases the whole field. Neither is a counting event.
  function islandDust(c, small) {
    var seed = 431,
      size = small ? 270 : 510,
      data = new Float32Array(size * 5);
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
    var age = 2,
      ox,
      oy,
      wide,
      progress = 0,
      rtl = document.documentElement.dir === 'rtl';
    return {
      scatter: function (x, y) {
        wide = x == null;
        ox = wide ? 0.5 : x;
        oy = wide ? 0.5 : y;
        age = 0;
      },
      reduce: function () {
        size = Math.min(size, 270);
      },
      draw: function (w, h, ink, light, phase, count, dt, still) {
        age += dt;
        progress += (count / 33 - progress) * (still ? 1 : 1 - Math.exp(-9 * dt));
        var burst = age < 1.25 && !still ? 16 * age * Math.exp(-6 * age) : 0;
        var edge = progress * w,
          teal = light ? '#006f73' : '#70e3d5';
        c.save();
        if (rtl) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        // A shallow pool of light advances under the type. Keep its leading edge soft.
        if (edge > 0) {
          var wash = c.createLinearGradient(0, 0, 0, h);
          wash.addColorStop(0, 'transparent');
          wash.addColorStop(0.52, 'transparent');
          wash.addColorStop(1, ink);
          c.fillStyle = wash;
          c.globalAlpha = light ? 0.18 : 0.24;
          c.beginPath();
          c.moveTo(0, h);
          c.lineTo(0, h * 0.5);
          c.lineTo(Math.max(0, edge - 18), h * 0.5);
          c.quadraticCurveTo(edge, h * 0.6, edge, h);
          c.fill();
          c.globalAlpha = 0.47;
          flare(c, edge, h, h * 0.46, ink);
        }
        for (var i = 0; i < size * 5; i += 5) {
          var depth = data[i + 3],
            a = data[i + 2] + phase * (0.5 + depth);
          var x = data[i] * w + Math.sin(a) * 8,
            y = data[i + 1] * h + Math.cos(a * 1.4) * 3;
          if (burst) {
            var dx = x - (rtl ? 1 - ox : ox) * w,
              dy = y - oy * h;
            var impulse = burst * (0.25 + depth);
            var angle = wide ? a : Math.atan2(dy, dx) + (data[i + 4] - 0.5) * 1.15;
            x += Math.cos(angle) * impulse * (wide ? 56 : 42);
            y += Math.sin(angle) * impulse * h * 0.52;
          }
          if (y < 0 || y > h || x < 0 || x > w) continue;
          var bright = progress > 0 ? Math.max(0, 1 - Math.abs(x - edge) / 26) : 0;
          var rim = Math.abs((2 * y) / h - 1);
          var r = (0.48 + depth * depth * 0.99) * (1 + bright * 0.48 + burst * 0.27);
          c.globalAlpha = Math.min(
            0.92,
            (light ? 0.62 : 1) *
              (0.1 + rim * rim * 0.67) *
              (0.5 + 0.5 * data[i + 4] + bright + burst * 0.55 + (x < edge ? 0.55 : 0))
          );
          c.fillStyle = data[i + 4] < 0.23 ? teal : ink;
          c.fillRect(x, y, r, r);
          if (depth > 0.942 && rim > 0.48) {
            c.fillRect(x - r, y + r * 0.32, r * 3, r * 0.36);
            c.fillRect(x + r * 0.32, y - r, r * 0.36, r * 3);
            c.globalAlpha *= 0.18;
            c.beginPath();
            c.arc(x + r * 0.5, y + r * 0.5, r * 1.9, 0, tau);
            c.fill();
          }
        }
        c.restore();
      }
    };
  }
  A.weave = function (host, band) {
    if (!host || !window.CanvasRenderingContext2D) return;
    var canvas = document.createElement('canvas'),
      c = canvas.getContext('2d');
    if (!c) return;
    canvas.className = 'weave';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    var small = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 2,
      still = window.matchMedia('(prefers-reduced-motion: reduce)'),
      scene = host.closest('.ob'),
      step = scene ? Number(scene.dataset.step || 0) : 0,
      dust = band && host.classList.contains('dn-island') ? islandDust(c, small) : null,
      paused = false,
      settle = 0,
      stopped = false,
      stars = band ? null : sky(c, small, step),
      pointer = { x: 0.5, y: 0.5, tapX: 0.5, tapY: 0.5, force: 0 },
      release = 0,
      target = 0,
      last = 0,
      end = 0,
      frame = 0,
      tilt = 0,
      aim = 0,
      velocity = 0,
      count = 0,
      phase = step * 0.72,
      pulse = 0,
      w,
      h,
      ink,
      light,
      slow = 0,
      surface = band ? host : scene || host;
    function draw(dt) {
      if (stars) stars.draw(phase, tilt, pointer, pulse, dt || 0);
      else {
        c.clearRect(0, 0, w, h);
        if (dust) dust.draw(w, h, ink, light, phase, count, dt || 0, quiet());
        else ribbon(c, w, h, ink, light, phase, tilt, pulse, count);
      }
    }
    function refresh() {
      if (stopped || !host.isConnected) return;
      var d = Math.min(Math.max(1.5, devicePixelRatio || 1), small ? 1.5 : 2.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width === Math.round(w * d) && canvas.height === Math.round(h * d) && ink) return;
      if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d);
      if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      ink = getComputedStyle(host.querySelector('.dn-ar') || host).color;
      light = document.documentElement.dataset.theme === 'light';
      if (stars) stars.resize(d);
      draw();
    }
    function quiet() {
      return (
        still.matches || !A.S.prefs.motion || A.S.prefs.calm || document.documentElement.classList.contains('calm')
      );
    }
    function tick(now) {
      frame = 0;
      if (stopped || document.hidden || !host.isConnected || quiet()) return;
      var dt = Math.min(0.06, (now - last) / 1000);
      if (dt >= (dust && !small ? 0.03 : band ? 0.05 : small ? 0.045 : 0.03)) {
        last = now;
        if (now > release) aim = target = 0;
        velocity += ((aim - tilt) * 65 - velocity * 12) * dt;
        tilt += velocity * dt;
        pulse = Math.max(0, pulse - dt * 1.16);
        pointer.force += (target - pointer.force) * (1 - Math.exp(-10 * dt));
        phase += dt * ((band ? 0.8 : 0.22) + Math.abs(velocity) * 0.15 + pulse * 0.44);
        var start = performance.now();
        draw(dt);
        if (performance.now() - start > 8 && ++slow >= 3) {
          if (stars) stars.reduce();
          if (dust) dust.reduce();
          small = true;
          slow = 0;
        }
      }
      /* the island's band keeps drifting for as long as it is on screen, not only after a touch or a count */
      if (band ? !paused || now < settle : now < end) frame = requestAnimationFrame(tick);
    }
    function wake(ms) {
      if (stopped || quiet() || document.hidden || !w || !h) return;
      end = Math.max(end, performance.now() + ms);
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
          if (dust) scatter(pointer.x, pointer.y);
          pointer.tapX = pointer.x;
          pointer.tapY = pointer.y;
          pulse = 1;
        }
      }
      wake(band ? 1450 : 2150);
    }
    function scatter(x, y) {
      if (!dust || stopped || quiet()) return;
      dust.scatter(x, y);
      settle = performance.now() + 1350;
      wake(1350);
    }
    var nextShake = 0;
    function motion(e) {
      var lin = e.acceleration,
        hasLin = lin && (lin.x != null || lin.y != null || lin.z != null),
        v = hasLin ? lin : e.accelerationIncludingGravity,
        thresh = hasLin ? 144 : 320;
      if (!v || performance.now() < nextShake) return;
      var x = v.x || 0,
        y = v.y || 0,
        z = v.z || 0;
      if (x * x + y * y + z * z < thresh) return;
      nextShake = performance.now() + 700;
      scatter();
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
    wake(band ? 14000 : 4600);
    return {
      scatter: scatter,
      pause: function (value) {
        paused = value;
        if (!paused) wake(1100);
      },
      beat: function (n) {
        count = n;
        // The next animation frame already paints the new count. Still mode has no frame.
        if (quiet()) return draw();
        pulse = 1;
        wake(1100);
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
