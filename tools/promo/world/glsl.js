/* The film's world, in shaders: the light of the sky, cloud, the lie of the land, what grows on it, water, and the air. */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;
const float PI=3.14159265;
uvec3 pcg3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 hash3(vec3 p){return vec3(pcg3(uvec3(ivec3(floor(p))+100000))>>8u)/16777216.;}
`;
const NOISE = `
uniform sampler2D NT;
float wv(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);ivec2 a=ivec2(i)&255,b=(a+1)&255;
  return mix(mix(texelFetch(NT,a,0).r,texelFetch(NT,ivec2(b.x,a.y),0).r,f.x),mix(texelFetch(NT,ivec2(a.x,b.y),0).r,texelFetch(NT,b,0).r,f.x),f.y);}
/* the same, with its slope */
vec3 wvd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);ivec2 A=ivec2(i)&255,B=(A+1)&255;
  float a=texelFetch(NT,A,0).r,b=texelFetch(NT,ivec2(B.x,A.y),0).r,c=texelFetch(NT,ivec2(A.x,B.y),0).r,d=texelFetch(NT,B,0).r;
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
float fbm(vec2 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<n;i++){s+=a*wv(p);w+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return s/w;}
`;
/* the valley: a river that winds towards the hills, its banks, the meadow, and the place where the masjid stands */
const LAND = `
uniform vec4 land;uniform vec3 M0;/* land: hills, mountains, river's half width, seed */
uniform float rvx;/* the river moved aside */
uniform vec4 pl;uniform sampler2D PT;/* The Field: a plain of 18 weeks by 7 days, a channel between every two. size of a plot, half a channel, middle x z */
const vec2 PN=vec2(18.,7.);
vec2 plq(vec2 p){return (p-pl.zw)/pl.x+PN*.5;}
float plOut(vec2 p){return length(max(abs(p-pl.zw)-PN*.5*pl.x-pl.y*2.,0.));}/* how far outside it */
float plEdge(vec2 p){vec2 g=abs(fract(plq(p)+.5)-.5)*pl.x;return min(g.x,g.y);}/* how far from the middle of the nearest channel */
float plLvl(vec2 p){vec2 c=clamp(floor(plq(p)),vec2(0.),PN-1.);return texelFetch(PT,ivec2(c),0).r*255.;}/* the day's own square on the chart, 0 to 4 */
float riverX(float z){return rvx-47.+13.*sin(z*.0165+.75+land.w)+5.*sin(z*.041+2.1+land.w*3.);}
float riverD(vec2 p){float s=(riverX(p.y+1.)-riverX(p.y-1.))*.5;return abs(p.x-riverX(p.y))/sqrt(1.+s*s);}
/* beds of the garden before the door: how far inside one */
float garden(vec2 p){vec2 m=p-M0.xz-vec2(2.1,24.);m.x=abs(m.x);vec2 q=abs(m-vec2(9.6,0.))-vec2(5.6,7.6);float d=-(length(max(q,0.))+min(max(q.x,q.y),0.));return min(d,abs(m.y)-1.3);}
float pad(vec2 p){vec2 q=abs(p-M0.xz-vec2(1.2,-7.))-vec2(18.5,40.);return length(max(q,0.))+min(max(q.x,q.y),0.)-3.;}
float hgt(vec2 p){
  float d=riverD(p),w=land.z*(.8+.45*wv(p*.021+land.w)),bank=smoothstep(w-3.2,w+2.2,d+1.6*(wv(p*.16)-.5));
  float h=mix(-1.9-.5*wv(p*.07),.42,bank);
  float in_=smoothstep(w+1.,w+34.,d);
  h+=bank*((wv(p*.052)-.5)*.9*in_+(wv(p*.19)-.5)*.30+(wv(p*.71)-.5)*.10+(wv(p*2.3)-.5)*.035);
  h+=smoothstep(26.,210.,d)*land.x*(3.+17.*pow(fbm(p*.0065+land.w,3),1.5));
  float r=length(p),mt=smoothstep(420.,3000.,r)*smoothstep(90.,800.,d);
  if(mt>0.){/* hills as water has cut them: every finer layer is held back where the ones before it are already steep */
    vec2 q=p*.00062+land.w*2.;q+=.30*vec2(wv(q*1.7),wv(q*1.7+9.));float a=1.,s=0.,rd=0.;vec2 dd=vec2(0.);
    for(int i=0;i<8;i++){vec3 n=wvd(q);dd+=n.yz*(i<4?1.:.75);float w_=a/(1.+1.15*dot(dd,dd));s+=w_*n.x;if(i>1&&i<8){float g=1.-abs(2.*wv(q*1.31+5.)-1.);rd+=w_*(g*g-.4)*.42;}q=mat2(1.6,1.2,-1.2,1.6)*q+7.1;dd=mat2(1.6,1.2,-1.2,1.6)*dd*.5;a*=.5;}
    s=s+rd;h+=mt*land.y*(max(s-.42,0.)*1.05+.18*s);}
  /* behind the plain stands a real range: ridges, each finer one strong only on the back of the one before, as frost and water leave them */
  if(pl.x>0.){float mf=smoothstep(520.,3400.,r);h=min(h,mix(h,14.+h*.12,smoothstep(420.,900.,r)));if(mf>0.){vec2 q=p*.00047+vec2(3.7,1.9);q+=.20*vec2(fbm(q*2.1,3)-.5,fbm(q*2.1+9.,3)-.5);float m=0.,a=.5,pr=1.;for(int i=0;i<9;i++){float n=1.-abs(2.*wv(q)-1.);n*=n;m+=n*a*pr;pr=clamp(n*1.5,0.,1.);q=mat2(1.62,1.21,-1.21,1.62)*q+7.3;a*=.52;}
      h+=mf*land.y*1.75*max(m-.16,0.);h+=smoothstep(380.,900.,r)*(1.-mf)*26.*fbm(p*.0042,4);}}
  if(pl.x>0.){float o=plOut(p),k=smoothstep(70.,4.,o);if(k>0.){float e=plEdge(p)+.35*(wv(p*.23)-.5)+.12*(wv(p*1.3)-.5);float g=.34+(wv(p*.9)-.5)*.07+(wv(p*2.7)-.5)*.05;
    /* ploughed along the plot, deepest where nothing was sown */if(o<=0.&&e>pl.y*2.4)g+=.05*cos(p.y*6.2832/.75)*(plLvl(p)<.5?1.:.45);
    if(o<=.01){g+=.16*smoothstep(pl.y*2.6,pl.y*1.9,e);g=mix(-.75,g,smoothstep(pl.y*.55,pl.y*1.35,e));}h=mix(h,g,k);}}
  h=mix(M0.y-.02,h,smoothstep(0.,13.,pad(p)));
  return h;}
