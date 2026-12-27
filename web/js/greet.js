/* The great days greet you: the two ʿĪds, the first of Ramaḍān, ʿArafah, and every Jumuʿah. Each has a picture of its own,
   painted here in three depths (sky, place, foreground): the pop-out in the app moves them apart under a finger, the
   phone's notice and the card to share are the same picture laid flat. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    TAU = Math.PI * 2;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }

  /* ---------- the brush ---------- */
  function grad(g, x0, y0, x1, y1, stops) {
    var l = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s, i) {
      if (Array.isArray(s)) l.addColorStop(s[0], s[1]);
      else l.addColorStop(i / (stops.length - 1), s);
    });
    return l;
  }
  function glow(g, x, y, r, rgb, a) {
    var l = g.createRadialGradient(x, y, 0, x, y, r);
    l.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    l.addColorStop(0.35, 'rgba(' + rgb + ',' + a * 0.38 + ')');
    l.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = l;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* the same stars each time */
  function dice(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }
  function stars(g, W, H, n, seed) {
    var r = dice(seed),
      u = Math.min(W, H) / 540;
    for (var i = 0; i < n; i++) {
      var x = r() * W,
        y = r() * r() * H,
        s = (0.5 + r() * r() * 1.7) * u;
      g.fillStyle = 'rgba(255,244,220,' + (0.25 + r() * 0.6).toFixed(2) + ')';
      g.beginPath();
      g.arc(x, y, s, 0, TAU);
      g.fill();
    }
  }
  function crescent(g, x, y, r, thin, colour) {
    glow(g, x, y, r * 3.4, '255,232,180', 0.3);
    g.save();
    g.translate(x, y);
    g.rotate(-0.42);
    g.fillStyle = colour || grad(g, 0, -r, 0, r, ['#fff6dc', '#f0cd86']);
    g.beginPath();
    g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    g.ellipse(0, 0, r * thin, r, 0, Math.PI / 2, -Math.PI / 2, true);
    g.fill();
    g.restore();
  }
  /* an onion dome on its drum, with its finial */
  function dome(g, x, y, r) {
    g.beginPath();
    g.moveTo(x - r * 0.9, y);
    g.bezierCurveTo(x - r * 1.22, y - r * 0.62, x - r * 0.62, y - r * 1.12, x, y - r * 1.5);
    g.bezierCurveTo(x + r * 0.62, y - r * 1.12, x + r * 1.22, y - r * 0.62, x + r * 0.9, y);
    g.closePath();
    g.fill();
    g.fillRect(x - r * 0.025, y - r * 1.78, r * 0.05, r * 0.32);
    g.beginPath();
    g.arc(x, y - r * 1.86, r * 0.1, 0.2, Math.PI * 1.55);
    g.lineWidth = r * 0.045;
    g.strokeStyle = g.fillStyle;
    g.stroke();
  }
  function minaret(g, x, y, w, h) {
    g.fillRect(x - w / 2, y - h * 0.62, w, h * 0.62);
    g.fillRect(x - w * 0.85, y - h * 0.64, w * 1.7, h * 0.035);
    g.fillRect(x - w * 0.36, y - h * 0.84, w * 0.72, h * 0.22);
    g.fillRect(x - w * 0.62, y - h * 0.855, w * 1.24, h * 0.025);
    dome(g, x, y - h * 0.855, w * 0.42);
  }
  function arch(g, x, y, w, h) {
    /* a pointed arch standing on y */
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - h * 0.58);
    g.quadraticCurveTo(x - w / 2, y - h * 0.86, x, y - h);
    g.quadraticCurveTo(x + w / 2, y - h * 0.86, x + w / 2, y - h * 0.58);
    g.lineTo(x + w / 2, y);
  }
  function masjid(g, x, y, s, top, foot, lit) {
    var f = grad(g, 0, y - s * 1.25, 0, y, [top, foot]);
    g.fillStyle = f;
    minaret(g, x - s * 1.05, y, s * 0.13, s * 1.5);
    minaret(g, x + s * 1.05, y, s * 0.13, s * 1.5);
    g.fillRect(x - s * 0.9, y - s * 0.42, s * 1.8, s * 0.42);
    g.fillRect(x - s * 0.42, y - s * 0.56, s * 0.84, s * 0.2);
    dome(g, x, y - s * 0.55, s * 0.4);
    dome(g, x - s * 0.62, y - s * 0.41, s * 0.18);
    dome(g, x + s * 0.62, y - s * 0.41, s * 0.18);
    if (!lit) return;
    for (var i = -3; i <= 3; i++) {
      var w = i ? s * 0.12 : s * 0.24,
        h = i ? s * 0.25 : s * 0.38,
        ax = x + i * s * 0.235 + (i ? (i > 0 ? s * 0.05 : -s * 0.05) : 0);
      glow(g, ax, y - h * 0.4, h * 1.1, '255,196,110', 0.4);
      g.fillStyle = grad(g, 0, y - h, 0, y, ['#ffe9b8', '#f0a94e']);
      g.beginPath();
      arch(g, ax, y, w, h);
      g.closePath();
      g.fill();
    }
  }
  function dunes(g, W, H, y, amp, seed, stops) {
    var r = dice(seed),
      p = r() * 6;
    g.fillStyle = grad(g, 0, y - amp, 0, H, stops);
    g.beginPath();
    g.moveTo(0, H);
    for (var x = 0; x <= W + 8; x += 8)
      g.lineTo(x, y + Math.sin((x / W) * 4.2 + p) * amp * 0.6 + Math.sin((x / W) * 9.4 + p * 2) * amp * 0.25);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
  }
  /* a brass lantern of six panes, on its chain */
  function lantern(g, x, len, s, glass) {
    var y = len;
    glow(g, x, y + s * 0.75, s * 2.6, glass || '255,196,104', 0.42);
    g.strokeStyle = 'rgba(244,220,164,.6)';
    g.lineWidth = Math.max(1, s * 0.035);
    g.beginPath();
    g.moveTo(x, -4);
    g.lineTo(x, y);
    g.stroke();
    var brass = grad(g, x - s * 0.5, 0, x + s * 0.5, 0, ['#7b5a24', '#f6dc9c', '#b98a3f', '#6e4f1f']);
    g.fillStyle = brass;
    g.beginPath();
    g.arc(x, y + s * 0.05, s * 0.07, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(x, y + s * 0.08);
    g.quadraticCurveTo(x + s * 0.1, y + s * 0.3, x + s * 0.4, y + s * 0.42);
    g.lineTo(x - s * 0.4, y + s * 0.42);
    g.quadraticCurveTo(x - s * 0.1, y + s * 0.3, x, y + s * 0.08);
    g.fill();
    g.fillStyle = grad(g, 0, y + s * 0.42, 0, y + s * 1.12, ['#fff0c4', '#ffc365', '#e2802f']);
    g.beginPath();
    g.moveTo(x - s * 0.34, y + s * 0.42);
    g.lineTo(x + s * 0.34, y + s * 0.42);
    g.lineTo(x + s * 0.44, y + s * 0.74);
    g.lineTo(x + s * 0.28, y + s * 1.12);
    g.lineTo(x - s * 0.28, y + s * 1.12);
    g.lineTo(x - s * 0.44, y + s * 0.74);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(92,60,18,.85)';
    g.lineWidth = Math.max(1, s * 0.035);
    g.stroke();
    g.beginPath();
    [-0.13, 0.13].forEach(function (k) {
      g.moveTo(x + k * s * 0.9, y + s * 0.42);
      g.lineTo(x + k * s * 1.2, y + s * 0.74);
      g.lineTo(x + k * s * 0.8, y + s * 1.12);
    });
    g.moveTo(x - s * 0.44, y + s * 0.74);
    g.lineTo(x + s * 0.44, y + s * 0.74);
    g.stroke();
    g.fillStyle = brass;
    g.fillRect(x - s * 0.32, y + s * 1.12, s * 0.64, s * 0.08);
    g.beginPath();
    g.moveTo(x - s * 0.2, y + s * 1.2);
    g.lineTo(x + s * 0.2, y + s * 1.2);
    g.lineTo(x, y + s * 1.42);
    g.fill();
  }
  /* little lamps on a line hung between two points */
  function string(g, x0, y0, x1, y1, sag, n, u) {
    g.strokeStyle = 'rgba(244,220,164,.4)';
    g.lineWidth = 1.2 * u;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
    g.stroke();
    for (var i = 1; i < n; i++) {
      var t = i / n,
        q = 1 - t,
        x = q * q * x0 + 2 * q * t * ((x0 + x1) / 2) + t * t * x1,
        y = q * q * y0 + 2 * q * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1 + 5 * u;
      glow(g, x, y, 17 * u, '255,206,120', 0.7);
      g.fillStyle = '#fff1cd';
      g.beginPath();
      g.arc(x, y, 2.6 * u, 0, TAU);
      g.fill();
    }
  }

  /* ---------- the five pictures: [sky, place, foreground] ---------- */
  var ART = {
    /* the morning after the last fast: a thread of moon, and the lamps still lit */
    fitr: [
      function (g, W, H, u) {
        g.fillStyle = grad(g, 0, 0, 0, H, ['#071a2c', '#0f4550', [0.62, '#3f7f78'], [0.82, '#e9a868'], '#f6c98a']);
        g.fillRect(0, 0, W, H);
        stars(g, W, H * 0.6, 70, 11);
        glow(g, W * 0.5, H * 0.86, W * 0.5, '255,204,130', 0.6);
        crescent(g, W * 0.76, H * 0.26, 34 * u, 0.82);
      },
      function (g, W, H, u) {
        dunes(g, W, H, H * 0.8, 20 * u, 5, ['#2e6a66', '#12393f']);
        masjid(g, W * 0.5, H * 0.86, 150 * u, '#1d5055', '#0b2a31', true);
      },
      function (g, W, H, u) {
        dunes(g, W, H, H * 0.91, 14 * u, 9, ['#0d2f35', '#061a20']);
        string(g, -10, H * 0.1, W * 0.52, H * 0.04, 34 * u, 11, u);
        string(g, W * 0.5, H * 0.04, W + 10, H * 0.12, 30 * u, 11, u);
        lantern(g, W * 0.1, H * 0.2, 50 * u);
        lantern(g, W * 0.26, H * 0.1, 38 * u);
        lantern(g, W * 0.9, H * 0.33, 46 * u);
      }
    ],
    /* the House, with the first light behind it */
    adha: [
      function (g, W, H, u) {
        g.fillStyle = grad(g, 0, 0, 0, H, ['#160f2e', '#3a1f4d', [0.55, '#8a4560'], [0.76, '#e7906a'], '#ffd19a']);
        g.fillRect(0, 0, W, H);
        stars(g, W, H * 0.5, 60, 23);
        glow(g, W * 0.5, H * 0.72, W * 0.42, '255,214,150', 0.75);
        crescent(g, W * 0.2, H * 0.24, 24 * u, 0.35);
      },
      function (g, W, H, u) {
        var y = H * 0.74,
          i;
        g.fillStyle = grad(g, 0, y - 190 * u, 0, y, ['#6d3a55', '#3b2140']);
        [0.06, 0.2, 0.8, 0.94].forEach(function (k, n) {
          minaret(g, W * k, y, 15 * u, (n % 3 ? 175 : 210) * u);
        });
        g.fillStyle = grad(g, 0, y - 46 * u, 0, y, ['#5b3049', '#2f1a35']);
        g.fillRect(0, y - 40 * u, W, 44 * u);
        for (i = 0; i * 26 * u < W + 26 * u; i++) {
          g.fillStyle = 'rgba(255,205,140,.55)';
          g.beginPath();
          arch(g, i * 26 * u, y, 13 * u, 26 * u);
          g.fill();
        }
        /* the marble, polished by the light */
        g.fillStyle = grad(g, 0, y, 0, H, ['#f1c79f', '#a9736f', '#4a2c47']);
        g.fillRect(0, y, W, H - y);
        glow(g, W * 0.5, y + 14 * u, 260 * u, '255,236,200', 0.55);
      },
      function (g, W, H, u) {
        var x = W * 0.5,
          y = H * 0.84,
          s = 118 * u,
          r = dice(77),
          top = y - s * 1.22;
        /* those going round it: rings of points, close at the House and thinner outward */
        for (var k = 0; k < 9; k++)
          for (var a = 0; a < TAU; a += 0.05 / (1 + k * 0.32)) {
            var rx = s * (1.02 + k * 0.24) + r() * 7 * u,
              px = x + Math.cos(a) * rx,
              py = y - s * 0.04 + Math.sin(a) * rx * 0.24;
            if (r() < 0.3 + k * 0.05 || py > H + 6 || Math.sin(a) < -0.1) continue;
            g.fillStyle = r() < 0.72 ? 'rgba(255,250,240,.92)' : 'rgba(52,32,52,.85)';
            g.beginPath();
            g.ellipse(px, py, 1.7 * u, 2.9 * u, 0, 0, TAU);
            g.fill();
          }
        /* the two faces that are seen, and the light along their edge */
        var lx = x - s * 0.62,
          rx2 = x + s * 0.5,
          mx = x + s * 0.02;
        g.fillStyle = grad(g, lx, 0, mx, 0, ['#0c0a10', '#1f1a22']);
        g.beginPath();
        g.moveTo(lx, top + s * 0.1);
        g.lineTo(mx, top);
        g.lineTo(mx, y);
        g.lineTo(lx, y - s * 0.1);
        g.closePath();
        g.fill();
        g.fillStyle = grad(g, mx, 0, rx2, 0, ['#2b232b', '#100d14']);
        g.beginPath();
        g.moveTo(mx, top);
        g.lineTo(rx2, top + s * 0.08);
        g.lineTo(rx2, y - s * 0.08);
        g.lineTo(mx, y);
        g.closePath();
        g.fill();
        /* the belt of the kiswah */
        [
          [lx, 0.1, mx, 0],
          [mx, 0, rx2, 0.08]
        ].forEach(function (f) {
          var b0 = top + s * 0.27,
            h = s * 0.11;
          g.fillStyle = grad(g, f[0], 0, f[2], 0, ['#a97a2c', '#ffe3a0', '#c8973f']);
          g.beginPath();
          g.moveTo(f[0], b0 + s * f[1] * 0.72);
          g.lineTo(f[2], b0 + s * f[3] * 0.72);
          g.lineTo(f[2], b0 + h + s * f[3] * 0.6);
          g.lineTo(f[0], b0 + h + s * f[1] * 0.6);
          g.closePath();
          g.fill();
        });
        /* its door */
        g.fillStyle = grad(g, 0, y - s * 0.72, 0, y - s * 0.24, ['#ffe9b4', '#b98532']);
        g.beginPath();
        g.moveTo(mx + s * 0.1, y - s * 0.74);
        g.lineTo(mx + s * 0.25, y - s * 0.72);
        g.lineTo(mx + s * 0.25, y - s * 0.27);
        g.lineTo(mx + s * 0.1, y - s * 0.25);
        g.closePath();
        g.fill();
      }
    ],
    /* the plain and its hill, as the sun goes down on the best of its duʿāʾ */
    arafah: [
      function (g, W, H, u) {
        g.fillStyle = grad(g, 0, 0, 0, H, ['#2a1746', '#7a3052', [0.55, '#dd6f45'], [0.78, '#ffbf68'], '#ffe2a4']);
        g.fillRect(0, 0, W, H);
        glow(g, W * 0.68, H * 0.6, W * 0.42, '255,226,150', 0.85);
        g.fillStyle = '#fff3cf';
        g.beginPath();
        g.arc(W * 0.68, H * 0.6, 34 * u, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(255,226,170,.28)';
        g.lineWidth = 2.4 * u;
        for (var i = 0; i < 6; i++) {
          g.beginPath();
          g.moveTo(W * (0.05 + i * 0.16), H * (0.2 + (i % 3) * 0.085));
          g.bezierCurveTo(
            W * (0.12 + i * 0.16),
            H * (0.17 + (i % 3) * 0.085),
            W * (0.18 + i * 0.16),
            H * (0.22 + (i % 3) * 0.085),
            W * (0.27 + i * 0.16),
            H * (0.19 + (i % 3) * 0.085)
          );
          g.stroke();
        }
      },
      function (g, W, H, u) {
        dunes(g, W, H, H * 0.72, 16 * u, 3, ['#a3503f', '#6b3040']);
        /* Jabal ar-Raḥmah, and the pillar on it */
        var x = W * 0.36,
          y = H * 0.86,
          r = dice(41);
        g.fillStyle = grad(g, x - 200 * u, 0, x + 220 * u, 0, ['#3a1c33', '#7c3d40', '#c06a48']);
        g.beginPath();
        g.moveTo(x - 260 * u, y);
        g.bezierCurveTo(x - 180 * u, y - 60 * u, x - 130 * u, y - 170 * u, x - 40 * u, y - 196 * u);
        g.lineTo(x + 34 * u, y - 194 * u);
        g.bezierCurveTo(x + 120 * u, y - 150 * u, x + 170 * u, y - 60 * u, x + 270 * u, y);
        g.closePath();
        g.fill();
        g.save();
        g.clip();
        for (var i = 0; i < 90; i++) {
          var bx = x - 220 * u + r() * 450 * u,
            by = y - r() * 190 * u,
            s = (6 + r() * 15) * u;
          g.fillStyle = r() < 0.5 ? 'rgba(255,190,130,.16)' : 'rgba(30,10,28,.2)';
          g.beginPath();
          g.ellipse(bx, by, s, s * 0.62, r() * 3, 0, TAU);
          g.fill();
        }
        g.restore();
        g.fillStyle = grad(g, x - 8 * u, 0, x + 8 * u, 0, ['#cfa995', '#fff8e8']);
        g.fillRect(x - 7 * u, y - 244 * u, 14 * u, 52 * u);
        for (i = 0; i < 80; i++) {
          var t = r();
          g.fillStyle = 'rgba(255,250,238,' + (0.5 + r() * 0.5) + ')';
          g.beginPath();
          g.ellipse(x + (r() - 0.5) * (70 + t * 330) * u, y - (190 - t * 176) * u, 1.5 * u, 2.8 * u, 0, 0, TAU);
          g.fill();
        }
      },
      function (g, W, H, u) {
        /* the tents, row before row */
        for (var row = 0; row < 3; row++) {
          var w = (42 + row * 20) * u,
            y = H * (0.88 + row * 0.055);
          for (var x = -w * (0.3 + row * 0.3); x < W + w; x += w * 1.02) {
            g.fillStyle = grad(
              g,
              x,
              0,
              x + w,
              0,
              [
                ['#e8cbb0', '#c79a86'],
                ['#f4dcc0', '#c08d7c'],
                ['#fff0d8', '#b98474']
              ][row]
            );
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + w * 0.4, y - w * 0.16, x + w * 0.5, y - w * 0.52);
            g.quadraticCurveTo(x + w * 0.6, y - w * 0.16, x + w, y);
            g.lineTo(x + w * 0.96, H + 4);
            g.lineTo(x + w * 0.04, H + 4);
            g.closePath();
            g.fill();
            g.fillStyle = 'rgba(110,52,60,.34)';
            g.beginPath();
            g.moveTo(x + w * 0.5, y - w * 0.52);
            g.quadraticCurveTo(x + w * 0.6, y - w * 0.16, x + w, y);
            g.lineTo(x + w * 0.96, H + 4);
            g.lineTo(x + w * 0.56, H + 4);
            g.closePath();
            g.fill();
          }
        }
      }
    ],
    /* arch within arch to the light, before the khuṭbah */
    jumuah: [
      function (g, W, H, u) {
        g.fillStyle = grad(g, 0, 0, 0, H, ['#0a3a34', '#1c7a63', '#bfe6b4']);
        g.fillRect(0, 0, W, H);
        glow(g, W * 0.5, H * 0.56, W * 0.3, '255,250,214', 0.95);
        masjid(g, W * 0.5, H * 0.72, 74 * u, '#7fbf9c', '#4f9d80', false);
      },
      function (g, W, H, u) {
        /* each bay a little darker and nearer */
        var tone = ['#4fa287', '#2f8169', '#1b6150', '#11473c', '#0a322b'];
        for (var i = 0; i < 5; i++) {
          var k = Math.pow(1.42, i),
            w = 150 * u * k,
            h = 236 * u * k,
            y = H * 0.72 + 16 * u * (k - 1) * 1.6;
          g.fillStyle = grad(g, 0, 0, 0, H, [tone[i], tone[Math.min(4, i + 1)]]);
          g.beginPath();
          g.rect(-2, -2, W + 4, H + 4);
          arch(g, W * 0.5, y, w, h);
          g.closePath();
          g.fill('evenodd');
          g.strokeStyle = 'rgba(246,226,170,' + (0.75 - i * 0.12) + ')';
          g.lineWidth = (1.2 + i * 0.5) * u;
          g.beginPath();
          arch(g, W * 0.5, y, w, h);
          g.stroke();
          if (i < 4) {
            g.strokeStyle = 'rgba(246,226,170,.2)';
            g.lineWidth = 1 * u;
            g.beginPath();
            arch(g, W * 0.5, y, w * 1.13, h * 1.06);
            g.stroke();
          }
        }
      },
      function (g, W, H, u) {
        var y = H * 0.74,
          x = W * 0.5,
          i;
        /* the carpet and its rows */
        g.fillStyle = grad(g, 0, y, 0, H, ['#2f7d63', '#0f4437', '#062720']);
        g.beginPath();
        g.moveTo(x - 72 * u, y);
        g.lineTo(x + 72 * u, y);
        g.lineTo(x + W, H + 4);
        g.lineTo(x - W, H + 4);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(246,226,170,.34)';
        for (i = 1; i < 7; i++) {
          var t = (i * i) / 38;
          g.lineWidth = (0.8 + i * 0.35) * u;
          g.beginPath();
          g.moveTo(0, y + (H - y) * t);
          g.lineTo(W, y + (H - y) * t);
          g.stroke();
        }
        /* and the light that falls along it */
        for (i = 0; i < 5; i++) {
          g.fillStyle = grad(g, 0, y - 6 * u, 0, H, ['rgba(255,250,214,.2)', 'rgba(255,250,214,.02)']);
          g.beginPath();
          g.moveTo(x - (22 + i * 13) * u, y - 6 * u);
          g.lineTo(x + (22 + i * 13) * u, y - 6 * u);
          g.lineTo(x + (70 + i * 34) * u, H + 4);
          g.lineTo(x - (70 + i * 34) * u, H + 4);
          g.closePath();
          g.fill();
        }
        lantern(g, W * 0.15, H * 0.3, 50 * u, '255,220,140');
        lantern(g, W * 0.85, H * 0.3, 50 * u, '255,220,140');
      }
    ],
    /* the first night: a wide moon, and lamps */
    ramadan: [
      function (g, W, H, u) {
        g.fillStyle = grad(g, 0, 0, 0, H, ['#0a0b25', '#1d1a4d', '#4a357d', '#a06a94']);
        g.fillRect(0, 0, W, H);
        stars(g, W, H * 0.85, 130, 31);
        crescent(g, W * 0.7, H * 0.4, 104 * u, 0.62);
      },
      function (g, W, H, u) {
        dunes(g, W, H, H * 0.82, 22 * u, 15, ['#43306f', '#1c1743']);
        masjid(g, W * 0.4, H * 0.88, 120 * u, '#2d2460', '#14113a', true);
      },
      function (g, W, H, u) {
        dunes(g, W, H, H * 0.93, 14 * u, 21, ['#17133c', '#090820']);
        lantern(g, W * 0.09, H * 0.26, 62 * u);
        lantern(g, W * 0.23, H * 0.1, 42 * u);
        lantern(g, W * 0.94, H * 0.42, 46 * u);
      }
    ]
  };
  function paint(g, id, W, H, only) {
    /* a picture's own measure, whatever the shape it is painted in */
    var u = Math.min(W / 760, H / 470);
    ART[id].forEach(function (f, i) {
      if (only == null || only === i) {
        g.save();
        f(g, W, H, u);
        g.restore();
      }
    });
  }

  /* ---------- the days ---------- */
  var EID = 'تقبّل الله منّا ومنكم',
    DAYS = {
      fitr: {
        t: ['ʿĪd Mubārak', 'عيد مبارك'],
        h: ['ʿĪd al-Fiṭr', 'عيد الفطر'],
        ar: EID,
        en: 'May Allah accept from us and from you.',
        go: [['day-card', 'rm-30', 'ʿĪd reminder', 'تذكير العيد', 'minbar']]
      },
      adha: {
        t: ['ʿĪd Mubārak', 'عيد مبارك'],
        h: ['ʿĪd al-Aḍḥā', 'عيد الأضحى'],
        ar: EID,
        en: 'May Allah accept from us and from you.',
        go: [['day-card', 'adha', 'ʿĪd reminder', 'تذكير العيد', 'minbar']]
      },
      arafah: {
        t: ['The Day of ʿArafah', 'يوم عرفة'],
        h: ['9 Dhū al-Ḥijjah', '٩ ذو الحجة'],
        k: 'tirmidhi:3585',
        r: ['al-Tirmidhī 3585', 'الترمذي ٣٥٨٥'],
        main: ['#/journal', 'Your duʿāʾ list', 'قائمة دعائك', 'hands'],
        go: [['day-card', 'arafah', 'Reminder card', 'بطاقة تذكير', 'text']]
      },
      ramadan: {
        t: ['Ramaḍān Mubārak', 'رمضان مبارك'],
        h: ['1 Ramaḍān', '١ رمضان'],
        k: 'muslim:1079',
        r: ['Ṣaḥīḥ Muslim 1079', 'صحيح مسلم ١٠٧٩'],
        main: ['#/ramadan', 'Your Ramaḍān', 'رمضانك', 'moonstar'],
        go: []
      },
      jumuah: {
        t: ['It is Jumuʿah', 'اليوم الجمعة'],
        h: ['Jumuʿah', 'الجمعة'],
        k: 'muslim:408',
        r: ['Ṣaḥīḥ Muslim 408', 'صحيح مسلم ٤٠٨'],
        main: ['#/kahf', 'Read al-Kahf', 'اقرأ الكهف', 'quran'],
        go: [['#/tasbih/salawat', '', 'Send ṣalawāt', 'صلِّ على النبي ﷺ', 'beads']]
      }
    };
  A.greetDay = function (key) {
    var h = A.hijri(key),
      at = h.m + '.' + h.d;
    return at === '10.1'
      ? 'fitr'
      : at === '12.10'
        ? 'adha'
        : at === '12.9'
          ? 'arafah'
          : at === '9.1'
            ? 'ramadan'
            : A.dow(key) === 5
              ? 'jumuah'
              : '';
  };
  function words(id) {
    var d = DAYS[id],
      H = d.k && window.HADITH[d.k];
    return {
      ar: H ? H.ar : d.ar,
      en: H ? H.en.replace('`Arafah', 'ʿArafah') : d.en,
      ref: d.r ? L(d.r[0], d.r[1]) : ''
    };
  }
  A.greetWords = words;
  /* 'ʿĪd Mubārak, Yusuf' where a name is kept */
  A.greetTitle = function (id) {
    var n = (S.profile.name || '').trim().split(/\s+/)[0];
    return L(DAYS[id].t[0], DAYS[id].t[1]) + (n && n.length < 15 ? L(', ', '، ') + n : '');
  };
  /* what cards.js needs of a day: its card, its words, its notice */
  A.greetCard = function (id) {
    var d = Object.prototype.hasOwnProperty.call(DAYS, id) && DAYS[id];
    if (!d) return null;
    var w = words(id),
      title = L(d.t[0], d.t[1]);
    return {
      id: 'g-' + id,
      title: title,
      head: L(d.h[0], d.h[1]),
      arabic: w.ar,
      text: function () {
        return A.withAppLink([title, w.ar, A.ar() ? '' : w.en, w.ref].filter(Boolean).join('\n\n'));
      },
      draw: function (fmt, k) {
        return poster(id, fmt, k);
      },
      wide: function () {
        var g = A.cardPage(1080, 540, 1);
        if (!g) return null;
        paint(g, id, 1080, 540);
        return g.canvas;
      },
      open: function () {
        A.greet(id);
      }
    };
  };

  /* the card to send: the picture above, the greeting beneath it in its own light */
  function poster(id, fmt, k) {
    var W = 1080,
      H = fmt === 'post' ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var d = DAYS[id],
      w = words(id),
      ar = A.ar(),
      split = Math.round(H * (fmt === 'post' ? 0.56 : 0.58)),
      ink = { fitr: '#061a20', adha: '#1d1128', arafah: '#2a1230', jumuah: '#05231d', ramadan: '#090820' }[id];
    g.fillStyle = ink;
    g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, split);
    g.clip();
    paint(g, id, W, split);
    g.restore();
    g.fillStyle = grad(g, 0, split - 230, 0, split + 2, ['rgba(0,0,0,0)', ink]);
    g.save();
    g.globalAlpha = 1;
    /* fade to the ink itself, not through black */
    var fade = g.createLinearGradient(0, split - 230, 0, split);
    fade.addColorStop(0, ink + '00');
    fade.addColorStop(1, ink);
    g.fillStyle = fade;
    g.fillRect(0, split - 230, W, 232);
    g.restore();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    var y = split + (fmt === 'post' ? 26 : 70);
    g.direction = ar ? 'rtl' : 'ltr';
    g.fillStyle = grad(g, W * 0.25, 0, W * 0.75, 0, ['#e8c27a', '#fff0cc', '#e0b468']);
    g.font = ar ? '700 118px Amiri, serif' : '700 88px Quicksand, sans-serif';
    g.fillText(L(d.t[0], d.t[1]), W / 2, y, W - 150);
    g.strokeStyle = 'rgba(244,220,164,.5)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W / 2 - 120, y + 52);
    g.lineTo(W / 2 - 18, y + 52);
    g.moveTo(W / 2 + 18, y + 52);
    g.lineTo(W / 2 + 120, y + 52);
    g.stroke();
    g.save();
    g.translate(W / 2, y + 52);
    g.rotate(Math.PI / 4);
    g.fillStyle = '#f1d59e';
    g.fillRect(-6, -6, 12, 12);
    g.restore();
    var top = y + 78,
      room = H - 178 - top,
      s = d.k ? 66 : 86,
      e = 38,
      al,
      el;
    for (; s > 30; s -= 2, e = Math.max(24, e - 1)) {
      g.font = '400 ' + s + 'px Amiri, serif';
      al = A.wrapText(g, w.ar, W - 190);
      g.font = '500 ' + e + 'px Quicksand, sans-serif';
      el = ar ? [] : A.wrapText(g, d.k ? '“' + w.en + '”' : w.en, W - 220);
      if (al.length * s * 1.75 + el.length * e * 1.45 + 24 <= room) break;
    }
    var yy = top + Math.max(0, (room - al.length * s * 1.75 - el.length * e * 1.45 - 24) / 2);
    g.direction = 'rtl';
    g.font = '400 ' + s + 'px Amiri, serif';
    g.fillStyle = '#fbf6ec';
    al.forEach(function (l, i) {
      g.fillText(l, W / 2, yy + i * s * 1.75 + s * 1.16);
    });
    g.direction = 'ltr';
    g.font = '500 ' + e + 'px Quicksand, sans-serif';
    g.fillStyle = 'rgba(248,243,234,.88)';
    el.forEach(function (l, i) {
      g.fillText(l, W / 2, yy + al.length * s * 1.75 + 24 + i * e * 1.45 + e * 0.8);
    });
    if (w.ref) {
      g.direction = ar ? 'rtl' : 'ltr';
      g.font = ar ? '700 28px Amiri, serif' : '700 26px Quicksand, sans-serif';
      g.fillStyle = '#f1d59e';
      g.fillText(w.ref, W / 2, H - 122);
    }
    A.cardSignature(g, W, H - 72, 'rgba(244,220,164,.32)');
    return g.canvas;
  }

  /* ---------- the pop-out ---------- */
  A.greet = function (id) {
    var d = DAYS[id];
    if (!d) return;
    var w = words(id),
      main = d.main;
    function key(x) {
      var link = x[0][0] === '#';
      return (
        (link ? '<a class="ib" href="' + x[0] + '"' : '<button type="button" class="ib" data-gr="' + x[1] + '"') +
        ' aria-label="' +
        esc(L(x[2], x[3])) +
        '" title="' +
        esc(L(x[2], x[3])) +
        '">' +
        ic(x[4], 's') +
        (link ? '</a>' : '</button>')
      );
    }
    A.sheet(
      A.greetTitle(id),
      '<div class="gr-say no-tr"><p class="ar" lang="ar" dir="rtl">' +
        esc(w.ar) +
        '</p>' +
        (A.ar() ? '' : '<p class="en">' + esc(d.k ? '“' + w.en + '”' : w.en) + '</p>') +
        (w.ref ? '<small>' + esc(w.ref) + '</small>' : '') +
        '</div><div class="sh-foot no-tr">' +
        (main
          ? '<a class="btn pri" href="' + main[0] + '">' + ic(main[3], 's') + esc(L(main[1], main[2])) + '</a>'
          : '<button type="button" class="btn pri" data-gr="share">' +
            ic('share', 's') +
            esc(L('Send the greeting', 'أرسل التهنئة')) +
            '</button>') +
        d.go.map(key).join('') +
        (main ? key(['', 'share', 'Share card', 'شارك البطاقة', 'share']) : '') +
        '</div>',
      {
        cls: 'greet ample',
        mount: function (sh, o) {
          var box = document.createElement('div');
          box.className = 'gr-art gr-' + id;
          box.setAttribute('aria-hidden', 'true');
          sh.insertBefore(box, sh.firstChild);
          var W = Math.round(sh.clientWidth * 1.08),
            H = Math.round(box.clientHeight * 1.06) || 260,
            k = Math.min(2, window.devicePixelRatio || 1);
          for (var i = 0; i < 3; i++) {
            var g = A.cardPage(W, H, k);
            if (!g) break;
            paint(g, id, W, H, i);
            box.appendChild(g.canvas);
          }
          /* the depths part under a finger, and come back together when it leaves */
          var still = !S.prefs.motion || S.prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
          function lean(e) {
            var r = sh.getBoundingClientRect();
            box.style.setProperty('--gx', (((e.clientX - r.left) / r.width - 0.5) * -2).toFixed(3));
            box.style.setProperty('--gy', (((e.clientY - r.top) / r.height - 0.5) * -2).toFixed(3));
          }
          if (!still) {
            box.classList.add('live');
            sh.addEventListener('pointermove', lean, { passive: true });
            sh.addEventListener('pointerleave', function () {
              box.style.removeProperty('--gx');
              box.style.removeProperty('--gy');
            });
          }
          sh.addEventListener('click', function (e) {
            if (e.target.closest('.sh-b a')) return o.close(true);
            var b = e.target.closest('[data-gr]');
            if (!b) return;
            o.close(true);
            if (b.dataset.gr === 'share') A.openCardSheet(A.greetCard(id));
            else A.openDayCard(b.dataset.gr);
          });
          A.N.haptic('success');
        }
      }
    );
  };
  /* once on its day, over Today, and never over something already open; a Jumuʿah only until its Maghrib */
  A.greetDue = function () {
    if (!S.profile.onboarded || S.prefs.greet === false || S.hints.greet === A.today()) return '';
    var id = A.greetDay(A.today()),
      t = id && S.loc && A.pday(A.today());
    if (t && (Date.now() < t.fajr || Date.now() > (id === 'jumuah' ? t.asr : t.isha))) return '';
    return id;
  };
  A.greetSoon = function () {
    if (!A.greetDue()) return;
    setTimeout(function () {
      var id = A.greetDue();
      if (!id || document.hidden || A.route().name !== 'today' || document.querySelector('.sheet, .reader, .drop'))
        return;
      S.hints.greet = A.today();
      A.save();
      A.greet(id);
    }, 1500);
  };
})();
