/* The programs that draw the film's world. */
const FULL = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
/* what a surface sends out by itself, its colour, which way it faces, and how open it is: the light from all round is
   gathered afterwards (gather), where the whole picture is known */
const SHOW = `layout(location=0) out vec4 o;layout(location=1) out vec4 oA;layout(location=2) out vec4 oN;uniform float gi;
void put(vec3 c){o=vec4(max(c,0.),1.);oA=vec4(0.);oN=vec4(0.);}
void emit(vec3 d,vec3 a,vec3 n,float open){if(gi>.5){o=vec4(max(d,0.),1.);oA=vec4(a,open);oN=vec4(n,1.);}else put(d+a*amb(n)*open);}
`;
const P = {
  /* lamps on the ground, thousands of them: each lights what is about it (pools), and is itself a point of fire (flames) */
  pools: [HEAD + `in vec2 a;in vec4 at;/* place, how bright */uniform mat4 VP;uniform vec3 eye;uniform vec4 reach;/* how far it lights, how strong, , */flat out vec4 c;void main(){c=at;gl_Position=vec4(2.,2.,2.,1.);if(at.w<=0.)return;vec4 q=VP*vec4(at.xyz,1.);float r=reach.x;if(q.w<-r)return;float n=max(q.w-r,.15);vec2 s=r*vec2(length(vec3(VP[0][0],VP[1][0],VP[2][0])),length(vec3(VP[0][1],VP[1][1],VP[2][1])))/n;vec2 m=q.w>r?q.xy/q.w:vec2(0.);if(q.w<=r*1.6)s=vec2(3.);gl_Position=vec4(m+a*s,0.,1.);}`,
    HEAD + `flat in vec4 c;out vec4 o;uniform sampler2D D,A,NM;uniform mat4 IVP;uniform vec2 px;uniform vec4 reach;uniform vec3 fire;void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(A,i,0);if(a.a<=0.)discard;float z=texelFetch(D,i,0).r;vec4 h=IVP*vec4(gl_FragCoord.xy*px*2.-1.,z*2.-1.,1.);vec3 p=h.xyz/h.w,d=c.xyz-p;float r2=dot(d,d),k=1.-r2/(reach.x*reach.x);if(k<=0.)discard;vec3 n=normalize(texelFetch(NM,i,0).xyz);float r=sqrt(r2);float nl=max(dot(n,d/r)*.8+.2,0.);o=vec4(a.rgb*mix(.5,1.,a.a)*fire*reach.y*c.w*nl*k*k/(r2+.10),0.);}`],
  flames: [HEAD + `in vec2 a;in vec4 at;uniform mat4 VP;uniform vec2 px;uniform float least;/* never smaller than this many pixels; out of focus, large enough that its many instants join into one disc */uniform vec4 reach;/* , , size of the flame, its light */out vec2 q;flat out float f;void main(){q=a;f=0.;gl_Position=vec4(2.,2.,2.,1.);if(at.w<=0.)return;vec4 c=VP*vec4(at.xyz,1.);if(c.w<.3)return;float r=reach.z*length(vec3(VP[0][1],VP[1][1],VP[2][1]))/c.w/px.y*.5,m=max(r,least);f=at.w*min(1.,(r*r)/(m*m));gl_Position=vec4(c.xy/c.w+a*m*1.6*px*2.,c.z/c.w-1e-5,1.);}`,
    HEAD + `in vec2 q;flat in float f;out vec4 o;uniform vec4 reach;uniform vec3 fire;void main(){float d=dot(q,q)*2.56;o=vec4(fire*reach.w*f*exp(-d*2.2),0.);}`],
  bake: [FULL, HEAD + NOISE + LAND + `in vec2 uv;out vec4 o;uniform vec4 at;/* centre, size, step */
void main(){vec2 p=at.xy+(uv-.5)*at.z;float e=at.w;float h=hgt(p);o=vec4(h,(hgt(p-vec2(e,0.))-hgt(p+vec2(e,0.)))/(2.*e),(hgt(p-vec2(0.,e))-hgt(p+vec2(0.,e)))/(2.*e),riverD(p));}`],
  sky: [FULL, HEAD + SKY + `in vec2 uv;out vec4 o;uniform vec3 moonD;uniform float glow;
void main(){vec3 d=uvDir(uv);vec3 c=scatter(d,sunD)*20.;c+=scatter(d,moonD)*vec3(.75,.9,1.25)*.020*night;c+=vec3(.55,.75,1.3)*.0011*night;
  c+=vec3(1.,.55,.22)*glow*.012*exp(-max(d.y,0.)*9.);o=vec4(c,1.);}`],
  /* two noises that join their own ends, for cloud and mist */
  vol: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform float z;
vec3 hp(vec3 p,float n){return hash3(mod(p,n)+n*11.);}
float wor(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float d=1.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);vec3 r=g+hp(i+g,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float gn(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[8];for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);r[k]=dot(hp(i+g,n)*2.-1.,f-g);}
  return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y),mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y),u.z);}
void main(){vec3 p=vec3(uv,z);float pe=0.,a=1.,n=4.;for(int i=0;i<5;i++){pe+=a*gn(p,n);a*=.5;n*=2.;}pe=clamp(pe*.62+.5,0.,1.);
  float w1=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125,w2=wor(p,8.)*.625+wor(p,16.)*.25+wor(p,32.)*.125,w3=wor(p,16.)*.625+wor(p,32.)*.25+wor(p,64.)*.125;
  float pw=clamp((pe-(w1-1.))/(1.-(w1-1.)),0.,1.);o=vec4(clamp(mix(pe,pw,.62)*1.25-.22,0.,1.),w2,w3,pe);}`],
  /* the sky itself, its stars, the sun, the moon, and the cloud between */
  back: [FULL, HEAD + NOISE + SKY + LIT + SHOW + `in vec2 uv;uniform mat4 VP,IVP;uniform vec3 eye,moonD,flashP;uniform vec4 jit;uniform float full,flash,cirr;uniform int steps;uniform float fluff;
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
float dens(vec3 p,int hi){float h=(p.y-cl.y)/(cl.z-cl.y);if(h<=0.||h>=1.)return 0.;vec3 q=p;q.xz+=cw;float hv=smoothstep(1.2,2.,cl.w);if(hv>0.&&h<.4)h-=hv*(.15*textureLod(V3,vec3(q.x,900.,q.z)/3100.,0.).a+.07*textureLod(V3,vec3(q.x,300.,q.z)/780.,0.).g);if(h<=0.)return 0.;q.x+=h*180.;
  vec4 n=textureLod(V3,q/5600.,0.);float c=cl.x+mix(.62,1.05,fluff)*(textureLod(V3,vec3(q.x,3000.,q.z)/26000.,0.).a-.5);if(c<=.02)return 0.;
  float top=mix(.42,.95,smoothstep(.35,.8,n.a));float pr=smoothstep(0.,.10,h)*smoothstep(top+.05,top*.45,h);
  float d=(n.r*pr-(1.-c))/max(c,.02);if(d<=0.)return 0.;
  if(hi>0){float e=textureLod(V3,q/1150.+vec3(0.,time*.0006,0.),0.).g*.62+textureLod(V3,q/310.,0.).b*.38;d-=(1.-e)*mix(.42,.20,h)*(1.-d*.6);if(fluff>0.&&d>0.){vec3 z=q/118.+vec3(0.,time*.0012,0.);float e2=textureLod(V3,z,0.).g*.6+textureLod(V3,z*2.7,0.).g*.4;float e3=textureLod(V3,q/690.,0.).r;d-=fluff*((1.-e2)*.30+(1.-e3)*.24)*(1.-smoothstep(.0,.75,d));if(d<=0.)return 0.;return clamp(d*1.7,0.,1.)*cl.w;}}
  return clamp(d*2.6,0.,1.)*cl.w;}
vec4 clouds(vec3 ro,vec3 rd,float j,int N){
  if(cl.x<=0.||rd.y<.006)return vec4(0.,0.,0.,1.);float a=(cl.y-ro.y)/rd.y,b=(cl.z-ro.y)/rd.y;a=max(a,0.);b=min(b,a+9000.);if(a>42000.)return vec4(0.,0.,0.,1.);
  float dt=(b-a)/float(N),t=a+dt*j,T=1.,wt=0.,tw=0.;vec3 C=vec3(0.);float mu=dot(rd,sunD);
  float ph=mix(hg(mu,.72),hg(mu,-.18),.42)*1.0;vec3 up=aUp*.62,lo=mix(aGnd,aHor,.5)*mix(.5,.13,smoothstep(.9,1.8,cl.w));up*=mix(1.,.55,smoothstep(1.,2.,cl.w));
  for(int i=0;i<N;i++){vec3 p=ro+rd*t;float d=dens(p,1);
    if(d>.002){float sg=d*.045;float od=0.,s=45.;vec3 q=p;for(int k=0;k<5;k++){q+=sunD*s;od+=dens(q,k<2?1:0)*s;s*=1.75;}od*=.045;
      float h=(p.y-cl.y)/(cl.z-cl.y);float be=max(exp(-od),.70*exp(-od*.25)*.5);be*=mix(1.,1.-exp(-sg*90.),.45);
      vec3 S=sunC*be*ph*2.4+mix(lo,up,smoothstep(0.,.9,h))*(.35+.65*h);
      if(flash>0.){float r=length(p-flashP);S+=vec3(.72,.80,1.)*flash*exp(-r/650.)*(300000./(r*r+90000.));}
      float e=exp(-sg*dt);C+=T*S*(1.-e);tw+=T*(1.-e)*t;wt+=T*(1.-e);T*=e;if(T<.01){T=0.;break;}}
    t+=dt;}
  /* the farther it is, the more of the air's own colour lies over it */
  if(wt>0.){float D=tw/wt;float f=exp(-D*(3.6e-5+turb*.4e-5));C=C*f+skyL(normalize(vec3(rd.x,max(rd.y,.03),rd.z)))*(1.-f)*(1.-T);}
  return vec4(C,T);}
uniform sampler2D MN;uniform float moonR,aur;uniform vec4 meA,meB,meC,meD;
/* a falling star: from one place in the sky towards another; w of the first how far it has come, of the second how bright */
vec3 fallen(vec3 d,vec4 a,vec4 b){if(b.w<=0.)return vec3(0.);vec3 ab=b.xyz-a.xyz;float l=length(ab);vec3 u=ab/l;float s=dot(d-a.xyz,u)/l,h=length(d-a.xyz-u*s*l);float tail=(s-(a.w-.55))/.55;if(tail<0.||s>a.w)return vec3(0.);float w=mix(.00035,.0013,tail*tail);return mix(vec3(.35,.62,1.),vec3(1.,.95,.85),tail)*b.w*pow(tail,2.6)*exp(-h*h/(w*w))*step(0.,dot(d,a.xyz));}
/* The northern lights: sheets of light hung along the lines of the field, a hundred kilometres up. Sharp at the foot
   and green, fading upwards into red and violet, with rays running along them. */
vec3 lights(vec3 d){vec3 S=vec3(0.);float j=hash3(vec3(gl_FragCoord.xy,floor(jit.x*977.))).x;float tt=time*.05;
  for(int i=0;i<44;i++){float f=(float(i)+j)/44.,h=1.+1.9*f*f+.25*f;vec2 p=d.xz/(d.y+.055)*h*.42;p=mat2(.88,.47,-.47,.88)*p;
    vec2 q=p+vec2(.9*fbm(p*.42+vec2(tt,0.),3),1.5*fbm(p*.33+vec2(4.,tt*.7),3));
    float v=fbm(vec2(q.x*.34,q.y*1.05)+vec2(tt*.6,0.),2);float sheet=exp(-abs(v-.5)*46.)+.55*exp(-abs(v-.36)*60.);/* a sheet is thin: where the field lies flat there is no fold, and no pool of light */float st=abs(fbm(vec2(q.x*.34,q.y*1.05+.05)+vec2(tt*.6,0.),2)-v)*20.;sheet*=1.35*smoothstep(.12,.62,st);
    float ray=.30+1.25*smoothstep(.25,.8,wv(vec2(q.x*7.5+tt*9.,q.y*1.1)))*(.5+.7*wv(vec2(q.x*23.-tt*14.,2.)));
    float up=smoothstep(0.,.045,f)*exp(-f*mix(5.2,2.6,wv(q*1.4+7.)));vec3 hue=mix(vec3(.10,1.,.42),vec3(.42,.20,.95),smoothstep(.12,.62,f));hue=mix(vec3(.75,.28,.50),hue,smoothstep(0.,.05,f));
    S+=hue*sheet*ray*up;}
  return S/44.*smoothstep(.015,.16,d.y)*(.35+.9*fbm(d.xz/(d.y+.1)*.35+tt,3));}
