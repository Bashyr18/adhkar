/* One ear of wheat, near enough to count its grains: traced ray by ray and drawn over the land in the land's own light and through
   its own lens. All lengths are centimetres from the foot of the ear. */
P.ear = [
  FULL,
  HEAD +
    NOISE +
    SKY +
    LIT +
    `in vec2 uv;out vec4 o;uniform mat4 IVP;uniform vec3 eye;uniform vec4 ear;/* where it stands, how it leans */
float cone_(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 d=b-a,q=p-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r0,r1,h);}
float egg(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
vec4 G;/* which part, along it, about it, a number of its own */
/* one ear: a stem, twenty spikelets one above another to left and right, three grains to each and a long hair from every grain */
float one(vec3 p,float id,float lean,bool ask){p.x-=lean*(p.y>-60.?.0035*(p.y+22.)*(p.y+22.)*sign(p.y+22.)*.35:0.);p.z-=.10*sin(p.y*.21+id*5.);float ca=cos(id*2.4),sa=sin(id*2.4);p.xz=mat2(ca,sa,-sa,ca)*p.xz;
  float d=cone_(p,vec3(0.,-70.,0.),vec3(0.,.2,0.),.17,.13);if(ask)G=vec4(0.,p.y,atan(p.z,p.x),id);d=min(d,cone_(p,vec3(0.),vec3(0.,9.6,0.),.10,.05));
  if(p.y<-1.5)return d;
  const float H=.94;for(int s=0;s<2;s++){float sd=s==0?-1.:1.,off=s==0?.15:.62;float c=floor((p.y-off-.55)/H+.5);for(int e=-1;e<=1;e++){float i=clamp(c+float(e),0.,9.);if(float(e)!=0.&&i==clamp(c,0.,9.))continue;
      float u=(i+.5*float(s))/9.8,tp=mix(.62,1.,smoothstep(0.,.22,u))*mix(1.,.62,smoothstep(.55,1.05,u));vec3 h=hash3(vec3(i,sd,id));vec3 q=p-vec3(sd*.10,i*H+off,0.);
      /* leaning out from the stem */float an=sd*(.40+.10*h.x);float co=cos(an),si=sin(an);q.xy=mat2(co,si,-si,co)*q.xy;
      for(int f=-1;f<=1;f++){float ff=float(f);vec3 g=q;float zn=ff*(.44+.06*h.y);float cz=cos(zn),sz=sin(zn);g.yz=mat2(cz,sz,-sz,cz)*g.yz;g.y-=(.74+(f==0?.16:0.))*tp;g.x-=sd*(f==0?.12:0.);
        /* a husk: fuller below, drawn to a point, keeled down its back */
        float yy=clamp(g.y/(.74*tp),-1.,1.);vec3 r=vec3(.225,.74,.215)*tp;vec3 gg=g;float nar=mix(1.,.62,smoothstep(-.1,1.,yy));gg.xz/=nar;float k=egg(gg,r)*.80*nar;float a_=atan(g.z,g.x*sd);k+=.012*cos(a_*13.)*smoothstep(1.,.3,abs(yy))-.022*exp(-a_*a_*22.)*(1.-yy*yy);
        if(k<d){d=k;if(ask)G=vec4(1.,yy,a_,h.z+ff*.21);}
}}}
  /* the hairs: one from every grain, straight up from its tip and opening outward, some as long as the ear itself */
  float ry=length(p.xz);if(p.y>.4&&ry<5.)for(int j=0;j<20;j++){float i=floor(float(j)*.5),sd=(j&1)==0?-1.:1.,off=sd<0.?.15:.62;float y0=i*H+off+1.25;if(p.y<y0-.4||p.y>y0+9.4)continue;float u=(i+.25+.25*sd)/9.8;vec3 h=hash3(vec3(i,sd,id));
    for(int f=-1;f<=1;f++){float ff=float(f);vec3 h2=hash3(vec3(i,sd*2.+ff*7.,id+3.));float L=(6.2+2.6*h2.x)*mix(1.,.80,u)*(f==0?1.:.84);vec3 t0=vec3(sd*(f==0?.62:.44),y0-(f==0?0.:.16),ff*.42),t1=t0+vec3(sd*(.95+.75*(1.-u)+.5*(h2.y-.5)),L,ff*(.85+.5*h2.z)+(h2.y-.5)*.5);
      vec3 q=p;float v=clamp((p.y-t0.y)/L,0.,1.);q.x-=sd*.22*sin(v*3.14);float aw=cone_(q,t0,t1,.026,.006);if(aw<d){d=aw;if(ask)G=vec4(2.,v,0.,h2.x);}}}
  return d;}
const vec3 E1=vec3(17.,-3.5,-9.),E2=vec3(24.,1.5,10.),E3=vec3(9.,-8.5,13.);
float bound(vec3 p,float lean){p.x-=lean*(p.y>-60.?.0035*(p.y+22.)*(p.y+22.)*sign(p.y+22.)*.35:0.);float s=length(p.xz)-.6;float e=length((p-vec3(0.,8.,0.))*vec3(1.,.42,1.))-4.4;return min(s,e);}
float map(vec3 p,bool ask){float d=1e3;for(int i=0;i<4;i++){vec3 c=i==0?vec3(0.):i==1?E1:i==2?E2:E3;float ln=ear.w*(1.+.35*sin(float(i)*3.));vec3 q=p-c;float b=bound(q,ln);if(b>1.2){d=min(d,b);continue;}vec4 k=G;float e=one(q,float(i)*1.37,ln,ask);if(e<d)d=e;else G=k;}return d;}
void main(){vec4 a=IVP*vec4(uv*2.-1.,1.,1.),b=IVP*vec4(uv*2.-1.,-1.,1.);vec3 rd=normalize(a.xyz/a.w-b.xyz/b.w),ro=(eye-ear.xyz)*100.;float t=4.,near=1e3,tn=0.;bool hit=false;
  for(int i=0;i<150;i++){float d=map(ro+rd*t,false);float px_=t*.00028;if(d/t<near){near=d/t;tn=t;}if(d<px_*.5){hit=true;break;}t+=max(d*.8,.006);if(t>95.)break;}
  if(!hit)discard;vec3 p=ro+rd*t;G=vec4(0.);map(p,true);vec4 g=G;vec2 e=vec2(.006+t*.00012,0.);vec3 n=normalize(vec3(map(p+e.xyy,false)-map(p-e.xyy,false),map(p+e.yxy,false)-map(p-e.yxy,false),map(p+e.yyx,false)-map(p-e.yyx,false)));
  vec3 c;float th;if(g.x<.5){c=mix(vec3(.36,.25,.085),vec3(.52,.37,.15),wv(vec2(g.z*6.,p.y*.3)));c=mix(c,vec3(.20,.24,.06),smoothstep(-6.,-30.,p.y)*.6);th=.25;}
  else if(g.x<1.5){float nv=.5+.5*cos(g.z*13.);c=mix(vec3(.40,.235,.080),vec3(.66,.455,.200),fract(g.w*3.7)*.6+.4*nv);c=mix(c,vec3(.74,.60,.34),smoothstep(.35,.95,g.y)*.55);c*=mix(.62,1.,smoothstep(-1.,-.2,g.y));c*=.88+.24*wv(vec2(g.z*9.,g.y*7.)+g.w*30.);th=.42;}
  else{c=mix(vec3(.62,.44,.19),vec3(.86,.69,.40),g.y);th=1.25;}
  float sh=1.,s=.10;for(int i=0;i<16;i++){float d=map(p+n*.03+sunD*s,false);sh=min(sh,9.*d/s);s+=clamp(d,.06,.9);if(sh<.02||s>16.)break;}sh=clamp(sh,0.,1.);
  float ao=clamp(map(p+n*.22,false)/.22,0.,1.)*.6+.4*clamp(map(p+n*.75,false)/.75,0.,1.);ao=mix(.18,1.,ao);
  /* thin husks let the sun through */float tk=clamp(map(p+sunD*.35,false)/.35,-1.,1.);float thru=th*(.35+.65*smoothstep(-.9,.6,tk));
  vec3 V=-rd;float nl=dot(n,sunD);vec3 L=sunC*cloudShade(eye);vec3 col=c/PI*L*(max(nl,0.)*sh+thru*(pow(max(dot(rd,sunD),0.),2.)*1.7+.55*max(-nl,0.))*mix(.35,1.,sh)*vec3(1.08,.92,.62))+c*amb(n)*ao;
  vec3 h=normalize(V+sunD);float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);col+=L*sh*pow(max(dot(n,h),0.),70.)*.16+skyL(reflect(rd,n))*fr*.30*ao+L*c*.55*pow(1.-max(dot(n,V),0.),3.)*max(dot(rd,sunD),0.)*mix(.3,1.,sh);
  o=vec4(max(col,0.),1.);}`
];
