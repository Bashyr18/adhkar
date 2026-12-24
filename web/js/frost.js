/* Frost on the glass of Today's sky, when it snows or freezes outside: a faint bloom of fine crystals that clings to the
   edges, a little further in the colder it is and the harder it snows. It is made once, comes slowly, and then costs
   nothing. A finger melts a place in it, and it closes over again. */
(function () {
  'use strict';
  var A = window.A,
    W = A.wx,
    kept = null;

  /* how hard it has frozen, 0 to 1 */
  W.cold = function (w) {
    if (!w) return 0;
    var f = 0,
      low = A.clamp(-w.temp / 15, 0, 1);
    if (w.kind === 'snow') f = (0.3 + 0.16 * w.deep + 0.36 * low) * (w.temp > 1.5 ? 0.55 : 1);
    else if (w.temp <= -2) f = 0.14 + 0.62 * A.clamp((-w.temp - 2) / 16, 0, 1) + (w.kind === 'fog' ? 0.14 : 0);
    return Math.round(A.clamp(f, 0, 1) * 8) / 8;
  };

  /* chance that is the same each time for the same place */
  function at(x, y, s) {
    var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function soft(x, y, s) {
    var i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    var a = at(i, j, s),
      b = at(i, j + 1, s);
    a += (at(i + 1, j, s) - a) * u;
    b += (at(i + 1, j + 1, s) - b) * u;
    return a + (b - a) * v;
  }
  /* a floor of tiny crystals: each takes the light its own way, and they meet in fine bright seams */
  function crystal(x, y, s) {
    var i = Math.floor(x),
      j = Math.floor(y),
      one = 9,
      two = 9,
      face = 0;
    for (var b = -1; b < 2; b++)
      for (var a = -1; a < 2; a++) {
        var dx = i + a + at(i + a, j + b, s) - x,
          dy = j + b + at(i + a, j + b, s + 1) - y,
          d = dx * dx + dy * dy;
        if (d < one) {
          two = one;
          one = d;
          face = at(i + a, j + b, s + 2);
        } else if (d < two) two = d;
      }
    var seam = Math.max(0, 1 - (Math.sqrt(two) - Math.sqrt(one)) * 5);
    return face * 0.62 + seam * 0.38;
  }
  function bloom(w, h, f, dpr) {
    var cv = document.createElement('canvas'),
      g = cv.getContext('2d'),
      cw = (cv.width = Math.round(w * dpr)),
      ch = (cv.height = Math.round(h * dpr));
    if (!g) return null;
    var im = g.createImageData(cw, ch),
      px = im.data,
      s = (Math.random() * 1e6) | 0,
      far = Math.min(w, h, 460) * (0.045 + 0.085 * f),
      most = 0.12 + 0.13 * f,
      lim = far * 2.8;
    for (var j = 0; j < ch; j++) {
      var y = j / dpr,
        inner = y * 1.6 > lim && (h - y) * 1.25 > lim;
      for (var i = 0; i < cw; i++) {
        var x = i / dpr;
        /* across the middle there is none: on to the far edge */
        if (inner && x * 1.9 > lim && w - x > lim) {
          i = Math.max(i, Math.ceil((w - lim) * dpr) - 1);
          continue;
        }
        /* the words stand at the top and along the near side: there it keeps to the very edge. Two edges near each other
           add up, so the corners hold more of it. */
        var e =
          Math.exp((-x * 1.9) / far) +
          Math.exp((x - w) / far) +
          Math.exp((-y * 1.6) / far) +
          Math.exp(((y - h) * 1.25) / far);
        e *= 0.35 + 1.15 * soft(x / 46, y / 46, s) * (0.6 + 0.8 * soft(x / 15, y / 15, s + 9));
        if (e < 0.05) continue;
        e = Math.min(1, (e - 0.05) * 1.15);
        var c = 0.45 * crystal(x / 5.5, y / 5.5, s + 20) + 0.55 * crystal(x / 2.1, y / 2.1, s + 40),
          q = (j * cw + i) * 4;
        px[q] = 232;
        px[q + 1] = 241;
        px[q + 2] = 252;
        px[q + 3] = 255 * most * e * (0.3 + 1.25 * c);
      }
    }
    g.putImageData(im, 0, 0);
    cv.className = 'wx-frost';
    return cv;
  }

  W.frost = function (view, front, w, quiet) {
    var f = W.cold(w),
      wide = view.clientWidth,
      high = view.clientHeight,
      dpr = Math.min(window.devicePixelRatio || 1, W.lite ? 1 : 1.5),
      key = [f, wide, high].join();
    if (!f || !wide) {
      kept = null;
      return;
    }
    if (kept && kept.cv && kept.key === key) {
      front.appendChild(kept.cv);
      return;
    }
    var me = (kept = { key: key, cv: null, dpr: dpr });
    /* after the picture itself is up */
    setTimeout(
      function () {
        if (kept !== me || !front.isConnected) return;
        me.cv = bloom(wide, high, f, dpr);
        if (!me.cv) return;
        front.appendChild(me.cv);
        if (!quiet && me.cv.animate)
          me.cv.animate([{ opacity: 0 }, {}], { duration: 7000, easing: 'cubic-bezier(.2,.6,.3,1)' });
      },
      quiet ? 0 : 700
    );
  };

  /* a warm finger: true where there was ice to melt */
  W.melt = function (view, x, y) {
    var k = kept,
      g = k && k.cv && k.cv.isConnected && k.cv.getContext('2d'),
      R = 26;
    if (!g || k.busy) return false;
    var x0 = Math.round((x - R) * k.dpr),
      y0 = Math.round((y - R) * k.dpr),
      n = Math.round(R * 2 * k.dpr),
      px = g.getImageData(x0, y0, n, n).data,
      sum = 0;
    for (var i = 3; i < px.length; i += 64) sum += px[i];
    if (sum / (px.length / 64) < 8) return false;
    var was = document.createElement('canvas');
    was.width = was.height = n;
    was.getContext('2d').drawImage(k.cv, -x0, -y0);
    k.busy = true;
    function hole(u) {
      var c = n / 2,
        p = g.createRadialGradient(x0 + c, y0 + c, 0, x0 + c, y0 + c, c);
      p.addColorStop(0, 'rgba(0,0,0,' + u.toFixed(3) + ')');
      p.addColorStop(0.5, 'rgba(0,0,0,' + (u * 0.9).toFixed(3) + ')');
      p.addColorStop(1, 'rgba(0,0,0,0)');
      g.clearRect(x0, y0, n, n);
      g.drawImage(was, x0, y0);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = p;
      g.fillRect(x0, y0, n, n);
      g.globalCompositeOperation = 'source-over';
    }
    var t0 = performance.now();
    (function run(t) {
      var ms = Math.max(0, (t || t0) - t0),
        done = ms > 9000 || !k.cv.isConnected;
      hole(done ? 0 : ms < 320 ? ms / 320 : ms < 3600 ? 1 : 1 - (ms - 3600) / 5400);
      if (done) k.busy = false;
      else if (ms < 360) requestAnimationFrame(run);
      else
        setTimeout(
          function () {
            run(performance.now());
          },
          ms < 3600 ? 3600 - ms : 90
        );
    })();
    return true;
  };
})();