void main(){vec4 a=IVP*vec4(uv*2.-1.,1.,1.),b=IVP*vec4(uv*2.-1.,-1.,1.);vec3 rd=normalize(a.xyz/a.w-b.xyz/b.w);
  vec3 d=rd;if(d.y<0.)d=normalize(vec3(d.x,-d.y*.15,d.z));vec3 c=skyL(d);
  if(full>.5){
    /* stars: points in cells on a sphere, few bright and many faint, trembling near the ground */
    if(night>.001){vec3 q=d*170.;vec3 i=floor(q);float s=0.;vec3 sc=vec3(0.);for(int k=0;k<2;k++){vec3 qq=d*(k==0?95.:210.);vec3 ii=floor(qq);for(int e=0;e<8;e++){vec3 g=ii+vec3(e&1,(e>>1)&1,e>>2)*sign(fract(qq)-.5);vec3 h=hash3(g+float(k)*77.);if(h.x<(k==0?.045:.085)){vec3 pp=normalize(g+.2+.6*hash3(g+31.));float r=acos(min(dot(pp,d),1.));float m=pow(h.y,5.)*(k==0?3.2:.8)+.10;float w=.00055+.00030*m;float tw=1.+.35*(1.-d.y)*sin(time*(5.+9.*h.z)+h.x*900.);sc+=m*tw*exp(-r*r/(w*w))*mix(vec3(.72,.84,1.25),vec3(1.25,.95,.70),h.z*h.z);}}}
      vec3 mw=normalize(vec3(.45,.35,.82));float bd=dot(d,mw);float mk=exp(-bd*bd*22.)*(.35+.9*textureLod(V3,d*1.3,0.).a*textureLod(V3,d*3.1,0.).r);sc+=vec3(.75,.82,1.)*mk*.045;
      c+=sc*.020*night*smoothstep(-.01,.22,d.y);}
    float ms=acos(clamp(dot(d,sunD),-1.,1.));c+=(fluff>0.?sunC*((1.-smoothstep(.0030,.0085,ms))*60.+2.2*exp(-ms*95.)+.42*exp(-ms*19.)):sunC*(1.-smoothstep(.0050,.0058,ms))*380.)*step(-.02,sunD.y)*step(dot(sunD,moonD),.999);
    /* larger than life, as a long lens would have it */
    /* drawn round wherever it stands: a wide lens would pull it into an egg near a corner */
    {vec3 r=normalize(cross(moonD,vec3(0.,1.,0.))),u=cross(r,moonD);vec3 X=vec3(VP[0].x,VP[1].x,VP[2].x),Y=vec3(VP[0].y,VP[1].y,VP[2].y),Z=vec3(VP[0].w,VP[1].w,VP[2].w);float fx=length(Z)/length(X-Z*dot(X,Z)/dot(Z,Z)),fy=length(Z)/length(Y-Z*dot(Y,Z)/dot(Z,Z));
#define onS(v) (vec2(dot(X,v)*fx,dot(Y,v)*fy)/max(dot(Z,v),1e-4))
     vec2 mc=onS(moonD),mu_=normalize(onS(normalize(moonD+u*.01))-mc),md=dot(d,Z)>0.&&dot(moonD,Z)>.05?onS(d)-mc:vec2(9.);vec2 m=vec2(dot(md,vec2(mu_.y,-mu_.x)),dot(md,mu_))/moonR;float mr=length(m);if(dot(d,moonD)>0.){float in_=1.-smoothstep(.965,1.,mr);vec3 mn_=textureLod(MN,m*.485+.5,0.).rgb*vec3(1.,.97,.9)*.34*night;if(night<=0.)in_=0.;c=mix(c,fluff>0.?c*.35+mn_:mn_,in_);c+=vec3(.55,.68,1.)*night*(.0035*exp(-mr*.55)+.0009*exp(-mr*.11));}}
    c+=fallen(d,meA,meB)+fallen(d,meC,meD);}
  if(aur>0.&&d.y>.015)c+=lights(d)*aur;
  /* ice high above everything, combed by the wind */
  if(cirr>0.&&d.y>.02){vec2 x=d.xz/d.y*7.;x=mat2(.82,.57,-.57,.82)*x;x+=.9*vec2(fbm(x*.21,3),fbm(x*.21+9.,3));float a=fbm(x*vec2(.42,1.9),5),b=fbm(x*vec2(.12,.20)+31.,3);float m=smoothstep(.46,.80,a)*smoothstep(.38,.62,b)*cirr*smoothstep(.02,.16,d.y);float mu=dot(d,sunD);c+=(sunC*(.030+.10*pow(max(mu,0.),8.))+aUp*.30)*m;}
  vec4 k=clouds(eye,rd,fract(jit.z+hash3(vec3(gl_FragCoord.xy,3.)).x),steps);
  put(c*k.a+k.rgb);}`],
  land: [HEAD + NOISE + BAKED + FRAME + `in vec2 a;uniform vec4 pl;out vec3 w;void main(){vec2 p=floor(eye.xz*4.)/4.+a;w=vec3(p.x,lie(p).x,p.y);/* far off, the plain lies flat and its channels are drawn on it, or their banks would show as saw teeth */if(pl.x>0.){vec2 q=max(abs(p)-vec2(9.,3.5)*pl.x-pl.y*2.,0.);w.y=mix(w.y,.36,smoothstep(18.,40.,length(vec3(p.x,0.,p.y)-eye))*smoothstep(4.,0.,length(q)));}gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + LAND + BAKED + SKY + LIT + FRAME + GROWS + SHOW + `in vec3 w;uniform vec4 soil;uniform float snowL;
void main(){if(clip>.5&&w.y<-.05)discard;vec4 L=lie(w.xz);float t=length(w-eye);vec3 n=normalize(vec3(L.y,1.,L.z));
  float g1=wv(w.xz*.9),g2=wv(w.xz*4.7),g3=wv(w.xz*19.);
  float e=.02+.0015*t;vec2 dn=vec2(wv((w.xz+vec2(e,0.))*6.)-wv((w.xz-vec2(e,0.))*6.),wv((w.xz+vec2(0.,e))*6.)-wv((w.xz-vec2(0.,e))*6.))/(2.*e)*.05*exp(-t*.02);n=normalize(n-vec3(dn.x,0.,dn.y));
  /* the plain near by: broken earth, crumb upon clod, with dark between */
  float crumb=1.;if(pl.x>0.&&t<70.){float nr=smoothstep(70.,14.,t)*smoothstep(20.,7.,eye.y)*(plOut(w.xz)<=0.&&plLvl(w.xz)<1.5||plEdge(w.xz)<pl.y*2.4?1.:.25),oc=1.;vec2 dq=vec2(0.);n=normalize(mix(n,vec3(0.,1.,0.),nr*.55));/* each clod is a rounded thing with an edge, lying on the one below */
    for(int i=0;i<4;i++){float fq=i==0?2.2:i==1?5.7:i==2?15.:41.;float nk=smoothstep(110./fq,30./fq,t);if(nk<=0.)continue;vec2 x=w.xz*fq+float(i)*17.3+.5*vec2(wv(w.xz*fq*.5),wv(w.xz*fq*.5+40.)),c=floor(x);float best=9.;vec2 bd=vec2(0.);float bh=0.;
      for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=c+vec2(a,b);vec3 h=hash3(vec3(g,float(i)+61.));vec2 v=x-g-h.xy;float d=dot(v,v)/(.25+.75*h.z);if(d<best){best=d;bd=v;bh=h.z;}}
      float r=sqrt(best);float up=smoothstep(.95,.15,r);dq+=bd*(1.1+.7*bh)*smoothstep(1.05,.55,r)*nk*(i==0?.30:i==1?.42:i==2?.42:.30);oc*=mix(1.,.62+.45*up+.12*bh,nk*(i==0?.5:.85));}
    n=normalize(n+vec3(dq.x,0.,dq.y)*nr);crumb=mix(1.,oc*1.15,nr);}
  vec4 v=grows(w.xz,L.x);
  vec3 earth=mix(vec3(.105,.068,.040),vec3(.185,.130,.080),g1*.6+g2*.4);earth=mix(earth,soil.rgb,soil.w);
  float big=fbm(w.xz*.018+3.,3);vec3 green=mix(vec3(.034,.056,.014),vec3(.086,.104,.030),.35*g1+.65*smoothstep(.3,.7,big));green=mix(green,vec3(.165,.140,.060),v.w*.75);
  /* grass seen from afar is the light on its tips */
  float far=smoothstep(12.,60.,t);vec3 c=mix(earth,mix(green*.42,green,far),clamp(v.x*3.,0.,1.)*(1.-soil.w*.6));
  c=mix(c,mix(vec3(.55,.045,.018),vec3(.62,.60,.50),step(.5,g3)),far*clamp(v.y,0.,1.)*.20*smoothstep(.45,.8,g2));
  if(fieldK>0.){vec4 k=plot(w.xz);if(k.w>.01){float s=k.x;vec3 cr=s<.22?vec3(.050,.095,.022):s<.40?vec3(.265,.200,.078):s<.55?vec3(.120,.078,.048):s<.75?vec3(.058,.082,.026):green;if(pl.x>0.){float l=plLvl(w.xz);cr=l<.5?vec3(.088,.056,.036):l<1.5?mix(vec3(.088,.060,.036),vec3(.060,.082,.024),.45+.4*g2):l<2.5?vec3(.115,.120,.036):l<3.5?vec3(.262,.182,.062):vec3(.400,.300,.120);if(l>1.5&&grow<1.){vec3 yg=mix(vec3(.050,.092,.018),vec3(.088,.130,.030),g1);yg=mix(mix(vec3(.088,.060,.036),yg,.55),yg,smoothstep(.15,.45,grow));cr=mix(yg,cr,smoothstep(.55,1.,grow));}}cr*=.85+.3*g1;cr*=crumb;
      float per=pl.x>0.?.75:s<.55&&s>.40?.8:s<.75&&s>.55?1.5:.45;float rw=smoothstep(.2,.8,abs(fract(k.z/per)-.5)*2.);cr=mix(cr,cr*mix(.55,1.18,rw),exp(-t*(per>1.?.004:.012)));
      vec3 ed=mix(vec3(.030,.048,.018),vec3(.20,.155,.105),step(.7,k.y)*step(k.y,1.15));cr=mix(ed,cr,smoothstep(1.05,1.35,k.y));c=mix(c,cr,k.w*mix(.45,1.,far));}}
  if(pl.x>0.){float rd_=roadK(w.xz);if(rd_>0.){float tr=abs(abs(w.z+98.)-.85)-.28;vec3 dc=mix(vec3(.215,.150,.098),vec3(.330,.245,.165),.6*g1+.4*g2)*(.86+.28*g3);dc*=mix(1.18,1.,smoothstep(.0,.35,tr+.2*(g2-.5)));vec2 pq=w.xz*9.;vec3 ph_=hash3(vec3(floor(pq),8.));float pe_=smoothstep(.34,.2,length(fract(pq)-.5+(ph_.xy-.5)*.4))*step(.82,ph_.z);dc=mix(dc,vec3(.34,.30,.25)*(.6+.6*ph_.x),pe_*exp(-t*.05));dc=mix(dc,mix(green,earth,.4),.55*smoothstep(.35,.0,abs(w.z+98.))*smoothstep(.45,.6,g2));c=mix(c,dc,rd_);}}
  /* scattered trees far off, too many to grow one by one */
  float wood=smoothstep(180.,320.,t)*smoothstep(.50,.62,fbm(w.xz*.012,3))*smoothstep(.62,.85,n.y);if(pl.x>0.)wood*=smoothstep(10.,120.,plOut(w.xz));c=mix(c,vec3(.020,.032,.012)*(.6+.8*wv(w.xz*.35)),wood*(1.-soil.w)*.9);
  float rk=smoothstep(.90,.72,n.y+.10*(fbm(w.xz*.03,3)-.5))+smoothstep(180.,360.,w.y)*.75;
  if(t>150.&&rk>.02){/* the grain of the rock: gullies that run down the slope, and beds that cross it */
    vec2 q=vec2(dot(w.xz,normalize(vec2(-L.z,L.y)+1e-4))*.045,w.y*.012);float a=fbm(q*vec2(1.,.4)*1.3,3),b=fbm(vec2(w.y*.035+wv(w.xz*.004)*3.,w.x*.002),3);float fq=.0085;vec2 e2=vec2(9.,0.);vec2 gd=vec2(fbm((w.xz+e2)*fq,4)-fbm((w.xz-e2)*fq,4),fbm((w.xz+e2.yx)*fq,4)-fbm((w.xz-e2.yx)*fq,4))/18.;n=normalize(n-vec3(gd.x,0.,gd.y)*22.*min(rk,1.));c*=.62+.38*a+.38*b;}
  c=mix(c,mix(vec3(.16,.135,.115),vec3(.27,.235,.20),fbm(w.xz*vec2(.05),3))*(.8+.4*fbm(vec2(w.x+w.z,w.y*3.)*.04,3)),clamp(rk,0.,1.));
  /* above the plain's masjid the steep bank is terraced: low walls of field stone, a strip of green on each */
  if(pl.x>0.&&rk>.02&&w.y<46.){float at_=smoothstep(82.,60.,pad(w.xz))*clamp(rk*1.7-.1,0.,1.);if(at_>0.){float tz=w.y/2.1+1.1*(wv(vec2(w.z*.031,3.))-.5)+.25*(wv(vec2(w.z*.11,8.))-.5),f=fract(tz),row=floor(tz);float px_=t*.0006;
    vec2 sq=vec2(w.z/.95+row*.37+.4*wv(vec2(w.z*.6,row*3.)),f*7.);sq.x+=floor(sq.y)*.43;vec3 hs=hash3(vec3(floor(sq),row));vec2 fs=abs(fract(sq)-.5);float jt=mix(1.,.62+.38*smoothstep(.5,.40,max(fs.x,fs.y)),exp(-px_*2.));
    float st=smoothstep(.0,.05,f)*smoothstep(.60,.55,f);vec3 sc=mix(vec3(.235,.182,.126),vec3(.345,.282,.205),hs.x*.7+.3*wv(vec2(w.z*.21,w.y*.9)))*jt*(.80+.30*wv(vec2(w.z*.07,row*5.)));
    float bu=smoothstep(.27,.50,wv(vec2(w.z*.62+row*7.,row*3.1+f*2.))*.7+.3*wv(vec2(w.z*2.3,row*9.+f*5.)));vec3 gc=mix(mix(vec3(.150,.112,.066),vec3(.120,.125,.050),g1),mix(vec3(.030,.052,.018),vec3(.066,.090,.034),wv(vec2(w.z*1.7,w.y*3.))),bu);
    vec3 c2=mix(gc,sc,st)*mix(1.,.45,smoothstep(.10,.0,f)*(1.-st*.3));vec2 hd=normalize(vec2(L.y,L.z)+1e-4);n=normalize(mix(n,mix(normalize(vec3(hd.x*.5,1.,hd.y*.5)+(bu-.5)*vec3(hd.x,0.,hd.y)*.4),normalize(vec3(hd.x,.30,hd.y)),st),at_));c=mix(c,c2,at_);}}
  float sn=max(snowL,smoothstep(300.,420.,w.y+60.*(g1-.5)+40.*fbm(w.xz*.006,3)));c=mix(c,vec3(.80,.84,.90),sn*smoothstep(.62,.80,n.y+.1*(g2-.5)));
  /* wet at the river's edge, and pebbles */
  float we=smoothstep(.42,.02,w.y)*(1.-clamp(v.x*2.,0.,1.));vec2 pb=mat2(.83,.56,-.56,.83)*w.xz*7.+1.2*vec2(g2,wv(w.xz*4.7+9.));vec3 hb=hash3(vec3(floor(pb),4.));float pr=.10+.26*hb.x*hb.x;float peb=smoothstep(pr+.08,pr-.02,length((fract(pb)-.5+(.8-2.*pr)*(hb.xy-.5))*vec2(1.,.8+.5*hb.z)))*step(.45,hb.z)*(1.-snowL);c=mix(c,mix(vec3(.12,.10,.085),vec3(.25,.22,.19),hb.x),peb*we*exp(-t*.03));c*=mix(1.,.45,max(we,wetL*.6));
  /* the court about the masjid */
  float pd=pad(w.xz);if(pd<3.){vec2 q=w.xz*1.25;vec2 f=abs(fract(q)-.5);float j=smoothstep(.485,.46,max(f.x,f.y));vec3 st=soil.w>.5?soil.rgb*1.2:vec3(.31,.262,.205);vec3 pv=st*(.62+.38*j)*(.74+.4*hash3(vec3(floor(q),2.)).x)*(.84+.3*g2)*(.9+.2*g3);
    vec2 m=w.xz-M0.xz-vec2(2.1,0.);float bed=garden(w.xz);/* beds of green either side of the way to the door, edged in stone */
    float ed=smoothstep(.0,.12,bed)*smoothstep(.42,.30,bed);pv=mix(pv,st*1.35,ed);pv=mix(pv,mix(vec3(.045,.072,.020),vec3(.075,.095,.028),g2),smoothstep(.36,.46,bed));
    if(snowL>0.){/* snow lies here too: it takes the lawns first, and leaves the stone in patches as it melts */float cv=smoothstep(0.,.30,snowL*1.45-.95*fbm(w.xz*.55,3)-.12*(1.-smoothstep(.1,.4,bed)));pv=mix(pv,vec3(.80,.84,.90)*(.93+.10*g2),cv);}
    c=mix(c,pv,smoothstep(.35,.05,pd+.25*(g2-.5)));n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(1.,-1.,pd)*.9));}
  if(w.y<0.){c*=mix(vec3(1.),vec3(.42,.50,.40),min(1.,-w.y));}
  float sh=shade(w+n*.03)*cloudShade(w);float ao=mix(.42,1.,smoothstep(0.,.9,1.-clamp(v.x*2.4,0.,1.)*(1.-far)));
  vec3 col=c/PI*sunC*max(dot(n,sunD),0.)*sh;
  /* light through the grass when it stands against the sun */
  vec3 V=normalize(eye-w);col+=c*sunC*sh*pow(max(dot(-V,sunD),0.),4.)*.34*far*clamp(v.x*2.,0.,1.);
  float wg=wetL*mix(.06,1.,exp(-t*t*.00035))*smoothstep(.80,.97,n.y);/* wet ground gleams close by; far off it is only darker */
  if(wg+we>0.){/* wet mud shines softly, in grains; it is not a row of little mirrors */vec3 nr=normalize(mix(n,normalize(vec3(L.y,1.,L.z)),.85*we));vec3 r=reflect(-V,nr);r.y=abs(r.y);float fr=.03+.97*pow(1.-max(dot(nr,V),0.),5.);fr=mix(fr,min(fr,.30)*(.45+.7*g3+.35*wv(w.xz*41.)),we);col+=skyL(r)*fr*.35*max(wg*.7,we*.6);}
  /* the court's lamps. Beside them it is one light; from high above each has its own pool */
  float high=smoothstep(20.,64.,eye.y),pool=1.;if(high>0.){float s=0.;vec2 g=(w.xz-M0.xz)/13.;for(int e=0;e<9;e++){vec2 i=floor(g)+vec2(e%3,e/3)-1.;vec3 h=hash3(vec3(i,77.));vec2 d=(g-i-.5-(h.xy-.5)*.7)*13.;s+=(.35+.9*h.z)*exp(-dot(d,d)/16.);}
    /* and most of it lies by the walls of the masjid itself, which is what is lit */
    s=s*.75+.9*exp(-length((w.xz-M0.xz-vec2(0.,-6.))*vec2(1.,.8))*.10);pool=mix(1.,.10+s,high);}
  col+=lampC*c*.9*pool*exp(-max(pd,0.)*.16)*mix(smoothstep(8.,-2.,pd-4.),smoothstep(9.,-12.,pd),high);
  if(pl.x>0.){float wk=smoothstep(18.,40.,t);if(wk>0.&&plOut(w.xz)<=.5){float pe=plEdge(w.xz)+.22*(wv(w.xz*.9)-.5),fw=.10+.0011*t;float wa=smoothstep(pl.y*.98+fw,pl.y*.98-fw,pe)*wk;if(wa>0.){float q_=1./(1.+t*.010);vec2 wn_=(vec2(wv(w.xz*vec2(1.7,2.6)+time*.5),wv(w.xz*vec2(2.4,1.6)+7.-time*.4))-.5)*.10*q_;vec3 nw=normalize(vec3(wn_.x,1.,wn_.y));vec3 r=reflect(-V,nw);r.y=abs(r.y)+.10;r=normalize(r);float fr=.02+.60*pow(1.-max(dot(nw,V),0.),5.);
    vec3 wc=mix(vec3(.030,.040,.030)*(sunC*max(sunD.y,0.)*.3+amb(vec3(0.,1.,0.))),skyL(r),fr);wc+=sunC*sh*pow(max(dot(nw,normalize(V+sunD)),0.),700.)*fr*22.*step(0.,sunD.y);wc*=mix(.22,.72,smoothstep(2.,12.,eye.y));col=mix(col,wc,wa);c=mix(c,vec3(0.),wa);}}}
  emit(col,c,n,ao);}`],
  grass: [HEAD + NOISE + LAND + BAKED + FRAME + WIND + GROWS + `in vec2 a;uniform vec4 ring;/* cell, across, nearest, how broad */uniform float reed,inner;/* the square already drawn finely */uniform vec4 press;/* a thing lying in it */out vec3 w,n;out vec4 k;
void main(){int id=gl_InstanceID,N=int(ring.y);vec2 c=vec2(id%N,id/N)-ring.y*.5;gl_Position=vec4(2.,2.,2.,1.);w=n=vec3(0.);k=vec4(0.);if(all(lessThan(abs(c+.5),vec2(inner))))return;float out_=max(abs(c.x),abs(c.y))/(ring.y*.5);c+=floor(eye.xz/ring.x);vec3 h=hash3(vec3(c,1.+reed*5.)),h2=hash3(vec3(c,2.+reed*5.));/* on the plain, seen from above, each ring of blades thins away before its end, and the finest is let go as we climb */if(pl.x>0.&&fract(h.x*7.31+h.y*3.7)<smoothstep(.45,1.,out_)+(ring.x<.1?smoothstep(5.,20.,eye.y):ring.x<.3?smoothstep(24.,60.,eye.y):smoothstep(12.,34.,eye.y)))return;vec2 r=(c+h.xy)*ring.x;float d=length(r-eye.xz);
  vec4 cp=VP*vec4(r.x,pl.x>0.?min(eye.y-.4,.8):eye.y-.4,r.y,1.);gl_Position=vec4(2.,2.,2.,1.);w=n=vec3(0.);k=vec4(0.);
  if(d<ring.z*(.9+.2*h.z)*(pl.x>0.?1.-smoothstep(4.,15.,eye.y):1.)||cp.z<-3.||abs(cp.x)>abs(cp.w)*1.12+1.5)return;
  float g0=lie(r).x;vec2 part=vec2(0.);if(press.w>0.){vec2 q=r-press.xz;float dd=length(q)+1e-5,low=smoothstep(press.w*5.,press.w*1.6,press.y-g0);r+=q/dd*max(press.w*.96-dd,0.)*low;part=q/dd*low*smoothstep(press.w*2.6,press.w,dd);}
  vec4 v=grows(r,g0);float H=reed>.5?(v.z>h.z?2.1+1.3*h2.x:0.):v.x*(.55+.75*h.z);if(H<.03)return;
  float ripe=pl.x>0.&&reed<.5?smoothstep(.62,.82,v.w):0.;float seedy=reed<.5&&h2.z>mix(.90,.40,ripe)?1.:0.;H*=mix(1.+.45*seedy,seedy>.5?1.28+.2*h2.y:.70,ripe);
  float an=h2.x*6.283,g=gust(r);vec2 f=vec2(cos(an),sin(an));vec2 bend=f*(.16+.34*h2.y)+wd.xy*wd.z*(.25+1.5*g)*(reed>.5?.45:1.);
  float flut=sin(wd.w*(5.+3.*h.x)+h.y*40.)*.05*wd.z;bend+=vec2(-f.y,f.x)*flut;if(ripe>0.)bend=mix(bend,wd.xy*wd.z*(.2+1.3*g)+f*(seedy>.5?.10+.16*h.x:.35+.5*h.x),ripe);bend=mix(bend,part*.75,min(length(part),1.)*.45);
  float bl=length(bend);float lift=1./sqrt(1.+bl*bl*.9);float t=a.y;vec2 xz=bend*t*t*H*lift;float y=H*lift*t*(1.-.12*bl*t);
  float wdt=ring.w*(.7+.6*h2.y)*(reed>.5?3.2:1.)*(seedy>.5?(t<.66?.34:.34*(1.-(t-.66)/.34)+.78*pow(max(sin(PI*pow((t-.66)/.34,.72)),0.),.8)):(1.-t*t*.96));if(ripe>0.){if(seedy>.5&&t>.66)wdt*=1.+1.7*ripe;else wdt*=mix(1.,.62,ripe);}
  /* a ripe ear is heavy: it hangs over */if(ripe>0.&&seedy>.5){float o_=pow(max(t-.52,0.)/.48,1.7)*ripe;xz+=normalize(bend+1e-4)*o_*H*.16*(.5+h.z);y-=o_*H*.13*(.4+h.z);}
  /* turned a little to the eye, so none is lost edge on */
  vec2 e=normalize(eye.xz-r+1e-4),s=vec2(-f.y,f.x);s=normalize(mix(s,vec2(-e.y,e.x)*sign(dot(s,vec2(-e.y,e.x))),.45));
  w=vec3(r.x+xz.x+s.x*a.x*wdt,g0-.02+y,r.y+xz.y+s.y*a.x*wdt);vec3 tg=normalize(vec3(bend.x*2.*t,1.,bend.y*2.*t));n=normalize(cross(vec3(s.x,0.,s.y),tg)+vec3(s.x,0.,s.y)*a.x*.7);
  k=vec4(t,clamp(v.w*.7+.55*(h2.z-.5)+seedy*(.18+.42*smoothstep(.4,.7,t)),0.,1.),h.x,seedy>.5?3.+a.x:0.);gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + SHOW + `in vec3 w,n;in vec4 k;uniform vec3 eye;uniform vec4 pl;uniform float snowL;void main(){vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;
  float big=fbm(w.xz*.018+3.,3);vec3 c=mix(vec3(.030,.056,.015),vec3(.092,.118,.030),.45*k.z+.55*smoothstep(.3,.7,big));if(pl.x>0.)c=mix(vec3(.040,.088,.014),vec3(.115,.175,.032),.6*k.z+.4*big);c=mix(c,vec3(.235,.190,.090),k.y*k.y);float rp=pl.x>0.?smoothstep(.42,.85,k.y):0.;if(rp>0.){vec3 st=mix(vec3(.225,.140,.052),vec3(.330,.235,.100),k.z);vec3 er=mix(vec3(.390,.250,.100),vec3(.560,.420,.215),fract(k.z*7.3));c=mix(c,k.w>1.&&k.x>.66?er:st,rp)*mix(1.,.72+.56*big,rp);}c*=mix(.42,1.20,k.x);
  /* an ear of grass: the grains lie along it in two rows, each a little proud of the next */
  if(k.w>1.&&k.x>.66){float u=(k.x-.66)/.34,s=k.w-3.;if(pl.x>0.&&k.y>.62){/* ripe wheat: grains close on the stem, and a long hair from each */s*=2.5;if(abs(s)>1.){if(abs(fract(u*8.-abs(s)*.95+step(0.,s)*.5)-.5)>.085)discard;c*=1.25;s=.0;}}float ph=fract(u*10.+abs(s)*-.8+step(0.,s)*.5);if(abs(s)>mix(1.,.5,ph))discard;c*=mix(1.15,.55,ph)*(.7+.3*smoothstep(0.,.25,abs(s)));}
  c=mix(c,vec3(.8,.84,.9),snowL*smoothstep(.2,.7,k.x));
  float ao=mix(.10,1.,smoothstep(0.,.85,k.x));float sh=shade(w)*cloudShade(w);/* deep in ripe corn little light comes down */if(rp>0.){float in_=smoothstep(.38,.92,k.w>1.?k.x:k.x*.66);sh*=mix(1.,mix(.05,1.,in_),rp);ao*=mix(1.,mix(.25,1.,in_),rp);}vec3 nn=normalize(mix(N,vec3(0.,1.,0.),.45));
  float df=max(dot(nn,sunD),0.)*.75+.12,tr=max(dot(-N,sunD),0.)*.7+pow(max(dot(-V,sunD),0.),3.)*1.5;
  vec3 col=c/PI*(sunC*sh*(df+tr*vec3(.95,1.05,.50)*.8)*mix(.35,1.,k.x));
  vec3 H=normalize(V+sunD);col+=sunC*sh*pow(max(dot(N,H),0.),46.)*.055*k.x+skyL(reflect(-V,nn))*.035*k.x*(1.+wetL*3.)*pow(1.-max(dot(nn,V),0.),2.);
  emit(col,c,nn,mix(ao,1.,.35*gi));}`],
  flower: [HEAD + NOISE + LAND + BAKED + FRAME + WIND + GROWS + `in vec4 a;/* around, along, part, side */uniform vec2 ring;uniform float inner,fine;out vec3 w,n;out vec4 k;
void main(){int id=gl_InstanceID,N=int(ring.y);vec2 c=vec2(id%N,id/N)-ring.y*.5;gl_Position=vec4(2.,2.,2.,1.);w=n=vec3(0.);k=vec4(0.);if(all(lessThan(abs(c+.5),vec2(inner))))return;c+=floor(eye.xz/ring.x);vec3 h=hash3(vec3(c,11.)),h2=hash3(vec3(c,12.)),h3_=hash3(vec3(c,13.));vec2 r=(c+h.xy)*ring.x;gl_Position=vec4(2.,2.,2.,1.);w=n=vec3(0.);k=vec4(0.);
  vec4 cp=VP*vec4(r.x,eye.y-.3,r.y,1.);if(cp.z<-1.||abs(cp.x)>abs(cp.w)*1.1+1.)return;
  float g0=lie(r).x;vec4 v=grows(r,g0);if(v.y*.62<h.z||v.x<.08)return;
  float kind=wv(r*.045+80.)+.35*(h2.z-.5)>.5?0.:h2.z>.35?1.:2.;/* poppy, daisy, cornflower */
  bool ray=a.z>1.1&&a.z<1.5,daisy=kind>.5&&kind<1.5;if(ray&&!daisy)return;if(fine>.5&&daisy&&a.z>.5&&a.z<1.1)return;
  float H=v.x*(1.05+.45*h2.x)+.06;vec2 f=vec2(cos(h2.y*6.28),sin(h2.y*6.28));float g=gust(r);vec2 bend=f*.18+wd.xy*wd.z*(.2+1.35*g)+vec2(sin(wd.w*4.1+h.x*30.),cos(wd.w*3.7+h.y*30.))*.04*wd.z;
  vec3 top=vec3(r.x+bend.x*H*.8,g0+H*(1.-.25*dot(bend,bend)),r.y+bend.y*H*.8);
  if(a.z<.5){float t=a.y;vec2 e=normalize(eye.xz-r);w=mix(vec3(r.x,g0,r.y),top,vec3(t*t,t,t*t))+vec3(-e.y,0.,e.x)*a.x*.0022;n=vec3(e.x,.3,e.y);k=vec4(3.,t,h.x,0.);}
  else{vec3 up=normalize(vec3(bend.x*.9+f.x*.35,1.,bend.y*.9+f.y*.35)),tx=normalize(cross(up,vec3(0.,0.,1.))),ty=cross(up,tx);
    float R=(kind<.5?.042:kind<1.5?.021:.019)*(.8+.5*h3_.x);float an=a.x+h.x*6.28;float cup=kind<.5?mix(.95,.30,h3_.y):.10;
    /* the edge of a petal is round, a poppy's a little torn */
    float l=a.y*(1.-(kind<.5?.11:.20)*a.w*a.w-(kind<.5?.030*sin(a.w*7.+a.x*5.+h.y*9.)+.014*sin(a.w*19.+a.x*3.):0.));
    float wd2=kind<.5?1.02:ray?.20:.36;if(ray)R*=1.-.10*fract(a.x*3.7+h.x*5.);an+=a.w*wd2*(kind<.5?.72*sin(min(l*1.35,1.)*1.9):.55*sqrt(max(l*(1.12-l),0.))*1.5);
    float cr=kind<.5?.08*sin(a.x*9.+l*7.+a.w*3.):0.;vec3 rad=cos(an)*tx+sin(an)*ty;w=top+rad*R*l*cos(cup*l*1.3)+up*R*(l*l*cup*1.15+cr*l);
    n=normalize(up*cos(cup*l*1.6)-rad*sin(cup*l*1.6));if(kind<.5)n=normalize(n+(ty*cos(an)-tx*sin(an))*(.20*cos(a.w*8.+a.x*5.)+.10*cos(a.w*21.+l*4.))*l);if(a.z>1.5){w=top+rad*R*.24*a.y+up*R*(.10+.10*(1.-a.y));n=up;}
    k=vec4(kind+(a.z>1.5?10.:0.),l,h3_.z,a.w);}
  gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + SHOW + `in vec3 w,n;in vec4 k;uniform vec3 eye;void main(){vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;vec3 c;float tr=.6;
  if(k.x>9.){c=k.x<10.5?vec3(.018,.014,.016):vec3(.62,.36,.03);tr=0.;}else if(k.x>2.5)c=vec3(.070,.105,.028)*(.4+.8*k.y);
  else if(k.x<.5)c=mix(vec3(.030,.004,.006),mix(vec3(.62,.040,.012),vec3(.72,.085,.020),k.z),smoothstep(.12,.34,k.y))*(.88+.12*sin(k.w*26.+k.z*9.)*smoothstep(1.,.3,k.y))*mix(.80,1.08,k.y);else if(k.x<1.5)c=vec3(.74,.73,.68)*(.90+.10*cos(k.w*9.))*mix(.78,1.04,k.y);else c=mix(vec3(.10,.10,.42),vec3(.17,.20,.62),k.z);
  float sh=shade(w)*cloudShade(w);vec3 col=c/PI*(sunC*sh*(max(dot(N,sunD),0.)+tr*max(dot(-N,sunD),0.)+tr*.8*pow(max(dot(-V,sunD),0.),3.)));emit(col,c,N,1.);}`],
  tree: [HEAD + NOISE + BAKED + FRAME + WIND + `in vec4 a;/* place, and how far it can move */in vec4 b;/* normal, what it is */in vec4 at;/* x z size turn */uniform mat4 SV;uniform float isCast,time;out vec3 w,n;out vec3 k;
void main(){float c=cos(at.w),s=sin(at.w);mat2 R=mat2(c,s,-s,c);vec3 p=a.xyz;p.xz=R*p.xz;n=b.xyz;n.xz=R*n.xz;p*=at.z;vec2 g2=at.xy;float g0=lie(g2).x;
  float g=gust(g2+p.xz*.4),y=max(p.y,0.);float sway=wd.z*(.25+1.2*g)*.0085*y*y+sin(wd.w*1.3+at.w*7.)*.0016*y*y*wd.z;
  float fl=max(a.w,0.);vec3 fq=vec3(sin(wd.w*(3.1+b.w)+a.x*3.+a.z*2.),sin(wd.w*3.9+a.z*3.1+a.y),sin(wd.w*2.7+a.y*2.+a.x));
  p.xz+=wd.xy*(sway+fl*wd.z*(.10+.75*g));p.y-=fl*wd.z*(.04+.28*g);p+=fq*fl*(.012+.085*wd.z);
  w=vec3(g2.x+p.x,g0-.06+p.y,g2.y+p.z);k=vec3(b.w,fract(at.w*3.7+a.y*.01),y/6.);gl_Position=(isCast>.5?SV:VP)*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + FRAME + SHOW + `in vec3 w,n;in vec3 k;uniform float isCast,snowL,bare,bud;uniform vec3 leafC,barkC;uniform float thru;void main(){if(k.x<1.&&bare>0.&&fract(k.x*61.7+k.y*7.3)<bare)discard;if(isCast>.5){o=vec4(1.);return;}if(clip>.5&&w.y<-.05)discard;vec3 V=normalize(eye-w),N=normalize(n);
  bool lf=k.x<1.;if(lf&&dot(N,V)<0.)N=-N;vec3 c=lf?leafC*mix(.62,1.30,k.x)*mix(vec3(1.),vec3(1.12,1.02,.72),k.y*.5):barkC*(.62+.6*wv(vec2(atan(n.z,n.x)*5.,w.y*9.)))*(k.x>1.5?1.35:1.);
  /* a palm's trunk: the scar of every frond it has dropped runs round it, and fine cracks run up it */
  if(k.x>1.1&&k.x<1.3){float an=atan(n.z,n.x),hy=k.z*6.,q=hy*10.5+.55*wv(vec2(an*1.3+9.,hy*2.3)),f=fract(q),st=hash3(vec3(floor(q),k.y,3.)).x;float near=smoothstep(26.,7.,length(eye-w)),scar=smoothstep(.16,.02,abs(f-.5));
    float crack=smoothstep(.56,.80,wv(vec2(an*17.,hy*3.1)));N=normalize(N+vec3(0.,1.,0.)*(smoothstep(.36,.5,f)-smoothstep(.5,.66,f))*-.55*near+vec3(-n.z,0.,n.x)*(wv(vec2(an*17.+.4,hy*3.1))-wv(vec2(an*17.-.4,hy*3.1)))*.9*near);
    c=barkC*mix(vec3(1.),vec3(1.10,1.0,.93),st)*(.80+.42*st)*(.72+.5*wv(vec2(an*5.,hy*7.)))*mix(1.,.42,scar*near)*mix(1.,.62,crack*near);c=mix(c,vec3(.30,.30,.27),.55*smoothstep(.60,.78,wv(vec2(an*2.6+4.,hy*1.7)+k.y*31.)));}
  if(k.x>2.5)c=vec3(.42,.20,.045);if(lf&&bud>0.){float pk=fract(k.x*37.1+k.y*11.);c=mix(c,mix(vec3(.80,.50,.56),vec3(.92,.80,.80),pk)*mix(.72,1.,k.x),bud*step(pk*.22,bud*.9));}vec3 lc=c;
  if(snowL>0.)c=mix(c,vec3(.8,.84,.9),snowL*smoothstep(.15,.6,N.y));
  float sh=shade(w+N*.02)*cloudShade(w);vec3 col=c/PI*(sunC*sh*max(dot(N,sunD),0.));float op=lf?mix(.42,1.,k.x):.8;
  if(lf){col+=lc*vec3(1.05,1.15,.45)/PI*sunC*sh*thru*(.50*max(dot(-N,sunD),0.)+.75*pow(max(dot(-V,sunD),0.),5.));vec3 H=normalize(V+sunD);col+=sunC*sh*pow(max(dot(N,H),0.),38.)*.008;/* it mirrors only the sky it can see */vec3 r=reflect(-V,N);col+=skyL(r)*.03*smoothstep(0.,.5,r.y)*k.x*k.x;}
  col+=lampC*c*.5*exp(-length(w.xz)*.05)*smoothstep(7.,0.,k.z*6.);emit(col,c,N,mix(op,1.,.3*gi));}`],
  water: [HEAD + FRAME + `in vec2 a;out vec3 w;void main(){w=vec3(eye.x+a.x,0.,eye.z+a.y);gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + LAND + BAKED + SKY + LIT + FRAME + WIND + SHOW + `in vec3 w;uniform sampler2D RT;uniform vec2 px;uniform vec4 ripple;/* where a drop fell, and how long ago */uniform float rainF;
/* the current: it runs down the valley along the river's own bends, quickest in mid stream and all but still at the banks, so
   what it carries is drawn out. Two passes of it take turns, each starting afresh, so nothing is stretched for ever */
float spd(float n,float w){float k=clamp(1.-n*n/(w*w),0.,1.);return .12+1.35*k;}
float body(vec2 q,float sh){return .016*wv(q*vec2(.9,.42))+.010*wv(q*vec2(2.3,1.1)+7.)+.0052*wv(q*vec2(5.2,2.9)+3.)+sh*(.0095*wv(q*vec2(3.6,1.6)+21.)+.0060*wv(q*vec2(8.3,5.1)+5.));}
vec4 flow(vec2 p){float rx=riverX(p.y),sl=(riverX(p.y+1.)-riverX(p.y-1.))*.5,c=1./sqrt(1.+sl*sl);float n=(p.x-rx)*c,w=land.z*(.8+.45*wv(p.y*.021*vec2(0.,1.)+land.w));return vec4(n,p.y/c+n*sl*c,w,c);}
float wave(vec2 p){float t=wd.w,a=.75+1.1*wd.z;vec4 f=flow(p);float v=spd(f.x,f.z),sh=smoothstep(-1.3,-.15,lie(p).x);const float T=5.;float h=0.;for(int k=0;k<2;k++){float ph=fract(time/T+.5*float(k));float ww=1.-abs(2.*ph-1.);float sd=floor(time/T+.5*float(k));h+=ww*body(vec2(f.x,f.y-v*(ph-.5)*T)+sd*vec2(3.7,5.3),sh);}
  /* and over it the wind's own ripples, which go where the wind goes */
  vec2 g=p-wd.xy*t*(.9+1.6*wd.z);return a*h+wd.z*(.0062*wv(g*vec2(4.1,3.3))+.0034*wv(g*9.7+4.)+.0016*wv(g*21.));}
float rings(vec2 p){float h=0.;if(ripple.w>0.){float r=length(p-ripple.xy),t=ripple.w;float env=exp(-pow((r-t*.42)/(.05+.13*t),2.))*exp(-t*.75);h+=ripple.z*env*sin(46.*(r-t*.42))*.010/(1.+r*1.5);}
  if(rainF>0.){for(int k=0;k<3;k++){vec2 q=p*(3.1+float(k)*1.9)+float(k)*13.;vec2 i=floor(q);float ph=time*(1.5+.3*float(k));for(int e=0;e<4;e++){vec2 c=i+vec2(e&1,e>>1)-step(fract(q),vec2(.5));vec3 z=hash3(vec3(c,floor(ph+hash3(vec3(c,9.)).x)+float(k)*50.));float t=fract(ph+hash3(vec3(c,9.)).x);if(z.z<rainF){float r=length(q-c-z.xy);h+=.0030*sin(38.*(r-t*.55))*exp(-pow((r-t*.55)/.06,2.))*(1.-t);}}}}return h;}
void main(){vec4 L=lie(w.xz);if(L.x>.02)discard;vec3 V=normalize(eye-w);float t=length(eye-w),e=.004+.0022*t;float fade=1./(1.+t*.012);
  #define W(q) (wave(q)+rings(q))
  float h0=W(w.xz);vec2 g=vec2(W(w.xz+vec2(e,0.))-h0,W(w.xz+vec2(0.,e))-h0)/e*fade;
  vec3 n=normalize(vec3(-g.x,1.,-g.y));vec4 s=VP*vec4(w,1.);vec2 u=s.xy/s.w*.5+.5;
  vec2 off=vec2(dot(n.xz,vec2(VP[0][0],VP[2][0])),n.z*0.-length(n.xz)*.0)*.30;off.x*=.8;off.y=(n.x*VP[0][1]+n.z*VP[2][1])*.30+abs(g.y)*.10;
  vec2 ru=clamp(vec2(u.x,u.y)+off*vec2(.5,.9),vec2(.002),vec2(.998));vec3 rf=textureLod(RT,ru,0.).rgb;
  float fr=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);
  /* what lies under it: the bed, less of it the deeper the water */
  float dp=max(-L.x,0.)*(1.+.8/max(V.y,.12));vec3 bed=mix(vec3(.115,.088,.055),vec3(.165,.135,.090),wv(w.xz*3.+n.xz*4.));float sh=shade(w)*cloudShade(w);
  vec3 E=(sunC*max(sunD.y,0.)*sh+amb(vec3(0.,1.,0.))*PI)/PI;vec3 ab=exp(-dp*vec3(.95,.55,.62));vec3 un=bed*E*ab+vec3(.012,.026,.020)*E*(1.-ab)*1.4;
  vec3 col=mix(un,rf,fr);vec3 H=normalize(V+sunD);float sp=pow(max(dot(n,H),0.),900.);col+=sunC*sh*sp*fr*26.*step(0.,sunD.y);
  /* foam and stillness at the edge */
  {vec4 f=flow(w.xz);float v=spd(f.x,f.z),sh=smoothstep(-1.15,-.12,L.x);float s=0.;for(int k=0;k<2;k++){float ph=fract(time/5.+.5*float(k));vec2 q=vec2(f.x,f.y-v*(ph-.5)*5.)+floor(time/5.+.5*float(k))*vec2(3.7,5.3);float a=wv(q*vec2(2.6,.62))*.5+wv(q*vec2(6.8,1.9)+5.)*.3+wv(q*vec2(17.,7.)+9.)*.2;s+=(1.-abs(2.*ph-1.))*a;}
    /* broken water over the shallows and round the stones, with a thin line of it at the edge */
    float br=smoothstep(.60,.74,s+.16*sh-.05)*sh*(.55+.45*wv(vec2(f.y*.045,3.)))*smoothstep(.0,.35,wv(vec2(f.y*.03,8.))-.25);br=max(br,smoothstep(-.07,.0,L.x)*.55*smoothstep(.42,.6,s));col=mix(col,E*.50+rf*.1,clamp(br,0.,1.)*.75);}
  /* from above the plain, a channel close by and one drawn on the land farther off are the same water: no line where one takes over */
  if(pl.x>0.){float k=smoothstep(8.,17.,t)*smoothstep(4.,11.,eye.y);if(k>0.){float q_=1./(1.+t*.010);vec2 wn_=(vec2(wv(w.xz*vec2(1.7,2.6)+time*.5),wv(w.xz*vec2(2.4,1.6)+7.-time*.4))-.5)*.10*q_;vec3 nw=normalize(vec3(wn_.x,1.,wn_.y));vec3 r=reflect(-V,nw);r.y=abs(r.y)+.10;r=normalize(r);float f_=.02+.60*pow(1.-max(dot(nw,V),0.),5.);
    vec3 wc=mix(vec3(.030,.040,.030)*(sunC*max(sunD.y,0.)*.3+amb(vec3(0.,1.,0.))),skyL(r),f_);wc+=sunC*sh*pow(max(dot(nw,normalize(V+sunD)),0.),700.)*f_*22.*step(0.,sunD.y);wc*=mix(.22,.72,smoothstep(2.,12.,eye.y));col=mix(col,wc,k);}}
  put(col);}`],
  air: [FULL, HEAD + NOISE + SKY + LIT + FRONT + `in vec2 uv;out vec4 o;uniform sampler2D C,D;uniform mat4 IVP;uniform vec4 mist,jit;/* mist: how thick, how high, haze, patchiness */uniform float weight,flash,lensW;uniform vec4 rainA;
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
void main(){float z=texture(D,uv).r;vec3 c=texture(C,uv).rgb;vec4 a=IVP*vec4(uv*2.-1.,z*2.-1.,1.);vec3 p=a.xyz/a.w;vec4 b=IVP*vec4(uv*2.-1.,-1.,1.);vec3 ro=eye,rd=normalize(p-b.xyz/b.w);float L=z>=1.?1e5:length(p-ro);
  /* the far air, from its own sky */
  if(z<1.){vec3 dd=normalize(vec3(rd.x,max(abs(rd.y)*.35,.012),rd.z));float hz=(1.-exp(-L*mist.z*vec3(.85,1.,1.25)*1e-4).g);vec3 ex=exp(-L*mist.z*vec3(.80,1.,1.30)*1e-4);c=c*ex+skyL(dd)*(1.-ex);}
  /* rain seen from afar: curtains hung from the cloud, drawn out by the wind, dark against the light and pale against the dark */
  if(rainA.x>0.){float T=1.;vec3 S=vec3(0.);float mx=min(L,9000.);float j=fract(jit.w+hash3(vec3(gl_FragCoord.xy,5.)).z);for(int i=0;i<26;i++){float f0=float(i)/26.,f=(float(i)+j)/26.;float t=120.+(mx-120.)*f*f;if(t>mx)break;float dt=(mx-120.)*(2.*f0/26.+1./676.);vec3 q=ro+rd*t;if(q.y>cl.y+250.||q.y<-5.)continue;
      vec2 x=q.xz-rainA.yz*(cl.y-q.y)*.35+cw;float d=smoothstep(rainA.w,rainA.w+.20,textureLod(V3,vec3(x.x/5200.,.37,x.y/5200.),0.).a);d*=.55+.9*textureLod(V3,vec3(x.x/420.,q.y/5200.,x.y/420.),0.).g;
      float e=exp(-d*dt*.00085*rainA.x);S+=T*(1.-e)*(aHor*.62+aUp*.18+sunC*cloudShade(q)*(.05+.5*hg(dot(rd,sunD),.6)));T*=e;}c=c*T+S;}
  /* the mist near the ground, with the light coming through it */
  if(mist.x>0.){float mx=min(L,420.);float j=fract(jit.w+hash3(vec3(gl_FragCoord.xy,8.)).y);float T=1.;vec3 S=vec3(0.);float mu=dot(rd,sunD);float ph=.62*hg(mu,.80)+.38*hg(mu,.15);const int N=18;float t0=0.;
    for(int i=0;i<N;i++){float f=(float(i)+1.)/float(N);float t1=mx*f*f;float dt=t1-t0,t=t0+dt*j;t0=t1;vec3 q=ro+rd*t;if(q.y>mist.y*7.)continue;
      float d=exp(-max(q.y,0.)/mist.y);vec3 u=vec3(q.x+cw.x*.25,q.y*2.2,q.z+time*.35);float nn=textureLod(V3,u/62.,0.).a*.65+textureLod(V3,u/19.,0.).a*.35;d*=mix(1.,smoothstep(.36,.68,nn)*1.9,mist.w);
      d*=mist.x;if(d<1e-5)continue;float e=exp(-d*dt);float sh=shade(q)*cloudShade(q);S+=T*(1.-e)*(sunC*sh*ph*1.15+(aUp*.35+aHor*.65)*.9+lampC*.10*exp(-length(q-vec3(0.,3.,4.))*.10));T*=e;}
    c=c*T+S;}
  o=vec4(min(c,vec3(400.)),1.)*weight*(wave.y>0.?max(1.-beyond(p,z,uv),1e-3):1.);}`],
  /* where one land gives way to the next: 1 beyond the front, 0 on this side of it. The front has a ragged edge, as weather has */
  front: [FULL, HEAD + NOISE + FRONT + `in vec2 uv;out vec4 o;uniform sampler2D D;uniform mat4 IVP;uniform float weight;
void main(){float d=texture(D,uv).r;vec4 q=IVP*vec4(uv*2.-1.,d*2.-1.,1.);vec3 w=q.xyz/q.w;
  o=vec4(vec3(beyond(w,d,uv))*weight,1.);}`],
  /* the land that is left, without what the front has taken: where an edge of it stands before the new sky, no rim of its own
     bright sky may cling to it */
  whole: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D C;void main(){vec4 c=texture(C,uv);o=vec4(c.rgb/max(c.a,1e-6),1.);}`],
  plain: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D C;void main(){o=vec4(texture(C,uv).rgb,1.);}`],
  down: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D C;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float k=float((2-abs(x))*(2-abs(y)));vec3 c=texture(C,uv+vec2(x,y)*px).rgb;if(first>.5)k/=1.+max(c.r,max(c.g,c.b))*.25;s+=c*k;w+=k;}o=vec4(s/w,1.);}`],
  up: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D C;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(C,uv+vec2(x,y)*px*1.2).rgb*float((2-abs(x))*(2-abs(y)))/16.;o=vec4(s*k,1.);}`],
  film: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D C,B;uniform float ex,grain,seed,bl,sat,con;uniform vec2 px;uniform vec3 tint;
