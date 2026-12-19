# the flock's wing-beat, drawn from a jointed wing turned in space: a plain shape with no head, face or feet
import math,sys
from PIL import Image,ImageDraw,ImageFilter
S=64; N=20; K=8
def rot(p,ax,a):
    x,y,z=p;c,s=math.cos(a),math.sin(a)
    if ax=='x':return(x,y*c-z*s,y*s+z*c)
    if ax=='y':return(x*c+z*s,y,-x*s+z*c)
    return(x*c-y*s,x*s+y*c,z)
def frame(t,yaw,pitch,roll,glide):
    im=Image.new('L',(S*K,S*K),0);d=ImageDraw.Draw(im)
    w=2*math.pi*t; A=1-glide
    sh=(.62*math.cos(w)+.16)*A+.20*glide               # shoulder
    el=(.55*math.cos(w-.95)-.10)*A-.05*glide           # outer wing follows late
    tuck=.30*max(0,-math.sin(w))*A                     # drawn in on the way up
    def out(p):
        p=rot(p,'z',roll);p=rot(p,'x',pitch);p=rot(p,'y',yaw)
        f=1/(1+p[2]*.10);return(S*K*(.5+p[0]*.262*f),S*K*(.5-p[1]*.262*f))
    # body: a slim spindle, broadening to the tail
    for sgn in(1,-1):
        pts=[]
        arm,hand=.78,1.25
        def wing(u,c):     # u along the span 0..1, c across the chord -.5..5 (front +)
            L=arm+hand; s=u*L
            if s<=arm: x=s*math.cos(sh);y=s*math.sin(sh)
            else:
                x=arm*math.cos(sh)+(s-arm)*math.cos(sh+el)*(1-tuck);y=arm*math.sin(sh)+(s-arm)*math.sin(sh+el)
            sweep=.16*math.sin(min(1,u/.42)*math.pi/2)-.62*max(0,u-.40)**1.35*1.6-.25*tuck*u
            ch=(.50 if u<.42 else .50*(1-((u-.42)/.58)**1.7)+.05)
            return out((sgn*(x+.05),y,-(sweep+c*ch)))
        lead=[wing(i/24,.5) for i in range(25)]
        trail=[]
        for i in range(48,-1,-1):
            u=i/48; notch=0
            if u>.45: notch=.16*abs(((u-.45)/.55*6)%1-.5)*2*(u-.3)
            trail.append(wing(u,-.5+notch))
        d.polygon(lead+trail,fill=235)
    body=[out((x*.125*math.sin(math.pi*min(1,max(0,v)))**.7 if 0<v<1 else 0,0,-(.62-1.35*v))) for x,v in [(1,i/14) for i in range(15)]+[(-1,i/14) for i in range(14,-1,-1)]]
    d.polygon(body,fill=255)
    d.polygon([out((.05,0,.42)),out((.17,0,.98)),out((.06,0,.92)),out((-.06,0,.92)),out((-.17,0,.98)),out((-.05,0,.42))],fill=245)
    return im.resize((S,S),Image.LANCZOS)
poses=[(.95,.34,.10),(.62,.52,-.12),(1.25,.22,.16)]
out=Image.new('RGBA',(S*N,S*len(poses)),(255,255,255,0))
for r,(yw,pt,rl) in enumerate(poses):
    for k in range(N):
        a=frame(k/N,yw,pt,rl,.0); c=Image.new('RGBA',(S,S),(255,255,255,0)); c.putalpha(a); out.paste(c,(k*S,r*S))
out.save('web/img/today/flock.webp',quality=70,alpha_quality=90,method=6)
bg=Image.new('RGB',out.size,(120,160,190)); bg.paste((30,34,44),(0,0),out.split()[3]); bg.save('build/fb/flock.png')
