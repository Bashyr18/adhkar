/* The storm over Today's sky: one cause for all of it. Cells come over one after another, each with its front, its time
   overhead and its passing, and everything follows from where the cell is: the gusts that bend the trees and the rain,
   how hard it falls, how dark the cloud stands, how often it flashes and from which side the light comes. It is worked
   out from a seed and the clock alone, so it can be told again exactly, and no two are alike.
   Strong wind without thunder has the gusts and nothing else. js/air.js draws the rain by it, js/grove.js the trees.
   The light is drawn here, on a small canvas behind the masjid that is empty and hidden except while the cloud is lit. */
(function () {
  'use strict';
  var A = window.A,
    W = A.wx,
    IMG = 'img/today/',
    /* a gust gets up within a second and dies away over several: the difference of two decays, with a peak of one */
    FALL = 4.2,
    RISE = 0.9,
    PEAK = 1.937,
    /* how fast a gust crosses the land, in metres a second */
    PACE = 13;

  function chance(seed) {
    var s = (Math.abs(Math.round(seed)) % 2147483645) + 1;
    return function () {
      return (s = (s * 16807) % 2147483647) / 2147483647;
    };
  }
  /* near nothing most of the time, seldom far from it */
  function stray(r) {
    return (r() + r() + r() + r() - 2) * 1.73;
  }
  function mix(a, b, f) {
    return a + (b - a) * f;
  }
  function ease(f) {
    f = f < 0 ? 0 : f > 1 ? 1 : f;
    return f * f * (3 - 2 * f);
  }
  function puff(s) {
    return s <= 0 ? 0 : PEAK * (Math.exp(-s / FALL) - Math.exp(-s / RISE));
  }

  /* ---------- the storm, told from its seed ---------- */
  /* strength 0 to 1; without thunder there are only the gusts. Seconds and kilometres. */
  function make(seed, strength, thunder) {
    var r = chance(seed),
      cells = [],
      gusts = [],
      strikes = [],
      lit = [-9, -9, -9],
      lastGround = -9,
      charge = 0,
      me = { strength: strength, thunder: !!thunder, cells: cells, gusts: gusts, strikes: strikes };

    /* how much of the storm is overhead, 0 to 1 */
    function body(c, t) {
      return t < c.top ? ease((t - c.front) / c.rise) : 1 - ease((t - c.ebb) / c.fall);
    }
    me.over = function (t) {
      var most = 0;
      for (var i = cells.length - 1; i >= 0; i--) {
        var b = body(cells[i], t);
        if (b > most) most = b;
      }
      return 0.2 + 0.8 * most;
    };
    function cell() {
      var was = cells[cells.length - 1],
        from = was ? was.ebb + was.fall * 0.72 : 0,
        c = { from: from, front: from + (was ? 2 + 3 * r() : 2.4), rise: 13 + 8 * r(), hold: 20 + 22 * r() };
      c.fall = 40 + 24 * r();
      c.top = c.front + c.rise;
      c.ebb = c.top + c.hold;
      c.next = c.ebb + c.fall * 0.72;
      /* its way over the land: across the frame with the wind, passing so many kilometres off */
      c.mid = c.top + c.hold * 0.45;
      c.pace = 0.07 + 0.03 * r();
      c.off = mix(6.6, 3, strength) + 1.8 * r();
      cells.push(c);
      blows(c);
      if (thunder) flashes(c);
    }
    /* the front is the hardest; after it each waits upon the last, and a hard one leaves a longer lull */
    function blows(c) {
      var last = gusts[gusts.length - 1],
        t = Math.max(c.front, last ? last.at + 5.6 : 0),
        a = 0.86 + 0.14 * r();
      while (t < c.next - 3) {
        gusts.push({ at: t, much: a * mix(0.5, 1, strength) });
        t += 5.6 + a * (3.4 + 4.4 * r()) + (1 - me.over(t)) * 5 * r();
        a = (0.28 + 0.62 * Math.pow(r(), 0.8)) * mix(0.5, 1, me.over(t));
      }
    }
    /* Charge gathers as the cell builds and lets go when the cloud can hold no more. Most of it goes from cloud to cloud.
       The ground is struck only while the cell is near, and seldom. */
    function flashes(c) {
      var step = 0.25,
        rate = mix(1 / 15, 1 / 6, strength),
        full = 0.7 + 0.5 * r();
      if (cells.length === 1) charge = full - 0.07;
      for (var t = c.from; t < c.next; t += step) {
        charge += rate * step * me.over(t);
        if (charge < full) continue;
        var ground = t > c.front + 7 && me.over(t) > 0.62 && t - lastGround > mix(42, 23, strength);
        strike(c, t + step * r(), ground);
        charge = ground ? -0.3 : 0;
        full = 0.62 + 0.76 * r();
      }
    }
    function strike(c, t, ground) {
      var x = (t - c.mid) * c.pace,
        s = { at: t, ground: ground, seed: Math.floor(r() * 1e9), u: r(), hits: [] },
        many = ground ? 1 + Math.min(4, Math.floor(-Math.log(r()) * 1.9)) : 1 + Math.floor(r() * 2.6),
        go = t;
      s.off = Math.max(1.9, c.off + Math.abs(x) * 0.5 + stray(r) * 1.1);
      s.x = x + stray(r) * 1.3;
      s.high = 1.7 + 1.9 * r();
      for (var i = 0; i < many; i++) {
        /* Never more than three pulses of light within any one second, whoever they belong to: the eye must not be
           made to flicker. Real strokes follow one another faster than this. */
        var at = Math.max(go, lit[2] + 0.15, lit[0] + 1.06);
        if (i && at - go > 0.45) break;
        lit = [lit[1], lit[2], at];
        s.hits.push({
          at: at,
          much: i ? 0.42 + 0.42 * r() : ground ? 1 : 0.6 + 0.4 * r(),
          /* within the cloud the light runs from place to place */
          dx: ground || !i ? 0 : stray(r) * 0.8,
          dy: ground || !i ? 0 : stray(r) * 0.25
        });
        go = at + 0.17 + 0.36 * r() * r();
      }
      s.at = s.hits[0].at;
      s.end = s.hits[s.hits.length - 1].at + 1.5;
      if (ground) lastGround = t;
      strikes.push(s);
    }
    /* told as far as it is asked for, and what is long past is let go */
    me.till = function (t) {
      while (!cells.length || cells[cells.length - 1].next < t + 12) cell();
      while (cells.length > 3) cells.shift();
      while (gusts.length && gusts[0].at < t - 24) gusts.shift();
      while (strikes.length && strikes[0].end < t - 1) strikes.shift();
      return me;
    };
    /* the gusts now blowing at a place so many metres in from the side the wind comes from */
    me.gust = function (t, metres) {
      var s = t - (metres || 0) / PACE,
        sum = 0;
      for (var i = 0; i < gusts.length && gusts[i].at < s; i++) sum += gusts[i].much * puff(s - gusts[i].at);
      return sum;
    };
    /* the light of a stroke: up at once, down quickly, with a glow that lingers; in cloud slower on both sides */
    me.light = function (t, out) {
      out.s = null;
      out.sky = out.line = out.lead = out.dx = out.dy = 0;
      out.first = false;
      for (var i = 0; i < strikes.length; i++) {
        var s = strikes[i];
        if (t < s.at - 0.13) break;
        if (t > s.end) continue;
        out.s = s;
        if (s.ground) out.lead = A.clamp((t - s.at + 0.13) / 0.13, 0, 1);
        var up = s.ground ? 0.03 : 0.07,
          sum = 0;
        for (var j = 0; j < s.hits.length; j++) {
          var h = s.hits[j],
            e = t - h.at;
          if (e < 0) break;
          var f =
            e < up
              ? e / up
              : s.ground
                ? 0.66 * Math.exp(-(e - up) / 0.09) + 0.34 * Math.exp(-(e - up) / 0.36)
                : 0.6 * Math.exp(-(e - up) / 0.15) + 0.4 * Math.exp(-(e - up) / 0.42);
          f *= h.much;
          sum += f;
          out.dx += (h.dx - out.dx) * Math.min(1, e / 0.08);
          out.dy += (h.dy - out.dy) * Math.min(1, e / 0.08);
          if (s.ground)
            out.line = Math.max(
              out.line,
              h.much * (e < 0.02 ? e / 0.02 : 0.8 * Math.exp(-(e - 0.02) / 0.075) + 0.2 * Math.exp(-(e - 0.02) / 0.26))
            );
          out.first = j === 0;
        }
        out.sky = Math.min(1, sum) * A.clamp((s.end - t) / 0.3, 0, 1);
        return out;
      }
      return out;
    };
    return me;
  }

  /* ---------- the storm now overhead ---------- */
  var now = null,
    began = 0;
  var G = (W.storm = {
    make: make,
    PACE: PACE,
    /* whether its rain is being drawn, so the trees keep on with it */
    awake: false,
    /* how strong it is, from what was forecast: the code, the wind and what falls. Not every thunderstorm is a great one. */
    strength: function (w) {
      if (!w) return 0;
      if (!w.thunder) return w.wind >= 38 ? A.clamp(0.25 + (w.wind - 38) / 50, 0, 1) : 0;
      return A.clamp(
        0.22 +
          0.4 * A.clamp((w.wind - 18) / 45, 0, 1) +
          0.3 * A.clamp((w.rate || 0) / 18, 0, 1) +
          (w.code >= 99 ? 0.4 : w.code >= 96 ? 0.25 : 0),
        0,
        1
      );
    },
    /* told of the weather each time the sky is dressed; the storm goes on through it, stronger or weaker */
    set: function (w) {
      var s = G.strength(w);
      if (!s) {
        now = null;
        G.awake = false;
        return null;
      }
      var key = (w.demo || '') + !!w.thunder;
      if (!now || now.key !== key || (w.demo && now.got !== w.got)) {
        now = make(G.seed || (w.got || 1) + (w.wind || 0) * 977, s, w.thunder);
        now.key = key;
        now.got = w.got;
        began = performance.now();
      }
      return now;
    },
    now: function () {
      return now;
    },
    /* seconds since it began. A seed tells one storm again, and hold, when it is a number, stops it at that second. */
    seed: 0,
    hold: null,
    time: function (ms) {
      return G.hold !== null ? G.hold : (ms - began) / 1000;
    },
    /* the wind at a place so many metres in: about a half is the steady wind, and a hard gust three times that */
    wind: function (ms, metres) {
      var t = G.time(ms),
        s = t - metres / PACE;
      now.till(t);
      return 0.4 + 0.07 * Math.sin(s * 0.9) + 0.05 * Math.sin(s * 2.3 + 1) + 1.15 * now.gust(t, metres);
    }
  });

  /* ---------- the channel of a stroke ---------- */
  /* It comes down in steps, each turned a little from the last, about sixteen degrees whatever the length it is measured
     at: a walk of a few long steps, then each step bent in the middle, and each half again. Its branches leave it
     downwards at twenty to fifty degrees, thinner, and end in the air. Eight numbers to a corner: the place, the way out
     from the line, which side, how wide, how far along the whole it lies, and how bright. */
  var MOST = 760;
  function channel(out, s, x0, y0, y1, left, right, fine) {
    var r = chance(s.seed),
      tall = y1 - y0,
      n = 0,
      twigs = [];
    function bend(pts, least) {
      while (pts.length > 1 && Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) > least) {
        var q = [pts[0]];
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1],
            b = pts[i],
            k = stray(r) * 0.115;
          q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k], b);
        }
        pts = q;
      }
      return pts;
    }
    function lay(pts, wide, from, to, glow, thin) {
      var p, q, i, k;
      for (i = 0; i < pts.length && n < MOST; i++) {
        var a = pts[Math.max(0, i - 1)],
          b = pts[Math.min(pts.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          f = i / (pts.length - 1);
        q = [
          pts[i][0],
          pts[i][1],
          -(b[1] - a[1]) / l,
          (b[0] - a[0]) / l,
          wide * (1 - thin * f),
          from + (to - from) * f,
          glow * (1 - thin * f * f)
        ];
        if (p) {
          for (k = 0; k < 6; k++) {
            var e = k === 0 || k === 1 || k === 3 ? p : q,
              side = k === 0 || k === 3 || k === 5 ? -1 : 1,
              o = (n * 6 + k) * 8;
            out[o] = e[0];
            out[o + 1] = e[1];
            out[o + 2] = e[2] * side;
            out[o + 3] = e[3] * side;
            out[o + 4] = side;
            out[o + 5] = e[4];
            out[o + 6] = e[5];
            out[o + 7] = e[6];
          }
          n++;
        }
        p = q;
      }
    }
    /* a walk with a heading that it half keeps */
    function walk(x, y, way, long, steps, down) {
      var pts = [[x, y]],
        turn = way;
      for (var i = 0; i < steps; i++) {
        turn = mix(down, turn, 0.55) + stray(r) * 0.3;
        var l = (long / steps) * (0.75 + 0.5 * r()),
          drop = Math.cos(turn) * l,
          /* the step that meets the ground ends there, on its own way */
          part = drop > 0 && y + drop > y1 ? (y1 - y) / drop : 1;
        x += Math.sin(turn) * l * part;
        y += drop * part;
        /* it keeps to the open sky it was given */
        if (x < left || x > right) {
          x = A.clamp(x, left, right);
          turn = -turn * 0.3;
        }
        pts.push([x, y]);
        if (y >= y1 - 0.5) break;
      }
      return pts;
    }
    var main = walk(x0, y0, stray(r) * 0.4, tall * 1.5, 13, stray(r) * 0.12),
      foot = main[main.length - 1];
    /* the last step is to the ground */
    if (foot[1] < y1) main.push([A.clamp(foot[0] + stray(r) * 3, left, right), y1]);
    main = bend(main, fine);
    lay(main, 1, 0, 1, 1, 0.35);
    var limbs = 5 + Math.floor(r() * 4);
    for (var i = 0; i < limbs; i++) {
      var f = 0.1 + 0.68 * ((i + r()) / limbs),
        k = Math.min(main.length - 2, Math.floor(f * main.length)),
        a = main[k],
        far = main[Math.min(main.length - 1, k + 6)],
        way = Math.atan2(far[0] - a[0], far[1] - a[1]) + (r() < 0.5 ? -1 : 1) * (0.38 + 0.5 * r()),
        long = (y1 - a[1]) * (0.26 + 0.46 * r()),
        limb = bend(walk(a[0], a[1], way, long, 4, way * 0.75), fine * 1.2),
        b = limb[Math.floor(limb.length * (0.3 + 0.35 * r()))];
      twigs = twigs.concat(limb);
      lay(limb, 0.6, f, f + long / tall, 0.74, 0.8);
      if (r() < 0.55)
        lay(
          bend(walk(b[0], b[1], way + (r() < 0.5 ? -0.6 : 0.6), long * 0.4, 3, way * 0.6), fine * 1.4),
          0.42,
          f + (0.5 * long) / tall,
          f + (0.9 * long) / tall,
          0.5,
          0.85
        );
    }
    return { n: n, path: main, limbs: twigs };
  }
  G.channel = channel;

  /* ---------- the light in the cloud ---------- */
  var FLAT =
      'attribute vec2 q;varying vec2 at;uniform vec4 V;void main(){at=vec2(q.x*.5+.5,.5-q.y*.5)*V.xy;gl_Position=vec4(q,0.,1.);}',
    /* The storm cloud on the screen, lit from a place inside it. n and f are where its two strips lie, left, foot, width
       and height; S the source, its reach, and how far off it is; K how bright the cloud, the channel and the day are; w the
       foot and the side of the words, where the light is held back. */
    CLOUD =
      'precision highp float;varying vec2 at;uniform sampler2D near,far;uniform vec4 V,N,F,S,K,w;uniform vec3 hue,hot;uniform vec2 C[15];' +
      'vec2 on(vec4 b,vec2 p){return vec2((p.x-b.x)/b.z,1.-(b.y-p.y)/b.w);}' +
      /* how much cloud there is at a place, thick in its dark parts */
      'float deep(vec2 u){vec4 c=texture2D(near,u);return c.a*(1.15-c.g);}' +
      'float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}' +
      'void main(){vec2 u=on(N,at),us=on(N,S.xy),v=on(F,at);' +
      'float in1=step(.004,u.y)*step(u.y,.996),in2=step(.004,v.y)*step(v.y,.996);' +
      'vec4 c=texture2D(near,u)*in1,b=texture2D(near,u,4.)*in1,q=texture2D(far,v)*in2;' +
      /* the light spreads along the cloud more than through it, and unevenly, as the cloud is uneven */
      'vec2 d=(at-S.xy)*vec2(.78,1.25);float r=length(d)/S.z*(1.35-.75*b.g-.12*b.a);' +
      'float I=1./(1.+r*r);I*=I;' +
      /* what stands between: a few steps towards the source */
      'float m=0.;for(int i=1;i<5;i++)m+=deep(mix(u,us,float(i)*.11));' +
      'float T=exp(-m*.42*in1);' +
      /* each billow is brighter on the side that faces the light */
      'vec2 to=normalize(us-u+vec2(1e-4))*vec2(.006,.012);float side=(c.g-texture2D(near,u+to).g)*in1;' +
      'float body=c.a*(.16+1.05*T*(.35+1.1*c.g)+1.5*side);' +
      'float open=(1.-c.a)*.62;' +
      'float L=I*max(0.,body+open);' +
      /* far off, the light is behind the bank on the horizon: its tops stand dark against it, with a bright rim */
      'float up=texture2D(far,v+vec2(0.,-.022)).a*in2,rim=clamp(q.a-up,0.,1.);' +
      'L*=1.-q.a*S.w*.72;L+=I*rim*S.w*.5;' +
      /* the air about the channel */
      'float h=1e4,g=0.;if(K.y>0.){for(int i=0;i<14;i++){vec2 a=C[i],e=C[i+1]-a,p=at-a;float k=clamp(dot(p,e)/max(1e-3,dot(e,e)),0.,1.);h=min(h,length(p-e*k));}' +
      'float z=V.w*.01;g=K.y*(.34*exp(-h/(1.6*z))+.15*exp(-h/(8.*z)));}' +
      'float sky=smoothstep(V.z+2.,V.z-5.,at.y);' +
      'float hold=1.-w.z*(1.-smoothstep(w.x-10.,w.x+70.,at.x))*(1.-smoothstep(w.y-6.,w.y+46.,at.y));' +
      'vec3 o=(hue*L*K.x+hot*g)*sky*hold;o=o/(1.+.35*o);' +
      'float a=max(o.r,max(o.g,o.b));o+=(hash(at)-.5)/255.*step(.002,a);a=clamp(max(o.r,max(o.g,o.b)),0.,1.);gl_FragColor=vec4(max(o,0.),a);}',
    LINE =
      'attribute vec4 p;attribute vec4 k;uniform vec4 V,B;varying vec2 e;varying float a;' +
      /* never thinner than the screen can draw: a thinner line is a fainter one */
      'void main(){float w=k.y*B.x,o=max(w,.55/B.y)+.75/B.y;e=vec2(k.x*o,o-.75/B.y);' +
      'a=k.w*min(1.,w*B.y/.55)*smoothstep(-.02,.24,k.z)*(1.-.3*k.z)*step(k.z,B.z)*mix(1.,step(1.,k.w+.24),B.w);' +
      'vec2 q=(p.xy+p.zw*o)/V.xy*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}',
    INK =
      'precision mediump float;varying vec2 e;varying float a;uniform vec4 I;uniform vec4 B2;' +
      'void main(){float f=a*I.a*(1.-smoothstep(e.y-B2.x*.5,e.y+B2.x,abs(e.x)));gl_FragColor=vec4(I.rgb*f,f);}';

  function Light(cv, tool) {
    var gl = tool.open(cv);
    if (!gl) return null;
    var P = tool.program(gl, FLAT, CLOUD),
      L = P && tool.program(gl, LINE, INK);
    if (!L) return null;
    var sheet = gl.createBuffer(),
      wire = gl.createBuffer(),
      ink = new Float32Array(MOST * 48),
      spine = new Float32Array(30),
      aq = gl.getAttribLocation(P.p, 'q'),
      ap = gl.getAttribLocation(L.p, 'p'),
      ak = gl.getAttribLocation(L.p, 'k'),
      pics = {},
      drawn = null,
      count = 0,
      shown = false;
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, wire);
    gl.bufferData(gl.ARRAY_BUFFER, ink.byteLength, gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* the clouds already on the screen, made ready before the first stroke */
    ['near', 'far'].forEach(function (d, i) {
      var im = new Image(),
        t = (pics[d] = { t: gl.createTexture(), ok: false });
      im.onload = function () {
        if (gl.isContextLost()) return;
        var c = document.createElement('canvas'),
          x = c.getContext('2d');
        c.width = W.lite ? 512 : 1024;
        c.height = c.width / 2;
        if (!x) return;
        x.drawImage(im, 0, 0, c.width, c.height);
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t.t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        } catch (e) {
          /* opened straight from a file, a page may not hand its pictures on: the cloud is then lit without its form */
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            1,
            1,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array([90, 90, 90, 200])
          );
        }
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        t.ok = true;
      };
      im.src = IMG + 'cloud-storm-' + d + '.webp';
    });
    /* where a strip of cloud has drifted to */
    function strip(g, cls) {
      var i = g.view.querySelector('.cl.' + cls + ' i'),
        v = g.view.getBoundingClientRect(),
        b = i && i.getBoundingClientRect();
      if (!b || !b.width) return [0, 0, 1e6, 1];
      return [g.turned ? v.right - b.right : b.left - v.left, b.bottom - v.top, b.width / 2, b.height];
    }
    /* the words of the card, measured from the side the page is read from: how far across they reach and how far down */
    function words(g, v) {
      var next = g.view.parentNode.querySelector('.next'),
        meta = g.view.parentNode.querySelector('.meta'),
        line = document.createRange();
      g.saidX = g.saidY = g.metaY = 0;
      if (meta) g.metaY = meta.getBoundingClientRect().bottom - v.top;
      if (!next) return;
      ['.lbl', '.nm', '.cd'].forEach(function (k) {
        var el = next.querySelector(k);
        if (!el) return;
        line.selectNodeContents(el);
        var b = line.getBoundingClientRect();
        if (!b.width) return;
        g.saidX = Math.max(g.saidX, g.turned ? v.right - b.left : b.right - v.left);
        g.saidY = Math.max(g.saidY, b.bottom - v.top);
      });
    }
    function marks(g) {
      var v = g.view.getBoundingClientRect(),
        out = [];
      g.view.querySelectorAll('.sk-marks span em').forEach(function (e) {
        var b = e.getBoundingClientRect();
        if (b.width)
          out.push([
            (g.turned ? v.right - b.right : b.left - v.left) - 10,
            b.top - v.top - 5,
            b.width + 20,
            b.height + 12
          ]);
      });
      return out;
    }
    function crosses(path, names) {
      return names.some(function (b) {
        return path.some(function (p) {
          return p[0] > b[0] && p[0] < b[0] + b[2] && p[1] > b[1] && p[1] < b[1] + b[3];
        });
      });
    }
    /* A new stroke: where it stands in this frame. The land's own lens sets it, so a cell far off is low and small, and one
       overhead is high and fills the cloud. A channel stands only in open sky: beside the words or under them, and clear of
       the masjid. */
    function place(g, s) {
      var lens = 2.9 * g.mw,
        x = 0.5 + (lens * s.x * (g.side < 0 ? -1 : 1)) / s.off / g.W,
        o = { s: s, off: s.off, ground: false };
      words(g, g.view.getBoundingClientRect());
      o.x = g.W * (0.5 + 0.6 * Math.tanh((x - 0.5) / 0.6));
      o.y = Math.max(g.hz * 0.1, g.hz - (lens * s.high) / s.off);
      o.reach = A.clamp((lens * 1.25) / s.off, g.mw * 0.34, g.mw * 1.15);
      if (s.ground) {
        var beside = [g.saidX + 22, g.stoneX - g.mw * 0.07, g.metaY + 14],
          under = [g.W * 0.06, g.stoneX - g.mw * 0.07, g.saidY + 16],
          room = beside[1] - beside[0] > 84 ? beside : under;
        if (room[1] - room[0] > 60 && g.hz - room[2] > 56) {
          o.ground = true;
          o.top = Math.max(room[2], g.hz - (lens * 1.75) / s.off);
          o.y = Math.max(room[2] - 4, o.top - g.mw * 0.03);
          /* nor through the names set along the night's way: it is moved until it is clear of them */
          var got,
            u = s.u,
            names = marks(g);
          for (var k = 0; k < 10; k++, u = (u + 0.27) % 1) {
            o.x = mix(room[0] + 18, room[1] - 18, u);
            got = channel(ink, s, o.x, o.top, g.hz - 1, room[0], room[1], g.dpr > 1.3 ? 2.6 : 3.6);
            if (!crosses(got.path, names) && !crosses(got.limbs, names)) break;
          }
          /* nowhere clear: then only the cloud is lit */
          if (k === 10) o.ground = false;
          count = got.n;
          for (var i = 0; i < 15; i++) {
            var p = got.path[Math.round((i / 14) * (got.path.length - 1))];
            spine[i * 2] = p[0];
            spine[i * 2 + 1] = p[1];
          }
          o.foot = got.path[got.path.length - 1][0];
          gl.bindBuffer(gl.ARRAY_BUFFER, wire);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, ink.subarray(0, count * 48));
        }
      }
      o.near = strip(g, 'near');
      o.farther = strip(g, 'far');
      /* through many kilometres of rain and air its light comes dimmer and warmer */
      o.dim = A.clamp(1.25 - s.off / 14, 0.42, 1);
      o.warm = A.clamp((s.off - 5) / 7, 0, 1);
      return o;
    }
    var me = {
      gl: gl,
      at: null,
      off: function () {
        if (!shown) return;
        shown = false;
        cv.style.visibility = 'hidden';
      },
      /* l: what the storm says of its light at this moment */
      draw: function (g, l) {
        if (!l.s || !pics.near.ok || !pics.far.ok) {
          me.at = null;
          return me.off();
        }
        if (drawn !== l.s || !me.at) {
          drawn = l.s;
          me.at = place(g, l.s);
        }
        var o = me.at,
          D = Math.min(g.dpr, 2),
          cw = Math.round(g.W * D),
          ch = Math.round(g.hz * D + 6 * D),
          day = 1 - g.lit,
          far = o.warm;
        if (cv.width !== cw || cv.height !== ch) {
          cv.width = cw;
          cv.height = ch;
          cv.style.height = ch / D + 'px';
        }
        gl.viewport(0, 0, cw, ch);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(P.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
        gl.enableVertexAttribArray(aq);
        gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, pics.near.t);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, pics.far.t);
        gl.uniform1i(P.u('near'), 0);
        gl.uniform1i(P.u('far'), 1);
        gl.uniform4f(P.u('V'), g.W, ch / D, g.hz, g.mw);
        gl.uniform4f(P.u('N'), o.near[0], o.near[1], o.near[2], o.near[3]);
        gl.uniform4f(P.u('F'), o.farther[0], o.farther[1], o.farther[2], o.farther[3]);
        gl.uniform4f(P.u('S'), o.x + l.dx * o.reach, o.y + l.dy * o.reach, o.reach, far);
        gl.uniform4f(
          P.u('K'),
          l.sky * o.dim * mix(0.86, 0.8, day) * g.gain,
          o.ground ? l.line * o.dim * g.gain : 0,
          day,
          0
        );
        gl.uniform4f(P.u('w'), g.saidX, g.saidY, 0.78, 0);
        gl.uniform3f(P.u('hue'), mix(0.66, 0.98, far), mix(0.74, 0.8, far), mix(1, 0.72, far));
        gl.uniform3f(P.u('hot'), mix(0.72, 1, far), mix(0.78, 0.84, far), mix(1, 0.78, far));
        gl.uniform2fv(P.u('C'), spine);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (o.ground) {
          /* the leader feels its way down, almost unseen; then the stroke itself, and its branches only in the first */
          var lead = l.lead < 1 || !l.line,
            bright = lead ? 0.16 * l.lead * (l.line || l.lead < 1 ? 1 : 0) : Math.min(1, l.line * 1.15);
          if (bright > 0.01) {
            gl.useProgram(L.p);
            gl.bindBuffer(gl.ARRAY_BUFFER, wire);
            gl.enableVertexAttribArray(ap);
            gl.enableVertexAttribArray(ak);
            gl.vertexAttribPointer(ap, 4, gl.FLOAT, false, 32, 0);
            gl.vertexAttribPointer(ak, 4, gl.FLOAT, false, 32, 16);
            gl.uniform4f(L.u('V'), g.W, ch / D, 0, 0);
            gl.uniform4f(
              L.u('B'),
              A.clamp(3 / o.off, 0.36, 0.74) * Math.sqrt(g.mw / 180),
              D,
              lead ? l.lead * 1.02 : 2,
              l.first ? 0 : 1
            );
            gl.uniform4f(L.u('B2'), 0.75 / D, 0, 0, 0);
            gl.uniform4f(
              L.u('I'),
              mix(0.95, 1, far),
              mix(0.96, 0.93, far),
              mix(1, 0.86, far),
              bright * mix(0.8, 1, o.dim) * g.gain
            );
            gl.drawArrays(gl.TRIANGLES, 0, count * 6);
          }
        }
        if (!shown) {
          shown = true;
          cv.style.visibility = 'visible';
        }
      }
    };
    return me;
  }
  G.Light = Light;

  /* ---------- a sheet of rain ---------- */
  /* Heavy rain does not fall evenly: it hangs from the cloud in long grey sheets, and a gust draws them over the land. One
     is drawn, once, of a great many fine falls of rain; a hard gust carries it across, and it costs nothing meanwhile. */
  var cloth = null;
  function weave() {
    if (cloth && cloth.width) return cloth;
    var c = document.createElement('canvas'),
      x = c.getContext('2d'),
      r = chance(41),
      w = 640,
      h = 400;
    c.width = w;
    c.height = h;
    if (!x) return null;
    c.className = 'wx-sheet';
    /* its body is even and grey; the falls of rain in it are fine, and only just told apart */
    var q = x.createLinearGradient(0, 0, w, 0);
    for (var i = 0; i <= 12; i++)
      q.addColorStop(i / 12, 'rgba(158,171,186,' + (0.2 * Math.pow(Math.sin((Math.PI * i) / 12), 2)).toFixed(3) + ')');
    x.fillStyle = q;
    x.fillRect(0, 0, w, h);
    for (i = 0; i < 700; i++) {
      var f = (r() + r() + r()) / 3,
        top = r() * h * 0.6;
      x.fillStyle = 'rgba(' + (r() < 0.55 ? '186,198,212,' : '96,108,122,') + (0.016 + 0.03 * r()).toFixed(3) + ')';
      x.fillRect(f * w, top, 0.8 + 2.4 * r() * r(), h * (0.3 + 0.5 * r()));
    }
    /* it comes out of the cloud softly, and is lost in the spray at its foot */
    x.globalCompositeOperation = 'destination-in';
    var fade = x.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.4, 'rgba(0,0,0,.75)');
    fade.addColorStop(0.86, '#000');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = fade;
    x.fillRect(0, 0, w, h);
    return (cloth = c);
  }
  G.sheet = function (g, much) {
    var front = g.view.querySelector('.sk-wx');
    if (!front || !front.animate || front.querySelector('.wx-sheet')) return;
    var i = weave();
    if (!i) return;
    var wide = Math.max(g.W * 0.96, 420),
      left = g.side < 0,
      long = ((g.W + wide * 1.1) / g.mw) * 900 + 1400,
      most = Math.min(1, 0.35 + much * 0.65) * (1 - 0.62 * g.lit),
      lean = 'skewX(' + ((9 + 9 * much) * g.side).toFixed(0) + 'deg)',
      away = 'translate3d(' + -wide + 'px,0,0) ' + lean,
      past = 'translate3d(' + (g.W + wide * 0.1) + 'px,0,0) ' + lean;
    i.getAnimations().forEach(function (a) {
      a.cancel();
    });
    front.insertBefore(i, front.firstChild);
    i.animate(
      [
        { opacity: 0, transform: left ? past : away },
        { opacity: most, offset: 0.35 },
        { opacity: most * 0.8, offset: 0.65 },
        { opacity: 0, transform: left ? away : past }
      ],
      { duration: long, easing: 'linear', fill: 'both' }
    ).onfinish = function () {
      i.remove();
    };
  };

  /* ---------- the edge of the masjid ---------- */
  /* Lit from behind and to one side, stone shows a thin bright line along that side. It is drawn once for each side, from
     the masjid's own outline, and afterwards only comes and goes. */
  G.rims = function (g) {
    var box = g.view.querySelector('.sk-scene:not(.was) .sk-stone'),
      im = box && box.querySelector('img'),
      had = g.rim;
    if (!box || !im || (had && had.box === box && had.wide === Math.round(g.mw))) return;
    if (!im.complete || !im.naturalWidth) return;
    G.unrim(g);
    var d = Math.min(g.dpr, 2),
      w = Math.round(g.mw * d),
      h = Math.round((w * im.naturalHeight) / im.naturalWidth);
    g.rim = { box: box, wide: Math.round(g.mw), was: 0, sides: [] };
    [1, -1].forEach(function (side) {
      var c = document.createElement('canvas'),
        x = c.getContext('2d');
      c.width = w;
      c.height = h;
      c.className = 'wx-rim';
      if (!x) return;
      x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, 0, w, h);
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(im, side * 0.9 * d, 0.7 * d, w, h);
      x.globalCompositeOperation = 'source-in';
      /* it fades towards the ground */
      var q = x.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#eef2ff');
      q.addColorStop(1, 'rgba(214,224,255,.35)');
      x.fillStyle = q;
      x.fillRect(0, 0, w, h);
      box.appendChild(c);
      g.rim.sides.push(c);
    });
  };
  G.unrim = function (g) {
    if (!g.rim) return;
    g.rim.sides.forEach(function (c) {
      c.width = c.height = 0;
      c.remove();
    });
    g.rim = null;
  };
  /* f: how bright, x: where the light stands. sides[0] has its light on the left */
  G.edge = function (g, f, x) {
    var m = g.rim;
    if (!m || m.sides.length < 2 || (!f && !m.was)) return;
    var over = (x - g.midX) / g.mw,
      left = A.clamp(0.5 - over * 1.4, 0, 1),
      near = 1 / (1 + over * over * 0.5);
    m.was = f;
    m.sides[0].style.opacity = (f * left * near).toFixed(3);
    m.sides[1].style.opacity = (f * (1 - left) * near).toFixed(3);
  };
})();