`;
/* the baked land, read back: .x height, .yz the slope */
const BAKED = `
uniform sampler2D HN,HF;uniform vec4 hm;/* near centre xy, near size, far size */uniform vec2 farC;/* and the middle of the far one */
vec4 lie(vec2 p){vec2 u=(p-hm.xy)/hm.z;vec4 f=textureLod(HF,(p-farC)/hm.w+.5,0.);float k=smoothstep(.49,.44,max(abs(u.x),abs(u.y)));
  return k>0.?mix(f,textureLod(HN,u+.5,0.),k):f;}
`;
const SKY = `
uniform vec3 sunD;uniform float turb,night;
const float RE=6360e3,RA=6420e3;const vec3 BR=vec3(5.8,13.5,33.1)*1e-6,BO=vec3(.65,1.88,.085)*1e-6;const float BM=4.4e-6;
float hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
vec3 depth3(vec3 p){float h=length(p)-RE;return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 scatter(vec3 d,vec3 s){
  vec3 o=vec3(0.,RE+300.,0.);d.y=max(d.y,-.012);d=normalize(d);float L=hit(o,d,RA),dt=L/28.,pt=0.;
  float mu=dot(d,s),pr=3./(16.*PI)*(1.+mu*mu),g=.78,pm=(1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*mu,1.5));
  vec3 od=vec3(0.),sr=vec3(0.),sm=vec3(0.),ms=vec3(0.);float bm=BM*turb;
  for(int i=0;i<28;i++){float a=float(i)/28.,b=float(i+1)/28.;a*=a;b*=b;dt=(b-a)*L;vec3 p=o+d*(a+b)*.5*L;vec3 q=depth3(p)*dt;od+=q;
    vec3 up=normalize(p);float l=hit(p,s,RA),lt=l/8.;vec3 ol=vec3(0.);bool dark=false;
    float cu=dot(up,s),hz=-sqrt(max(0.,1.-pow(RE/length(p),2.)));
    for(int j=0;j<8;j++)ol+=depth3(p+s*(float(j)+.5)*lt)*lt;
    float vis=smoothstep(hz-.035,hz+.02,cu);
    vec3 T=exp(-(BR*(od.x+ol.x)+bm*1.1*(od.y+ol.y)+BO*(od.z+ol.z)));sr+=T*q.x*vis;sm+=T*q.y*vis;
    /* light that has been scattered more than once: what keeps the twilight blue */
    ms+=exp(-(BR*od.x+bm*od.y+BO*(od.z+3.*8000.)))*q.x*exp(-max(0.,-s.y)*19.)*smoothstep(-.32,.25,s.y);}
  return sr*BR*pr+sm*bm*pm+ms*BR*.030;}
