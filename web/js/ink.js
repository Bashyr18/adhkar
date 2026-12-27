/* The sūrah's name, set in its calligraphy on a surface that can be touched. The surface is worked out as water is: a
   field of heights under the wave equation, and with it an elastic sheet that carries the letters after the finger and
   lets them swing home. The letters are drawn through it, pixel for pixel when it lies still, raised like gilding and lit
   from one side; a quick stroke lifts a little of their gold, which drifts and settles back. It costs nothing at rest:
   once all is still, nothing runs. */
(function () {
  'use strict';
  var A = window.A,
    CELL = 4 /* px of the page to a cell of the surface */,
    HALF = 'precision highp float;',
    X = null /* the one canvas, its programs and what lies on it */,
    dead = false,
    shown = ''; /* the name already written out since the app was opened */
  var less = matchMedia('(prefers-reduced-motion: reduce)');
  function still() {
    return !A.S.prefs.motion || A.S.prefs.calm || less.matches;
  }
  var VERT = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}',
    FRAG =
      '#version 300 es\n' +
      HALF +
      'in vec2 v;out vec4 o;uniform sampler2D ink,sea;uniform vec2 size;uniform vec3 lo,mid,hi;uniform vec3 L;uniform float pen,dark,near;' +
      'vec2 g(vec2 q){return texture(ink,vec2(q.x,1.-q.y)).rg;}' +
      'void main(){vec4 s=texture(sea,v);vec2 off=(s.rg*9.+s.ba)/size;vec2 q=v-off;vec2 e=1.4*near/size;' +
      'float c=g(q).r;' +
      /* the letters' own relief, from their softened shape, and the tilt of the water under them */
      'vec2 n=vec2(g(q-vec2(e.x,0.)).g-g(q+vec2(e.x,0.)).g,g(q-vec2(0.,e.y)).g-g(q+vec2(0.,e.y)).g);' +
      'vec3 N=normalize(vec3(n*2.1-s.rg*2.6,1.));vec3 l=normalize(vec3(L.xy-(v-.5)*vec2(size.x/size.y,1.),L.z));' +
      'float d=max(dot(N,l),0.);vec3 h=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(N,h),0.),42.);' +
      'vec3 col=mix(lo,mid,smoothstep(.35,.95,d));col=mix(col,hi,clamp(sp*.95,0.,1.));' +
      /* written from the right */
      'float w=1.;float glow=0.;if(pen<1.){float x=1.-v.x;float a=pen*1.25-.12;w=1.-smoothstep(a-.10,a,x+(v.y-.5)*.06);glow=exp(-pow((x-a+.05)*22.,2.))*(1.-pen);}' +
      'float al=c*w;col=mix(col,hi,min(1.,glow*1.4));' +
      /* the light on the water itself */
      'float cr=clamp((dot(-s.rg,l.xy))*1.5,0.,1.);float sh=(cr*cr*.55+glow*.10)*(1.-al)*dark*smoothstep(0.,.16,min(v.x,1.-v.x))*smoothstep(0.,.3,min(v.y,1.-v.y));' +
      'o=vec4(col*al+hi*sh,al+sh*.6);}',
    PV =
      '#version 300 es\nin vec4 a;uniform vec2 size;out float f;void main(){f=a.w;gl_Position=vec4(a.x/size.x*2.-1.,1.-a.y/size.y*2.,0.,1.);gl_PointSize=a.z;}',
    PF =
      '#version 300 es\n' +
      HALF +
      'in float f;out vec4 o;uniform vec3 hi;void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.1,r)*f;o=vec4(hi*k,k);}';

  function program(g, vs, fs) {
    var p = g.createProgram();
    [
      [g.VERTEX_SHADER, vs],
      [g.FRAGMENT_SHADER, fs]
    ].forEach(function (x) {
      var s = g.createShader(x[0]);
      g.shaderSource(s, x[1]);
      g.compileShader(s);
      g.attachShader(p, s);
    });
    g.bindAttribLocation(p, 0, vs === VERT ? 'p' : 'a');
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p) || 'link');
    var u = {};
    for (var i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i--;) {
      var n = g.getActiveUniform(p, i).name;
      u[n] = g.getUniformLocation(p, n);
    }
    return { p: p, u: u };
  }
  function make() {
    var cv = document.createElement('canvas'),
      g = cv.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        powerPreference: 'low-power'
      });
    if (!g) return null;
    var x = { cv: cv, g: g, face: program(g, VERT, FRAG), dust: program(g, PV, PF), raf: 0, bits: [] };
    x.quad = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, x.quad);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    x.pts = g.createBuffer();
    x.ink = texture(g);
    x.sea = texture(g);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener('webglcontextlost', function () {
      dead = true;
      cancelAnimationFrame(x.raf);
      x.raf = 0;
      if (x.host) x.host.classList.remove('live');
      X = null;
    });
    return x;
  }
  function texture(g) {
    var t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (k) {
      g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
    });
    [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(function (k) {
      g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
    });
    return t;
  }
  function rgb(host, name) {
    var i = document.createElement('i');
    i.style.color = 'var(' + name + ')';
    host.appendChild(i);
    var m = getComputedStyle(i).color.match(/[\d.]+/g) || [200, 160, 80];
    i.remove();
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  }
  /* the name in ink and, softened, its relief */
  function write(x) {
    var c = document.createElement('canvas'),
      w = (c.width = x.cv.width),
      h = (c.height = x.cv.height),
      k = c.getContext('2d', { willReadFrequently: true }),
      size = 100;
    k.font = size + "px 'Mushaf Art'";
    var m = k.measureText(x.text),
      tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    size *= Math.min((w * 0.86) / tw, (h * 0.8) / th);
    k.font = size + "px 'Mushaf Art'";
    m = k.measureText(x.text);
    k.fillText(
      x.text,
      Math.round((w - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2),
      Math.round((h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    );
    var d = k.getImageData(0, 0, w, h).data,
      a = new Float32Array(w * h),
      out = new Uint8Array(w * h * 2),
      spots = [];
    for (var i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    var b = a.slice(),
      r = Math.max(1, Math.round(x.dpr * 1.1));
    for (var n = 0; n < 2; n++) {
      blur(b, w, h, r, 1, w, h);
      blur(b, w, h, r, w, h, w);
    }
    for (i = 0; i < a.length; i++) {
      out[i * 2] = a[i];
      out[i * 2 + 1] = b[i];
      if (a[i] > 200 && i % 37 === 0) spots.push(i);
    }
    x.spots = spots;
    var g = x.g;
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.bindTexture(g.TEXTURE_2D, x.ink);
    g.texImage2D(g.TEXTURE_2D, 0, g.RG8, w, h, 0, g.RG, g.UNSIGNED_BYTE, out);
  }
  /* a running mean along every line: step from one pixel to the next, run pixels to a line, so many lines */
  function blur(b, w, h, r, step, run, lines) {
    var line = new Float32Array(run),
      over = step === 1 ? w : 1;
    for (var j = 0; j < lines; j++) {
      var o = j * over,
        sum = 0;
      for (var i = 0; i < run; i++) line[i] = b[o + i * step];
      for (i = -r; i <= r; i++) sum += line[Math.max(0, i)];
      for (i = 0; i < run; i++) {
        b[o + i * step] = sum / (2 * r + 1);
        sum += line[Math.min(run - 1, i + r + 1)] - line[Math.max(0, i - r)];
      }
    }
  }

  /* ---------- the surface ---------- */
  function lay(x) {
    x.nx = Math.max(8, Math.round(x.w / CELL));
    x.ny = Math.max(6, Math.round(x.h / CELL));
    var n = x.nx * x.ny;
    ['u', 'v', 'dx', 'dy', 'vx', 'vy'].forEach(function (k) {
      x[k] = new Float32Array(n);
    });
    x.up = new Float32Array(n * 4);
    x.taut = false;
  }
  /* a finger at a place of the surface, going so fast (px a second), pressing so hard */
  function press(x, px, py, vx, vy, hard) {
    var cx = (px / x.w) * x.nx - 0.5,
      cy = (1 - py / x.h) * x.ny - 0.5,
      R = 5.5;
    for (var j = Math.max(1, Math.floor(cy - R * 2)); j <= Math.min(x.ny - 2, cy + R * 2); j++)
      for (var i = Math.max(1, Math.floor(cx - R * 2)); i <= Math.min(x.nx - 2, cx + R * 2); i++) {
        var q = ((i - cx) * (i - cx) + (j - cy) * (j - cy)) / (R * R),
          f = Math.exp(-q * 1.5),
          k = j * x.nx + i;
        x.v[k] -= f * hard;
        x.vx[k] += f * vx * 0.5;
        x.vy[k] -= f * vy * 0.5;
      }
    if (vx || vy) x.taut = true;
    wake(x);
  }
  /* What has died away is set to nothing: numbers left to fade for ever become so small that a processor takes a
     hundred times as long over each of them. And the sheet is worked out only while something is pulling on it. */
  function step(x, dt) {
    var nx = x.nx,
      ny = x.ny,
      u = x.u,
      v = x.v,
      dx = x.dx,
      dy = x.dy,
      vx = x.vx,
      vy = x.vy,
      fade = Math.exp(-dt * 2.6),
      swing = Math.exp(-dt * 5.2),
      wave = 900 * dt,
      sink = 14 * dt,
      pull = 620 * dt,
      back = 190 * dt,
      top = 0,
      fast = 0,
      far = 0,
      n = u.length,
      i,
      j,
      k,
      a;
    for (j = 1; j < ny - 1; j++)
      for (i = 1, k = j * nx + 1; i < nx - 1; i++, k++) {
        a = u[k];
        a = (v[k] + (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * a) * wave - a * sink) * fade;
        v[k] = a < 1e-4 && a > -1e-4 ? 0 : a;
      }
    for (k = 0; k < n; k++) {
      a = u[k] + v[k] * dt;
      u[k] = a = a < 1e-6 && a > -1e-6 ? 0 : a;
      if (a < 0) a = -a;
      if (a > top) top = a;
      a = v[k];
      if (a < 0) a = -a;
      if (a > fast) fast = a;
    }
    if (x.taut) {
      for (j = 1; j < ny - 1; j++)
        for (i = 1, k = j * nx + 1; i < nx - 1; i++, k++) {
          a = dx[k];
          a = (vx[k] + (dx[k - 1] + dx[k + 1] + dx[k - nx] + dx[k + nx] - 4 * a) * pull - a * back) * swing;
          vx[k] = a < 1e-3 && a > -1e-3 ? 0 : a;
          a = dy[k];
          a = (vy[k] + (dy[k - 1] + dy[k + 1] + dy[k - nx] + dy[k + nx] - 4 * a) * pull - a * back) * swing;
          vy[k] = a < 1e-3 && a > -1e-3 ? 0 : a;
        }
      var go = 0;
      for (k = 0; k < n; k++) {
        a = dx[k] + vx[k] * dt;
        dx[k] = a = a > 20 ? 20 : a < -20 ? -20 : a < 1e-4 && a > -1e-4 ? 0 : a;
        if (a < 0) a = -a;
        if (a > far) far = a;
        a = dy[k] + vy[k] * dt;
        dy[k] = a = a > 14 ? 14 : a < -14 ? -14 : a < 1e-4 && a > -1e-4 ? 0 : a;
        if (a < 0) a = -a;
        if (a > far) far = a;
        a = Math.abs(vx[k]) + Math.abs(vy[k]);
        if (a > go) go = a;
      }
      x.taut = far > 1e-3 || go > 0.02;
    }
    return Math.max(top * 3, far * 0.3, fast * 0.05);
  }
  function gild(x, px, py, vx, vy) {
    var fast = Math.hypot(vx, vy);
    if (fast < 260 || !x.spots.length) return;
    for (var t = 0, got = 0; t < 40 && got < 3 && x.bits.length < 150; t++) {
      var s = x.spots[(Math.random() * x.spots.length) | 0],
        sx = (s % x.cv.width) / x.dpr,
        sy = Math.floor(s / x.cv.width) / x.dpr;
      if (Math.hypot(sx - px, sy - py) > 26) continue;
      got++;
      x.bits.push({
        x: sx,
        y: sy,
        hx: sx,
        hy: sy,
        vx: vx * 0.16 + (Math.random() - 0.5) * 70,
        vy: vy * 0.16 + (Math.random() - 0.7) * 70,
        t: 0,
        life: 1.3 + Math.random() * 1.1,
        z: 0.9 + Math.random() * 1.5,
        k: Math.random() * 7
      });
    }
  }
  function drift(x, dt) {
    x.bits = x.bits.filter(function (b) {
      b.t += dt;
      /* carried by the air at first, then drawn home */
      var home = A.clamp((b.t - 0.45) / b.life, 0, 1) * 34,
        air = Math.sin(b.y * 0.06 + b.t * 2.4 + b.k) * 60;
      b.vx += (air + (b.hx - b.x) * home) * dt;
      b.vy += (26 + Math.cos(b.x * 0.05 + b.t * 2 + b.k) * 48 + (b.hy - b.y) * home) * dt;
      var drag = Math.exp(-dt * 2.6);
      b.vx *= drag;
      b.vy *= drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.t < b.life + 0.5;
    });
  }

  function draw(x) {
    var g = x.g,
      n = x.nx,
      m = x.ny,
      up = x.up,
      u = x.u;
    for (var j = 0, k = 0, at = 0; j < m; j++) {
      var over = j < m - 1 ? n : 0,
        under = j ? n : 0;
      for (var i = 0; i < n; i++, k++, at += 4) {
        up[at] = (u[i < n - 1 ? k + 1 : k] - u[i ? k - 1 : k]) * 0.5;
        up[at + 1] = (u[k + over] - u[k - under]) * 0.5;
        up[at + 2] = x.dx[k];
        up[at + 3] = x.dy[k];
      }
    }
    g.viewport(0, 0, x.cv.width, x.cv.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(x.face.p);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, x.sea);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, n, m, 0, g.RGBA, g.FLOAT, up);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, x.ink);
    var q = x.face.u;
    g.uniform1i(q.ink, 0);
    g.uniform1i(q.sea, 1);
    g.uniform2f(q.size, x.w, x.h);
    g.uniform3fv(q.lo, x.lo);
    g.uniform3fv(q.mid, x.mid);
    g.uniform3fv(q.hi, x.hi);
    g.uniform3f(q.L, x.lx * (x.w / x.h) * 0.5, x.ly, 1.15);
    g.uniform1f(q.pen, x.pen);
    g.uniform1f(q.dark, x.night ? 1 : 0.55);
    g.uniform1f(q.near, 1);
    g.bindBuffer(g.ARRAY_BUFFER, x.quad);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (x.bits.length) {
      var a = new Float32Array(x.bits.length * 4);
      x.bits.forEach(function (b, i) {
        var f = Math.min(1, b.t * 9) * A.clamp((b.life + 0.5 - b.t) * 2, 0, 1);
        a.set([b.x, b.y, b.z * 2 * x.dpr, f], i * 4);
      });
      g.useProgram(x.dust.p);
      g.uniform2f(x.dust.u.size, x.w, x.h);
      g.uniform3fv(x.dust.u.hi, x.mid);
      g.bindBuffer(g.ARRAY_BUFFER, x.pts);
      g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW);
      g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
      g.drawArrays(g.POINTS, 0, x.bits.length);
    }
  }
  function wake(x) {
    x.rest = 0;
    if (!x.raf && x.on) {
      x.last = 0;
      x.raf = requestAnimationFrame(loop);
    }
  }
  function loop(now) {
    var x = X;
    if (!x) return;
    /* still held while this frame is worked out: what presses the water here must not ask for a second loop */
    x.raf = -1;
    if (!x.on || !x.host.isConnected) return (x.raf = 0);
    var dt = x.last ? Math.min(0.05, (now - x.last) / 1000) : 1 / 60;
    x.last = now;
    x.t += dt;
    if (x.pen < 1) {
      x.pen = Math.min(1, x.pen + dt / 1.25);
      var at = 1.12 - x.pen * 1.25;
      if (at > 0 && at < 1) press(x, at * x.w, x.h * (0.5 + 0.2 * Math.sin(x.pen * 19)), 0, 0, 130 * dt);
    }
    var e = 0;
    for (var i = 0, n = Math.max(1, Math.round(dt * 120)); i < n; i++) e = step(x, dt / n);
    drift(x, dt);
    /* the light follows the hand, or the way the phone is held, and otherwise passes slowly over */
    var aim = x.hand ? (x.hx / x.w - 0.5) * 1.8 : x.lean[0] + Math.sin(x.t * 0.7) * 0.75,
      high = x.hand ? 0.5 - x.hy / x.h : 0.55 + x.lean[1];
    x.lx += (aim - x.lx) * Math.min(1, dt * 4);
    x.ly += (high - x.ly) * Math.min(1, dt * 4);
    draw(x);
    x.host.classList.add('live');
    x.rest = e < 0.05 && !x.bits.length && !x.hand && x.pen >= 1 ? x.rest + dt : 0;
    x.raf = x.rest < 2 ? requestAnimationFrame(loop) : 0;
  }

  /* ---------- the hand, and the way the phone is held ---------- */
  function hands(host) {
    var last = null,
      moved = 0;
    function at(e) {
      var b = host.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top, t: e.timeStamp };
    }
    host.addEventListener('pointerdown', function (e) {
      if (!X || X.host !== host) return;
      last = at(e);
      moved = 0;
      X.hand = true;
      X.hx = last.x;
      X.hy = last.y;
      press(X, last.x, last.y, 0, 0, 62);
    });
    host.addEventListener('pointermove', function (e) {
      if (!X || X.host !== host) return;
      var p = at(e),
        o = last || p,
        dt = Math.max(0.008, (p.t - o.t) / 1000),
        vx = A.clamp((p.x - o.x) / dt, -1400, 1400),
        vy = A.clamp((p.y - o.y) / dt, -1400, 1400),
        far = Math.hypot(p.x - o.x, p.y - o.y);
      last = p;
      moved += far;
      X.hx = p.x;
      X.hy = p.y;
      if (e.pointerType === 'mouse' && !e.buttons) {
        X.hand = true;
        press(X, p.x, p.y, vx * 0.35, vy * 0.35, Math.min(9, far * 0.5));
      } else {
        /* every place along the stroke, however fast it came */
        for (var i = 1, n = A.clamp(Math.round(far / 14), 1, 8); i <= n; i++) {
          var qx = o.x + ((p.x - o.x) * i) / n,
            qy = o.y + ((p.y - o.y) * i) / n;
          press(X, qx, qy, vx / Math.sqrt(n), vy / Math.sqrt(n), Math.min(14, 2 + far * 1.1) / Math.sqrt(n));
          gild(X, qx, qy, vx, vy);
        }
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) {
      host.addEventListener(k, function () {
        last = null;
        if (X) {
          X.hand = false;
          wake(X);
        }
      });
    });
    host.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });
    /* a stroke is play; a tap opens the page */
    host.addEventListener(
      'click',
      function (e) {
        if (moved > 9) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );
  }
  function lean(e) {
    var x = X;
    if (!x || !x.on || e.gamma == null) return;
    var g = A.clamp(e.gamma, -50, 50),
      b = A.clamp(e.beta - 45, -50, 50);
    if (!x.held) x.held = [g, b];
    var dg = g - x.held[0],
      db = b - x.held[1];
    if (Math.abs(dg) + Math.abs(db) < 2.2) return;
    x.held = [g, b];
    x.lean = [g / 42, -b / 90];
    /* the water runs to the lower side */
    for (var j = 1; j < x.ny - 1; j++)
      for (var i = 1; i < x.nx - 1; i++)
        x.v[j * x.nx + i] += A.clamp(dg, -8, 8) * (i / x.nx - 0.5) * 0.9 + A.clamp(db, -8, 8) * (0.5 - j / x.ny) * 0.7;
    wake(x);
  }

  /* the name in this place: <span class="ink" data-ink="its letters"><span>…</span></span>, whose own text stands until
     the surface is ready, and wherever there is none */
  A.inkNow = function () {
    return X;
  };
  A.ink = function (host) {
    if (!host || dead || still()) return;
    /* the page is on the screen first; its water is poured in the first quiet moment after */
    var idle =
      window.requestIdleCallback ||
      function (f) {
        return setTimeout(f, 60);
      };
    if (shown !== host.dataset.ink) host.classList.add('soon');
    requestAnimationFrame(function () {
      idle(
        function () {
          if (host.isConnected) pour(host);
        },
        { timeout: 350 }
      );
    });
  };
  function pour(host) {
    try {
      X = X || make();
    } catch (e) {
      X = null;
    }
    if (!X) {
      dead = true;
      host.classList.remove('soon');
      return;
    }
    var x = X,
      text = host.dataset.ink,
      fresh = shown !== text;
    document.fonts.load("40px 'Mushaf Art'", text).then(
      function () {
        host.classList.remove('soon');
        if (X !== x || !host.isConnected) return;
        cancelAnimationFrame(x.raf);
        x.raf = 0;
        x.host = host;
        x.text = text;
        x.on = true;
        x.hand = false;
        x.bits = [];
        x.t = 0;
        x.lx = -0.4;
        x.ly = 0.5;
        x.lean = x.lean || [0, 0];
        x.pen = fresh ? 0 : 1;
        shown = text;
        host.appendChild(x.cv);
        fit(x);
        hands(host);
        wake(x);
        if (x.eye) x.eye.disconnect();
        x.eye = new IntersectionObserver(function (l) {
          x.on = l[l.length - 1].isIntersecting && !document.hidden;
          if (x.on) wake(x);
        });
        x.eye.observe(host);
        if (x.sized) x.sized.disconnect();
        x.sized = new ResizeObserver(function () {
          if (x.host === host && host.isConnected && (host.clientWidth !== x.w || host.clientHeight !== x.h)) {
            fit(x);
            wake(x);
          }
        });
        x.sized.observe(host);
        removeEventListener('deviceorientation', lean);
        addEventListener('deviceorientation', lean);
      },
      function () {
        host.classList.remove('soon');
      }
    );
  }
  function fit(x) {
    x.w = x.host.clientWidth || 300;
    x.h = x.host.clientHeight || 90;
    x.dpr = Math.min(3, window.devicePixelRatio || 1);
    x.cv.width = Math.round(x.w * x.dpr);
    x.cv.height = Math.round(x.h * x.dpr);
    x.night = document.documentElement.dataset.theme === 'dark';
    x.lo = rgb(x.host, '--ink-lo');
    x.mid = rgb(x.host, '--ink-mid');
    x.hi = rgb(x.host, '--ink-hi');
    lay(x);
    write(x);
  }
  /* left behind with its page: nothing listens */
  A.inkRest = function () {
    removeEventListener('deviceorientation', lean);
    if (!X) return;
    X.on = false;
    if (X.eye) X.eye.disconnect();
    if (X.sized) X.sized.disconnect();
  };
})();
