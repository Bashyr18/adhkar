/* What falls through the sky on Today, and what lies on the ground beneath it. Two small WebGL canvases:
   - the air, before the masjid: every drop and flake has a place in depth, its own size and the speed that size falls at.
     Near ones are long, quick and few; far ones short, slow and many. They lean with a gusting wind, and each drop
     strikes the ground where it truly lands, with a ring and a crown. The graphics card works all of this out from the
     clock alone, so a downpour costs the app one call a frame.
   - the ground, laid on the sand: damp, still water and snow, rendered by tools/art/sky.html with the same camera, and
     a chart of how low each place lies. Water gathers from the lowest hollows up and leaves them last; snow does the same.
   js/weather.js says how much of each there is, and js/storm.js how a storm drives it. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    W = A.wx,
    IMG = 'img/today/';

  /* ---------- a little WebGL ---------- */
  /* A phone short of memory may take the graphics card back at any time, or refuse it. The browser then paints the
     canvas white, over the whole sky, so it leaves the picture at once; frame() puts a new one in its place. */
  function gone(cv) {
    cv.style.display = 'none';
    cv.gone = true;
  }
  function open(cv) {
    var gl = null;
    cv.addEventListener('webglcontextlost', function () {
      gone(cv);
      onWake();
    });
    try {
      gl = cv.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: 'low-power'
      });
    } catch (e) {}
    if (!gl) gone(cv);
    return gl;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ].forEach(function (x) {
      var s = gl.createShader(x[0]);
      gl.shaderSource(s, x[1]);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    var at = {};
    return {
      p: p,
      u: function (k) {
        return k in at ? at[k] : (at[k] = gl.getUniformLocation(p, k));
      }
    };
  }

  /* ---------- the air ---------- */
  /* Metres and seconds throughout. The eye is 1.7 m up; F is the lens. A drop starts above the card's edge at its own
     depth and falls to the ground; the wind's gusts are summed, so its path bends as they come and go. */
  /* In a storm or a strong wind the same drops are drawn by a second program, with what STORM adds: the gusts, each with
     when it came (o) and how hard (u, metres a second), crossing the frame from the side the wind blows from; how many
     fall (d: always, more with a gust, what a gust is worth, how much of it is hail); and lightning (l: where it stands, how wide it reaches,
     how bright). A drop takes the wind of its own place and its own moment all the way down. */
  var VS =
    '\n#ifdef STORM\nuniform vec4 o4,u4,d4,l4;' +
    'vec4 late(float s){return max(vec4(s)-o4,0.);}' +
    'float went(float s){vec4 e=late(s);return dot(u4,1.937*(4.2*(1.-exp(-e/4.2))-.9*(1.-exp(-e/.9))));}' +
    'float blew(float s){vec4 e=late(s);return dot(u4,1.937*(exp(-e/4.2)-exp(-e/.9)));}\n#endif\n' +
    'attribute vec4 r;attribute vec2 q;uniform vec4 V,w,k;uniform float t,lamp,flash;uniform vec2 V2;uniform vec3 tone;' +
    'varying vec2 p;varying vec4 c;varying float m;' +
    'const float F=520.,E=1.7;' +
    'float gone(float s){return w.x*(s-.50*cos(.7*s)-.14*cos(1.9*s+1.));}' +
    'float gust(float s){return w.x*(1.+.35*sin(.7*s)+.27*sin(1.9*s+1.));}' +
    'float h(float n){return fract(sin(n*91.37)*4375.85);}' +
    'void main(){' +
    'float snow=k.x,far=mix(30.,15.,snow),z=1.35+far*pow(r.y,mix(.82,.9,snow));' +
    'float v=k.y*(.78+.44*r.w);' +
    '\n#ifdef STORM\nfloat ice=step(r.x,d4.w);v*=1.+.5*ice;\n#endif\n' +
    'float top=(V.z+50.)*z/F+E,T=(top+E)/v,rest=mix(.40,1.3,snow),C=T+rest;' +
    'float s=t+r.z*C*9.,n=floor(s/C),ph=s-n*C,born=t-ph;' +
    'float wide=V.x*z/F*1.35+1.,x=(h(r.x+n*.618)-.5)*wide;' +
    'float lane=x*.07*w.y,eddy=(h(r.x*5.3+n*.21)+h(r.w*3.1+n*.47)-1.)*mix(.95,.3,snow);' +
    'float fell=min(ph,T),y=top-v*fell,drift=gone(born-lane+fell)-gone(born-lane)-w.x*T*.5+eddy*(fell-T*.5);' +
    '\n#ifdef STORM\n' +
    'float lag=(x*clamp(w.y*4.,-1.,1.)+wide*.5)/13.,b0=born-t-lag;drift+=w.y*(went(b0+fell)-went(b0)-.6*(went(b0+T)-went(b0)));' +
    'float keep=h(r.w*7.3+n*.37),much=d4.x+d4.y*blew(b0-1.2)/max(d4.z,.01);' +
    '\n#endif\n' +
    'x+=drift;vec2 sway=vec2(0.);' +
    'if(snow>.5){float a=t*(1.1+r.w)+r.x*44.;x+=(.16*sin(a)+.07*sin(a*2.3+1.))*min(1.,(T-fell)*2.);y+=.04*sin(a*1.7);}' +
    'vec2 at=vec2(V.x*.5+x*F/z,V.z-y*F/z);float px=F/z;m=0.;vec2 o;float a=1.;' +
    'if(ph<T){' +
    'if(snow>.5){float blur=clamp(2.6/z-.35,0.,1.6),R=max(.7,.0072*(.65+.8*r.w)*px)*(1.+blur);o=q*R;m=1.+blur;a=(.95-.25*blur)*mix(1.,.55,z/17.);a*=.86+.14*sin(t*5.+r.x*60.);}' +
    'else{vec2 d=vec2(gust(t-lane)+eddy,v)*px;' +
    '\n#ifdef STORM\nd.x+=w.y*blew(-lag)*px;\n#endif\n' +
    'float l=length(d);d/=l;float L=max(2.2,l*k.z*.5),L2=min(L,22.),B=clamp(2.6/z,.5,.95);o=d*q.y*L2+vec2(-d.y,d.x)*q.x*B;a=mix(.58,.28,smoothstep(1.,22.,z))*(.65+.5*r.w)*mix(1.,.5,smoothstep(12.,34.,L));}}' +
    'else{float e=(ph-T)/rest;' +
    'if(snow>.5){float R=max(.5,.0044*(.65+.8*r.w)*px);o=q*R*vec2(1.2,.7);m=1.;a=.6*(1.-e);}' +
    'else{float R=(.072+.052*r.w)*px;o=vec2(q.x*R,(q.y-.42)*R*.62);m=-1.-e;a=k.w*.85*(1.-smoothstep(8.,34.,z));}' +
    'if(at.y>V.y+8.||z<5.)a=0.;}' +
    'float flare=flash;' +
    '\n#ifdef STORM\n' +
    /* a hailstone: a small white grain that leaps where it lands */
    'if(ice>.5){float R=max(.9,.0052*px);o=q*R;m=1.25;a=.85*mix(1.,.45,z/30.);if(ph>=T){float e=(ph-T)/rest,g=e*2.,s=g<1.?.24*g*(1.-g):.07*(g-1.)*(2.-g);at.y-=s*4.*px;a*=(1.-e)*step(4.,z);}}' +
    'a*=smoothstep(keep-.05,keep+.05,much);vec2 fl=(at-l4.xy)/l4.z;flare=l4.w*(.25+.75*exp(-dot(fl,fl)));' +
    '\n#endif\n' +
    /* the light on it: the sky, lightning, and after dark the lit windows it falls past */
    'vec2 g=(at-V2)/V.w;float near=exp(-dot(g,g));' +
    'c=vec4(tone+vec3(1.,.62,.28)*near*lamp+vec3(.7,.76,1.)*flare*.7,min(1.,a*w.z*(1.+flare*.8+near*lamp*.5)));' +
    'p=q;vec2 e2=(at+o)/V.xy*2.-1.;gl_Position=vec4(e2.x,-e2.y,0.,1.);}';
  var FS =
    'precision mediump float;varying vec2 p;varying vec4 c;varying float m;' +
    'void main(){float a;' +
    /* a flake: soft at its rim, softer the nearer it is to the eye */
    'if(m>.5){float d=length(p);a=1.-smoothstep(mix(.55,.0,clamp(m-1.,0.,1.)),1.,d);}' +
    /* where a drop lands: the ring runs out and the crown goes up and falls back */
    'else if(m<-.5){float e=-m-1.;vec2 g=vec2(p.x,(p.y-.42)*2.6);float R=.18+.78*sqrt(e);' +
    'float d=length(g),fade=1.-e;' +
    'a=(1.-smoothstep(.01,.14,abs(d-R)))*fade*.75;' +
    'a+=(1.-smoothstep(.0,.12,abs(d-R*.63)))*smoothstep(.12,.34,e)*fade*.32;' +
    'float u=e*2.2;if(u<1.){float up=.42-3.2*u*(1.-u)*.42;' +
    'float crown=1.-smoothstep(.68,1.,u);' +
    'a+=crown*(3.-smoothstep(.03,.11,length(p-vec2(.30*u+.08,up)))-smoothstep(.03,.10,length(p-vec2(-.36*u-.05,up+.12*u)))-smoothstep(.02,.08,length(p-vec2(.02,up-.22*u))));}}' +
    /* a streak: clear at its tail, brightest towards its foot */
    'else{float u=p.y*.5+.5;a=(1.-p.x*p.x)*smoothstep(0.,.7,u)*(1.-smoothstep(.93,1.,u));}' +
    'a=min(1.,a)*c.a;gl_FragColor=vec4(c.rgb*a,a);}';
  function Air(cv) {
    var gl = open(cv),
      plain = gl && program(gl, VS, FS),
      wild = null,
      P = plain;
    if (!P) return null;
    var MAX = 1500,
      d = new Float32Array(MAX * 36),
      seed = 7,
      r = function () {
        return (seed = (seed * 16807) % 2147483647) / 2147483647;
      },
      Q = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
    for (var i = 0; i < MAX; i++) {
      var a = [r(), r(), r(), r()];
      for (var j = 0; j < 6; j++) d.set(a.concat(Q[j * 2], Q[j * 2 + 1]), (i * 6 + j) * 6);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    function use(to) {
      P = to;
      gl.useProgram(P.p);
      var ar = gl.getAttribLocation(P.p, 'r'),
        aq = gl.getAttribLocation(P.p, 'q');
      gl.enableVertexAttribArray(ar);
      gl.enableVertexAttribArray(aq);
      gl.vertexAttribPointer(ar, 4, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 24, 16);
    }
    use(plain);
    var when = new Float32Array(4),
      hard = new Float32Array(4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      gl: gl,
      draw: function (g, t, flash) {
        var w = g.w,
          snow = w.kind === 'snow',
          gale = snow ? null : g.gale;
        if (gale && !wild) wild = program(gl, '#define STORM\n' + VS, FS) || plain;
        if (P !== (gale ? wild : plain)) use(gale ? wild : plain);
        var many = snow ? [260, 420, 700, 1050][w.deep] : [420, 560, 860, 1350][w.deep],
          n = Math.min(MAX, Math.round(many * Math.pow(g.W / 390, 0.7) * (W.lite ? 0.5 : 1))),
          D = g.dpr,
          cw = Math.round(g.W * D),
          ch = Math.round(g.H * D),
          lit = g.lit,
          mix = function (a, b) {
            return a + (b - a) * lit;
          };
        if (cv.width !== cw || cv.height !== ch) {
          cv.width = cw;
          cv.height = ch;
        }
        gl.viewport(0, 0, cw, ch);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform4f(P.u('V'), g.W, g.H, g.hz, g.mw * 0.42);
        gl.uniform2f(P.u('V2'), g.midX, g.lampY);
        /* Wind near the ground is about half of what is measured above it. Its swells cross the frame, and in the eddies
           no two drops fall quite alike. In Arabic the canvas itself is turned about, so the rain slants as the trees
           lean. */
        gl.uniform4f(P.u('w'), Math.min(9, (w.wind / 3.6) * 0.5) * g.side, g.side, g.gain, 0);
        /* size sets the speed: drizzle drifts, a downpour drives; the shutter is open a hundredth of a second */
        gl.uniform4f(
          P.u('k'),
          snow ? 1 : 0,
          snow ? [0.8, 0.95, 1.1, 1.25][w.deep] : [3.2, 6.4, 7.6, 8.8][w.deep],
          0.0135,
          [0.3, 0.75, 1, 1][w.deep]
        );
        gl.uniform1f(P.u('t'), t);
        gl.uniform1f(P.u('lamp'), lit * 0.9);
        gl.uniform1f(P.u('flash'), flash);
        if (gale) {
          /* the last few gusts, and one about to come: a drop now leaving the cloud will meet it */
          var now = g.now,
            all = gale.gusts,
            far = Math.min(5.5, (w.wind / 3.6) * 0.42);
          when.fill(99);
          hard.fill(0);
          for (var i = all.length - 1, k = 0; i >= 0 && k < 4; i--) {
            if (all[i].at > now + 4) continue;
            when[k] = all[i].at - now;
            hard[k++] = all[i].much * far;
          }
          gl.uniform4fv(P.u('o4'), when);
          gl.uniform4fv(P.u('u4'), hard);
          gl.uniform4f(
            P.u('d4'),
            gale.thunder ? 0.3 + (0.16 + 0.36 * gale.strength) * g.over : 1.1,
            gale.thunder ? 0.42 : 0,
            far,
            w.code >= 96 ? (w.code >= 99 ? 0.09 : 0.05) : 0
          );
          gl.uniform4f(P.u('l4'), g.boltX || 0, g.boltY || 0, g.mw * 1.3, flash);
        }
        gl.uniform3f(P.u('tone'), mix(snow ? 1 : 0.93, 0.5), mix(snow ? 1 : 0.96, 0.57), mix(1, 0.74));
        gl.drawArrays(gl.TRIANGLES, 0, n * 6);
      }
    };
  }

  /* ---------- the ground ---------- */
  var GV = 'attribute vec2 q;varying vec2 p;void main(){p=q*.5+.5;gl_Position=vec4(q,0.,1.);}',
    GF =
      '#extension GL_OES_standard_derivatives:enable\nprecision highp float;varying vec2 p;uniform sampler2D damp,still,snow,chart;uniform vec4 g,b4;uniform float t,rain;' +
      'float h(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5);}' +
      /* rings on the water, seen flat on the ground by the same camera that drew it */
      'vec2 rings(vec2 x,float s){vec2 c=floor(x),f=x-c-.5,o=vec2(0.);float k=h(c+s),a=t*(.9+.4*k)+k*7.,n=floor(a),e=a-n;' +
      'if(h(c+n*3.1+s)>rain)return o;vec2 d=f-(vec2(h(c+n),h(c+n+9.))-.5)*.4;float l=length(d),R=e*.46;' +
      'float w=sin((l-R)*46.)*(1.-smoothstep(.0,.10,abs(l-R)))*(1.-e)*smoothstep(.0,.08,e)*(1.-smoothstep(.40,.50,max(abs(f.x),abs(f.y))));return d/(l+.02)*w;}' +
      /* the chart is one grey picture, its upper half the hollows and its lower half the snow: grey keeps every step of it */
      'float hollow(vec2 v){return texture2D(chart,vec2(v.x,.5+.5*clamp(v.y,.006,.994))).r;}' +
      'float lies(vec2 v){return texture2D(chart,vec2(v.x,.5*clamp(v.y,.006,.994))).r;}' +
      'float n2(vec2 v){vec2 i=floor(v),f=fract(v);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}' +
      'void main(){vec2 u=p;vec4 D=texture2D(damp,u);float d=5.654/max(.583-u.y,.012);vec2 x=vec2(.143*(9.64*u.x-7.71)*d,d);' +
      /* the grain of the sand itself, so no edge of water or snow is drawn smooth */
      'float grain=(n2(x*5.)+.5*n2(x*13.)-.75)*.05*exp(-d*.05);' +
      /* wind and runoff leave no straight edges: outlines wander by a step or so, measured on the ground itself */
      'vec2 y=mat2(.8,.6,-.6,.8)*x,b1=vec2(n2(y*.9),n2(y*.9+17.))-.5,b2=vec2(n2(y*2.9+5.),n2(y*2.9+31.))-.5;' +
      'vec2 bend=(b1*1.5+b2*.6)*exp(-d*.02);vec2 z=u+vec2(bend.x/(1.38*d),bend.y*5.654/(d*d));' +
      'float low=hollow(mix(u,z,.7))+grain,soft=lies(z)+grain;' +
      /* far off, a hollow is thinner than a pixel: its edge is never drawn sharper than one */
      'float lw=fwidth(low)*.75,sw=fwidth(soft)*.75;' +
      /* the wet runs out from the hollows until all of it is soaked */
      'float s=smoothstep(0.,1.,g.x*1.7-(1.-low)*.75);vec4 o=D*s;' +
      'float wet=0.;if(g.y>.004){float lev=mix(.97,.40,pow(g.y,.7)),w=smoothstep(lev-.018-lw,lev+.022+lw,low)*s;' +
      'if(w>.003){vec2 n=vec2(0.);' +
      'if(rain>.01&&d<60.){n=rings(x*1.7,1.)+rings(x*2.9+4.,5.)*.7;n*=exp(-d*.035);}' +
      'vec4 m=texture2D(still,u+n*vec2(.0035,.016));m.rgb*=1.+n.y*.55;' +
      /* a darker edge where the sand drinks it */
      'float rim=w*(1.-w)*4.;o=mix(o,m,w);o.rgb*=1.-.28*rim;wet=w;}}' +
      'if(g.z>.004){float th=mix(1.02,-.08,g.z),k=smoothstep(th-sw,th+.06+sw,soft),k2=smoothstep(th-sw,th+.06+sw,lies(z+vec2(.0006,.010))+grain);' +
      /* it has thickness: lit along its crest, blue in the shade of its edge */
      'vec4 N=texture2D(snow,u);float e=clamp(k2-k,0.,1.),b=clamp(k-k2,0.,1.);N.rgb*=(1.-vec3(.13,.10,.06)*b)*(1.+.10*(1.-g.z));' +
      'o.rgb*=1.-.35*e;o=mix(o,N,k);}' +
      /* a stroke in the sky lies in the water beneath it: a broken line towards the eye, and about it the lit cloud */
      'if(b4.z>.002){float q=(u.x-b4.x)*b4.y+(n2(vec2(x.x*1.6,x.y*7.))-.5)*.13,f=(u.x-b4.x)*b4.y;' +
      'float l=wet*(1.1*b4.w*exp(-q*q*90.)*smoothstep(.0,.5,n2(vec2(x.x*2.,x.y*9.)))+.42*b4.z*exp(-f*f*1.1))+s*.07*b4.z*exp(-f*f*.8);' +
      'o.rgb+=vec3(.78,.85,1.)*l*o.a;}' +
      'gl_FragColor=o;}';
  function Ground(cv) {
    var gl = open(cv);
    if (gl) gl.getExtension('OES_standard_derivatives');
    var P = gl && program(gl, GV, GF);
    if (!P) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aq = gl.getAttribLocation(P.p, 'q');
    gl.enableVertexAttribArray(aq);
    gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    var tex = {},
      me = {
        gl: gl,
        dirty: true,
        /* a picture is fetched the first time it is wanted; until then its part of the ground waits */
        get: function (name) {
          var x = tex[name];
          if (x) return x;
          x = tex[name] = { t: gl.createTexture(), ok: false };
          var i = new Image();
          i.decoding = 'async';
          i.onload = function () {
            if (gl.isContextLost()) return;
            gl.bindTexture(gl.TEXTURE_2D, x.t);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
            [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) {
              gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
            });
            [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) {
              gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
            });
            x.ok = true;
            me.dirty = true;
          };
          i.src = IMG + name + '.webp';
          return x;
        },
        /* another land: the ground is wiped, and the pictures of the last one let go */
        turn: function () {
          Object.keys(tex).forEach(function (k) {
            if (k === 'sand-chart') return;
            gl.deleteTexture(tex[k].t);
            delete tex[k];
          });
          gl.disable(gl.SCISSOR_TEST);
          gl.clear(gl.COLOR_BUFFER_BIT);
          me.ready = false;
          me.dirty = true;
        },
        draw: function (g, t) {
          var n = g.lit > 0.5 ? 'n' : '',
            s = g.show,
            want = [
              ['damp', 'sand-wet' + n, true],
              ['still', 'sand-mirror' + n, s.pool > 0.004],
              ['snow', 'sand-snow' + n, s.snow > 0.004],
              ['chart', 'sand-chart', true]
            ],
            ready = true,
            got = want.map(function (x) {
              /* what is not needed borrows the damp, so every sampler has a picture */
              var q = me.get(A.land.pic(x[2] ? x[1] : want[0][1]));
              ready = ready && q.ok;
              return q;
            });
          me.ready = ready;
          if (!ready) return;
          me.dirty = false;
          var D = Math.min(g.dpr, 1.6),
            cw = Math.min(2048, Math.round(g.gw * D)),
            ch = Math.round((cw * 585) / 2400);
          if (cv.width !== cw) {
            cv.width = cw;
            cv.height = ch;
          }
          gl.viewport(0, 0, cw, ch);
          /* only what the card shows of it is worked out */
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(Math.max(0, Math.floor((g.gx * cw) / g.gw)), 0, Math.ceil((g.W * cw) / g.gw) + 2, ch);
          got.forEach(function (x, i) {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, x.t);
            gl.uniform1i(P.u(want[i][0]), i);
          });
          gl.uniform4f(P.u('g'), s.soak, s.pool, s.snow, 0);
          gl.uniform1f(P.u('t'), t % 1000);
          gl.uniform1f(
            P.u('rain'),
            g.air && g.w.kind === 'rain'
              ? g.gain * [0.25, 0.5, 0.75, 1][g.w.deep] * (g.thunder ? 0.35 + 0.65 * g.over : 1)
              : 0
          );
          gl.uniform4f(P.u('b4'), ((g.boltX || 0) + g.gx) / g.gw, g.gw / g.mw, g.glow || 0, g.beam || 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };
    return me;
  }

  /* ---------- the storm ---------- */
  /* What js/storm.js says of this moment, given to all that shows it: the light in the cloud and the channel behind the
     masjid, its edge, the drops, the water on the ground, and the darkness overhead. */
  var said = {};
  function storm(g, ms) {
    var s = g.gale,
      t = W.storm.time(ms);
    s.till(t);
    g.now = t;
    g.over = s.over(t);
    if (!s.thunder) return 0;
    /* a hard gust brings a sheet of rain with it, a moment behind */
    for (var i = s.gusts.length - 1; i >= 0; i--)
      if (s.gusts[i].at < t - 0.7) {
        if (s.gusts[i] !== g.lastGust && t - s.gusts[i].at < 2 && s.gusts[i].much > 0.36)
          W.storm.sheet(g, s.gusts[i].much);
        g.lastGust = s.gusts[i];
        break;
      }
    /* the cloud overhead darkens and clears as slowly as cloud does: said every few seconds, and the page eases between */
    if (g.dark && !(t < g.darkAt && t > g.darkAt - 5)) {
      g.darkAt = t + 4;
      /* and the masjid may have been changed for another, or only now have loaded */
      W.storm.rims(g);
      var deep = shade(s, g.over);
      if (Math.abs(deep - (+g.dark.style.opacity || 0)) > 0.035) g.dark.style.opacity = deep;
    }
    var l = s.light(t, said),
      see = g.sky && g.wx.k > 0.6 ? 1 : 0;
    if (!see || !l.s) {
      if (g.sky) g.sky.off();
      if (g.glow) W.storm.edge(g, 0, 0);
      g.glow = g.beam = 0;
      return 0;
    }
    g.sky.draw(g, l);
    var o = g.sky.at;
    if (!o) return 0;
    g.boltX = o.ground ? o.foot : o.x;
    g.boltY = o.y;
    g.glow = l.sky * o.dim * g.gain;
    g.beam = o.ground ? l.line * o.dim * g.gain : 0;
    W.storm.edge(g, Math.min(1, g.glow * 0.8 + g.beam * 0.2) * (0.5 + 0.5 * g.lit), o.x);
    return g.glow * (0.45 + 0.35 * g.lit);
  }
  function shade(s, over) {
    return ((0.45 + 0.55 * s.strength) * (0.4 + 0.6 * over)).toFixed(3);
  }

  /* ---------- the clock ---------- */
  var G = null,
    raf = 0,
    nap = 0;
  function measure(view) {
    var r = view.getBoundingClientRect(),
      land = view.querySelector('.sk-land'),
      l = land.getBoundingClientRect(),
      s = view.querySelector('.sk-scene:not(.was) .sk-stone').getBoundingClientRect();
    G.W = r.width;
    G.H = r.height;
    G.mw = s.width;
    G.hz = l.top - r.top + l.height * 0.417;
    G.gw = l.width;
    G.gx = r.left - l.left;
    G.turned = A.ar();
    G.stoneX = G.turned ? r.right - s.right : s.left - r.left;
    G.midX = G.stoneX + s.width * 0.5;
    G.lampY = s.bottom - r.top - s.height * 0.12;
    /* in Arabic the picture is turned about, and the wind with it */
    if (A.ar()) G.gx = l.right - r.right;
    G.sized = true;
  }
  var less = matchMedia('(prefers-reduced-motion: reduce)');
  function still() {
    return !S.prefs.motion || S.prefs.calm || less.matches;
  }
  /* a canvas that has once lost the graphics card is never given it again */
  function clean(cv) {
    if (!cv || !cv.gone) return cv;
    var c = document.createElement('canvas');
    cv.replaceWith(c);
    return c;
  }
  /* the sky is told of the weather each time it is dressed; null clears it all away */
  W.air = function (view, wx, lit) {
    if (!wx) {
      /* looking at another hour, or switched off */
      if (G && G.view === view) {
        G.air = G.wx = G.gale = null;
        if (G.sky) G.sky.off();
        W.storm.awake = false;
        G.settled = false;
        G.want = { soak: 0, pool: 0, snow: 0 };
        wake();
      }
      return;
    }
    var fresh = !G || G.view !== view,
      land = view.querySelector('.sk-land[data-art="sand"]'),
      g;
    if (fresh) {
      /* the page was drawn again: the canvases, with all they hold, are moved into it rather than made anew */
      var was = G || {};
      G = {
        view: view,
        show: was.show || { soak: 0, pool: 0, snow: 0 },
        own: was.own,
        back: was.back,
        ground: was.ground,
        bed: was.bed,
        gain: was.gain,
        touched: was.touched,
        run: was.run
      };
      if (G.ground && G.ground.gl.isContextLost()) G.ground = null;
      if (G.ground && land) land.appendChild(G.bed);
      measure(view);
      if (sizes) {
        sizes.disconnect();
        sizes.observe(view);
      }
    }
    g = G;
    g.w = wx.w;
    g.wx = wx;
    g.lit = lit;
    g.side = W.side(performance.now());
    g.dpr = Math.min(window.devicePixelRatio || 1, W.lite ? 1.25 : 2);
    var now = W.ground();
    g.want = { soak: now.soak * wx.k, pool: now.pool * wx.k, snow: W.white(now) * wx.k };
    var cv = clean(view.querySelector('.sk-wx > canvas:not(.wx-frost, .wx-sheet)'));
    coats(g);
    if (cv && !still()) {
      if (g.own && (!g.own.air || g.own.air.gl.isContextLost())) g.own = null;
      if (!g.own) g.own = { cv: cv, air: Air(cv) };
      else if (cv !== g.own.cv) cv.replaceWith(g.own.cv);
      g.air = g.own.air;
    } else g.air = null;
    /* a storm, or a wind strong enough to have gusts */
    g.gale = W.storm.set(wx.w);
    g.thunder = !!(g.gale && g.gale.thunder);
    g.dark = view.querySelector('.wx-dark');
    g.darkAt = 0;
    var back = clean(view.querySelector('.wx-back canvas'));
    g.sky = null;
    if (back && g.air) {
      if (g.back && (!g.back.sky || g.back.sky.gl.isContextLost())) g.back = null;
      if (!g.back) g.back = { cv: back, sky: W.storm.Light(back, { open: open, program: program }) };
      else if (back !== g.back.cv) back.replaceWith(g.back.cv);
      g.sky = g.back.sky;
      W.storm.rims(g);
    } else {
      if (g.back) shut(g);
      W.storm.unrim(g);
      if (g.dark) g.dark.style.opacity = shade(g.gale, 0.6);
    }
    if (land && !g.ground && (g.want.soak > 0.01 || g.want.snow > 0.01)) {
      var gc = document.createElement('canvas');
      gc.className = 'wx-ground';
      land.appendChild(gc);
      g.bed = gc;
      g.ground = Ground(gc);
      if (!g.ground) gc.remove();
    }
    if (g.moved && land) land.appendChild(g.bed);
    g.moved = false;
    if (g.ground) g.ground.dirty = true;
    wake();
  };
  /* the masjid is about to give way to another: the ground it stands on stays as it is, in a picture of its own, and the
     canvas goes on to the next */
  W.turn = function (view) {
    var g = G;
    if (!g || g.view !== view) return;
    g.coat = '';
    if (!g.ground || !g.bed || g.ground.gl.isContextLost()) return;
    var c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.className = 'wx-ground';
    c.width = g.bed.width;
    c.height = g.bed.height;
    g.ground.draw(g, (g.last || 0) % 1000);
    if (x) x.drawImage(g.bed, 0, 0);
    g.bed.replaceWith(c);
    g.ground.turn();
    g.moved = true;
  };
  function wake() {
    if (nap) {
      clearTimeout(nap);
      nap = 0;
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(ms) {
    raf = 0;
    var g = G;
    if (!g) return;
    if (!g.view || !g.view.isConnected) {
      /* the page was drawn again: what the ground held is kept for the next one */
      G = { view: null, show: g.show };
      drop(g);
      return;
    }
    /* a phone may take the graphics memory back while the app is away: the canvases are then made again */
    if (
      (g.own && g.own.air && g.own.air.gl.isContextLost()) ||
      (g.back && g.back.sky && g.back.sky.gl.isContextLost()) ||
      (g.ground && g.ground.gl.isContextLost())
    ) {
      drop(g);
      if (g.wx) W.air(g.view, g.wx, g.lit);
      return;
    }
    var t = ms / 1000;
    /* the rest of the sky holds still eight seconds after the last touch; the rain goes on a while, then thins away
       until it is touched again, so a phone left on a table is not kept working */
    if (!document.documentElement.classList.contains('rest')) g.touched = t;
    var idle = t - (g.touched || (g.touched = t)) > (W.lite ? 20 : 45);
    var elapsed = Math.min(0.1, t - (g.fadeAt || t));
    g.fadeAt = t;
    var previous = g.gain || 0;
    g.gain = A.clamp(previous + elapsed * (idle ? -0.72 : 1.8), 0, 1);
    var clearing = previous > 0 && !g.gain;
    /* the trees keep on with a storm for as long as its rain is drawn, and rest when it does */
    W.storm.awake = g.thunder && !!g.air && !idle;
    if (
      document.hidden ||
      g.view.parentNode.classList.contains('away') ||
      (idle && !clearing && !g.gain && g.settled)
    ) {
      if (g.sky) g.sky.off();
      W.storm.awake = false;
      /* Rest without polling while hidden or idle; visibilitychange / user interaction / W.air() wakes it. */
      if (!document.hidden && g.view.parentNode.classList.contains('away')) {
        nap = setTimeout(function () {
          nap = 0;
          if (!document.hidden) wake();
        }, 1000);
      }
      return;
    }
    if (!g.sized) measure(g.view);
    var dt = Math.min(0.1, t - (g.last || t)),
      s = g.show,
      q = g.want,
      quiet = still(),
      moving = false;
    /* thirty a second is enough for a small phone; a screen that can do more than sixty is not asked to */
    if (g.air && !clearing && t - (g.last || 0) < (W.lite ? 0.03 : 0.0145)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    g.last = t;
    g.side = W.side(ms);
    /* it soaks in, stands and dries before the eye, in seconds, to where it truly is */
    if (!g.ground || g.ground.ready !== false)
      ['soak', 'pool', 'snow'].forEach(function (k) {
        var d = q[k] - s[k];
        if (Math.abs(d) < 0.002) s[k] = q[k];
        else {
          var slow = k === 'soak' ? 0.9 : k === 'pool' ? (s.soak < q.soak * 0.7 ? 9 : 1.9) : 1.6;
          s[k] = quiet ? q[k] : s[k] + d * (1 - Math.exp(-dt / slow));
          moving = true;
        }
      });
    g.settled = !moving;
    if (moving || g.lastMoving || !g.wx) coats(g);
    var f = quiet || !g.gale || !g.air ? 0 : storm(g, ms);
    if (g.air) g.air.draw(g, t % 3600, f);
    /* now and then a drop runs down the glass */
    if (g.air && !idle && g.w.kind === 'rain' && g.wx.k > 0.9 && t > (g.run || 0)) {
      if (g.run) W.run(g.view);
      g.run = t + W.nextRun(g.w);
    }
    var rings = g.ground && g.air && g.w.kind === 'rain' && s.pool > 0.02;
    /* a storm left to itself draws its water a little less often, for the trees that go on with it */
    g.turnNo = ((g.turnNo || 0) + 1) % (g.thunder && document.documentElement.classList.contains('rest') ? 3 : 2);
    g.odd = !g.turnNo;
    if (g.ground && (moving || g.lastMoving || clearing || g.ground.dirty || g.lit4 || g.glow || (rings && g.odd)))
      g.ground.draw(g, t);
    /* once more when the light has gone, so none of it is left on the water */
    g.lit4 = g.glow;
    g.lastMoving = moving;
    if (g.air || moving || (g.ground && g.ground.ready === false)) raf = requestAnimationFrame(frame);
  }
  /* the stone and the palms take it with the ground */
  function coats(g) {
    /* told only to what shows it, and only when it has changed: said on the whole picture, every frame of a drying
       ground would style all of it again */
    var soak = g.show.soak.toFixed(2),
      snow = Math.pow(g.show.snow, 0.7).toFixed(2);
    if (g.coat !== soak + snow) {
      g.coat = soak + snow;
      g.view.querySelectorAll('[data-art="masjid"], .sk-shade').forEach(function (el) {
        el.style.setProperty('--soak', soak);
        el.style.setProperty('--snow', snow);
      });
    }
    A.grove.coat(g.view, g.show.soak, g.show.snow);
  }
  function shut(g) {
    var e = g.back.sky && !g.back.sky.gl.isContextLost() && g.back.sky.gl.getExtension('WEBGL_lose_context');
    if (e) e.loseContext();
    if (g.back.cv.isConnected) g.back.cv.replaceWith(document.createElement('canvas'));
    g.back = g.sky = null;
  }
  /* the graphics card gets its memory back, and the page, which may be kept and shown again, a clean canvas */
  function drop(g) {
    [g.own && g.own.air, g.ground].forEach(function (x) {
      var e = x && !x.gl.isContextLost() && x.gl.getExtension('WEBGL_lose_context');
      if (e) e.loseContext();
    });
    if (g.back) shut(g);
    W.storm.unrim(g);
    W.storm.awake = false;
    if (g.own) g.own.cv.replaceWith(document.createElement('canvas'));
    if (g.bed) g.bed.remove();
    g.own = g.ground = g.bed = g.air = null;
  }
  /* whether this page's weather is being drawn: a page kept while another was open has to take it up again */
  W.held = function (view) {
    return !!G && G.view === view;
  };
  /* the trees, the stars and the lit edges come back empty from a graphics card that was lost, a moment after it returns */
  var back = 0;
  document.addEventListener(
    'contextrestored',
    function () {
      clearTimeout(back);
      back = setTimeout(function () {
        document.querySelectorAll('.stars').forEach(function (b) {
          b._key = '';
        });
        A.grove.anew();
        if (G) W.storm.unrim(G);
        if (/^#?\/?$/.test(location.hash)) A.rerender();
      }, 300);
    },
    true
  );
  function onWake() {
    if (!document.hidden && G && G.view && G.view.isConnected) wake();
  }
  /* asked of the window only when it changes: reading its size in every frame lays the page out in every frame */
  addEventListener('resize', function () {
    if (!G || !G.view) return;
    G.sized = false;
    onWake();
  });
  /* and of the card itself: on a computer a column beside it may come later, with the window as it was */
  var sizes = window.ResizeObserver
    ? new ResizeObserver(function (es) {
        var g = G,
          b = es[es.length - 1];
        if (!g || b.target !== g.view || Math.abs(b.contentRect.width - g.W) < 1) return;
        g.sized = false;
        onWake();
      })
    : null;
  document.addEventListener('visibilitychange', onWake);
  ['pointerdown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, onWake, { passive: true });
  });
})();