/* AgX, after Troy Sobotka, in Benjamin Wrensch's short form: highlights lose their colour as film does */
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=m*v;v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;}
vec3 agxe(vec3 v){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return m*v;}
void main(){vec2 c=uv-.5;vec3 a=texture(C,uv).rgb;vec3 s=(texture(C,uv+vec2(px.x,0.)).rgb+texture(C,uv-vec2(px.x,0.)).rgb+texture(C,uv+vec2(0.,px.y)).rgb+texture(C,uv-vec2(0.,px.y)).rgb)*.25;a=max(a+(a-s)*.28,0.);
  a=mix(a,texture(B,uv).rgb,bl);a*=ex*tint;a*=1.-.55*dot(c,c)*1.1;vec3 v=agx(a);v=pow(max(v,0.),vec3(con));float l=dot(v,vec3(.2126,.7152,.0722));v=l+sat*(v-l);v=clamp(agxe(v),0.,1.);
  vec3 h=hash3(vec3(gl_FragCoord.xy,seed));float g=(h.x+h.y-1.);v+=g*grain*(.35+.65*sqrt(max(4.*l*(1.-l),0.)))+(h.z-.5)/255.;o=vec4(v,1.);}`],
  masjid: [HEAD + FRAME + `in vec2 a;uniform vec3 M0;uniform mat4 SV;uniform float isCast;out vec3 w;const vec3 LO=vec3(-9.7,-1.2,-31.4),HI=vec3(10.,17.6,9.4);
