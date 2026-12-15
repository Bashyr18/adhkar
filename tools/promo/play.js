/* Adhkar Official 4K UHD Launch Film (52s, 3840x2160 at DPR=2)
   Runs on tools/promo/engine.js & tools/promo/render.js.
   Showcases all v14.9.0 upgrades: Floating Particle Dhikr Island, Two-Row "Now & Next" Home-Screen Widgets,
   24-Hour Celestial Dial, Redesigned Reader + Centred Audio, Explicit Travel Mode + Haptic Qibla Lock,
   Encrypted Private Notebook (Reflections, Private notes, Wasiyyah & Personal habits), Learn Prayer & Sisters' Mode,
   Jumuah + Day Mode Surat al-Kahf + Ramadan Companion, Windows Desktop 2-column layouts + Wear OS + Local Wi-Fi Sync. */
(function () {
  'use strict';
  var $ = F.$, $$ = F.$$, seg = F.seg, o3 = F.o3, o5 = F.o5, io = F.io, back = F.back, L = F.L;

  /* C · Interactive Particle Dhikr Island (240 deterministic gold & jade starlight particles, HiDPI 2x) */
  var PARTS = [];
  (function () {
    var s = 4602;
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < 240; i++) {
      var bx = 40 + r() * 920, by = 22 + r() * 180;
      var ang = r() * Math.PI * 2, spd = 120 + r() * 260;
      PARTS.push({
        bx: bx, by: by,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        sz: r() < .78 ? 1.8 + r() * 2.2 : 3.8 + r() * 2.5,
        phase: r() * Math.PI * 2,
        drift: 14 + r() * 26,
        jade: r() < .32
      });
    }
  })();

  var PSPR = {};
  function partSprite(col) {
    if (PSPR[col]) return PSPR[col];
    var c = document.createElement('canvas'); c.width = 48; c.height = 48;
    var g = c.getContext('2d'), rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    rg.addColorStop(0, 'rgba(' + col + ',1)'); rg.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = rg; g.fillRect(0, 0, 48, 48);
    return (PSPR[col] = c);
  }

  function drawIsland(lt) {
    var paused = lt >= 1.5 && lt < 2.2;
    var countProgress;
    if (lt < 1.5) countProgress = seg(lt, .2, 1.5) * (13 / 32);
    else if (lt < 2.2) countProgress = 13 / 32;
    else countProgress = (13 / 32) + seg(lt, 2.2, 4.1) * (19 / 32);

    var n = Math.max(1, Math.min(33, 1 + Math.floor(countProgress * 32.01)));
    var frac = n / 33;
    $('Cnum').textContent = n;
    $('Carc').setAttribute('stroke-dashoffset', (351.86 * (1 - frac)).toFixed(1));
    $('Cfill').style.width = (frac * 100).toFixed(1) + '%';
    $('Cbadge').textContent = paused ? '▶' : '❚❚';
    $('Cbadge').style.background = paused
      ? 'linear-gradient(160deg,#7fe0bb,#3ba882)'
      : 'linear-gradient(160deg,#f6dfaa,#c99a4a)';

    var stat = $('Cstat');
    if (lt < 1.5) {
      stat.textContent = 'Auto-counting 33 at natural pace';
      stat.style.color = '#f6dfaa'; stat.style.borderColor = 'rgba(246,223,170,.42)';
    } else if (lt < 2.2) {
      stat.textContent = 'Tap to pause · Count holds cleanly at 14';
      stat.style.color = '#7fe0bb'; stat.style.borderColor = 'rgba(127,224,187,.5)';
    } else if (lt >= 3.05 && lt < 3.95) {
      stat.textContent = 'Phone shake scatters particles · Never alters count';
      stat.style.color = '#7fe0bb'; stat.style.borderColor = 'rgba(127,224,187,.55)';
    } else if (n >= 33) {
      stat.textContent = 'Set of 33 complete · Synced straight to Tracker';
      stat.style.color = '#fff4d2'; stat.style.borderColor = 'rgba(246,223,170,.75)';
    } else {
      stat.textContent = 'Tap again to continue smoothly';
      stat.style.color = '#f6dfaa'; stat.style.borderColor = 'rgba(246,223,170,.42)';
    }

    var ent = o5(seg(lt, .04, .95));
    var shakeU = seg(lt, 3.05, 3.75);
    var shakeRot = shakeU > 0 && shakeU < 1 ? Math.sin(shakeU * Math.PI * 5) * (1 - shakeU) * 3.0 : 0;
    var shakeX = shakeU > 0 && shakeU < 1 ? Math.sin(shakeU * Math.PI * 5) * (1 - shakeU) * 14 : 0;
    var driftY = Math.sin(lt * 1.1) * 5;
    $('Cisl').style.transform = 'translateX(' + shakeX.toFixed(1) + 'px) translateY(' + (L(-120, 0, ent) + driftY).toFixed(1) + 'px) rotate(' + shakeRot.toFixed(2) + 'deg) scale(' + L(.90, 1, ent).toFixed(3) + ')';
    $('Cisl').style.opacity = o3(seg(lt, .04, .35));

    var phIn = o5(seg(lt, .10, 1.25));
    var dolly = io(seg(lt, 0, 4.8));
    $('Cph').style.transform = 'translateX(' + L(-22, 22, dolly).toFixed(1) + 'px) translateY(' + L(160, 0, phIn).toFixed(1) + 'px) rotateX(' + L(14, 5, phIn).toFixed(2) + 'deg) rotateY(' + L(-7, 5, dolly).toFixed(2) + 'deg) scale(' + L(.84, .88, dolly).toFixed(3) + ')';
    $('Cgl').style.backgroundPosition = (100 - seg(lt, .3, 3.6) * 100) + '% 0';

    /* HiDPI 4K canvas rendering (2000x448 backing store, 1000x224 logical space) */
    var ctx = $('Ccanvas').getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 1000, 224);

    var tImp = lt >= 1.5 ? Math.exp(-(lt - 1.5) * 3.4) * Math.sin(Math.min(1, (lt - 1.5) * 6) * Math.PI * .5) : 0;
    var sImp = lt >= 3.08 ? Math.exp(-(lt - 3.08) * 2.4) * Math.sin(Math.min(1, (lt - 3.08) * 7) * Math.PI * .5) : 0;

    if (lt >= 1.5 && lt < 2.2) {
      var ru = seg(lt, 1.5, 2.15);
      ctx.strokeStyle = 'rgba(127,224,187,' + ((1 - ru) * .75).toFixed(3) + ')';
      ctx.lineWidth = 4 * (1 - ru) + 1;
      ctx.beginPath(); ctx.arc(872, 112, 24 + o3(ru) * 180, 0, Math.PI * 2); ctx.stroke();
    }

    for (var i = 0; i < PARTS.length; i++) {
      var p = PARTS[i];
      var x = p.bx + Math.sin(lt * 1.4 + p.phase) * p.drift;
      var y = p.by + Math.cos(lt * 1.1 + p.phase * 1.3) * (p.drift * .45);
      if (tImp > .01) {
        var dx = x - 872, dy = y - 112, dist = Math.max(40, Math.sqrt(dx * dx + dy * dy));
        var push = (220 / dist) * 65 * tImp;
        x += (dx / dist) * push; y += (dy / dist) * push;
      }
      if (sImp > .01) {
        x += p.vx * .58 * sImp;
        y += p.vy * .42 * sImp;
      }
      var filled = x <= frac * 1000;
      var alpha = (filled ? .75 : .28) + .22 * Math.sin(lt * 3.5 + p.phase);
      if (sImp > .05) alpha = Math.min(1, alpha + sImp * .45);
      var col = p.jade ? '127,224,187' : (filled ? '255,241,200' : '241,213,158');
      var rad = p.sz * (filled ? 1.25 : .95) * 2.6;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(partSprite(col), x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
  }

  /* E · 24-Hour Celestial Dial */
  var PR = [['Fajr', 5.4], ['Dhuhr', 12.6], ['ʿAṣr', 15.95], ['Maghrib', 18.5], ['ʿIshāʾ', 19.65]];
  var LAST3 = [1.75, 5.4], R = 300;
  function pt(h, r) { var a = (h / 24) * Math.PI * 2 - Math.PI / 2; return [400 + r * Math.cos(a), 400 + r * Math.sin(a)]; }
  function arc(h0, h1, r) { var p = pt(h0, r), q = pt(h1, r), big = (h1 - h0) / 24 > .5 ? 1 : 0; return 'M' + p[0] + ' ' + p[1] + 'A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + q[0] + ' ' + q[1]; }
  (function () {
    var s = '<g id="Eorb"><circle cx="400" cy="400" r="' + (R + 34) + '" fill="none" stroke="rgba(241,213,158,.24)" stroke-width="2" stroke-dasharray="3 12"/><circle cx="400" cy="400" r="' + (R + 18) + '" fill="none" stroke="rgba(164,141,242,.22)" stroke-width="1.5" stroke-dasharray="1 18"/></g>';
    s += '<circle cx="400" cy="400" r="' + R + '" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="34"/>';
    for (var h = 0; h < 24; h++) { var a = pt(h, R - 68), b = pt(h, R - (h % 6 ? 78 : 92)); s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="rgba(245,240,231,' + (h % 6 ? .22 : .55) + ')" stroke-width="' + (h % 6 ? 2 : 3) + '" stroke-linecap="round"/>'; }
    s += '<path data-k="l3" d="' + arc(LAST3[0], LAST3[1], R) + '" fill="none" stroke="#a48df2" stroke-width="34" stroke-linecap="round" opacity="0"/>';
    PR.forEach(function (p, i) {
      s += '<path data-k="a' + i + '" d="' + arc(p[1] + .34, p[1] + .75, R) + '" fill="none" stroke="rgba(241,213,158,.4)" stroke-width="20" stroke-linecap="round" opacity="0"/>';
      s += '<path class="wing" data-k="' + i + '" d="' + arc(p[1], p[1] + .34, R) + '" fill="none" stroke="#f1d59e" stroke-width="50" stroke-linecap="round" filter="url(#soft)" opacity="0"/>';
      s += '<path data-k="' + i + '" d="' + arc(p[1], p[1] + .34, R) + '" fill="none" stroke="url(#gold)" stroke-width="34" stroke-linecap="round" opacity="0"/>';
      var q = pt(p[1] + .17, R + 66), side = q[0] > 410 ? 'start' : q[0] < 390 ? 'end' : 'middle';
      s += '<text data-k="' + i + '" x="' + q[0] + '" y="' + (q[1] + 10) + '" text-anchor="' + side + '" style="font:700 28px Quicksand;fill:#f5f0e7" opacity="0">' + p[0] + '</text>';
    });
    var q3 = pt((LAST3[0] + LAST3[1]) / 2, R + 66);
    s += '<text data-k="l3" x="' + q3[0] + '" y="' + (q3[1] + 10) + '" text-anchor="start" style="font:700 26px Quicksand;fill:#a48df2" opacity="0">Last third</text>';
    s += '<g id="Ehand"><line x1="400" y1="' + (400 - R + 50) + '" x2="400" y2="' + (400 - R + 6) + '" stroke="rgba(255,243,208,.9)" stroke-width="5" stroke-linecap="round"/><circle cx="400" cy="' + (400 - R) + '" r="17" fill="#fff3d0" style="filter:drop-shadow(0 0 14px rgba(255,236,190,.95))"/></g>';
    $('Edial').innerHTML = s;
  })();
  var HITS = [['l3', LAST3[0], 'The last third of the night', 'Until Fajr · al-Bukhārī 1145'], ['0', PR[0][1], 'Between adhān and iqāmah', 'Fajr · Abū Dāwūd 521'],
    ['1', PR[1][1], 'Between adhān and iqāmah', 'Dhuhr · at-Tirmidhī 212'], ['2', PR[2][1], 'Between adhān and iqāmah', 'ʿAṣr · Abū Dāwūd 521'],
    ['3', PR[3][1], 'Between adhān and iqāmah', 'Maghrib · at-Tirmidhī 212'], ['4', PR[4][1], 'Between adhān and iqāmah', 'ʿIshāʾ · Abū Dāwūd 521']];

  /* G · Haptic Qibla Compass */
  var QB = 63;
  function heading(lt) { var u = Math.max(0, lt - .22); return QB - 120 * Math.exp(-2.35 * u) * Math.cos(3.4 * u); }
  (function () {
    var s = '<circle cx="400" cy="400" r="364" fill="none" stroke="url(#gold)" stroke-width="7"/><circle cx="400" cy="400" r="358" fill="rgba(8,14,22,.9)"/>';
    s += '<path id="Garc" fill="none" stroke="#f1d59e" stroke-width="14" stroke-linecap="round" opacity=".9" style="filter:drop-shadow(0 0 8px #f1d59e)"/>';
    s += '<g id="Gdial">';
    for (var d = 0; d < 360; d += 5) {
      var a = (d - 90) * Math.PI / 180, big = d % 30 === 0, r1 = 330, r2 = big ? 296 : d % 15 === 0 ? 308 : 316;
      s += '<line x1="' + (400 + r1 * Math.cos(a)) + '" y1="' + (400 + r1 * Math.sin(a)) + '" x2="' + (400 + r2 * Math.cos(a)) + '" y2="' + (400 + r2 * Math.sin(a)) + '" stroke="rgba(245,240,231,' + (big ? .65 : .22) + ')" stroke-width="' + (big ? 3 : 2) + '" stroke-linecap="round"/>';
    }
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(function (c) {
      var a = (c[1] - 90) * Math.PI / 180, x = 400 + 252 * Math.cos(a), y = 400 + 252 * Math.sin(a);
      s += '<text x="' + x + '" y="' + (y + 14) + '" text-anchor="middle" transform="rotate(' + c[1] + ' ' + x + ' ' + y + ')" style="font:700 40px Quicksand;fill:' + (c[0] === 'N' ? '#e98a8a' : '#f5f0e7') + '">' + c[0] + '</text>';
    });
    var ka = (QB - 90) * Math.PI / 180, kx = 400 + 330 * Math.cos(ka), ky = 400 + 330 * Math.sin(ka);
    s += '<line x1="' + (400 + 140 * Math.cos(ka)) + '" y1="' + (400 + 140 * Math.sin(ka)) + '" x2="' + (400 + 290 * Math.cos(ka)) + '" y2="' + (400 + 290 * Math.sin(ka)) + '" stroke="#f1d59e" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>';
    s += '<g transform="translate(' + kx + ' ' + ky + ') rotate(' + QB + ')"><circle r="56" fill="#f1d59e" filter="url(#soft)" opacity=".4" id="Gkg"/><circle r="38" fill="#05080c" stroke="url(#gold)" stroke-width="4"/><rect x="-18" y="-18" width="36" height="36" rx="4" fill="#15130f" stroke="#f6dfaa" stroke-width="2"/><rect x="-18" y="-8" width="36" height="6" fill="#d9a441"/></g>';
    s += '</g>';
    s += '<path d="M400 4 L424 50 L400 40 L376 50 Z" fill="#fff3d0" style="filter:drop-shadow(0 0 12px rgba(255,236,190,.9))"/>';
    s += '<circle cx="400" cy="400" r="130" fill="#0f2a24" stroke="rgba(127,224,187,0)" stroke-width="3" id="Ghub"/>';
    s += '<circle id="Glock" cx="400" cy="400" r="360" fill="none" stroke="#7fe0bb" stroke-width="6" opacity="0"/>';
    $('Gc').innerHTML = s;
  })();
  var QLOCK = 0, QTICKS = [];
  (function () {
    var prev = Math.floor(heading(0) / 10);
    for (var u = 0; u <= 3.6; u += 1 / 120) {
      var h = heading(u), b = Math.floor(h / 10);
      if (b !== prev) { QTICKS.push(u); prev = b; }
      if (!QLOCK && u > .5) { var ok = true; for (var w = u; w < 3.6; w += .05) if (Math.abs(heading(w) - QB) > 2.5) { ok = false; break; } if (ok) QLOCK = u; }
    }
    if (!QLOCK) QLOCK = 2.05;
  })();

  /* L · 6-Column 3D Diagonal Screen Wall (with v14.9.0 Travel, Notebook, Reader & Arabic screens) */
  (function () {
    var cols = [
      ['dark/profile', 'dark/notebook', 'dark/s-appearance', 'dark/night', 'dark/today'],
      ['dark/today', 'dark/travel', 'dark/answered', 'dark/learn-fajr', 'dark/insights'],
      ['dark/adhkar', 'light/reader', 'dark/tracker', 'ar/notebook', 'friday/kahf-light'],
      ['dark/qibla', 'light/notebook', 'dark/duha', 'dark/wudu', 'ramadan/today'],
      ['light/today', 'dark/deeds', 'dark/quiz', 'dark/calendar', 'ar/reader'],
      ['ramadan/month', 'friday/jumuah-light', 'dark/journal', 'dark/collection', 'light/travel']
    ];
    $('Lgrid').innerHTML = cols.map(function (col, ci) {
      return '<div class="wall-col" data-ci="' + ci + '">' + col.map(function (src) {
        return '<div class="wall-card"><img src="../../docs/guide/shots/' + src + '.webp" alt=""></div>';
      }).join('') + '</div>';
    }).join('');
  })();

  /* M · Finale Pills */
  $('Mfree').innerHTML = ['Adhkār', 'Ṣalāh &amp; Travel', 'Widgets', 'Private Notebook'].map(function (s) {
    return '<span class="kf" style="display:inline-block;padding:14px 28px;border-radius:99px;font:700 25px Quicksand;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1.5px rgba(246,223,170,.30)">' + s + '</span>';
  }).join('');

  /* Interactive touch cursor + swipe helpers */
  function showTap(dotId, ringId, lt, at, x, y) {
    var dot = $(dotId), ring = $(ringId);
    if (!dot) return;
    var u = seg(lt, at - .22, at + .52);
    if (u <= 0 || u >= 1) {
      dot.style.opacity = 0;
      if (ring) ring.style.opacity = 0;
      return;
    }
    var appear = o3(seg(lt, at - .22, at - .04));
    var fade = 1 - o3(seg(lt, at + .22, at + .52));
    var press = seg(lt, at - .04, at + .08), release = seg(lt, at + .08, at + .24);
    var sc = 1 - .24 * o3(press) + .24 * o3(release);
    dot.style.opacity = (appear * fade).toFixed(3);
    dot.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + sc.toFixed(3) + ')';
    if (ring) {
      var ru = seg(lt, at, at + .48);
      ring.style.opacity = ru > 0 && ru < 1 ? ((1 - ru) * .92).toFixed(3) : 0;
      ring.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (0.55 + o3(ru) * 1.9).toFixed(3) + ')';
    }
  }
  function showSwipe(dotId, ringId, lt, at, dur, x0, y0, x1, y1) {
    var dot = $(dotId), ring = $(ringId);
    if (!dot) return;
    var u = seg(lt, at - .16, at + dur + .22);
    if (u <= 0 || u >= 1) {
      dot.style.opacity = 0;
      if (ring) ring.style.opacity = 0;
      return;
    }
    var appear = o3(seg(lt, at - .16, at));
    var fade = 1 - o3(seg(lt, at + dur, at + dur + .22));
    var mv = io(seg(lt, at, at + dur));
    var x = L(x0, x1, mv), y = L(y0, y1, mv);
    dot.style.opacity = (appear * fade).toFixed(3);
    dot.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + L(1, .84, appear * (1 - fade * .5)).toFixed(3) + ')';
    if (ring) {
      var ru = seg(lt, at, at + .38);
      ring.style.opacity = ru > 0 && ru < 1 ? ((1 - ru) * .72).toFixed(3) : 0;
      ring.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px) scale(' + (0.6 + o3(ru) * 1.45).toFixed(3) + ')';
    }
  }
  function slidePair(idA, idB, t) {
    var k = io(t);
    $(idA).style.transform = 'translateX(' + (-k * 100).toFixed(2) + '%)';
    $(idB).style.transform = 'translateX(' + ((1 - k) * 100).toFixed(2) + '%)';
  }
  function slideTriple(idA, idB, idC, t1, t2) {
    var k1 = io(t1), k2 = io(t2);
    $(idA).style.transform = 'translateX(' + (-k1 * 100).toFixed(2) + '%)';
    $(idB).style.transform = 'translateX(' + ((1 - k1 - k2) * 100).toFixed(2) + '%)';
    $(idC).style.transform = 'translateX(' + ((1 - k2) * 100).toFixed(2) + '%)';
  }

  Film({
    dur: 52,
    beats: [
      ['A', 0, 'fade'], ['B', 3.0, 'iris'], ['C', 6.2, 'zoom'], ['D', 11.0, 'diag'],
      ['E', 15.0, 'window'], ['F', 19.0, 'shutter'], ['G', 23.0, 'iris2'], ['H', 27.0, 'slide'],
      ['I', 31.0, 'slide'], ['J', 35.0, 'flip'], ['K', 39.2, 'push'], ['L', 43.6, 'diag'],
      ['M', 47.6, 'flash']
    ],
    focus: {
      _: [40, 340, 1040, 1620],
      land: {
        A: [120, 480, 960, 1340],
        B: [180, 330, 900, 1640],
        C: [20, 320, 1060, 1680],
        D: [-65, 250, 1145, 1755],
        E: [120, 460, 960, 1360],
        F: [-140, 290, 1220, 1680],
        G: [-85, 255, 1190, 1560],
        H: [-60, 280, 1160, 1685],
        I: [-60, 280, 1160, 1685],
        J: [-60, 310, 1160, 1690],
        K: [-80, 330, 1140, 1600]
      }
    },
    area: {
      land: {
        _: [795, 34, 1875, 1046],
        A: [860, 60, 1840, 1020],
        C: [780, 30, 1885, 1050],
        D: [770, 28, 1888, 1052],
        F: [760, 30, 1890, 1050],
        G: [750, 30, 1890, 1050],
        K: [740, 30, 1890, 1050]
      }
    },
    tint: function (t, AT) {
      return t >= AT.C && t < AT.D ? '150,235,210'
        : t >= AT.G && t < AT.H ? '127,224,187'
        : t >= AT.H && t < AT.I ? '196,178,246'
        : t >= AT.I && t < AT.J ? '243,184,208'
        : '246,214,150';
    },
    flashes: [['C', .85], ['H', .35], ['K', .4], ['L', .45], ['M', .9]],
    cues: function (cue, AT) {
      cue('shimmer', .25, { d: 2.0, g: .65 }); cue('impact', 1.4, { g: .42 });
      cue('pop', AT.B + 1.0, { p: .85, g: .58 }); cue('swipe', AT.B + 1.65, { g: .38 });
      cue('riser', AT.C - 1.3, { d: 1.3, g: .75 }); cue('impact', AT.C, { g: .75 });
      for (var t = .3; t < 1.45; t += .18) cue('tick', AT.C + t, { g: .32, p: 1.15 });
      cue('pop', AT.C + 1.5, { p: .9, g: .68 });
      cue('pop', AT.C + 2.2, { p: 1.15, g: .60 });
      cue('shimmer', AT.C + 3.08, { d: 1.0, g: .68 });
      cue('lock', AT.C + 4.15, { g: .68 });
      cue('pop', AT.D + .35, { p: 1.0, g: .58 }); cue('pop', AT.D + 1.95, { p: 1.15, g: .48 });
      HITS.forEach(function (h, i) { cue('pop', AT.E + .48 + i * .48, { p: i ? 1.2 : .9, g: .58 }); });
      cue('swipe', AT.F + .45, { g: .44 }); cue('pop', AT.F + 1.45, { p: 1.1, g: .50 }); cue('swipe', AT.F + 1.55, { g: .40 });
      QTICKS.forEach(function (u) { if (u < 2.8) cue('ratchet', AT.G + u, { g: .70 }); });
      cue('lock', AT.G + QLOCK, { g: .75 }); cue('impact', AT.G + QLOCK, { g: .42 });
      cue('pop', AT.H + 1.45, { p: 1.15, g: .58 }); cue('shimmer', AT.H + 1.55, { d: .9, g: .48 });
      cue('swipe', AT.I + 1.15, { g: .42 }); cue('pop', AT.I + 1.90, { p: 1.08, g: .48 });
      cue('pop', AT.J + 1.15, { p: 1.05, g: .46 }); cue('rustle', AT.J + 1.22, { d: .65, g: .55 }); cue('swipe', AT.J + 2.55, { g: .42 });
      cue('pop', AT.K + 1.25, { p: 1.0, g: .48 }); cue('pop', AT.K + 2.60, { p: 1.12, g: .48 }); cue('shimmer', AT.K + 1.5, { d: 1.0, g: .60 });
      cue('riser', AT.L + 2.6, { d: 1.5, g: .72 }); cue('shimmer', AT.L + .25, { d: 1.6, g: .65 });
      cue('shimmer', AT.M + .2, { d: 2.4, g: .72 }); cue('impact', AT.M + .55, { g: .68 });
    },
    draw: {
      A: function (lt) {
        var sp = o5(seg(lt, .1, 1.35)), dolly = io(seg(lt, 0, 3.0));
        $('Amark').style.transform = 'scale(' + L(.78, 1.02, sp) + ') rotate(' + L(-4, 1.5, dolly) + 'deg)';
        $('Amark').style.opacity = o3(seg(lt, .05, .6));
        $('Aglow').style.opacity = o3(seg(lt, .3, 1.5)) * (.85 + .15 * Math.sin(lt * 3.0));
        $('Arays').style.opacity = o3(seg(lt, .5, 1.7)) * .85;
        $('Arays').style.transform = 'rotate(' + (lt * 8) + 'deg)';
      },
      B: function (lt) {
        var a = o5(seg(lt, 0, 1.25)), d = io(seg(lt, 0, 3.2));
        $('Bph').style.transform = 'translateX(' + L(-26, 18, d) + 'px) translateY(' + (1 - a) * 165 + 'px) rotateX(' + L(12, 4, a) + 'deg) rotateY(' + L(-9, 6, d) + 'deg) scale(' + L(.88, .93, d) + ')';
        var sw = seg(lt, 1.68, 2.28);
        var p = o5(seg(lt, .72, 1.42)) * (1 - o3(seg(lt, 1.52, 1.82)));
        $('Bpop').style.transform = 'translateZ(' + (p * 115) + 'px) scale(' + (1 + .04 * p) + ')';
        $('Bpop').style.opacity = (1 - o3(seg(lt, 1.55, 1.82))).toFixed(3);
        slidePair('Bimg1', 'Bimg2', sw);
        showSwipe('Bdot', 'Bring', lt, 1.58, .52, 470, 720, 130, 720);
        $('Bgl').style.backgroundPosition = (100 - seg(lt, .3, 2.5) * 100) + '% 0';
      },
      C: function (lt) { drawIsland(lt); },
      D: function (lt) {
        var a = o5(seg(lt, 0, 1.15)), d = io(seg(lt, 0, 4.0));
        $('D1').style.transform = 'translateX(' + L(-115, 6, a) + 'px) translateY(' + L(80, -8, d) + 'px) rotateY(' + L(12, 4, d) + 'deg) rotateZ(-1.6deg) scale(' + L(.68, .71, d) + ')';
        $('D2').style.transform = 'translateX(' + L(115, -6, a) + 'px) translateY(' + L(105, 8, d) + 'px) rotateY(' + L(-12, -4, d) + 'deg) rotateZ(1.6deg) scale(' + L(.68, .71, d) + ')';
        var pe = o5(seg(lt, .12, .95));
        $('Dpill').style.transform = 'translateY(' + (L(-60, 0, pe) + Math.sin(lt * 1.4) * 3.5) + 'px) translateZ(36px) scale(' + L(.92, 1, pe) + ')';
        $('Dpill').style.opacity = o3(seg(lt, .10, .42));
        showTap('Ddot', 'Dring', lt, 1.95, 310, 415);
        var secs = 6 * 3600 + 23 * 60 + 18 - Math.floor(lt);
        var hh = ('0' + Math.floor(secs / 3600)).slice(-2), mm = ('0' + Math.floor((secs % 3600) / 60)).slice(-2), ss = ('0' + (secs % 60)).slice(-2);
        $('Dcd').textContent = hh + ':' + mm + ':' + ss;
        $('Darc').setAttribute('stroke-dashoffset', L(115, 68, io(seg(lt, .2, 3.6))).toFixed(1));
      },
      E: function (lt) {
        var e = o5(seg(lt, 0, 1.35)), d = io(seg(lt, 0, 4.0));
        $('Edial').style.transform = 'rotateX(' + L(18, 4, e) + 'deg) rotateY(' + L(-10, 8, d) + 'deg) scale(' + L(.86, 1.0, d) + ')';
        $('Eorb').setAttribute('transform', 'rotate(' + (lt * 12) + ' 400 400)');
        var idx = -1;
        HITS.forEach(function (hit, i) {
          var at = .48 + i * .48, k = o5(seg(lt, at, at + .45));
          $$('#Edial [data-k="' + hit[0] + '"]').forEach(function (n) {
            n.setAttribute('opacity', n.classList.contains('wing') ? k * (.55 + .45 * Math.sin(Math.max(0, lt - at) * 5)) * (1 - seg(lt, at, at + 1.5)) : k);
          });
          $$('#Edial [data-k="a' + hit[0] + '"]').forEach(function (n) { n.setAttribute('opacity', k); });
          if (lt >= at) idx = i;
        });
        var cur = HITS[Math.max(0, idx)], next = idx + 1 < HITS.length ? HITS[idx + 1][1] : 23.6;
        var hh = idx < 0 ? L(0, HITS[0][1], seg(lt, .12, .48)) : L(HITS[idx][1], next, io(seg(lt, .48 + idx * .48, .48 + (idx + 1) * .48)));
        $('Ehand').setAttribute('transform', 'rotate(' + (hh / 24 * 360) + ' 400 400)');
        $('Emid').style.opacity = o3(seg(lt, .45, .85));
        $('Et').textContent = idx < 0 ? '' : cur[2];
        $('Eh').textContent = idx < 0 ? '' : cur[3];
      },
      F: function (lt) {
        var f = o5(seg(lt, .06, 1.25)), d = io(seg(lt, 0, 4.0)), w = 390;
        $('F2').style.transform = 'translateY(' + (1 - f) * 140 + 'px) translateZ(' + 90 * f + 'px) rotateY(' + L(-6, 5, d) + 'deg) scale(' + L(.78, .82, d) + ')';
        $('F1').style.transform = 'translateX(' + (-w * f) + 'px) translateY(' + (55 - 20 * f) + 'px) translateZ(' + (-220 * f) + 'px) rotateY(' + (20 * f) + 'deg) scale(.72)';
        $('F3').style.transform = 'translateX(' + (w * f) + 'px) translateY(' + (55 - 20 * f) + 'px) translateZ(' + (-220 * f) + 'px) rotateY(' + (-20 * f) + 'deg) scale(.72)';
        $('F1').style.filter = $('F3').style.filter = 'brightness(' + L(1, .68, f) + ')';
        $('Fgl').style.backgroundPosition = (100 - seg(lt, .5, 2.8) * 100) + '% 0';
        showTap('Fdot', 'Fring', lt, 1.45, 502, 1120);
        slidePair('Fimg1', 'Fimg2', seg(lt, 1.56, 2.16));
        var b = o5(seg(lt, .85, 1.55));
        $('Fhf').style.transform = 'translateY(' + L(80, 0, b) + 'px) translateZ(140px) scale(' + L(.92, 1, b) + ')';
        $('Fhf').style.opacity = o3(seg(lt, .85, 1.2));
        var prog = L(22, 86, io(seg(lt, 1.0, 3.6)));
        $('Fhfprog').style.width = prog.toFixed(1) + '%';
        $('Fhfc').textContent = (lt < 1.65 ? 1 : lt < 2.85 ? 2 : 3) + ' / 16';
      },
      G: function (lt) {
        var h = heading(lt), a = o5(seg(lt, 0, 1.15)), d = io(seg(lt, 0, 4.0));
        $('Gc').style.transform = 'scale(' + L(.84, 1.0, d) + ') rotateX(' + L(20, 2, a) + 'deg) rotateY(' + L(-6, 5, d) + 'deg)';
        $('Gdial').setAttribute('transform', 'rotate(' + -h + ' 400 400)');
        var off = ((QB - h) % 360 + 540) % 360 - 180, r = 384, a1 = -90 + off;
        var p1 = [400 + r * Math.cos(a1 * Math.PI / 180), 400 + r * Math.sin(a1 * Math.PI / 180)];
        $('Garc').setAttribute('d', 'M400 ' + (400 - r) + 'A' + r + ' ' + r + ' 0 0 ' + (off > 0 ? 1 : 0) + ' ' + p1[0] + ' ' + p1[1]);
        var locked = lt >= QLOCK, lk = seg(lt, QLOCK, QLOCK + .7);
        $('Garc').setAttribute('opacity', locked ? 0 : Math.min(1, Math.abs(off) / 8) * .9);
        $('Gdeg').textContent = locked ? QB + '°' : Math.round(Math.abs(off)) + '°';
        $('Gdeg').style.color = locked ? '#7fe0bb' : '#f5f0e7';
        $('Glab').textContent = locked ? 'FACING QIBLA ✓' : off > 0 ? 'TURN RIGHT' : 'TURN LEFT';
        $('Glab').style.color = locked ? '#7fe0bb' : '#a99e88';
        $('Ghub').setAttribute('fill', locked ? '#13463a' : '#0f2a24');
        $('Ghub').setAttribute('stroke', locked ? 'rgba(127,224,187,.72)' : 'rgba(127,224,187,0)');
        $('Gmid').style.transform = 'translateZ(80px) scale(' + (locked ? 1 + .10 * Math.sin(lk * Math.PI) : 1) + ')';
        $('Glock').setAttribute('opacity', locked ? (1 - lk) * .95 : 0);
        $('Glock').setAttribute('r', 360 + o5(lk) * 90);
        $('Gglow').style.opacity = locked ? o3(lk) * (.82 + .18 * Math.sin(lt * 3)) : 0;
        $('Gkg').setAttribute('opacity', .35 + .25 * Math.sin(lt * 4));
        /* Travel Mode phone beside compass */
        $('Gtrv').style.transform = 'translateX(' + L(130, 0, a) + 'px) translateY(' + L(90, -10, d) + 'px) rotateY(' + L(-14, -5, d) + 'deg) rotateZ(1.5deg) scale(' + L(.78, .82, d) + ')';
        $('Ggl').style.backgroundPosition = (100 - seg(lt, .4, 3.0) * 100) + '% 0';
        showTap('Gdot', 'Gring', lt, 2.45, 300, 620);
        var gc = o5(seg(lt, .65, 1.45));
        $('Gchip').style.transform = 'translateY(' + L(55, 0, gc) + 'px) scale(' + L(.93, 1, gc) + ')';
        $('Gchip').style.opacity = o3(seg(lt, .65, 1.05));
      },
      H: function (lt) {
        var a = o5(seg(lt, 0, 1.2)), d = io(seg(lt, 0, 4.0));
        $('H1').style.transform = 'translateX(' + L(-130, 8, a) + 'px) translateY(' + L(80, -14, d) + 'px) rotateY(' + L(12, 4, d) + 'deg) rotateZ(-1.5deg) scale(' + L(.73, .76, d) + ')';
        $('H2').style.transform = 'translateX(' + L(130, -8, a) + 'px) translateY(' + L(110, 14, d) + 'px) rotateY(' + L(-12, -4, d) + 'deg) rotateZ(1.5deg) scale(' + L(.72, .75, d) + ')';
        $('Hgl').style.backgroundPosition = (100 - seg(lt, .4, 3.2) * 100) + '% 0';
        /* Interactive tap on 2nd Personal Habit checkbox -> checks today & reveals calm Undo banner */
        showTap('H1dot', 'H1ring', lt, 1.45, 92, 745);
        var chk = o3(seg(lt, 1.50, 1.82));
        $('H1b').style.opacity = chk.toFixed(3);
        var c = o5(seg(lt, .85, 1.6));
        $('Hchip').style.transform = 'translateY(' + L(70, 0, c) + 'px) translateZ(120px) scale(' + L(.92, 1, c) + ')';
        $('Hchip').style.opacity = o3(seg(lt, .85, 1.2));
      },
      I: function (lt) {
        var a = o5(seg(lt, 0, 1.2)), d = io(seg(lt, 0, 4.0));
        $('I1').style.transform = 'translateX(' + L(-130, 8, a) + 'px) translateY(' + L(80, -14, d) + 'px) rotateY(' + L(12, 4, d) + 'deg) rotateZ(-1.5deg) scale(' + L(.72, .75, d) + ')';
        $('I2').style.transform = 'translateX(' + L(130, -8, a) + 'px) translateY(' + L(110, 14, d) + 'px) rotateY(' + L(-12, -4, d) + 'deg) rotateZ(1.5deg) scale(' + L(.72, .75, d) + ')';
        showSwipe('I2dot', 'I2ring', lt, 1.08, .50, 470, 680, 125, 680);
        slidePair('I2a', 'I2b', seg(lt, 1.15, 1.72));
        showTap('I1dot', 'I1ring', lt, 1.90, 310, 1155);
        slidePair('I1a', 'I1b', seg(lt, 2.02, 2.60));
        var c = o5(seg(lt, .95, 1.7));
        $('Ichip').style.transform = 'translateY(' + L(70, 0, c) + 'px) translateZ(120px) scale(' + L(.92, 1, c) + ')';
        $('Ichip').style.opacity = o3(seg(lt, .95, 1.3));
      },
      J: function (lt) {
        var a = o5(seg(lt, 0, 1.2)), d = io(seg(lt, 0, 4.2));
        $('J1').style.transform = 'translateX(' + L(-130, 8, a) + 'px) translateY(' + L(90, -10, d) + 'px) rotateY(' + L(12, 4, d) + 'deg) rotateZ(-1.5deg) scale(' + L(.72, .75, d) + ')';
        $('J2').style.transform = 'translateX(' + L(130, -8, a) + 'px) translateY(' + L(110, 10, d) + 'px) rotateY(' + L(-12, -4, d) + 'deg) rotateZ(1.5deg) scale(' + L(.72, .75, d) + ')';
        if (lt < 2.25) showTap('J1dot', 'J1ring', lt, 1.15, 485, 84);
        else showSwipe('J1dot', 'J1ring', lt, 2.48, .52, 475, 650, 120, 650);
        slideTriple('J1a', 'J1b', 'J1c', seg(lt, 1.26, 1.84), seg(lt, 2.58, 3.16));
        $('Jram').style.transform = 'translateY(' + (-io(seg(lt, .60, 3.75)) * 1820) + 'px)';
        showSwipe('J2dot', null, lt, .62, 1.25, 315, 920, 315, 430);
      },
      K: function (lt) {
        var e = o5(seg(lt, 0, 1.15)), d = io(seg(lt, 0, 4.4));
        $('Kdesk').style.transform = 'translateY(' + L(200, 0, e) + 'px) rotateX(' + L(18, 5, e) + 'deg) rotateY(' + L(-8, 6, d) + 'deg) scale(' + L(.84, .88, d) + ')';
        /* Interactive Desktop/Tablet click-through: Day Today -> 2-column Private Notebook -> Arabic RTL */
        if (lt < 2.2) showTap('Kdot', 'Kring', lt, 1.25, 115, 430);
        else showTap('Kdot', 'Kring', lt, 2.60, 115, 480);
        slideTriple('Kd1', 'Kd2', 'Kd3', seg(lt, 1.35, 1.92), seg(lt, 2.70, 3.26));
        var w = o5(seg(lt, .22, 1.15));
        $('Kwear').style.transform = 'translateY(' + (L(-90, 0, w) + Math.sin(lt * 1.2) * 4) + 'px) translateZ(120px) scale(' + L(.92, 1, w) + ')';
        $('Kwear').style.opacity = o3(seg(lt, .2, .55));
        var s = o5(seg(lt, 1.0, 1.75));
        $('Ksync').style.transform = 'translateY(' + L(70, 0, s) + 'px) translateZ(140px) scale(' + L(.92, 1, s) + ')';
        $('Ksync').style.opacity = o3(seg(lt, 1.0, 1.35));
      },
      L: function (lt, len) {
        var p = seg(lt, 0, len + .4), zoom = L(1.24, 1.10, o3(p));
        var rx = L(26, 18, io(p)), rz = L(-16, -12, io(p)), ry = L(-6, 5, io(p));
        $('Lgrid').style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) rotateZ(' + rz + 'deg) scale(' + zoom + ')';
        $$('#Lgrid .wall-col').forEach(function (col, ci) {
          var base = ci % 2 === 0 ? -740 : -520;
          var travel = (ci % 2 === 0 ? 920 : 760) + ci * 35;
          col.style.transform = 'translateY(' + (base + p * travel) + 'px)';
        });
        var mid = len * .5, half = lt >= mid;
        var op = Math.abs(lt - mid) < .24 ? Math.abs(lt - mid) / .24 : 1;
        $('Ltag').textContent = half ? 'Android · Wear OS · Tablets · Windows' : 'Dhikr Island · Now & Next · Private Notebook';
        $('Ltag').style.opacity = op;
      },
      M: function (lt) {
        var sp = back(seg(lt, .08, 1.0));
        $('Micon').style.transform = 'scale(' + L(.68, 1, sp) + ') translateY(' + (Math.sin(lt * 1.6) * 5) + 'px)';
        $('Mglow').style.opacity = o3(seg(lt, .2, 1.4)) * (.82 + .18 * Math.sin(lt * 2.5));
        [['Mname', .3], ['Mtag', .6], ['Mfree', .9], ['Mcta', 1.2]].forEach(function (q) {
          var k = o5(seg(lt, q[1], q[1] + .65));
          $(q[0]).style.opacity = k;
          $(q[0]).style.transform = 'translateY(' + ((1 - k) * 44) + 'px)';
        });
        $$('#Mfree .kf').forEach(function (s, i) { s.style.transform = 'scale(' + back(seg(lt, .9 + i * .08, 1.4 + i * .08)) + ')'; });
      }
    }
  });
})();