vec2 dirUV(vec3 d){float v=asin(clamp(d.y,-1.,1.))/(PI*.5);return vec2(atan(d.z,d.x)/(2.*PI)+.5,.5+.5*sign(v)*sqrt(abs(v)));}
vec3 uvDir(vec2 u){float v=u.y*2.-1.;v=sign(v)*v*v;float e=v*PI*.5,a=(u.x-.5)*2.*PI;return vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));}
`;
/* everything that is lit reads the same light */
const LIT = `
uniform sampler2D SL;uniform sampler2DShadow SM;uniform sampler3D V3;uniform mat4 SVP;
uniform vec3 sunC,aUp,aHor,aGnd,lampC;uniform vec4 cl;/* cloud: cover, base, top, how dense */uniform vec4 glim;/* where the cloud has parted: x z, how wide, how much */uniform vec2 cw;uniform float time,wetL;
vec3 skyL(vec3 d){return textureLod(SL,dirUV(d),0.).rgb;}
uniform vec3 castD;/* the sun the clouds' shadows are cast by: it may stand still while the sun climbs, or they would race over the land */
float cloudShade(vec3 p){if(cl.x<=0.)return 1.;vec3 q=p+castD*((cl.y+300.-p.y)/max(castD.y,.08));q.xz+=cw;
  float n=textureLod(V3,vec3(q.x,cl.y+300.,q.z)/5600.,0.).r+.62*(textureLod(V3,vec3(q.x,3000.,q.z)/26000.,0.).a-.5);float k=mix(1.,.10,smoothstep(1.-cl.x-.04,1.-cl.x+.12,n)*min(cl.w*1.4,1.));vec2 g=(p.xz-sunD.xz*(p.y/max(sunD.y,.08))-glim.xy)/max(glim.z,1.);return mix(k,1.,glim.w*exp(-dot(g,g)*dot(g,g)));}
float shade(vec3 p){vec4 s=SVP*vec4(p,1.);vec3 u=s.xyz*.5+.5;float e=max(abs(s.x),abs(s.y));float k=e>.98||u.z>1.?1.:texture(SM,vec3(u.xy,u.z-.0006));return mix(k,1.,smoothstep(.85,.98,e));}
vec3 amb(vec3 n){float u=.5+.5*n.y;return mix(aGnd,mix(aHor,aUp,smoothstep(.35,1.,u)),smoothstep(0.,.62,u));}
`;
/* where one land gives way to the next (journey.js, ROUTE). w is the point, d its depth */
const FRONT = `uniform vec3 eye,fwd;uniform vec4 wave;/* where it stands, how soft, how ragged, how much closer the low sky is taken to be */
float beyond(vec3 w,float d,vec2 uv){
  /* the sky turns from the horizon up, as far off as its clouds are */
  float z=d>=1.?1200.*pow(1./max(normalize(w-eye).y,.05),1.-wave.w):dot(w-eye,fwd);
  float rag=d>=1.?.7*(wv(uv*vec2(7.,5.))-.5)+.35*(wv(uv*vec2(23.,17.))-.5):.7*(wv(w.xz*.09)-.5)+.35*(wv(w.xz*.4+w.y*.5)-.5);
  return smoothstep(wave.x-wave.y,wave.x+wave.y,log(max(z,.05))+rag*wave.z);}