void main(){int f=gl_VertexID/6,i=gl_VertexID%6;vec2 q=vec2(i==1||i==2||i==4,i==2||i==4||i==5);if((f/3==0)!=(f%3==1))q=q.yx;/* every face looks outwards */vec3 c=f%3==0?vec3(float(f/3),q):f%3==1?vec3(q.x,float(f/3),q.y):vec3(q,float(f/3));w=M0+mix(LO,HI,c)*1.75+a.x*0.;gl_Position=(isCast>.5?SV:VP)*vec4(w,1.);}`,
    (reg) => HEAD + '#define REG ' + reg + '\n#define TODAY\n' + ART + SKY.replace('uniform vec3 sunD;', '') + LIT.replace('uniform vec3 sunC,', 'uniform vec3 ') + SHOW + FRAME + `in vec3 w;uniform mat4 SV;uniform vec3 M0;uniform float isCast,litA,snowL;const vec3 LO=vec3(-9.7,-1.2,-31.4),HI=vec3(10.,17.6,9.4);
void main(){vec3 ro,rd;if(isCast>.5){rd=-sunD;ro=(w-M0)/1.75-rd*90.;}else{ro=(eye-M0)/1.75;rd=normalize(w-eye);}
  vec3 iv=1./rd,A=(LO-ro)*iv,B=(HI-ro)*iv,lo=min(A,B),hi=max(A,B);float t=max(max(max(lo.x,lo.y),lo.z),.02),te=min(min(hi.x,hi.y),hi.z);if(t>te)discard;
  float m=0.;bool ok=false;for(int i=0;i<260;i++){vec2 h=map(ro+rd*t);if(h.x<.0005*(1.+(isCast>.5?4.:t*.35))){m=h.y;ok=true;break;}t+=h.x*.88;if(t>te)break;}if(!ok||m<.5)discard;
  vec3 p=ro+rd*t,W=p*1.75+M0;vec4 s=(isCast>.5?SV:VP)*vec4(W,1.);gl_FragDepth=s.z/s.w*.5+.5;if(isCast>.5){o=vec4(1.);return;}if(clip>.5&&W.y<-.05)discard;
  sd=uvec4(gl_FragCoord.xy,7u,3u);
  vec3 n=nrm(p,t),lp=p-vec3(MX,0.,-2.),alb=vec3(.5),L=vec3(0.);vec4 lf=vec4(0.);
  bool pn=m>1.5&&m<2.5&&n.z>.8&&lp.y<4.1&&lp.z>2.6&&lp.z<3.4&&glass(lp)<0.;
  if(pn){lf=leaf(lp);alb=lf.rgb;}
  else if(m>1.5&&m<3.8){float su=abs(n.x)>abs(n.z)?lp.z:lp.x;vec3 n0=n;
#if REG>0
    alb=skin(m,lp,n);
#else
    {float g=n3(p*5.,1e4),row=floor(lp.y*2.6);if(m<2.5)alb=mix(vec3(.545,.440,.320),vec3(.665,.555,.420),.55*g+.45*h3(vec3(floor(su*1.15+.5*mod(row,2.)),row,2.)))*(.95+.08*n3(p*22.,1e4));else alb=vec3(.055,.185,.205)*(.92+.14*n3(p*3.,1e4));}
#endif
    float e=.009+.0004*t,h0=raised(m,lp,su);vec3 tx=normalize(abs(n0.y)<.95?cross(vec3(0.,1.,0.),n0):vec3(1.,0.,0.)),ty=cross(n0,tx);vec3 pa=lp+tx*e,pb=lp+ty*e;
    float ha=raised(m,pa,abs(n0.x)>abs(n0.z)?pa.z:pa.x),hb=raised(m,pb,abs(n0.x)>abs(n0.z)?pb.z:pb.x);n=normalize(n-(tx*(ha-h0)+ty*(hb-h0))/e*.55*exp(-t*.012));}
  else if(m<1.5)alb=PAVE;else if(m<4.5)alb=vec3(.62,.36,.085);
  /* age: dust at the foot, rain drawn down from every ledge */
  if(m>1.5&&m<2.5&&!pn){float led=clamp(1.-map(p+vec3(0.,.42,0.)+n*.10).x/.12,0.,1.)*step(abs(n.y),.5),st=n3(vec3(lp.x*7.,lp.y*.5,lp.z*7.),1e4),ch=n3(lp*1.3+7.,1e4),old=REG==4||REG==8?.55:1.;alb*=1.-old*(.30*led*st+.16*smoothstep(.55,.85,ch)*st);alb=mix(alb,PAVE*.80,old*.34*smoothstep(.9,.05,lp.y+.5*(ch-.5)));}
  alb*=mix(1.,.62,wetL);if(snowL>0.)alb=mix(alb,vec3(.80,.835,.89),snowL*smoothstep(.36,.62,n.y+.3*(n3(p*2.2,1e4)-.5)));
  float a0=ao(p,n);float nl=max(dot(n,sunD),0.),sh=0.;if(nl>0.){float z;sh=march(p+n*.02*(1.+t*.01),sunD,42.,z)<0.?1.:0.;sh*=shade(W+n*.20+sunD*.35)*cloudShade(W);}
  L=alb/PI*sunC*nl*sh;
  /* glaze, lead, copper and glass give back the sky */
  vec2 gs=m>2.5&&m<3.5?vec2(.30,.18):vec2(.05,.5);
#if REG>0
  gs=m>1.5&&m<3.8?gloss(m):vec2(0.);
#endif
  if(m>3.5&&m<4.5)gs=vec2(.9,.10);if(pn)gs=mix(vec2(.10,.4),vec2(1.,.03),lf.w);
  if(gs.x>.01){vec3 rf=reflect(rd,n);float fr=.05+.95*pow(1.-max(dot(n,-rd),0.),5.);vec3 rc=rf.y>0.?mix(skyL(rf),amb(rf),gs.y):aGnd*1.4;vec3 H=normalize(sunD-rd);float sp=pow(max(dot(n,H),0.),2./(gs.y*gs.y+.002));vec3 F=m>3.5&&m<4.5?vec3(.95,.60,.20)*.7:vec3(min(gs.x*fr*1.6,1.));L+=rc*F*a0+sunC*sh*sp*F*.6*nl;}
  /* after dark: washed with light from below, and lit within */
  vec3 warm=vec3(1.,.56,.22),pale=vec3(1.,.80,.55);float lit=litA;if(lit>0.){float up=.40+.60*clamp(.55-n.y*.55+.25*n.z,0.,1.);float tw=step(min(length(lp.xz-NEAR.xz),length(lp.xz-FAR.xz)),1.3);
    float wash=.56*exp(-.55*max(lp.y-.3,0.))+.04;if(lp.y>4.3&&length(lp.xz)<3.4)wash=mix(wash,.40*exp(-.45*(lp.y-4.3)),REG==14||REG==5?0.:1.);
    wash=mix(wash,.30*exp(-.35*lp.y)+.42*smoothstep(1.6,0.,abs(lp.y-11.3))+.10*smoothstep(1.4,0.,abs(lp.y-13.2)),tw);
    if(pn){vec3 tn=mix(vec3(1.),lf.rgb/max(max(lf.r,lf.g),max(lf.b,.02)),REG==11?.75:REG==13?.35:0.);vec2 u=vec2(abs(lp.x)<1.05?lp.x:lp.x<-4.6?comb(lp.x+6.05,.86,1.):abs(abs(lp.x)-3.02)-.62,lp.y-(lp.x<-4.6?1.05:1.55));float gl=.62+.95*exp(-dot(u,u)*3.2);L+=warm*tn*lf.w*1.05*lit*gl+warm*lf.rgb*lit*(1.-lf.w)*.9;}
#if REG==8||REG==10||REG==14
    if(m>2.35&&m<2.5)L+=vec3(1.,.72,.42)*1.5*lit;
#elif REG==0
    float a=atan(lp.z+.2,lp.x)/(2.*PI)*24.;if(length(lp.xz+vec2(0.,.2))<2.75&&lp.y>4.55&&lp.y<5.25&&abs(fract(a)-.5)<.19)L+=warm*lit*1.05;
#elif REG==3
    float a=atan(lp.z+.2,lp.x)/(2.*PI)*28.;if(length(lp.xz+vec2(0.,.2))<2.86&&lp.y>5.22&&lp.y<5.88&&abs(fract(a)-.5)<.2)L+=warm*lit*1.05;
#elif REG==5
    if(tw<.5&&m<2.05&&lp.y>4.3&&n.y<.3)L+=warm*lit*.34*step(.12,abs(fract((abs(n.x)>abs(n.z)?lp.z:lp.x)*2.6)-.5));
#endif
    L+=mix(warm,pale,.45)*alb*lit*wash*up*1.25*a0;}
  emit(L,alb,n,mix(a0,1.,.12));}`],
  /* what falls through the air near the eye: rain as streaks, snow as flakes that wander */
  fall: [HEAD + FRAME + `in vec2 a;uniform vec4 box;/* across, how many, speed, how long the shutter sees */uniform vec4 wd;uniform float time,flakes,blown,soon;uniform mat4 VPn;uniform vec3 lens;uniform vec2 px;out vec2 q;out float f;out vec3 w;flat out float hs;
