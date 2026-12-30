/* The Field's phone, its table and its room, traced ray by ray and drawn over the land in the land's own light, so that lens, bloom and grain
   are shared. All lengths here are the phone's own pixels: 412 across, 5.9 to a millimetre. The app's screen is its photograph (chart.js). */
P.phone = [
  FULL,
  HEAD +
    NOISE +
    `in vec2 uv;out vec4 o;uniform sampler2D UI,INV;uniform mat4 IVP;uniform vec3 eye;
uniform float time,more_;/* the laptop and the watch are there */uniform sampler2D UL,UW;uniform vec4 room;/* the lamp, the window, the sun through it, the dust in the air */
uniform vec4 ph,phS,phC,phT;/* there, life, touch, screen; middle of the chart and size; first square, step, width; touched square, its ring, metres to a pixel */
uniform float exI;/* one over the exposure, to give a screen the light it needs to be seen as it is */
const float TH=47.,RD=56.;
float bx(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 HW(){return phS.zw*.5+vec2(9.,9.);}
/* a display's colour as light: what the film's own curve will turn back into that colour */
float inv1(float v){v=clamp(v,0.,1.)*255.;int i=int(v);return mix(texelFetch(INV,ivec2(i,0),0).r,texelFetch(INV,ivec2(min(i+1,255),0),0).r,fract(v));}
vec3 shown(vec3 l){vec3 s=mix(l*12.92,1.055*pow(max(l,1e-5),vec3(1./2.4))-.055,step(.0031,l));float y=dot(s,vec3(.2126,.7152,.0722));s=y+(s-y)*vec3(.80,.86,.98);s=pow(max(s,0.),vec3(1.05))*1.03;return vec3(inv1(s.r),inv1(s.g),inv1(s.b));}
float slab(vec3 p){vec2 w=vec2(bx(p.xz,HW(),RD),abs(p.y+TH*.5)-TH*.5)+7.;return min(max(w.x,w.y),0.)+length(max(w,0.))-7.;}
/* ---- what stands on the table: a glass of tea, and dates in a glazed dish ---- */
const vec3 GL=vec3(1090.,-TH,-640.),DI=vec3(760.,-TH,-210.);
float smin_(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
const float TL=.905;/* how high the tea stands */
float TR(float h){float y=clamp(h/430.,0.,1.);return 118.+34.*y*y+10.*sin(y*9.);}
float tea(vec3 p){p-=GL;float r=TR(p.y);vec2 w=vec2(length(p.xz)-r,abs(p.y-215.)-215.);return (min(max(w.x,w.y),0.)+length(max(w,0.))-5.)*.85;}
float dish(vec3 p){p-=DI;float l=length(p.xz);float h=78.*smoothstep(110.,300.,l)+10.;float d=max(abs(p.y-h)-7.,l-300.);d=max(d,-1e3);d=min(d*.72,max(abs(p.y-8.)-8.,abs(l-120.)-14.));return min(d,length(vec2(l-300.,p.y-88.))-8.);}
float date1(vec3 p,vec3 c,float a,float t){p-=c;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;p.xy=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xy;float p0=p.x,r=43.*(1.-.13*pow(abs(p.x)/92.,2.));p.x-=clamp(p.x,-54.,54.);float g=atan(p.z,p.y);float w=wv(vec2(g*2.3+c.x,p0*.018+c.z)),w2=wv(vec2(g*5.1+c.z+w*2.,p0*.030+c.x));return (length(p)-r+7.*(1.-abs(w*2.-1.))*(1.-abs(w*2.-1.))+3.2*pow(1.-abs(w2*2.-1.),3.)+.8*wv(vec2(g*14.,p0*.11)))*.62;}
float dates(vec3 p){vec3 q=p-DI;float d=date1(q,vec3(-70.,62.,-60.),.5,.05);d=min(d,date1(q,vec3(75.,60.,-85.),-.7,-.08));d=min(d,date1(q,vec3(5.,64.,40.),1.9,.05));d=min(d,date1(q,vec3(-125.,70.,75.),-.3,.12));d=min(d,date1(q,vec3(135.,68.,60.),1.1,-.1));d=min(d,date1(q,vec3(10.,132.,-25.),.15,.1));d=min(d,date1(q,vec3(-20.,70.,-165.),.05,0.));return d;}
/* ---- a laptop standing open behind, turned to us, and a watch laid down beside the phone ---- */
const vec3 LT=vec3(560.,-TH,-1780.),WT=vec3(-690.,-TH,-90.);const vec2 LH=vec2(1010.,690.);const float LA=.47,LB=.30;
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec3 toLap(vec3 p){p-=LT;float c=cos(LA),s=sin(LA);p.xz=mat2(c,-s,s,c)*p.xz;return p;}
vec3 toLid(vec3 q){q-=vec3(0.,60.,-LH.y+18.);float c=cos(LB),s=sin(LB);q.yz=mat2(c,s,-s,c)*q.yz;return q;}/* y up the lid, z out of the screen */
float slab2(vec3 p,vec2 h,float t,float r,float e){vec2 w=vec2(bx(p.xz,h,r),abs(p.y)-t)+e;return min(max(w.x,w.y),0.)+length(max(w,0.))-e;}
vec2 laptop(vec3 p){vec3 q=toLap(p);float b=slab2(q-vec3(0.,34.,0.),LH,24.,60.,9.);b=max(b,-slab2(q-vec3(0.,58.,268.),vec2(330.,208.),1.6,22.,1.));vec3 l=toLid(q);float d=slab2(vec3(l.x,l.z+13.,l.y-LH.y*.955),vec2(LH.x,LH.y*.955),13.,52.,7.);return d<b?vec2(d,5.):vec2(b,4.);}
vec3 toWatch(vec3 p){p-=WT;float c=cos(-.95),s=sin(-.95);p.xz=mat2(c,-s,s,c)*p.xz;return p;}
vec2 watch(vec3 p){vec3 q=toWatch(p);float r=length(q.xz);vec2 w=vec2(r-131.,abs(q.y-54.)-29.)+12.;float d=min(max(w.x,w.y),0.)+length(max(w,0.))-12.;/* a raised rim, and the crown */d=min(d,length(vec2(r-119.,q.y-82.))-6.);vec3 k=q-vec3(142.,54.,0.);d=min(d,max(length(k.yz)-19.-.9*cos(atan(k.y,k.z)*28.),abs(k.x)-13.));
  /* the strap: out from the case, over, and down to lie on the wood */float u=abs(q.z);float hy=12.+34.*smoothstep(330.,120.,u)+10.*sin(clamp((u-330.)/420.,0.,1.)*3.14);float wd_=mix(98.,74.,smoothstep(130.,560.,u));vec2 b=vec2(abs(q.x)-wd_,abs(q.y-hy)-9.);float e=(min(max(b.x,b.y),0.)+length(max(b,0.)));e=max(e,u-(q.z>0.?640.:560.));e=max(e,96.-u);e=max(e,-(q.z>250.&&q.z<600.?length(vec2(q.x,mod(q.z,44.)-22.))-9.:1e3));e=e*.8-3.;return e<d?vec2(e,7.):vec2(d,6.);}
vec2 things0(vec3 p){vec2 r=vec2(tea(p),1.);float bd=length(vec3(p.x-DI.x,(p.y-DI.y)*1.4,p.z-DI.z))-330.;if(bd>60.)return bd<r.x?vec2(bd,2.):r;float d=dish(p);if(d<r.x)r=vec2(d,2.);d=dates(p);if(d<r.x)r=vec2(d,3.);return r;}
vec2 things(vec3 p){vec2 r=things0(p);if(more_>.5){vec2 e=laptop(p);if(e.x<r.x)r=e;e=watch(p);if(e.x<r.x)r=e;}return r;}
/* ---- the light of the room ---- */
const vec3 LP=vec3(1050.,1500.,-1500.),WD=vec3(-.70,.62,-.36);
const vec3 LAMP=vec3(1.,.56,.24),SKYC=vec3(.36,.56,1.),SUNC=vec3(1.,.72,.40);
const vec3 SD=vec3(-.66,.47,-.40);
/* the room as something polished sees it, sharp or soft: a tall window of eight panes, a shaded lamp, dark walls */
vec3 envi(vec3 d,float r){vec3 u=normalize(cross(vec3(0.,1.,0.),WD)),v=cross(WD,u);float f=dot(d,normalize(WD));vec2 q=vec2(dot(d,normalize(u)),dot(d,normalize(v)))/max(f,.02);
  float e=.02+r*.9;float w=f>0.?smoothstep(.50+e,.50-e,abs(q.x))*smoothstep(.86+e,.86-e,abs(q.y)):0.;float bar=mix(1.,smoothstep(.012,.03,abs(q.x))*smoothstep(.012,.03,abs(abs(q.y)-.29)),smoothstep(.2,.02,r));
  vec3 l=normalize(LP);float a=acos(clamp(dot(d,l),-1.,1.));float s=.10+r*.5;vec3 c=SKYC*room.y*2.6*w*bar*(.02/(.02+r*r*.06))+SUNC*room.z*1.6*w*bar;
  c+=LAMP*room.x*(7.*exp(-pow(a/s,2.))*(.012/(.012+r*r*.25))+.16*exp(-a*1.6));return c+(LAMP*room.x*.030+SKYC*room.y*.045)*(.6+.4*d.y);}
/* sun through the panes, with a branch moving outside; k: how soft */
float panes(vec3 p){vec2 q=p.xz-SD.xz/SD.y*(p.y+TH);q=mat2(.87,.50,-.50,.87)*(q-vec2(40.,-60.));vec2 c=vec2(430.,560.),g=abs(fract(q/c+vec2(.5,.5))-.5)*c;float w=smoothstep(24.,46.,g.x)*smoothstep(24.,46.,g.y);w*=smoothstep(910.,860.,abs(q.x))*smoothstep(1180.,1120.,abs(q.y));
  float lf=fbm(q*.0062+vec2(time*.05,0.),4);return w*mix(1.,smoothstep(.40,.56,lf+.10*sin(time*.6)),.55);}
/* the phone's shade: from the lamp, soft with distance; from the window, wide; from the sun, crisp */
float shadeTo(vec3 p,vec3 l,float soft){float s=1.;for(int i=0;i<5;i++){float h=TH*(float(i)+.5)/5.;vec3 q=p+l/l.y*h;s=min(s,smoothstep(-soft*(h+4.)*.5,soft*(h+4.),bx(q.xz,HW(),RD)));}return s;}
float standing(vec3 p,vec3 l,float k){float s=1.,t=30.;for(int i=0;i<18;i++){float d=things(p+l*t).x;s=min(s,k*d/t);t+=clamp(d,18.,120.);if(s<.01||t>1500.)break;}return clamp(s,0.,1.);}
/* a thing in the room, lit: colour, how smooth, how metal */
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 a,float rough,float metal,float ao,float self){
  vec3 L=LP-p;float d2=dot(L,L);L/=sqrt(d2);float nl=max(dot(n,L),0.)*2.6e6/d2;float sh=self>.5?standing(p+n*6.,L,9.):1.;
  vec3 e=LAMP*room.x*nl*1.9*sh+(SKYC*room.y*(.12+.95*max(dot(n,normalize(WD))*.75+.25,0.)))+LAMP*room.x*.10;e+=SUNC*room.z*9.*max(dot(n,normalize(SD)),0.)*panes(p)*(self>.5?standing(p+n*6.,normalize(SD),16.):1.);e*=ao;
  float fr=mix(.04,1.,metal);float f=fr+(max(1.-rough,fr)-fr)*pow(1.-max(dot(n,v),0.),5.);
  return a*(1.-metal)*e/PI*2.+envi(reflect(-v,n),rough)*mix(vec3(1.),a,metal)*f*mix(ao,1.,.3);}
/* walnut: long fibres, the rings they were cut from, pores, a worn wax */
vec3 wood(vec2 p,float px_,out vec2 bump,out float gl){p=mat2(.966,.259,-.259,.966)*p;float W=690.,r=floor(p.y/W+.37);vec2 f=vec2(p.x+r*917.,(fract(p.y/W+.37)-.5)*W);vec3 h=hash3(vec3(r,5.,2.));
  float warp=wv(vec2(f.x*.0011+h.x*9.,f.y*.004+h.y*7.))*210.+wv(vec2(f.x*.0042,f.y*.011+3.))*46.;float ring=f.y*.8+warp+h.z*300.;
  float a=ring*.055,g=.5+.5*sin(a+2.2*sin(a*.31));g=pow(g,1.7);float n1=fbm(vec2(f.x*.012,f.y*.42)+h.xy*30.,4),n2=wv(vec2(f.x*.030,f.y*1.35));float fade=exp(-px_*.55);
  float pore=smoothstep(.70,.86,wv(vec2(f.x*.022+7.,f.y*.62)))*smoothstep(.35,.75,n1)*fade;
  vec3 c=mix(vec3(.105,.046,.021),vec3(.300,.150,.070),clamp(.25+.55*(1.-g)+.75*(n1-.5),0.,1.));c*=.82+.34*mix(.5,n2,fade);c*=.78+.4*h.x;c*=1.-.55*pore;
  float ed=abs(abs(f.y)-W*.5);c*=mix(.12,1.,smoothstep(1.,5.5,ed));bump=vec2(0.,(n2-.5)*.055*fade+(n1-.5)*.05-.35*sign(f.y)*exp(-ed*.35));gl=.30+.22*n1+.25*pore;return c;}
void main(){vec4 a=IVP*vec4(uv*2.-1.,1.,1.),b=IVP*vec4(uv*2.-1.,-1.,1.);vec3 rd=normalize(a.xyz/a.w-b.xyz/b.w);float k=phT.w;
  vec3 ro=vec3(eye.x/k+phS.x-phS.z*.5,(eye.y-.42)/k,eye.z/k+phS.y-phS.w*.5);float down=min(rd.y,-1e-3);
  float t=-ro.y/down;vec3 P=ro+rd*t;vec2 c=P.xz+phS.zw*.5;float px_=t*fwidth(uv.y)*1.;
  vec2 dx=dFdx(c),dy=dFdy(c);float w1=max(length(vec2(dx.x,dy.x)),1e-4),fp=length(fwidth(c))*.7;
  float d=bx(P.xz,HW(),RD);vec3 C=vec3(0.);float A=1.;
  /* the top glass, flat to a hair from its edge */
  float ins=clamp(.5-(d+7.)/w1,0.,1.);
  if(ins>0.){float sc=bx(P.xz,phS.zw*.5,RD-11.);float on_=clamp(.5-sc/w1,0.,1.);
    vec3 scr=textureGrad(UI,clamp(c/phS.zw,0.,1.),dx/phS.zw*.8,dy/phS.zw*.8).rgb;
    vec2 cel=clamp(floor((c-phC.xy+(phC.z-phC.w)*.5)/phC.z),vec2(0.),vec2(17.,6.)),mid=phC.xy+cel*phC.z+phC.w*.5;
    float ce=bx(c-mid,vec2(phC.w*.5+.9),3.),fe=bx(c-phS.xy,vec2(9.,3.5)*phC.z,2.);
    float far=length(cel-phT.xy)*24.,on=smoothstep(0.,46.,ph.y-far),front=on*(1.-on)*4.;
    float inS=clamp(.5-ce/w1,0.,1.),inF=clamp(.5-fe/w1,0.,1.);
    vec3 col=shown(scr)*exI*ph.w*on_;float al=1.;al=mix(al,1.-on,inS);float gap=inF*(1.-inS);al=mix(al,1.-.82*on,gap);
    vec3 rim=vec3(1.,.62,.24)*exI*2.;col+=rim*front*(.26*inS+.12*gap);vec2 tq=c-(phC.xy+phT.xy*phC.z+phC.w*.5);float grow=length(tq),te=bx(tq,vec2(phC.w*.5+2.),4.);
    vec3 add=rim*ph.z*(1.8*(1.-smoothstep(0.,1.+w1*.5,abs(te)))+.40*exp(-max(te,0.)/7.));add+=rim*.55*exp(-pow((grow-phT.z)/3.5,2.))*step(.1,phT.z)*exp(-phT.z/60.);
    add+=rim*.05*smoothstep(0.,240.,ph.y)*exp(-max(fe,0.)/16.)*(1.-inF);
    /* glass: what it mirrors, and the camera's eye under it */
    vec3 r=reflect(rd,vec3(0.,1.,0.));float fr=.038+.962*pow(1.-max(r.y,0.),5.);vec3 gl=envi(r,.03)*fr+SUNC*room.z*panes(P)*.010;add+=gl*(1.-inF*.8*smoothstep(0.,300.,ph.y));
    float cam=length(P.xz-vec2(0.,-phS.w*.5+17.));float cm=clamp(.5-(cam-7.5)/w1,0.,1.);col=mix(col,vec3(.0006,.0008,.0012)+vec3(.02,.03,.07)*exI*.25*exp(-pow((cam-3.2)/1.3,2.)),cm*on_);al=mix(al,1.,cm);
    C=col*al+add;A=al;}
  if(ins<1.){vec3 R_=vec3(0.);vec3 V=-rd;float s=max((8.-ro.y)/down,0.);bool hit=false;vec3 q;
    if(d<TH*8.+40.)for(int i=0;i<56;i++){q=ro+rd*s;float e=slab(q);if(e<.12+s*.0002){hit=true;break;}if(q.y<-TH-1.)break;s+=e*.95;}
    float t2=(-TH-ro.y)/down;vec3 T=ro+rd*t2;
    /* do we meet something on the table first? */
    float u=max(((more_>.5?1500.:400.)-ro.y)/down,0.),mt=0.;bool ob=false;vec3 z;
    if(!hit&&(T.x>120.||more_>.5)){u=max(u,0.);for(int i=0;i<140;i++){z=ro+rd*u;vec2 e=things(z);if(e.x<.25+u*.0003){ob=true;mt=e.y;break;}u+=e.x*.9;if(u>t2+30.||z.y<-TH-2.)break;}}
    if(hit){vec2 e=vec2(.4,0.);vec3 n=normalize(vec3(slab(q+e.xyy)-slab(q-e.xyy),slab(q+e.yxy)-slab(q-e.yxy),slab(q+e.yyx)-slab(q-e.yyx)));float y=-q.y/TH;
      /* brushed titanium between two bright chamfers; the port, the grille, the keys, the lines of the aerial */
      vec3 alb=vec3(.60,.565,.52);float rough=.26+.05*wv(vec2((q.x+q.z)*.02,q.y*3.));float band=smoothstep(.90,.99,abs(y*2.-1.));alb=mix(alb,vec3(.82,.78,.72),band);rough=mix(rough,.10,band);
      float ao=mix(.32,1.,smoothstep(1.05,.45,y));vec2 hw=HW();float dark=0.;
      if(n.z>.7){float port=bx(vec2(q.x,q.y+TH*.5),vec2(27.,8.5),8.4);dark=smoothstep(.8,-.8,port);alb=mix(alb,vec3(.8),smoothstep(2.6,1.6,abs(port-1.6)));for(int j=0;j<6;j++){float hx=62.+float(j)*13.5;dark=max(dark,smoothstep(.7,-.7,length(vec2(abs(q.x)-hx,q.y+TH*.5))-3.7));}}
      if(abs(n.x)>.7){float key=min(bx(vec2(q.z+185.,q.y+TH*.5),vec2(38.,9.),8.),bx(vec2(q.z+290.,q.y+TH*.5),vec2(52.,9.),8.));if(q.x>0.)ao*=mix(1.,.35,smoothstep(1.8,.4,abs(key)));}
      float ln=min(abs(abs(q.z)-hw.y+92.),1e3);if(abs(n.x)>.7)alb*=mix(1.,.55,smoothstep(3.4,2.4,ln));
      R_=lit(q,n,V,alb,rough,1.,ao,0.)+alb*.02*(LAMP*room.x+SKYC*room.y);R_*=1.-.97*dark;float seam=smoothstep(1.6,.6,abs(slab(vec3(q.x,-TH*.5,q.z))+7.5+0.*y))*0.;R_*=1.-seam;
      R_=mix(R_,vec3(0.),.85*smoothstep(1.5,.3,abs(-q.y-6.8))*step(abs(n.y),.75));}
    else if(ob){vec2 e=vec2(.8,0.);vec3 n=normalize(vec3(things(z+e.xyy).x-things(z-e.xyy).x,things(z+e.yxy).x-things(z-e.yxy).x,things(z+e.yyx).x-things(z-e.yyx).x));
      if(mt>3.5&&mt<5.5){vec3 q=toLap(z);vec3 al=vec3(.50,.505,.52);
        if(mt<4.5){float top=smoothstep(.8,.95,n.y);vec2 k=q.xz-vec2(0.,-190.);float kb=bx(k,vec2(880.,235.),18.);vec2 kp=vec2(k.x+880.,k.y+235.)/vec2(110.,94.);kp.x+=floor(kp.y)*.27;vec2 kf=(fract(kp)-.5)*vec2(110.,94.);float ky=bx(kf,vec2(49.,41.),12.);float sp=floor(kp.y)>3.5&&abs(k.x)<290.?bx(vec2(k.x,(fract(kp.y)-.5)*94.),vec2(270.,41.),12.):ky;float in_=smoothstep(2.,-2.,kb)*top;
          al=mix(al,mix(vec3(.012),vec3(.028,.029,.032),smoothstep(2.5,-1.5,sp)),in_);R_=lit(z,n,V,al,mix(.34,.45,in_),mix(1.,0.,in_),mix(1.,mix(.5,1.,smoothstep(3.,-3.,sp)),in_),1.)+al*.03*(LAMP*room.x+SKYC*room.y);
          /* the screen's own light falls on the keys */float up_=clamp(1.-(q.z+LH.y)/900.,0.,1.);R_+=al*vec3(.42,.45,.80)*exI*.13*up_*top;}
        else{vec3 l=toLid(q);vec2 s=vec2(l.x,l.y-LH.y*.955);float fr=bx(s,vec2(LH.x-34.,LH.y*.955-34.),20.);bool face=l.z>-3.5;if(face){vec2 su=vec2(s.x/(LH.x-34.),-s.y/(LH.y*.955-34.))*.5+.5;vec2 px2=vec2(fwidth(uv.y)*u*1.2)/vec2(LH.x*2.,LH.y*1.91);vec3 sc=shown(textureGrad(UL,su,vec2(px2.x,0.),vec2(0.,px2.y)).rgb)*exI*.92;vec3 glz=envi(reflect(rd,n),.06)*(.03+.5*pow(1.-max(dot(n,V),0.),5.));R_=mix(vec3(.004),sc,smoothstep(1.5,-1.5,fr))/(.62*exI)+glz*.7;R_=mix(R_,al*.25,smoothstep(28.,31.,fr));}
          else R_=lit(z,n,V,al,.32,1.,1.,1.);}}
      else if(mt>5.5){vec3 q=toWatch(z);float r=length(q.xz);if(mt<6.5){float fc=smoothstep(116.,114.,r)*step(70.,q.y);R_=lit(z,n,V,mix(vec3(.10,.10,.105),vec3(.30,.30,.31),smoothstep(.2,.9,abs(n.y))),.20,1.,1.,1.);if(fc>0.){vec2 w=q.xz/110.*.5+.5;float px3=fwidth(uv.y)*u*1.2/220.;vec3 sc=shown(textureGrad(UW,vec2(w.x,w.y),vec2(px3,0.),vec2(0.,px3)).rgb)*exI;vec3 g_=envi(reflect(rd,vec3(0.,1.,0.)),.04)*.05+SUNC*room.z*panes(z)*.008;R_=mix(R_,mix(vec3(.002),sc,smoothstep(110.5,109.,r))/(.62*exI)+g_,fc);}}
        else{float st=smoothstep(4.,2.5,abs(abs(q.x)-mix(98.,74.,smoothstep(130.,560.,abs(q.z)))+11.))*step(.45,fract(q.z/15.));vec3 al=mix(vec3(.17,.075,.032),vec3(.25,.12,.055),fbm(q.xz*.035,3));al=mix(al,vec3(.52,.40,.25),st);R_=lit(z,n,V,al*(.86+.28*wv(q.xz*.5)),.48,0.,1.,1.);}}
      else if(mt<1.5){
        /* the glass: light bends into it, goes through as much tea as lies in its way, and comes out on the wood behind */
        vec3 g=z-GL;float h=g.y/430.,ang=atan(g.z,g.x),cr=abs(dot(n,V)),sun_=standing(z+n*6.,normalize(SD),16.)*panes(z);bool top=n.y>.55&&h>.95;
        vec3 rr=refract(rd,top?normalize(mix(n,vec3(0.,1.,0.),.6)):n,.69);float path=0.,lit_=0.,s_=5.;vec3 w=z;
        for(int i=0;i<44;i++){w=z+rr*s_;vec3 q=w-GL;float y=q.y/430.;if(tea(w)>1.)break;float ri=TR(q.y)-9.;if(length(q.xz)<ri&&y>.075&&y<TL){path+=9.;/* the sun comes in on one side and gathers on the other */vec2 sd=normalize(SD.xz);lit_+=9.*exp(-(ri+dot(q.xz,sd)*-1.)*.0030)*(.35+1.3*smoothstep(-.2,1.,-dot(q.xz,sd)/ri)*smoothstep(1.,.1,y));}s_+=9.;}
        vec3 d2=normalize(mix(rr,rd,.45));vec3 bk;if(d2.y<-.01){vec3 Q=w+d2*((-TH-w.y)/d2.y);vec2 b_;float g_;vec3 wd=wood(Q.xz,fp*2.,b_,g_);bk=wd/PI*2.*(SKYC*room.y*.42+LAMP*room.x*.5+SUNC*room.z*4.2*panes(Q));}else bk=envi(d2,.2)*.5;
        vec3 thr=exp(-path*vec3(.0011,.0050,.0185));vec3 glow=vec3(1.,.40,.055)*lit_*.0040*(SUNC*room.z*(.35+2.2*sun_)+LAMP*room.x*.55+SKYC*room.y*.10)*exp(-path*vec3(0.,.0012,.004));
        vec3 body=bk*thr*.92+glow;
        /* the wall of it: a dark line where it turns away, a bright one inside that, and a foot of solid glass */
        if(!top){body*=mix(.30,1.,smoothstep(.02,.20,cr));body+=envi(reflect(rr,-n),.10)*.35*smoothstep(.42,.24,cr)*smoothstep(.10,.2,cr);float ft=smoothstep(.085,.06,h);body=mix(body,bk*.75+envi(refract(rd,n,.6),.12)*.35,ft*.8);
          float ln=exp(-pow((h-TL)/.0045,2.));body+=(SKYC*room.y*.5+SUNC*room.z*(.2+sun_)+LAMP*room.x*.5)*vec3(1.,.8,.5)*.16*ln;
          /* gilding: two lines, and between them a row of pointed arches */
          float u_=fract(ang*18./6.2831853)-.5,v_=(h-.66)/.055;float ar=abs(length(vec2(abs(u_)+.30,(v_+.55)*.62))-.80)-.045;float gd=v_>-.60&&v_<1.&&abs(u_)<.5?smoothstep(.03,-.01,ar):0.;gd=max(gd,smoothstep(.030,.010,length(vec2(u_*1.15,(v_+.12)*.9))-.10));gd=max(gd,smoothstep(.0035,.002,abs(h-.612)-.004));gd=max(gd,smoothstep(.0035,.002,abs(h-.726)-.004));gd=max(gd,smoothstep(.0025,.001,abs(h-.738)-.0012));
          vec3 au=lit(z,n,V,vec3(1.,.70,.28),.30,.72,1.,1.);body=mix(body,au*1.5+vec3(1.,.66,.26)*.11*(SKYC*room.y+LAMP*room.x*1.4+SUNC*room.z*(.5+2.*sun_)),clamp(gd,0.,1.)*.94);}
        float f=.04+.96*pow(1.-cr,5.);R_=body*(1.-f)+envi(reflect(rd,n),.02)*f*1.25;
        /* a pale wall across the room, long and soft down one side of it; and the sun's own glint, small and sharp */
        if(!top){vec3 m_=reflect(rd,n);float az=atan(m_.x,m_.z);R_+=(SKYC*room.y*.55+vec3(1.,.86,.66)*room.z*.35+LAMP*room.x*.3)*(.34*smoothstep(.16,.05,abs(az+1.05))+.12*smoothstep(.05,.02,abs(az+.72)))*smoothstep(-.75,-.35,m_.y)*smoothstep(.75,.3,m_.y);}
        R_+=SUNC*room.z*sun_*9.*pow(max(dot(reflect(rd,n),normalize(SD)),0.),900.);
        if(top){/* from above: the rim, the wall going down inside it, the tea below, a sprig of mint on it */
          float r=length(g.xz),ro_=TR(g.y),rim=smoothstep(ro_-13.,ro_-10.,r);vec3 q=g+rd*((TL*430.-g.y)/min(rd.y,-.02));float ri=TR(TL*430.)-9.,rq=length(q.xz);
          vec3 li=SKYC*room.y*.75+LAMP*room.x*1.3+SUNC*room.z*(.35+2.4*panes(q+GL));vec3 ti=vec3(.235,.062,.0075)*li*(.55+.65*smoothstep(-ri,ri,dot(q.xz,-normalize(SD.xz))));ti*=mix(1.25,1.,smoothstep(ri,ri-16.,rq));ti*=1.-.30*exp(-pow((rq-ri+3.)/4.,2.));
          /* the leaves: each its own size and lean, ribbed, saw edged, with its shade on the tea */
          vec3 r_=reflect(rd,vec3(0.,1.,0.));vec3 ti2=ti+envi(r_,.02)*(.02+.98*pow(1.-max(r_.y,0.),5.));
          for(int pass=0;pass<2;pass++)for(int i=0;i<7;i++){vec3 hh=hash3(vec3(float(i),31.,7.));float big=i<3?1.:.62,a_=float(i)*2.4+.5+hh.x*.5;vec2 dir=vec2(cos(a_),sin(a_));vec2 v=q.xz-vec2(14.,-52.)-(pass==0?vec2(5.,7.):vec2(0.));v=vec2(dot(v,dir),dot(v,vec2(-dir.y,dir.x)));v.y+=.0035*v.x*v.x*(hh.y-.5)*2.;float len=78.*big*(.85+.3*hh.z),x_=v.x/len;if(x_<0.||x_>1.)continue;
            float wd=len*.30*pow(sin(3.1416*pow(x_,.72)),.8)*(1.+.07*sin(x_*70.)*step(.12,x_));float ed=abs(v.y)/max(wd,.01);float in_=smoothstep(1.06,.94,ed);if(in_<=0.)continue;if(pass==0){ti2*=1.-.45*in_;continue;}
            float rb=abs(fract(x_*7.-abs(v.y)/wd*.9)-.5)*2.,mid=smoothstep(1.7,.5,abs(v.y));float side=v.y*(dot(vec2(-dir.y,dir.x),normalize(SD.xz)))>0.?1.18:.72;vec3 gr_=mix(vec3(.030,.095,.016),vec3(.085,.190,.035),hh.x*.5+.5*wv(v*.10+float(i)*9.));vec3 lf=gr_*li*1.25*side*(.72+.36*smoothstep(.1,.8,rb))*mix(1.,1.45,mid*.7)*mix(.75,1.,smoothstep(0.,.35,x_));
            lf+=envi(normalize(r_+vec3(-dir.y,0.,dir.x)*(rb-.5)*.35),.30)*.05;ti2=mix(ti2,lf,in_);}
          vec3 wall=bk*.55+envi(reflect(rd,normalize(vec3(-g.x,30.,-g.z))),.55)*.10+vec3(.20,.10,.03)*li*.10;vec3 ins_=mix(ti2,wall,smoothstep(ri-1.5,ri+1.5,rq));
          vec3 rimc=bk*.45+envi(reflect(rd,n),.04)*(.10+.9*pow(1.-cr,4.))+(SKYC*room.y*.10+SUNC*room.z*(.05+.45*sun_)+LAMP*room.x*.08);rimc*=mix(.55,1.35,smoothstep(ro_-12.,ro_-3.,r));R_=mix(ins_,rimc,rim);}}
      else if(mt<2.5){vec3 g=z-DI;float l=length(g.xz),an=atan(g.z,g.x);vec3 al=vec3(.72,.70,.64);float bd=smoothstep(3.,-3.,abs(l-256.)-26.);float pt=smoothstep(.0,.12,sin(an*24.)*cos((l-256.)*.12)+.1);al=mix(al,mix(vec3(.72,.70,.64),vec3(.018,.075,.30),pt),bd);al=mix(al,vec3(.018,.075,.30),smoothstep(2.,-2.,abs(l-222.)-3.)+smoothstep(2.,-2.,abs(l-290.)-4.));
        float ao=mix(.25,1.,smoothstep(0.,90.,dates(z)));R_=lit(z,n,V,al,.10,0.,ao*mix(.4,1.,smoothstep(-2.,40.,g.y)),1.);}
      else{vec3 g=z-DI;float m=fbm(g.xz*.05+g.y*.03,3);vec3 al=mix(vec3(.050,.014,.006),vec3(.185,.060,.019),m*m*1.4);float ao=smoothstep(20.,130.,g.y)*.6+.4;R_=lit(z,n,V,al,.22,0.,ao,1.)+al*LAMP*room.x*pow(1.-max(dot(n,V),0.),3.)*.9;}}
    else{vec2 bm;float gl;vec3 al=wood(T.xz,fp,bm,gl);vec3 n=normalize(vec3(-bm.x*.3+.5*bm.y*-.259,1.,bm.y));vec3 L=LP-T;float d2=dot(L,L);L/=sqrt(d2);float nl=max(dot(n,L),0.)*2.6e6/d2;float dt=bx(T.xz,HW(),RD);
      float occ=1.-.80*exp(-max(dt,0.)/9.)-.18*exp(-max(dt,0.)/60.);vec3 g=T-GL,e2=T-DI;occ*=1.-.75*exp(-max(length(g.xz)-122.,0.)/34.);occ*=1.-.65*exp(-max(length(e2.xz)-136.,0.)/80.);
      float s1=shadeTo(T,L,.55)*standing(T+vec3(0.,3.,0.),L,7.),s3=shadeTo(T,normalize(SD),.05)*standing(T+vec3(0.,3.,0.),normalize(SD),26.);
      vec3 E=LAMP*room.x*nl*1.9*s1+SKYC*room.y*(.55+.35*n.x*-1.)*mix(.45,1.,shadeTo(T,normalize(WD),1.1))+LAMP*room.x*.07;E+=SUNC*room.z*9.*max(dot(n,normalize(SD)),0.)*panes(T)*s3;
      if(more_>.5){float dl=things0(T).x;vec3 ql=toLap(T);occ*=1.-.80*exp(-max(bx(ql.xz,LH,60.),0.)/26.);occ*=1.-.7*exp(-max(watch(T+vec3(0.,2.,0.)).x,0.)/12.);}
      /* tea in the lamp's light throws its colour on the wood */
      vec2 cq=T.xz-GL.xz-vec2(-.62,.80)*300.;E+=vec3(1.,.36,.06)*room.x*1.1*exp(-dot(cq,cq)/3.6e4)*(.6+.8*wv(T.xz*.02));
      vec3 V_=-rd;float f=.035+.55*pow(1.-max(dot(n,V_),0.),5.);R_=al*E/PI*2.*occ+envi(reflect(rd,normalize(mix(vec3(0.,1.,0.),n,.8))),gl)*f*(1.-gl*.6)*mix(occ,1.,.2)*mix(.35,1.,s1);
      /* the screen's own light, on the wood by its edge */
      R_+=al*vec3(.55,.62,1.)*exI*.05*exp(-max(dt,0.)/70.);}
    C=mix(R_*exI*.62,C,ins);A=mix(1.,A,ins);}
  if(rd.y>-1e-3){C=vec3(.004);A=1.;}
  o=vec4(max(C,0.)*ph.x,A*ph.x);}`
];
/* what each brightness of a display must be as light, for the film's curve (AgX, then contrast) to give it back */
const inverse = {};
const inverseOf = (con) =>
  (inverse[con] ??= (() => {
    const f = (x) => {
        const v = (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(x, 1e-10)))) + 12.47393) / 16.5,
          a = v * v,
          b = a * a;
        return (
          Math.max(0, 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + 0.4298 * a + 0.1191 * v - 0.00232) **
          con
        );
      },
      d = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      let a = 1e-5,
        b = 14;
      for (let k = 0; k < 40; k++) {
        const m = Math.sqrt(a * b);
        if (f(m) < i / 255) a = m;
        else b = m;
      }
      d[i] = i ? a : 0;
    }
    return tex(256, 1, gl.R32F, gl.RED, gl.FLOAT, d, gl.NEAREST).t;
  })());