`;
const FRAME = `uniform mat4 VP;uniform vec3 eye;uniform float clip;`;
const WIND = `uniform vec4 wd;/* the way it blows, how hard, and its own clock */uniform float blown;/* how far it has carried */
float gust(vec2 p){vec2 q=p-wd.xy*(5.*wd.w+7.*blown);return .55*wv(q*vec2(.045))+.30*wv(q*.13+5.)+.15*wv(q*.41+11.);}
`;
/* what grows where: x grass height, y flowers, z reeds, w how dry */
const GROWS = `
uniform float fieldK,grow;uniform vec4 gr;/* grass height, flowers, reeds, dryness; grow: how far the season has gone, 0 just sown, 1 as the chart shows it */
float roadK(vec2 p){return pl.x>0.?1.-smoothstep(2.7,3.5,abs(p.y+98.+.5*(wv(p*.31)-.5)))*1.:0.;}/* a road runs beside the plain */
/* the fields: plots laid along the river, each with its own crop, parted by hedge and path. x what is sown, y how near its
   edge, z across its rows, w whether there is a field here at all */
vec4 plot(vec2 p){if(pl.x>0.){float o=plOut(p);if(o>0.)return vec4(.9,9.,p.y,0.);float l=plLvl(p);return vec4(l<.5?.5:l<1.5?.6:l<2.5?.62:.30,max(plEdge(p)-pl.y*1.6,0.),p.y,1.);}float d=riverD(p);vec2 q=mat2(.966,.259,-.259,.966)*p;q+=6.*(vec2(wv(p*.012),wv(p*.012+7.))-.5);float row=floor(q.y/27.);q.x+=17.*hash3(vec3(row,3.,1.)).x;vec2 z=vec2(44.,27.),c=floor(q/z),f=(q/z-c);vec3 h=hash3(vec3(c,21.));
  if(h.y>.5){f.x=f.x*2.;c.x+=.37*floor(f.x);f.x=fract(f.x);z.x*=.5;h=hash3(vec3(c*3.,22.));}
  float e=min(min(f.x,1.-f.x)*z.x,min(f.y,1.-f.y)*z.y);float on=smoothstep(20.,27.,d)*smoothstep(330.,240.,d)*smoothstep(.34,.44,wv(p*.0062+land.w+2.))*smoothstep(6.,14.,pad(p));
  return vec4(h.x,e,(h.z>.5?q.x:q.y),on*fieldK);}
vec4 grows(vec2 p,float h){float d=riverD(p),w=land.z*(.8+.45*wv(p*.021+land.w));float on=smoothstep(.10,.34,h)*max(smoothstep(1.,5.,pad(p))*mix(.30,1.,smoothstep(4.,16.,pad(p))),.42*step(.45,garden(p)));
  float tall=mix(.45,1.25,wv(p*.11+3.))*mix(.75,1.2,wv(p*.7));
  float f=smoothstep(.52,.72,fbm(p*.055+40.,2))+.5*smoothstep(.60,.75,wv(p*.21+9.));
  float re=smoothstep(w+4.5,w+1.5,d)*smoothstep(-.35,-.05,h)*smoothstep(.45,.62,wv(p*.075+21.));
  /* tall clumps between close turf, as a meadow is */
  tall*=mix(.42,1.25,smoothstep(.35,.75,fbm(p*.31+13.,2)));float dry=clamp(gr.w+.5*(wv(p*.03+70.)-.5),0.,1.);
  if(fieldK>0.){vec4 k=plot(p);if(k.w>.5){float in_=smoothstep(.7,1.3,k.y);float s=k.x;tall=s<.22?.95:s<.40?1.5:s<.55?.05:s<.75?.62:tall*.8;dry=s<.22?.05:s<.40?.95:s<.75?.12:dry;f*=s>.75?1.2:0.;
      if(s>.55&&s<.75)tall*=smoothstep(.35,.6,abs(fract(k.z/(pl.x>0.?.75:1.5))-.5)*2.);if(pl.x>0.){float l=plLvl(p);tall=l<.5?.0:l<1.5?.42*step(.5,hash3(vec3(floor(p*3.),5.)).x):l<2.5?1.05:l<3.5?2.3:2.7;dry=l<1.5?.2:l<2.5?.35:l<3.5?.86:1.;if(l>1.5)tall*=mix(.11,1.,smoothstep(0.,.8,grow));dry=mix(.10,dry,smoothstep(.55,1.,grow));f=0.;}tall=mix(1.5,tall,in_)*(k.y<.35?1.:1.);if(k.y>.7&&k.y<1.1)tall*=.2;}}
  if(pl.x>0.)on*=1.-roadK(p);
  return vec4(gr.x*tall*on,gr.y*f*on,gr.z*re,dry);}
`;