void main(){int i=gl_InstanceID;vec3 h=hash3(vec3(i%512,i/512,flakes*9.)),h2=hash3(vec3(i%512,i/512,flakes*9.+1.));float v=box.z*(.75+.5*h2.x);float cy=flakes>.5?2.6:5.5;vec3 vel=vec3(wd.x,0.,wd.y)*wd.z*cy+vec3(0.,-v,0.);hs=0.;
  /* the wind carries by what it has blown, never by its strength now times all the time gone */
  vec3 p=h*box.x+vec3(wd.x*cy*blown,-v*time,wd.y*cy*blown);vec3 sw=vec3(0.);if(flakes>.5){float t2=time+soon;vec3 s1=vec3(sin(time*(.9+h2.y)+h.x*40.),sin(time*1.3+h.y*30.)*.4,cos(time*(.8+h2.z)+h.z*40.))*.16,s2=vec3(sin(t2*(.9+h2.y)+h.x*40.),sin(t2*1.3+h.y*30.)*.4,cos(t2*(.8+h2.z)+h.z*40.))*.16;p+=s1;sw=s2-s1;}p=mod(p-eye,box.x)-box.x*.5;float d=length(p);p+=eye;w=p;vec4 c=VP*vec4(p,1.);gl_Position=vec4(2.,2.,2.,1.);if(c.w<.18||p.y<0.)return;
  float r=(flakes>.5?.0032+.0042*h2.y*h2.y:.00075);vec2 e=vec2(r)/c.w*vec2(VP[0][0]*VP[0][0]+VP[1][0]*VP[1][0]+VP[2][0]*VP[2][0],0.);float sx=sqrt(e.x*c.w/r)*r/c.w;float asp=px.x/px.y;
  /* never thinner than the picture can hold: paler instead */
  float mn=.9*px.x;f=clamp(sx/mn,0.,1.);sx=max(sx,mn);vec2 ax=vec2(0.,sx/asp),ay=vec2(sx,0.);
  if(flakes<.5){/* the way the drop goes past the eye, the eye's own going with it */vec4 c2=VPn*vec4(p+vel*soon,1.);if(c2.w<.1)return;vec2 dd=(c.xy/c.w-c2.xy/c2.w)*box.w/soon;vec2 u=dd*vec2(1.,asp>0.?1./asp:1.);float l=length(dd);ax=dd*.5;vec2 nn=normalize(vec2(-dd.y,dd.x)+1e-6);ay=nn*sx;f*=1.;}
  q=a;vec2 mid=c.xy/c.w;
  if(flakes>.5){/* out of focus it is as wide as the gap to the next point on the lens; moving, as long as the way to the next instant: so the mean of them all is one soft streak */
    float g=lens.x*abs(1./c.w-1./lens.y)*(e.x*c.w/r<=0.?0.:sqrt(VP[0][0]*VP[0][0]+VP[1][0]*VP[1][0]+VP[2][0]*VP[2][0]))*1.6/sqrt(lens.z);float s0=sx;sx=sqrt(sx*sx+g*g);f*=s0*s0/(sx*sx);
    vec4 c2=VPn*vec4(p+vel*soon+sw,1.);vec2 dd=c2.w>.12?(c2.xy/c2.w-mid)*vec2(1.,asp):vec2(0.);float l=length(dd);if(l>.6){f=0.;l=0.;dd=vec2(0.);}vec2 u=l>1e-6?dd/l:vec2(0.,1.);hs=.5*l/sx;f*=1.57/(1.57+2.*hs);
    ax=u*sx*(1.+hs)*vec2(1.,1./asp);ay=vec2(-u.y,u.x)*sx*vec2(1.,1./asp);mid+=.5*dd*vec2(1.,1./asp);q.y*=1.+hs;}
  gl_Position=vec4(mid+a.y*ax+a.x*ay,c.z/c.w,1.);f*=smoothstep(box.x*.5,box.x*.36,d)*smoothstep(.15,.5,c.w);}`,
    HEAD + SKY + LIT + `in vec2 q;in float f;in vec3 w;flat in float hs;uniform float flakes,flash;uniform vec4 box;out vec4 o;void main(){float al_=max(abs(q.y)-hs,0.);float r=flakes>.5?q.x*q.x+al_*al_:q.x*q.x;float al=smoothstep(1.,flakes>.5?.35:.0,r)*f*(flakes>.5?.85:.34);if(al<.002)discard;vec3 c=flakes>2.5?vec3(.62,.24,.05)*(aUp*.5+aHor*.5+sunC*.20*cloudShade(w)):flakes>1.5?vec3(.95,.66,.70)*(aUp*.6+aHor*.5+sunC*.16*cloudShade(w)):flakes>.5?(aUp*.75+aHor*.55+sunC*.10*cloudShade(w)):(aHor*.95+aUp*.35+sunC*.08*cloudShade(w)+vec3(.7,.8,1.)*flash*.02);o=vec4(c*al,al);}`],
  /* an apricot bough by the eye. b.w: 0 leaf, 1 twig, 2 fruit, and along it; a.w across it */
  bough: [HEAD + FRAME + `in vec4 a,b;uniform vec4 at,turn;out vec3 w,n;out vec3 k;void main(){vec3 p=a.xyz,m=b.xyz;float c=cos(turn.x),s=sin(turn.x);mat2 X=mat2(c,s,-s,c);p.yz=X*p.yz;m.yz=X*m.yz;c=cos(turn.y);s=sin(turn.y);mat2 Y=mat2(c,s,-s,c);p.xz=Y*p.xz;m.xz=Y*m.xz;c=cos(turn.z);s=sin(turn.z);mat2 Z=mat2(c,s,-s,c);p.xy=Z*p.xy;m.xy=Z*m.xy;p+=turn.w*vec3(.6,.25,.4)*dot(a.xyz,a.xyz);w=at.xyz+p*at.w;n=m;k=vec3(a.w,fract(b.w),floor(b.w+.001));gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + FRAME + SHOW + `in vec3 w,n;in vec3 k;uniform vec4 at;void main(){vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;float kd=floor(k.z+.5),sh=shade(w+N*.02)*cloudShade(w);sh=mix(sh,1.,.65);vec3 c,col;
      if(kd<.5){float id=floor((k.x+2.)/4.),u=abs(k.x-4.*id),v=k.y;vec3 hl=hash3(vec3(id,5.,2.));float rib=smoothstep(.055,.0,u),vein=smoothstep(.12,.0,abs(fract(v*7.-u*1.9)-.5)-.40+.36)*.0+smoothstep(.085,.015,abs(fract(v*7.5-u*1.9)-.5))*smoothstep(1.,.7,u);float cell=wv(vec2(u*9.+id*3.,v*26.)),puff=.5+.5*cos((v*7.5-u*1.9)*6.283);N=normalize(N+.22*vec3(vein-.5,0.,vein-.5)*(1.-rib));c=mix(vec3(.055,.125,.022),vec3(.115,.20,.040),.5+.5*sin(v*3.+at.x))*mix(.72,1.2,hl.x)*mix(vec3(1.),vec3(1.22,1.02,.7),hl.y*hl.y)*mix(1.,1.7,rib)*mix(1.,1.28,vein)*(.88+.24*cell);c=mix(c,vec3(.16,.13,.03),smoothstep(.93,1.,u)*.4);
        col=c/PI*sunC*sh*max(dot(N,sunD),0.)+c*vec3(1.35,1.45,.4)/PI*sunC*sh*(.75*max(dot(-N,sunD),0.)+1.1*pow(max(dot(-V,sunD),0.),4.))*mix(1.,.45,rib)*mix(1.,.62,vein)*(.72+.34*puff)*(.86+.28*cell)*mix(.38,.95,hl.z);vec3 H=normalize(V+sunD);col+=sunC*sh*pow(max(dot(N,H),0.),30.)*.07+skyL(reflect(-V,N))*.05;}
      else if(kd<1.5){c=mix(vec3(.10,.060,.038),vec3(.17,.12,.085),wv(vec2(k.x*9.,k.y*60.)));c=mix(c,vec3(.26,.075,.040),step(.95,k.y));col=c/PI*sunC*sh*max(dot(N,sunD),0.);}
      else{float cr=exp(-k.x*k.x*900.);float bl=smoothstep(-.35,.85,dot(N,normalize(vec3(.5,.35,.6)))+.35*(fbm(n.xy*3.+n.z*2.,3)-.5));c=mix(vec3(.80,.40,.075),vec3(.70,.135,.045),bl*.8);c*=mix(1.,.72,cr);c*=.93+.14*fbm(n.xz*38.+n.y*21.,2);
        float l=dot(N,sunD);col=c/PI*sunC*sh*(max(l,0.)*.85+.30*smoothstep(-.6,.6,l)*vec3(1.,.55,.3))+vec3(1.,.86,.68)*pow(1.-max(dot(N,V),0.),3.2)*(sunC*sh*.055*(.35+max(l,0.))+aUp*.16);vec3 H=normalize(V+sunD);col+=sunC*sh*pow(max(dot(N,H),0.),22.)*.028;}
      emit(col,c,N,.85);}`],
  /* the stroke itself: the app's own channel, stood up in the air where it falls */
  bolt: [HEAD + FRAME + `in vec4 p,k;uniform vec4 at,ink;uniform vec2 px,sideV;out vec2 e;out float a;void main(){vec3 w=vec3(at.x+sideV.x*p.x,at.w-p.y,at.y+sideV.y*p.x);vec4 c=VP*vec4(w,1.);vec2 n=normalize(vec2(p.z,-p.w)+1e-5);float r=k.y*at.z*length(vec3(VP[0][1],VP[1][1],VP[2][1]))/c.w/px.y*.5,o=max(r,.7)*ink.z+1.;e=vec2(k.x*o,o);a=k.w*min(1.,r/.7)*step(k.z,ink.y);gl_Position=vec4(c.xy/c.w+n*o*px*2.,c.z/c.w,1.);}`,
    HEAD + `in vec2 e;in float a;uniform vec4 ink;uniform vec2 px;uniform sampler2D D;out vec4 o;void main(){if(texture(D,gl_FragCoord.xy*px).r<gl_FragCoord.z)discard;float r=abs(e.x)/e.y;float f=ink.z>1.5?exp(-r*r*5.)*(1.-r):1.-smoothstep(.45,1.,r);o=vec4(vec3(.80,.87,1.)*f*a*ink.x,0.);}`],
  /* the town: b.w says what a face is made of. 0 wall, 1 timber, 2 window, 3 roof, 4 stone, 5 door */
  town: [HEAD + NOISE + BAKED + FRAME + `in vec4 a,b,at;uniform mat4 SV;uniform float isCast;out vec3 w,n,l,ln;out vec3 k;void main(){float c=cos(at.w),s=sin(at.w);mat2 R=mat2(c,s,-s,c);vec3 p=a.xyz;l=p;ln=b.xyz;p.xz=R*p.xz;n=b.xyz;n.xz=R*n.xz;w=vec3(at.x,lie(at.xy).x,at.y)+p*vec3(at.z,1.,at.z);k=vec3(b.w,fract(at.x*7.13+at.y*3.7),a.w);gl_Position=(isCast>.5?SV:VP)*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + FRAME + SHOW + `in vec3 w,n,l,ln;in vec3 k;uniform float isCast,snowL,litA;uniform vec3 wallC,roofC;uniform float fez;void main(){if(isCast>.5){o=vec4(1.);return;}if(clip>.5&&w.y<-.05)discard;vec3 V=normalize(eye-w),N=normalize(n);float t=length(eye-w);
  float u=abs(ln.x)>abs(ln.z)?l.z:l.x;float g1=wv(vec2(u,w.y)*.9+k.y*30.),g2=wv(vec2(u,w.y)*5.),g3=wv(vec2(u,w.y)*23.);vec3 c=wallC*mix(.78,1.16,k.y)*mix(vec3(1.),fract(k.y*5.)<.34?vec3(1.16,.93,.70):fract(k.y*5.)<.62?vec3(1.10,1.06,.98):vec3(.98,.86,.78),.75)*mix(vec3(1.),vec3(1.05,.97,.88),g1);vec3 em=vec3(0.);
  /* plaster worn at the foot and streaked under the eaves */
  c*=.80+.26*g2+.10*g3;c=mix(c,vec3(.16,.115,.078),smoothstep(1.3,0.,l.y+.9*(g1-.5))*.62);c*=1.-.32*smoothstep(.55,.9,wv(vec2(u*3.1,w.y*.35)+9.));
  /* Fez: lime washed again and again, each house its own, with the brick showing where it has fallen; small high windows */
  if(fez>.5&&k.x<.5){float hu=fract(k.y*5.);vec3 lime=hu<.30?vec3(.66,.47,.29):hu<.55?vec3(.74,.62,.45):hu<.75?vec3(.70,.43,.28):vec3(.78,.72,.60);lime*=mix(.86,1.12,fract(k.y*17.));
    float pt=fbm(vec2(u,l.y)*.55+k.y*40.,4),gr=wv(vec2(u,l.y)*47.),cr=wv(vec2(u*1.3+3.*wv(vec2(u,l.y)*.8),l.y*1.1)*2.1);c=lime*(.80+.32*pt)*(.93+.14*gr);c=mix(c,lime*1.18,smoothstep(.56,.62,pt)*.35);
    vec2 bq=vec2(u*4.2+.5*step(.5,fract(l.y*7.)),l.y*14.);vec3 brk=mix(vec3(.42,.25,.15),vec3(.50,.33,.20),hash3(floor(bq).xyy).x)*mix(.55,1.,smoothstep(.0,.12,abs(fract(bq.y)-.5)*-1.+.5));c=mix(c,brk,smoothstep(.655,.69,pt)*smoothstep(90.,40.,t)+smoothstep(.655,.69,pt)*.5*(1.-smoothstep(90.,40.,t)));
    c*=1.-.28*smoothstep(.03,.0,abs(cr-.5))*smoothstep(60.,20.,t);float st=wv(vec2(u*5.3+k.y*70.,l.y*.18));c*=1.-.24*smoothstep(.62,.92,st)*smoothstep(-1.,4.,l.y);c=mix(c,vec3(.25,.17,.11),smoothstep(1.1,-.1,l.y+.8*(g1-.5))*.55);
    if(abs(ln.y)<.5){vec2 g=vec2(u/2.9+k.y*7.,(l.y-1.9)/2.9),i=floor(g),f=(fract(g)-.5)*2.9;vec3 h=hash3(vec3(i,floor(k.y*311.)));if(h.x>.52&&i.y>=0.){vec2 z=vec2(.20+.16*h.y,.34+.22*h.z);vec2 q=abs(f)-z;float b=max(q.x,q.y);float ar=length(vec2(f.x,max(f.y-z.y+z.x,0.)))-z.x;b=max(b,f.y>z.y-z.x?ar:-1.);c=mix(c,vec3(.80,.75,.64),smoothstep(.13,.11,b));if(b<0.){c=vec3(.03,.026,.022);em+=vec3(1.,.50,.17)*litA*.6*step(.45,h.z);}c*=1.-.35*smoothstep(.16,.0,abs(f.y-z.y-.22))*step(abs(f.x),z.x+.14);}}}
  if(k.x>9.5){/* rammed earth, raised in lifts, with the holes its scaffold left */float ly=l.y/.82,li=floor(ly),lf=fract(ly);float pt=fbm(vec2(u,l.y)*.42+k.y*40.,4),gr=wv(vec2(u,l.y)*31.),peb=wv(vec2(u,l.y)*9.);
    c=mix(vec3(.50,.325,.195),vec3(.63,.455,.295),pt)*(.86+.18*hash3(vec3(li,floor(k.y*91.),2.)).x)*(.86+.20*gr)*(.92+.14*peb);c*=1.-.30*smoothstep(.06,.0,min(lf,1.-lf))*smoothstep(.25,.6,g2+.2);
    vec2 ph=vec2(abs(fract(u/1.7+.5*mod(li,2.))-.5)*1.7,(lf-.12)*.82);if(mod(li,2.)<.5)c*=1.-.82*smoothstep(.085,.055,max(ph.x,abs(ph.y)))*smoothstep(150.,60.,t);
    float wn=smoothstep(.56,.70,fbm(vec2(u*.8,l.y*.33)+k.y*17.,4));c=mix(c,vec3(.40,.27,.17)*(.7+.5*peb),wn*.55);float st=wv(vec2(u*4.1+k.y*70.,l.y*.13));c*=1.-.34*smoothstep(.58,.92,st)*smoothstep(-1.,6.,l.y);c=mix(c,vec3(.23,.15,.095),smoothstep(2.2,-.4,l.y+1.6*(g1-.5))*.6);}
  else if(k.x>8.5){/* the gate: a horseshoe arch in cut brick, tile in blue and green about it */vec2 q=vec2(l.x,l.y);float R0=2.35;float ar=length(q-vec2(0.,4.6))-R0;float leg=max(abs(q.x)-R0*.88,q.y-4.6);float in_=min(ar,leg);float ring=max(abs(ar-.62)-.5,3.1-q.y);
    float a_=atan(q.y-4.6,q.x);vec2 z=q*2.4;vec2 s8=abs(fract(z)-.5);float star=min(max(s8.x,s8.y),(s8.x+s8.y)*.7071);vec3 zl=mix(vec3(.82,.78,.66),vec3(.012,.10,.34),smoothstep(.30,.26,star));zl=mix(zl,vec3(.01,.25,.15),smoothstep(.15,.12,star));
    c=vec3(.62,.44,.29)*(.8+.3*g1);if(abs(q.x)<4.5&&q.y>.3&&q.y<8.6)c=mix(c,zl,smoothstep(4.4,4.3,abs(q.x))*smoothstep(8.4,8.3,q.y));c=mix(c,vec3(.70,.52,.34)*mix(.55,1.,step(.12,fract(a_*7.))),smoothstep(.05,-.05,ring));float fr=max(abs(max(abs(q.x)-4.55,q.y-8.55))-.16,0.);c=mix(c,vec3(.80,.72,.58),smoothstep(.05,.0,fr));if(in_<0.){c=vec3(.020,.015,.011);em+=vec3(1.,.55,.22)*(.02+litA*.8)*exp(-q.y*.35);}}
  else if(k.x>6.5){c=roofC*mix(.75,1.25,hash3(floor(l*4.)+floor(k.y*90.)).x);}
  else if(k.x>5.5){/* louvred, each house its own paint */float h=fract(k.y*11.);c=fez>.5&&h<.5?vec3(.015,.10,.30):h<.4?vec3(.075,.13,.125):h<.7?vec3(.12,.075,.045):vec3(.10,.13,.075);c*=.55+.6*smoothstep(.1,.5,abs(fract(l.y*13.)-.5)*2.)*(.8+.4*g3);}
  else if(k.x>4.5){c=(fez>.5&&fract(k.y*13.)<.6?mix(vec3(.015,.11,.32),vec3(.02,.20,.13),step(.35,fract(k.y*13.))):vec3(.115,.062,.030))*(.6+.7*wv(vec2(u*22.,w.y*1.5)));}
  else if(k.x>3.5)c=vec3(.24,.21,.175)*(.7+.5*wv(vec2(u*2.,w.y*4.)))*(.85+.3*g3);
  else if(k.x>2.5){float r=dot(l,normalize(vec3(n.z,0.,-n.x)+1e-4));if(N.y<.97){float e=length(vec2(n.x,n.z));float dn=l.y/max(e,.2);float tx=(fract(u*3.6)-.5)*2.,tl=abs(tx);float fine=1.-smoothstep(.18,.5,fwidth(u)*3.6);vec3 T=normalize(cross(vec3(0.,1.,0.),N))*(abs(ln.x)>abs(ln.z)?-sign(ln.x):sign(ln.z));float co=fract(dn*3.1);c=roofC*mix(.70,1.25,hash3(vec3(floor(u*3.6),floor(dn*3.1),k.y*9.)).x)*(.45+.75*sqrt(max(1.-tl*tl,0.)))*(.62+.5*smoothstep(0.,.3,co));c=mix(roofC*.80*mix(.85,1.1,k.y),c,mix(.35,1.,fine));N=normalize(N+T*tx*.85*fine);}
    else c=mix(vec3(.24,.185,.125),wallC,.35)*(.75+.4*g1+.2*g2);}
  else if(k.x>1.5){c=vec3(.018,.022,.026);vec3 wh=hash3(vec3(floor((k.x-1.6)*20.+.5),floor(k.y*997.),5.));float on=step(.42,wh.x);em=mix(vec3(1.,.50,.17),vec3(1.,.42,.12),wh.z)*litA*.72*on*mix(.6,1.2,wh.y)*(.62+.6*wv(vec2(u*1.7+k.y*9.,l.y*1.3)))*(.86+.24*wv(vec2(u*19.,l.y*.7+4.)));vec3 r=reflect(-V,N);em+=skyL(vec3(r.x,abs(r.y),r.z))*(.05+.9*pow(1.-max(dot(N,V),0.),5.));}
  else if(k.x>.5)c=vec3(.135,.085,.048)*(.6+.8*wv(vec2(u*14.+w.x*3.,w.y*2.)));
  c*=mix(1.,.62,wetL);c=mix(c,vec3(.8,.84,.9),snowL*smoothstep(.45,.75,N.y+.12*(g2-.5)));
  float ao=mix(.35,1.,k.z);float sh=shade(w+N*.06)*cloudShade(w);vec3 col=c/PI*sunC*sh*max(dot(N,sunD),0.)+em;
  col+=lampC*c*2.2*exp(-max(l.y,0.)*.35)*(.4+.6*k.y);emit(col,c,N,mix(ao,1.,.5*gi));}`],
  /* birds: a flock that keeps together loosely, each beating and gliding in its own time */
  bird: [HEAD + FRAME + `in vec4 a,b;uniform float up_;uniform vec4 f0,f1,f2;/* where they are and how widely; which way, how fast; their clock, their size, how pale, how high they wander */out vec3 w,n;out vec2 k;
void main(){float i=float(gl_InstanceID);vec3 h=hash3(vec3(i,3.,f2.x*0.+f0.w*7.)),h2=hash3(vec3(i,4.,1.));float t=f2.x+h.x*40.;vec3 v=normalize(f1.xyz);vec3 r=normalize(cross(v,vec3(0.,1.,0.))),u=cross(r,v);
  vec3 c=f0.xyz+(r*(h.x-.5)*2.+u*(h.y-.5)*.8+v*(h.z-.5)*1.6)*f0.w+f1.xyz*f1.w*(1.+.10*(h2.x-.5))*f2.x+vec3(sin(t*.7+h.y*9.),sin(t*.53+h.z*9.),cos(t*.61))*f2.w;
  float bank=.35*cos(t*.7+h.y*9.);float beat=smoothstep(-.35,.25,sin(t*(.55+.3*h2.y)+h2.z*6.)),ph=t*(15.+5.*h2.x);if(up_>.5)beat=max(beat,1.-smoothstep(1.6,3.2,f2.x));float a1=mix(.14,.85*sin(ph)+.12,beat),a2=mix(-.10,.75*sin(ph-1.1)-.05,beat);
  vec3 q=vec3(a.x,0.,a.y);vec3 m=vec3(b.x,b.y,0.);if(b.w>.5){float s=abs(a.x),sd=sign(a.x),i0=min(s,.42),o0=max(s-.42,0.);q=vec3(sd*(cos(a1)*i0+cos(a1+a2)*o0),sin(a1)*i0+sin(a1+a2)*o0,a.y);float e=s<.42?a1:a1+a2;m=vec3(-sd*sin(e),cos(e),0.);}else{q=vec3(a.x,a.z,a.y);m=vec3(b.x,b.y,0.);}
  float cb=cos(bank),sb=sin(bank);q.xy=mat2(cb,sb,-sb,cb)*q.xy;m.xy=mat2(cb,sb,-sb,cb)*m.xy;w=c+(r*q.x+u*q.y+v*q.z)*f2.y*(.85+.3*h2.y);n=normalize(r*m.x+u*m.y+v*m.z);k=vec2(b.w,a.w);gl_Position=VP*vec4(w,1.);}`,
    HEAD + SKY + LIT + FRAME + SHOW + `in vec3 w,n;in vec2 k;uniform vec4 f2;void main(){if(clip>.5&&w.y<-.05)discard;vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;vec3 c=mix(vec3(.050,.046,.044),mix(vec3(.62,.60,.56),vec3(.06),smoothstep(.62,.80,k.y)*k.x),f2.z);
  float sh=cloudShade(w);vec3 col=c/PI*sunC*sh*(max(dot(N,sunD),0.)+k.x*.45*max(dot(-N,sunD),0.));put(col+c*amb(N));}`],
  /* a white stork: slow deep strokes, then a long glide with the tips of the wings open. a.z of a wing is how far back from its edge */
  stork: [HEAD + FRAME + `in vec4 a,b;uniform vec4 f0,f1,f2;uniform float up_;out vec3 w,n;out vec4 k;
void main(){float i=float(gl_InstanceID);vec3 h=hash3(vec3(i,3.,f0.w*700.)),h2=hash3(vec3(i,4.,f0.w*300.));float t=f2.x+h.x*40.;vec3 v=normalize(f1.xyz);v=normalize(vec3(v.x,v.y*.55,v.z));vec3 r=normalize(cross(v,vec3(0.,1.,0.))),u=cross(r,v);
  vec3 c=f0.xyz+(r*(h.x-.5)*2.+u*(h.y-.5)*.8+v*(h.z-.5)*1.6)*f0.w+f1.xyz*f1.w*(1.+.10*(h2.x-.5))*f2.x+vec3(sin(t*.7+h.y*9.),sin(t*.53+h.z*9.),cos(t*.61))*f2.w;
  float bank=.30*cos(t*.7+h.y*9.);float beat=max(smoothstep(-.2,.5,sin(t*(.55+.3*h2.y)+h2.z*6.)),up_*(1.-smoothstep(2.4,4.2,f2.x+h2.y)));float ph=t*(11.5+3.*h2.x);float a1=mix(.12,.72*sin(ph)+.16,beat),a2=mix(-.06,.55*sin(ph-1.0)-.10,beat);
  vec3 q,m;if(b.w>.5){float s=abs(a.x),sd=sign(a.x),i0=min(s,.44),o0=max(s-.44,0.);float tip=.42*pow(max(s-.60,0.),1.4)+.030*sin(3.14*min(s/.7,1.))-.05*a.z*a.z*(1.-s);q=vec3(sd*(cos(a1)*i0+cos(a1+a2)*o0),sin(a1)*i0+sin(a1+a2)*o0+tip+.045,a.y);float e=s<.44?a1:a1+a2;m=normalize(vec3(-sd*sin(e),cos(e),.16));}else{q=vec3(a.x,a.z,a.y);m=vec3(b.x,b.y,0.);}
  q.y+=-.035*sin(ph)*beat;float cb=cos(bank),sb=sin(bank);q.xy=mat2(cb,sb,-sb,cb)*q.xy;m.xy=mat2(cb,sb,-sb,cb)*m.xy;w=c+(r*q.x+u*q.y+v*q.z)*f2.y*(.94+.12*h2.y);n=r*m.x+u*m.y+v*m.z;k=vec4(b.w,a.w,a.z,abs(a.x));gl_Position=VP*vec4(w,1.);}`,
    HEAD + SKY + LIT + FRAME + SHOW + `in vec3 w,n;in vec4 k;void main(){if(clip>.5&&w.y<-.05)discard;vec3 V=normalize(eye-w),N=normalize(n);float wing=step(.5,k.x);if(wing>.5&&dot(N,V)<0.)N=-N;vec3 c=vec3(.74,.72,.67);
  if(wing>.5){float far=smoothstep(.60,.68,k.w);float black=max(smoothstep(.44,.52,k.z+.03*sin(k.w*70.)),far);float vane=.86+.14*abs(sin(k.w*62.));c=mix(c*(.94+.06*sin(k.z*30.)),vec3(.030,.029,.034)*vane,black);}else if(k.x>.2)c=vec3(.52,.075,.022);
  float sh=cloudShade(w),thin=wing*(.10+.55*smoothstep(.1,.5,c.g));vec3 A=amb(N);A=mix(A,vec3(dot(A,vec3(.3,.5,.2))),.45);vec3 H=normalize(V+sunD);
  vec3 col=c/PI*sunC*sh*(max(dot(N,sunD),0.)+thin*max(dot(-N,sunD),0.))+c*A*1.15+sunC*sh*.012*pow(max(dot(N,H),0.),24.);put(col);}`],
  /* a lantern, hung and swinging */
  lantern: [HEAD + FRAME + `in vec4 a,b;uniform vec4 hang,swing;/* the hook, how large; turn, lean across, lean along; standing, without its chain */out vec3 w,n,l;out vec2 k;void main(){vec3 p=a.xyz,m=b.xyz;float c=cos(swing.x),s=sin(swing.x);p.xz=mat2(c,s,-s,c)*p.xz;m.xz=mat2(c,s,-s,c)*m.xz;p.y-=4.4;
  c=cos(swing.y);s=sin(swing.y);p.xy=mat2(c,s,-s,c)*p.xy;m.xy=mat2(c,s,-s,c)*m.xy;c=cos(swing.z);s=sin(swing.z);p.yz=mat2(c,s,-s,c)*p.yz;m.yz=mat2(c,s,-s,c)*m.yz;l=a.xyz;w=hang.xyz+p*hang.w;n=m;k=vec2(a.w,b.w);gl_Position=VP*vec4(w,1.);}`,
    HEAD + NOISE + SKY + LIT + FRAME + SHOW + `in vec3 w,n,l;in vec2 k;uniform float flame;uniform vec4 swing;uniform vec3 tone;void main(){if(swing.w>.5&&l.y>1.02)discard;vec3 V=normalize(eye-w),N=normalize(n);if(dot(N,V)<0.)N=-N;vec3 r=reflect(-V,N);vec3 env=skyL(vec3(r.x,abs(r.y)+.02,r.z))*(r.y<0.?.35:1.);
  if(k.y<.5){float g=wv(l.xy*31.+l.z*17.);vec3 F=mix(vec3(.80,.50,.20),vec3(.62,.36,.13),g);vec3 H=normalize(V+sunD);vec3 col=env*F*.9+sunC*F*pow(max(dot(N,H),0.),60.)*.8+F*vec3(1.,.55,.22)*flame*.10*(1.+.6*N.y);put(col);return;}
  /* glass: each pane set in a net of lead, cut in stars, and lit by the flame behind it */
  float part=floor(k.x),u=fract(k.x)-.5;vec2 q=part<1.5?vec2(u*1.6,(l.y+.70)*2.6):part<2.5?vec2(u*2.,(l.y+.14)*2.8):vec2(u*1.8,(l.y-.46)*3.);
  float a=atan(q.y,q.x),R=length(q);float seg=PI/4.;float aa=mod(a+seg*.5,seg)-seg*.5;float st=R*cos(aa)/(.62+.0*R);float sq=max(abs(q.x),abs(q.y)),di=(abs(q.x)+abs(q.y))*.7071;float star=min(sq,di);
  float net=min(abs(star-.42),min(abs(star-.70),abs(R-.20)));float e=fwidth(star)*1.2+.012;float lead=1.-smoothstep(.022,.022+e,net);lead=max(lead,smoothstep(.455,.475,abs(u)));
  float z=star<.42?(R<.20?0.:1.):star<.70?2.:3.;float side=mod(k.y+z,4.);vec3 g=side<.5?vec3(1.,.42,.08):side<1.5?vec3(.05,.34,.62):side<2.5?vec3(.86,.075,.035):vec3(.06,.48,.24);g=mix(g,vec3(1.,.66,.26),z<.5?.95:.10);g=mix(g,g*tone,.5);
  float th=.8+.4*wv(q*9.+k.y*5.);float glow=(.35+1.9*exp(-dot(l.xz-.0,l.xz-.0)*2.-pow(l.y+.2,2.)*3.5))*th;
  vec3 col=g*g*flame*glow*vec3(1.25,1.,.8)+g*.30*sunC/PI*max(dot(-N,sunD),0.)+env*(.04+.9*pow(1.-max(dot(N,V),0.),5.));col=mix(col,vec3(.42,.27,.11)*(env*.5+flame*.03),lead);put(col);}`],
  /* what lies on the lens or hangs before it: the picture seen again, upside down, in every drop */
  glass: [FULL, HEAD + NOISE + `in vec2 uv;out vec4 o;uniform sampler2D C,B1,B2,B3;uniform vec2 px;uniform float time;uniform vec4 gls;/* how wet, how far the eye has come back to the glass, how fast it runs, how large */uniform vec4 bead;/* x y of the hanging drop, its size, how long its neck */uniform vec4 tip;/* the leaf's own end, x y; how far the leaf, and the drop, move while the shutter is open */
float cap(float r2){return sqrt(max(1.-r2,0.));}
/* drops that stay: each cell has one, that comes, sits and dries. xy the way it leans, z how high it stands */
vec3 still_(vec2 p,float t,float am){vec3 r=vec3(0.);vec2 i=floor(p),f=p-i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec3 h=hash3(vec3(i+g,1.)),h2=hash3(vec3(i+g,2.));if(h.z>am)continue;float life=fract(t*(.10+.12*h2.x)+h2.y);float a=smoothstep(0.,.02,life)*smoothstep(1.,.72,life);vec2 c=g+.18+.64*h.xy;float R=(.07+.27*h2.z*h2.z)*a;vec2 d=f-c;d.x*=1.+.12*sin(h.x*40.);d+=.05*vec2(wv(f*6.+h.xy*9.)-.5,wv(f*6.+h.yx*9.)-.5);float q=dot(d,d)/(R*R+1e-5);if(q<1.){float z=cap(q);if(z*R>r.z)r=vec3(d/max(R,1e-3),z*R);}}return r;}
/* drops that run: they hold, let go, hold again, and leave a thin wet way with beads in it */
vec3 run(vec2 p,float t,float am){vec3 r=vec3(0.);float col=floor(p.x);for(int k=-1;k<=1;k++){float c=col+float(k);vec3 h=hash3(vec3(c,5.,1.));float T=t*(.13+.10*h.y)+h.z*7.;float n=floor(T),q=fract(T);vec3 z=hash3(vec3(c,n,6.));if(z.x>am)continue;
    float st=q*5.;float y=1.25-1.5*(floor(st)+smoothstep(.35,.95,fract(st)))/5.;float x0=c+.25+.5*z.y;float wob=.10*sin(p.y*9.+z.z*20.)+.05*sin(p.y*23.+z.y*9.);vec2 d=vec2(p.x-x0-wob,(p.y-y)*8.);float R=.15+.09*z.z;d.y*=d.y>0.?.62:1.;float qq=dot(d,d)/(R*R);if(qq<1.){float zz=cap(qq);if(zz*R>r.z)r=vec3(d/R,zz*R);}
    float up=p.y-y;if(up>0.&&up<.55){float wd=R*.42*(1.-up/.55);float e=(p.x-x0-wob)/max(wd,1e-3);if(abs(e)<1.){float zz=cap(e*e)*wd*.5;if(zz>r.z)r=vec3(e*.6,0.,zz);}
      float by=p.y*26.;float bi=floor(by);vec3 bh=hash3(vec3(c,bi,7.+n));vec2 bd=vec2((p.x-x0-wob-.05*(bh.x-.5))*1.,(fract(by)-.5)/26.*8.);float br=.030+.045*bh.y*(1.-up/.55);float bq=dot(bd,bd)/(br*br);if(bq<1.&&bh.z<.6){float zz=cap(bq)*br;if(zz>r.z)r=vec3(bd/br,zz);}}}return r;}
