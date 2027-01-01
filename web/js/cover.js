/* A cloud before the sun. As it comes over the disc the glare and its rays go in, the edge of the cloud burns, and the
   place below falls into a soft shade; as it leaves, the light returns. At night it does the same to the moon.
   The near cloud runs on the graphics card by itself (web/sky.css, skDrift), so where it will be at any moment is known.
   How much of the light it hides is worked out once for its whole way across, and handed over as fades on the same clock:
   nothing is asked of the page while they run, and they rest when the clouds rest. */
(function () {
  'use strict';
  var A = window.A,
    TURN = 156000,
    /* the cloud's way across, as skDrift has it: how far along, where the strip stands, how tall */
    WAY = [
      [0, -0.5, 1],
      [0.27, -0.365, 1.047],
      [0.58, -0.21, 0.98],
      [0.83, -0.085, 1.022],
      [1, 0, 1]
    ],
    COLS = 250,
    ROWS = 22,
    TOP = 12,
    OF = 40,
    /* how much of a disc the cloud hides, from place to place (tools/art/backlight.py) */
    THICK =
      /* table */
      '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '0000000000000000000000000000000000000000000000000000000111111111100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '0000000000000000000000000000000000000000000000000112233444455554332110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '00000000000000000000000000000000000000000000001123467899aaabbbba975432222111111111111110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '000000000000000000000000000000000000000000000112468abcdeeeeeeeeddba987666665544334455443222111100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '00000000000000000000000000000000000000000000112468bcdeffffffffffeeddcccccccbba9999aaaa99876543321110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '0000000000000000000000000000000000000001111223568bceefffffffffffffffeeeeeeeeeddcccdddddccba998654332110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
      '11111222222111110000000000000000011112334556789acdeefffffffffffffffffffffffeedcbaaaabbaa9999aaa98754211000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000011111111' +
      '4444444444444433221111110001122333344679abbccddeeeffffffffffffffffffffffffeedca86555555444568abbb975321000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001111222334444433' +
      '9999988888888776655444433222356777889abcdeeeefffffffffffffffffffffffffffffeedc9753222111123468abb98642100000000000001112222222221111000000000000000000000000001111122111100000000000000000000000000000000000000000000000000000000000000112345667889aaaa999' +
      'dddcccbbbbbaaaaaaaaaaa987666689aaaaabbccddeeeeeefffffffffffffeeeeeeeddddddddcb97532100000112356676543210000000000012345677888877655432211000000000000001112233345566665432110000000000000000000000000000000000000000000000000000000000123579abccdddeeeeeee' +
      'eeeeedddddccccddddeeeeddcbaaaaaaa9988888999aabccdeeeffffffeeeddcbba9988888877764321000000001112222211100000000001123579bccdddcccbba9764321100000011112234567899abbcccba97532100000000000000000000000000000000000000000000000000000000012468bcdeeffffffffff' +
      'fffeeeeeeeeeeeeeeeeeeeeeeeddcccbba9877766666789bcdeeeffffeeeddba975433222222222111000001111111111111111111111112345689bcccccccbbbba9876543222222334556789accddeeeeeeeedcb9642110000000000000000000000000000000000000000000000000000000113468acdeefffffffff' +
      'eeeeeeddddddddddddddddddddddddddcccbbaa98766689acddeeeffffeeedcb964311000001111221111123345556655555555655555567899aaaaa98776666655556667777777889abbccddeeeffffffffffeecb86321000000000000000000000000000000000000000000001112223222111123468acddeeeeeeee' +
      'ccccba98888888889999888899aabbbaaaa999876554556789abbcdddddddcba86421100001124555543334689abbbbbbbbbbbbbbbbabbccdddddcb97543333334445689abccccccdddeeeeeffffffffffffffeedb97543222111110000000000000000000000000000000000112456788775432111234679aabbbbbbc' +
      '8999765433333333344433334455665554444333221112223345667888888765432110000113468998766679accddddddddddddcccbbcccddddddcba8654556788999aaabbbbbbbcccccccddeeefffffffeeeeeeddca98877665543221100000000000000000000000000000123579abcccba865321111233445555667' +
      '5676543322222222211111111112222111111100000000000111122233322221110000000012457899988888999999999999998877777778889999876555689abcccccba987666666667789acddeeeeddccccccccccccccccbbba987543110000000000000000000000000001234689aabbbba87532111111122223344' +
      '444443344444443322111000000000000000000000000000000000000000000000000000001124578999877654433333333333322222222223333333222346788999998865432211112234679abbbba9876666667778899aabbbaa98754211000000000000000000000000000112234455666654321111112223334444' +
      '3222222333333332221110000000000000000000000000000000000000000000000000000001123445555443211110000000000000000000000000000011122333333333221100000001123455565554322211122222334455555554432110000000000000000000000000000000001111122111100000112222333333' +
      '1111111111111111100000000000000000000000000000000000000000000000000000000000001111111111000000000000000000000000000000000000000000000000000000000000001111111111100000000000011111111111110000000000000000000000000000000000000000000000000000000111111111' +
      '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';
  /* end */

  function at(u, v) {
    u = (((u % 1) + 1) % 1) * COLS - 0.5;
    v = v * OF - TOP - 0.5;
    var i = Math.floor(u),
      j = Math.floor(v),
      fu = u - i,
      fv = v - j,
      g = function (a, b) {
        return b < 0 || b >= ROWS ? 0 : parseInt(THICK.charAt(b * COLS + ((a + COLS) % COLS)), 16) / 15;
      };
    return (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv;
  }
  /* how far the light is hidden when the cloud is a part p (0 to 1) of its way across */
  function hidden(o, p) {
    for (var k = 1; k < 4 && p > WAY[k][0];) k++;
    var a = WAY[k - 1],
      b = WAY[k],
      f = (p - a[0]) / (b[0] - a[0]),
      left = (a[1] + (b[1] - a[1]) * f) * 2 * o.cw,
      tall = o.cw * 0.4 * (a[2] + (b[2] - a[2]) * f),
      v = 1 - (o.h + 2 - o.py) / tall;
    return v < 0 || v > 1 ? 0 : A.clamp(at((o.px - left) / o.cw, v) * o.seen, 0, 1);
  }
  /* lifted a little at the thin edge: the eye feels the light go before the disc is gone */
  function bite(c) {
    return Math.pow(c, 0.7);
  }
  var thru = function (c) {
      return 1 - 0.94 * bite(c);
    },
    halo = function (c) {
      return 1 - 0.42 * bite(c);
    },
    dim = function (c, o) {
      return 0.27 * bite(c) * o.day;
    };
  function measure(view) {
    var cl = view.querySelector('.cl.near'),
      box = view.querySelector('.sk-thru'),
      strip = cl && cl.firstElementChild;
    if (!strip || !strip.offsetWidth) return null;
    return {
      w: cl.offsetWidth,
      h: cl.offsetHeight,
      cw: strip.offsetWidth / 2,
      bx: box.offsetLeft,
      by: box.offsetTop,
      bw: box.offsetWidth,
      bh: box.offsetHeight
    };
  }
  /* where the light stands on the cloud's own picture, and how strong the cloud is there: it thins out behind the words */
  function place(g, s) {
    var x = g.bx + (g.bw * s.x) / 100,
      y = g.by + (g.bh * s.y) / 100,
      px = A.ar() ? g.w - x : x,
      long = g.w * 0.927 + g.h * 0.375,
      t = ((px - g.w / 2) * 0.927 + (y - g.h / 2) * 0.375) / long + 0.5,
      near = 0.12 + 0.88 * A.clamp((t - 0.34) / 0.32, 0, 1);
    return {
      cw: g.cw,
      h: g.h,
      px: px,
      py: y,
      near: near,
      seen: A.clamp(near * s.much * 1.06, 0, 1),
      day: s.day
    };
  }
  function clock(view) {
    var i = view.querySelector('.cl.near i'),
      a =
        i && i.getAnimations
          ? i.getAnimations().filter(function (a) {
              return a.animationName === 'skDrift';
            })[0]
          : null;
    return a && typeof a.currentTime === 'number' ? a : null;
  }
  /* since the cloud set out, with the start it was given */
  function gone(c) {
    return c.currentTime - c.effect.getTiming().delay;
  }
  function part(ms) {
    return (((ms % TURN) + TURN) % TURN) / TURN;
  }
  /* the edge that burns: a round window on the lit cloud goes with the sun, and the cloud in it stays where it is */
  function window_(view, o, s) {
    var r = view.querySelector('.sk-rim'),
      w = r && r.firstElementChild;
    if (!w) return;
    w.style.transform = 'translate3d(' + o.px.toFixed(1) + 'px,' + o.py.toFixed(1) + 'px,0)';
    w.firstElementChild.style.transform =
      'translate3d(' + (-o.px).toFixed(1) + 'px,' + (o.h - o.py).toFixed(1) + 'px,0)';
    r.style.opacity = (o.near * s.rim * A.clamp(s.much, 0, 1)).toFixed(3);
  }
  function still(view, c, o) {
    [
      ['.sk-thru', thru],
      ['.sk-cov', halo],
      ['.sk-dim', dim]
    ].forEach(function (x) {
      view.querySelectorAll(x[0]).forEach(function (e) {
        e.style.opacity = x[1](c, o).toFixed(3);
      });
    });
  }
  /* only the moments that bend the line are kept */
  function frames(name, list, fn, o) {
    var out = '',
      last = null,
      n = list.length - 1,
      vals = list.map(function (c) {
        return +fn(c, o).toFixed(3);
      });
    for (var i = 0; i <= n; i++) {
      if (i && i < n && vals[i] === vals[i - 1] && vals[i] === vals[i + 1]) continue;
      if (last === i) continue;
      last = i;
      out += ((i / n) * 100).toFixed(2) + '%{opacity:' + vals[i] + '}';
    }
    return '@keyframes ' + name + '{' + out + '}';
  }
  function run(view, o) {
    var tag = document.getElementById('sk-cover') || document.head.appendChild(document.createElement('style')),
      list = [];
    for (var i = 0; i <= 130; i++) list.push(hidden(o, i / 130));
    tag.id = 'sk-cover';
    tag.textContent = frames('skThru', list, thru, o) + frames('skHalo', list, halo, o) + frames('skDim', list, dim, o);
  }
  /* each fade keeps the cloud's own time */
  function sync(view) {
    var c = view && clock(view);
    if (!c) return;
    var t = gone(c);
    view.querySelectorAll('.sk-thru, .sk-cov, .sk-dim, .sk-rim i').forEach(function (e) {
      e.getAnimations().forEach(function (a) {
        if (!/^sk(Thru|Halo|Dim|Drift)$/.test(a.animationName)) return;
        if (a.playbackRate !== c.playbackRate) a.updatePlaybackRate(c.playbackRate);
        if (Math.abs((a.currentTime || 0) - t) > 40) a.currentTime = t;
      });
    });
  }

  A.cover = {
    sync: sync,
    html: '<div class="sk-rim"><div><div><i><b class="d"></b><b class="s"></b></i></div></div></div>',
    set: function (view, s, moving) {
      var st = view._cov || (view._cov = {});
      st.s = s;
      if (!s) {
        if (st.off) return;
        st.off = true;
        st.key = '';
        view.classList.remove('covers');
        still(view, 0, { day: 0 });
        return;
      }
      if (moving) {
        /* the day is in the hand: the light is told frame by frame, from where the cloud is now */
        if (!st.g && !(st.g = measure(view))) return;
        var fresh = !st.hand;
        if (fresh) {
          var c = clock(view);
          st.hand = true;
          st.t = c ? gone(c) : 0;
          st.rate = c && c.playState === 'running' ? c.playbackRate : 0;
          st.from = performance.now();
        }
        var o = place(st.g, s);
        var c0 = hidden(o, part(st.t + (performance.now() - st.from) * st.rate));
        /* thrown across an edge the light follows softly, as the eye does */
        st.c = fresh ? c0 : st.c + (c0 - st.c) * 0.3;
        still(view, st.c, o);
        window_(view, o, s);
        view.classList.remove('covers');
        return;
      }
      st.hand = false;
      clearTimeout(st.wait);
      /* the picture is on the screen first */
      st.wait = setTimeout(
        function () {
          if (!view.isConnected || st.s !== s) return;
          var g = measure(view);
          if (!g) return;
          st.g = g;
          var o = place(g, s),
            key = [o.px, o.py, o.cw, o.h, o.seen, o.day]
              .map(function (v) {
                return v.toFixed(2);
              })
              .join();
          window_(view, o, s);
          st.off = false;
          if (st.key !== key) {
            st.key = key;
            run(view, o);
          }
          var c = clock(view);
          if (!c) return still(view, hidden(o, 0.999), o);
          view.classList.add('covers');
          sync(view);
        },
        view._cov.g ? 0 : 60
      );
    }
  };
})();
