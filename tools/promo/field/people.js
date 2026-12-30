/* People on their way to the masjid at night, seen from behind and never close: a robe that swings with the step, a hood, a cap
   or a long scarf, and in some hands a lantern. No face is drawn, because none is ever turned to us. */
P.walk = [
  HEAD +
    BAKED +
    FRAME +
    `in vec4 a,b;uniform vec4 who,how;/* place, way, height; step, cloth, what is on the head, a lantern in the hand */out vec3 w,n,l;out vec2 k;
void main(){vec3 p=a.xyz,m=b.xyz;float s=sin(how.x),c=cos(how.x),sd=sign(p.x);k=vec2(a.w,b.w);
  /* the cloth follows the leg that is forward, less and less towards the waist */
  if(a.w<.5){float f=pow(clamp(1.-p.y/1.02,0.,1.),1.25);float lg=smoothstep(-.12,.12,p.x)*2.-1.;p.z+=s*lg*f*.17;p.x*=1.+.05*f*abs(c);p.z+=.035*sin(how.x*2.+p.y*4.)*f;}
  else if(a.w<1.5){/* a sleeve, swung against the leg */float f=clamp((1.42-p.y)/.62,0.,1.);bool hold=how.w>.5&&p.x>0.;p.z+=hold?.16*f:-s*sd*f*.17;if(hold)p.x+=.05*f;}
  else if(a.w<2.5){/* shoes */p.z+=s*sd*.20;p.y+=max(c*sd,0.)*.055;}
  if(a.w>2.5&&a.w<3.5&&how.z>1.5){/* a scarf falls past the shoulders */}
  p.y+=.022*abs(c)-.01;p.x+=.018*s;l=a.xyz;p*=who.w/1.75;float q=cos(who.z),r=sin(who.z);p.xz=mat2(q,-r,r,q)*p.xz;m.xz=mat2(q,-r,r,q)*m.xz;
  w=vec3(who.x,lie(who.xy).x+.01,who.y)+p;n=m;gl_Position=VP*vec4(w,1.);}`,
  HEAD +
    NOISE +
    SKY +
    LIT +
    FRAME +
    SHOW +
    `in vec3 w,n,l;in vec2 k;uniform vec4 who,how;
void main(){if(clip>.5&&w.y<-.05)discard;float hd=how.z;if(k.x>2.5){float part=floor(k.x+.5);if(part==3.&&hd>.5&&hd<2.5)discard;/* the cap */if(part==4.&&(hd<.5||hd>1.5))discard;/* the hood */if(part==5.&&hd<1.5)discard;/* the scarf */}
  vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;float id=how.y,g=atan(l.z,l.x);
  /* folds run down from the shoulder and open towards the hem */
  float fd=smoothstep(1.35,.1,l.y);float f1=sin(g*9.+id*40.+l.y*1.6)*.6+sin(g*17.+id*13.-l.y*2.3)*.4;vec3 T=normalize(cross(vec3(0.,1.,0.),N)+1e-4);N=normalize(N+T*cos(g*9.+id*40.+l.y*1.6)*.42*fd);
  float h=fract(id*7.13);vec3 c=h<.26?vec3(.62,.57,.48):h<.42?vec3(.23,.135,.075):h<.56?vec3(.055,.075,.15):h<.72?vec3(.38,.34,.29):h<.86?vec3(.115,.105,.10):vec3(.30,.085,.055);if(hd>1.5)c=mix(c,vec3(.33,.27,.30),.35);
  if(k.x>2.5&&k.x<3.5)c=vec3(.70,.66,.58);if(k.x>1.5&&k.x<2.5)c=vec3(.34,.22,.10);if(k.x>1.5&&k.x<2.5)f1=0.;if(k.x>5.5)c=vec3(.20,.115,.07);
  c*=.80+.20*f1*fd+.10*wv(l.xy*70.);float ao=mix(.45,1.,smoothstep(0.,.35,l.y))*(.72+.28*f1*fd);
  float sh=shade(w+N*.04)*cloudShade(w);emit(c/PI*sunC*sh*(max(dot(N,sunD),0.)+.10*max(dot(-N,sunD),0.)),c,N,ao);}`
];
function walker() {
  const a = [],
    b = [];
  /* rings one above another: [height, half as wide, half as deep, forward, across] */
  const skin = (rows, part, sides = 26) => {
    const at = (r, j) => {
        const t = (j / sides) * TAU;
        return [r[4] + Math.cos(t) * r[1], r[0], (r[3] || 0) + Math.sin(t) * r[2]];
      },
      nr = (i, j) => {
        const p = rows[Math.max(0, i - 1)],
          q = rows[Math.min(rows.length - 1, i + 1)],
          t = (j / sides) * TAU,
          dy = q[0] - p[0],
          dr = (q[1] + q[2] - p[1] - p[2]) / 2,
          e = Math.hypot(dy, dr) || 1;
        return V.norm([
          (Math.cos(t) / rows[i][1]) * (dy / e) * 0.2,
          -dr / e,
          (Math.sin(t) / rows[i][2]) * (dy / e) * 0.2
        ]);
      };
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < sides; j++)
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1]
        ]) {
          a.push(...at(rows[i + u], j + v), part);
          b.push(...nr(i + u, j + v), part);
        }
  };
  const body = (r) => r.map(([y, x, z, f = 0]) => [y, x, z, f, 0]);
  /* the robe, from the hem to the neck */
  skin(
    body([
      [0.07, 0.235, 0.2],
      [0.2, 0.226, 0.19],
      [0.45, 0.212, 0.172],
      [0.7, 0.205, 0.162],
      [0.92, 0.2, 0.156],
      [1.08, 0.188, 0.145],
      [1.22, 0.198, 0.146],
      [1.34, 0.212, 0.14],
      [1.41, 0.205, 0.126],
      [1.455, 0.165, 0.105],
      [1.49, 0.085, 0.078],
      [1.53, 0.055, 0.06]
    ]),
    0,
    32
  );
  for (const s of [-1, 1]) {
    /* the sleeve is wide at the wrist */
    skin(
      [
        [1.4, 0.062, 0.072, 0, s * 0.19],
        [1.25, 0.07, 0.078, 0.005, s * 0.226],
        [1.05, 0.068, 0.076, 0.02, s * 0.244],
        [0.88, 0.078, 0.086, 0.045, s * 0.25],
        [0.82, 0.08, 0.088, 0.05, s * 0.25]
      ],
      1,
      16
    );
    skin(
      [
        [0.84, 0.026, 0.032, 0.055, s * 0.25],
        [0.76, 0.03, 0.038, 0.06, s * 0.25],
        [0.7, 0.014, 0.02, 0.062, s * 0.25]
      ].map((r) => r),
      6,
      10
    );
    skin(
      [
        [0.0, 0.05, 0.13, 0.03, s * 0.1],
        [0.05, 0.048, 0.12, 0.02, s * 0.1],
        [0.1, 0.035, 0.06, -0.02, s * 0.1]
      ],
      2,
      14
    );
  }
  /* the head: hair or cap, a pointed hood, or a scarf to below the shoulder */
  skin(
    body([
      [1.5, 0.055, 0.06],
      [1.56, 0.07, 0.085, 0.01],
      [1.62, 0.082, 0.1, 0.012],
      [1.67, 0.083, 0.1, 0.01]
    ]),
    6,
    20
  );
  skin(
    body([
      [1.655, 0.086, 0.103, 0.01],
      [1.7, 0.085, 0.1, 0.006],
      [1.735, 0.076, 0.088, 0.002],
      [1.752, 0.03, 0.035, 0]
    ]),
    3,
    20
  );
  skin(
    body([
      [1.4, 0.175, 0.13, -0.01],
      [1.46, 0.13, 0.125, -0.015],
      [1.54, 0.108, 0.125, -0.01],
      [1.64, 0.108, 0.125, 0],
      [1.71, 0.094, 0.115, -0.012],
      [1.77, 0.064, 0.085, -0.035],
      [1.83, 0.03, 0.04, -0.07],
      [1.86, 0.004, 0.005, -0.085]
    ]),
    4,
    22
  );
  skin(
    body([
      [1.02, 0.232, 0.176, -0.012],
      [1.2, 0.226, 0.172, -0.01],
      [1.36, 0.212, 0.156, -0.008],
      [1.46, 0.15, 0.135, -0.006],
      [1.54, 0.106, 0.118, 0],
      [1.64, 0.1, 0.116, 0.004],
      [1.72, 0.084, 0.1, 0],
      [1.77, 0.045, 0.055, -0.004],
      [1.785, 0.004, 0.005, -0.004]
    ]),
    5,
    24
  );
  return { a: new Float32Array(a), b: new Float32Array(b), n: a.length / 4 };
}
KINDS.walker = walker;