vec3 under(){float as=px.y/px.x;vec3 sharp=texture(C,uv).rgb;float f=gls.y;vec3 bg=sharp;
  if(f>0.){vec3 s=vec3(0.);float w=0.;float R=f*.030;float r0=hash3(vec3(gl_FragCoord.xy,3.)).x*6.28;for(int i=0;i<28;i++){float a=float(i)*2.39996+r0,q=sqrt((float(i)+.5)/28.);vec2 d=vec2(cos(a),sin(a))*q*R;vec2 u=uv+d*vec2(1./as,1.);vec3 c=f>.5?texture(B2,u).rgb:texture(B1,u).rgb;float k=1.+.35*max(max(c.r,c.g),c.b)*0.;s+=c*k;w+=k;}bg=mix(sharp,s/w,smoothstep(0.,.25,f));}return bg;}
/* the water over it, at one point of a pixel */
vec3 over(vec2 uv,vec3 bg,float when){float as=px.y/px.x;vec2 p=vec2(uv.x*as,uv.y);
  vec3 r=vec3(0.);float z=gls.w;
  if(gls.x>0.){vec3 a=still_(p*7.5/z+3.,time,gls.x*.42);vec3 b=still_(p*19./z+9.,time*.8+3.,gls.x*.80);vec3 c=run(vec2(p.x*6.5/z,p.y),time*gls.z,gls.x*.8);if(a.z>0.)r=vec3(a.xy,1.);else if(b.z>0.)r=vec3(b.xy,.6);if(c.z>0.)r=vec3(c.xy,1.);}
  vec3 col=bg;
  if(r.z>0.){float q=dot(r.xy,r.xy);float dir_=cap(q);vec2 u=vec2(uv.x,mix(uv.y,.56,.75))-r.xy*vec2(.24,.50)*(1.25-.45*dir_);u=clamp(vec2(uv.x,mix(uv.y,.56,.75))-r.xy*vec2(.24,.46)*(1.25-.45*dir_),.004,.996);vec3 c=mix(textureLod(C,u,0.).rgb,textureLod(B1,u,0.).rgb,.4);
    /* the world stands on its head in it: ground above, sky below; its rim is dark where light is bent away, bright beneath */
    c*=mix(1.18,.10,smoothstep(.50,1.,q)*(.55+.45*smoothstep(-.6,.7,r.y)));c+=textureLod(B3,vec2(uv.x,.88),0.).rgb*(smoothstep(.20,.0,length(r.xy-vec2(-.34,.50)))*.9+.35*smoothstep(.55,.9,q)*smoothstep(-.35,-.8,r.y));float seen=smoothstep(1.,.86,q);col=mix(bg,c,seen);}
  /* one drop at the tip of a leaf */
  if(bead.z>0.){vec2 d=(p-vec2(bead.x*as,bead.y+tip.w*when))/bead.z;float nk=bead.w;float up=max(d.y,0.);float wd=1.-smoothstep(.15,1.25+nk,up)*.93;vec2 e=vec2(d.x/max(wd,.05),d.y>0.?d.y/(1.25+nk):d.y);float q=dot(e,e);
    /* the leaf: a long blade that comes in from above, ribbed, wet, the light behind it */
    vec2 l=p-vec2(tip.x*as,tip.y+tip.z*when);float ang=.62;l=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*l;l.x+=.22*l.y*l.y;float W=.010+.105*pow(clamp(l.y*1.5,0.,1.),.75);float ed=abs(l.x)/W;
    if(l.y>-.012&&ed<1.){float rib=abs(l.x)/.006;float v=.5+.5*sin((l.y*1.-abs(l.x)*1.8)*420.);vec3 base=texture(B3,uv*vec2(1.,.6)+vec2(0.,.3)).rgb;vec3 lf=base*vec3(.20,.34,.13)*(.55+.35*v)*(.55+.6*ed);lf+=base*vec3(.7,.85,1.)*.55*smoothstep(.80,.97,ed)*(1.-smoothstep(.985,1.,ed)*.5);lf=mix(lf,base*vec3(.45,.6,.35),smoothstep(1.5,.4,rib)*.6);
      vec3 dw=still_(l*46.+3.,0.17,.62);if(dw.z>0.){float qq=dot(dw.xy,dw.xy);lf=mix(lf,texture(B2,uv-dw.xy*.10).rgb*(.35+.9*smoothstep(1.,.2,qq)),.8);lf+=base*smoothstep(.3,.0,length(dw.xy-vec2(-.35,.4)))*1.6;}col=mix(col,lf,smoothstep(1.,.965,ed)*smoothstep(-.012,-.004,l.y));}
    if(q<1.){float zc=cap(q);vec2 u=vec2(.5,.47)-e*vec2(.40/as*1.2,.44)*(1.25-.55*zc);vec3 c=textureLod(C,clamp(u,.003,.997),0.).rgb*1.25;float rim=smoothstep(.55,1.,q);c*=mix(1.,.10,rim*rim);c+=textureLod(B3,vec2(.5,.95),0.).rgb*(smoothstep(.16,.0,length(e-vec2(-.42,.40)))*2.6+.8*smoothstep(.86,.97,q)*smoothstep(1.,.97,q)*(.4+.6*max(-e.y,0.)));col=mix(col,c,smoothstep(1.,.965,q));}}
  return col;}
/* sixteen points in every pixel: a thin wet way is a smooth line, not a row of steps */
void main(){vec3 bg=under(),c=vec3(0.);int N=abs(tip.w)+abs(tip.z)>.0015?80:16;float ph=hash3(vec3(gl_FragCoord.xy,floor(time*977.)+5000.)).x;for(int i=0;i<N;i++){vec2 q=vec2((float(i&15)+.5)/16.,float(((i&1)<<3)|((i&2)<<1)|((i&4)>>1)|((i&8)>>3))/16.+.03125)-.5;c+=over(uv+q*px,bg,(float(i)+ph)/float(N)-.5);}o=vec4(c/float(N),1.);}`],
  /* the night earth, from so high that it turns: its cities are the app's own list, each at its own place */
  earth: [FULL, HEAD + `in vec2 uv;out vec4 o;uniform mat4 IVP;uniform vec3 eye,sunD;uniform float weight,time;uniform sampler2D GM;
float n3v(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,g);s+=hash3(i+g).x*w.x*w.y*w.z;}return s;}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3v(p);p=p*2.03+7.;a*=.5;}return s;}
/* ridges: 0 in the valleys, 1 on the crests */
float rg(vec3 p){float a=.55,s=0.,w=1.;p+=.35*vec3(n3v(p*1.7),n3v(p*1.7+9.),n3v(p*1.7+21.));for(int i=0;i<6;i++){float r=1.-abs(2.*n3v(p)-1.);r*=r;s+=a*r*w;w=clamp(r*1.6,0.,1.);p=p*2.07+5.;a*=.48;}return s;}
void main(){vec4 a=IVP*vec4(uv*2.-1.,1.,1.),b=IVP*vec4(uv*2.-1.,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w),ro=eye;vec3 c=vec3(0.);
  float B=dot(ro,d),C=dot(ro,ro)-1.,h=B*B-C;float near=-B;float miss=sqrt(max(dot(ro,ro)-B*B,0.));
  /* stars */
  if(h<0.){for(int k=0;k<2;k++){float S_=k==0?90.:200.;vec3 q=d*S_,i=floor(q);for(int e=0;e<8;e++){vec3 g=i+vec3(e&1,(e>>1)&1,e>>2)*sign(fract(q)-.5);vec3 z=hash3(g+float(k)*50.);if(z.x<(k==0?.020:.045)){vec3 pp=normalize(g+.2+.6*hash3(g+31.));float r=acos(min(dot(pp,d),1.));float m=pow(z.y,6.)*(k==0?1.5:.35)+.02;float w=.0006;c+=m*exp(-r*r/(w*w))*mix(vec3(.75,.85,1.2),vec3(1.2,.95,.75),z.z*z.z)*.9;}}}}
  else if(near>0.){float t=-B-sqrt(h);vec3 p=ro+d*t,n=p;float mu=dot(n,sunD);float day=smoothstep(-.10,.22,mu);vec2 m=vec2(atan(p.x,p.z)/6.2831853+.5,asin(clamp(p.y,-1.,1.))/3.14159265+.5);float L=textureLod(GM,m,0.).r;/* no coast is drawn: we have the cities, not the shore. Only their own glow lies round them */
    float r=fb(p*7.)*.5+fb(p*23.)*.5;vec3 g=vec3(.0009,.0018,.0042)*(.7+.6*r)+vec3(.0075,.0040,.0016)*L*L;
    float cl=smoothstep(.52,.78,fb(p*5.+vec3(0.,time*.004,3.)+.7*fb(p*11.)));g=mix(g,vec3(.0042,.0056,.0095),cl*.6);
    /* the snow under a climbing eye: ranges with the moon on one side of them and fjords between, finer as the eye is nearer, so
       that they fall away at one rate; from very high they are gone in the dark */
    {float H=length(ro)-1.;if(H<.12){float l=log2(2.6/H),e=floor(l),q=l-e;vec3 mo=normalize(vec3(.35,.2,-.6));mo=normalize(mo-n*dot(mo,n));float hA=0.,hB=0.,lA=0.,lB=0.;
      for(int k=0;k<2;k++){float z=exp2(e+float(k));vec3 u=p*z+(e+float(k))*3.7;float a=rg(u),b=rg(u+mo*.02);if(k==0){hA=a;lA=(a-b)/.02;}else{hB=a;lB=(a-b)/.02;}}
      float hh=mix(hA,hB,q),li=mix(lA,lB,q);float snow=smoothstep(.20,.30,hh);vec3 s=mix(vec3(.0009,.0017,.0036),vec3(.0050,.0076,.0128)*clamp(.55+.34*li,.10,2.3),snow);
      g=mix(g,s,smoothstep(.12,.022,H));}}
    /* thin cloud under a climbing eye: as fine as the eye is near, so that it always falls away at the same rate */
    float H=length(ro)-1.;if(H<.3){float l=log2(.9/H),e=floor(l),q=l-e;float hz=mix(fb(p*exp2(e)+e*3.),fb(p*exp2(e+1.)+e*3.+3.),q);g=mix(g,vec3(.0052,.0085,.0135),smoothstep(.50,.84,hz)*.62*smoothstep(.3,.05,H));}
    vec3 dc=mix(vec3(.010,.028,.070),vec3(.55),cl);g+=dc*day*.8*mix(vec3(1.,.45,.18),vec3(1.),smoothstep(0.,.25,mu));
    float fr=pow(1.-max(dot(n,-d),0.),3.);g+=vec3(.016,.042,.125)*fr*(.35+2.2*smoothstep(-.35,.25,mu));c=g;}
  /* the air at the rim, brightest where dawn lies */
  if(near>0.){float hh=max(miss-1.,0.);vec3 q=normalize(ro+d*near);float mu=dot(q,sunD);float at_=exp(-hh/.0105)*step(1.,miss);float dw=smoothstep(-.42,.12,mu);c+=at_*(vec3(.040,.105,.31)*(.16+1.3*dw)+vec3(1.9,.72,.26)*pow(dw,2.5)*exp(-hh/.0045)*1.1);}
  o=vec4(c,1.)*weight;}`],
  city: [HEAD + `in vec4 a;/* place on the globe, how many live there */uniform mat4 VP;uniform vec3 eye,sunD;uniform vec2 px;uniform float weight,size;out vec4 k;void main(){vec3 n=a.xyz;vec3 v=normalize(eye-n);float up=dot(n,v);vec4 c=VP*vec4(n*(1.+min(.0004,(length(eye)-1.)*.1)),1.);gl_Position=vec4(2.,2.,2.,1.);k=vec4(0.);if(up<=.0||c.w<=0.)return;float dist=length(eye-n);
  float h=hash3(vec3(gl_VertexID,1.,1.)).x;float s=(.55+1.25*a.w)*size/dist*.0026/px.y;s=min(s,.0075/px.y);/* a town close below is a light, not a lake of it */float mn=1.6;float f=min(1.,s*s/(mn*mn));gl_PointSize=max(s,mn)*2.2;gl_Position=vec4(c.xy/c.w,0.,1.);float night=smoothstep(.06,-.10,dot(n,sunD));k=vec4(mix(vec3(1.,.56,.22),vec3(1.,.86,.64),h*h),0.)*(.55+2.2*a.w*a.w)*f*night*smoothstep(0.,.30,up)*weight;}`,
    `#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(k.rgb*(exp(-r*5.)*1.5+.10*(1.-r)),0.);}`],
  /* the light from all round: from each point rays go out over the half of the world it faces. One that meets something in
     the picture brings back that thing's own light, one that meets nothing brings back the sky's. */
  gather: [FULL, HEAD + SKY + LIT + `in vec2 uv;out vec4 o;uniform sampler2D C,D,A,NM;uniform mat4 IVP,VP;uniform vec3 eye;uniform vec2 px;uniform vec4 jit;uniform float seedf,turn_;
vec3 at(vec2 u,float z){vec4 a=IVP*vec4(u*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
void main(){vec3 c=texture(C,uv).rgb;vec4 a=texture(A,uv);if(a.a<=0.){o=vec4(c,1.);return;}float z=texture(D,uv).r;vec3 p=at(uv,z),n=normalize(texture(NM,uv).xyz);float t=length(p-eye);
  vec3 L=vec3(0.);vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),B=cross(n,T);
  /* each point's rays are spread evenly over all its samples, from a start of its own: chance alone leaves stone in shade speckled */vec3 h0=hash3(vec3(gl_FragCoord.xy,seedf));
  for(int k=0;k<2;k++){vec3 h=fract(h0+(turn_*2.+float(k)+.5)*vec3(.8191725134,.6710436067,.5497004779));float ph=6.2832*h.x,r=sqrt(h.y);vec3 d=normalize(T*r*cos(ph)+B*r*sin(ph)+n*sqrt(1.-h.y));
    float far=k==0?.05*t+.7:.35*t+5.;vec3 G=mix(aGnd,mix(aHor,aUp,smoothstep(0.,.7,d.y)),smoothstep(-.12,.06,d.y));float s0=h.z;vec3 q0=p+n*(.0015*t+.004);
    for(int i=0;i<14;i++){float f=(float(i)+s0)/14.;f*=f;vec3 q=q0+d*far*f;vec4 s=VP*vec4(q,1.);if(s.w<.05)break;vec3 u=s.xyz/s.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=textureLod(D,u.xy,0.).r;if(zz<u.z){vec3 m=at(u.xy,zz);float gap=length(q-eye)-length(m-eye);if(gap>.0008*t&&gap<.06*t*f+.25+.25*far*f){vec4 ma=textureLod(A,u.xy,0.);G=min(textureLod(C,u.xy,0.).rgb,vec3(60.))+ma.rgb*amb(textureLod(NM,u.xy,0.).xyz)*.45;break;}}}
    L+=G*.5;}
  o=vec4(c+a.rgb*L*a.a,1.);}`]
};
