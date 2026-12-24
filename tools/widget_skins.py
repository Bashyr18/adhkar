# the faces' own drawables: eight skies in two themes, and the buttons in each. Run with widget_layouts.py
import random
R='android/res/'; NS='xmlns:android="http://schemas.android.com/apk/res/android"'
def w(p,s): open(R+p,'w',encoding='utf8',newline='\n').write('<?xml version="1.0" encoding="utf-8"?>\n'+s.strip()+'\n')
SK={ # start, middle, end, light, its strength, where
'dawn':(('1B2347','3B3560','7A4F63','FFB27A','66',.86,1.0),('FFF3E4','FFE3D2','FBD0C4','FFC38F','B0',.86,1.0)),
'day':(('0F2F4C','1C4E6E','2F7286','FFE7B0','4D',.88,.04),('F7FBFF','E3F0F7','CFE4EE','FFEFB8','D0',.88,.04)),
'asr':(('26263B','4E3B3A','74502E','FFC870','4D',.9,.34),('FFF8E6','FCEBC6','F4D9A2','FFCF70','99',.9,.34)),
'dusk':(('241F4A','4A2F5C','7C4258','FF8F70','59',.1,1.0),('FBEFF5','F3DCE8','E6C7DA','FFB08F','99',.1,1.0)),
'night':(('0A1030','141C42','25305C','A8BEFF','33',.86,.06),('F1F2FA','E2E5F4','CFD4EC','FFFFFF','C0',.86,.06)),
'answer':(('0B2C33','145048','2A6E58','F1D59E','4D',.5,.0),('F2FAF3','DCF0E2','C2E3D0','FFE6A3','B0',.5,.0)),
'ramadan':(('120E3A','231A5A','3E2C6A','E9B65A','4D',.88,.04),('F8F2FF','E9DFF7','D8CBEF','FFD98A','B0',.88,.04)),
'friday':(('0D3238','17545A','2C7A6C','FFF0C0','40',.88,.04),('F1FAF6','DBF0E8','C3E4DA','FFF0B4','C0',.88,.04)),
}
C='<corners android:radius="@dimen/widget_radius" />'
rng=random.Random(5); st=''; had=[]
while len(had)<15: # well apart, thinning down and away from the corner
    x=rng.uniform(10,212); y=5+48*rng.random()**1.6
    if any((x-p)**2+(1.4*(y-q))**2<22**2 for p,q in had): continue
    had.append((x,y)); r=rng.choice([.5,.6,.7,.95]); a=rng.uniform(.3,.7)*(x/214*.6+.4)*(1-y/75)
    st+=f'\n    <path android:fillColor="#FFF4E8" android:fillAlpha="{a:.2f}" android:pathData="M{x-r:.1f},{y:.1f}a{r},{r} 0 1,0 {2*r},0a{r},{r} 0 1,0 -{2*r},0z" />'
w('drawable/widget_stars.xml',f'<vector {NS} android:width="220dp" android:height="110dp" android:viewportWidth="220" android:viewportHeight="110">{st}\n</vector>')
al='';an=''
def alias(n):
    global al,an
    al+=f'    <drawable name="{n}">@drawable/{n}_l</drawable>\n'; an+=f'    <drawable name="{n}">@drawable/{n}_d</drawable>\n'
for n,two in SK.items():
    for t,(a,b,c,g,s,x,y) in zip('dl',two):
        edge={'answer':('66F1D59E','66A0762C'),'ramadan':('40F1D59E','40A0762C')}.get(n,('2EF0F4FF','24402E12'))[t=='l']
        stars='\n    <item android:gravity="top|end" android:drawable="@drawable/widget_stars" />' if t=='d' and n in('night','ramadan') else ''
        w(f'drawable/widget_sky_{n}_{t}.xml',f'''<layer-list {NS}>
    <item><shape><gradient android:angle="315" android:startColor="#F5{a}" android:centerColor="#F5{b}" android:endColor="#F5{c}" />{C}</shape></item>
    <item><shape><gradient android:type="radial" android:gradientRadius="230dp" android:centerX="{x}" android:centerY="{y}" android:startColor="#{s}{g}" android:endColor="#00{g}" />{C}</shape></item>{stars}
    <item><shape><stroke android:width="1dp" android:color="#{edge}" />{C}</shape></item>
</layer-list>''')
    alias(f'widget_sky_{n}')
def shape(n,fill,stroke,r,press):
    for t,i in(('d',0),('l',1)):
        f=lambda q:f'<shape><corners android:radius="{r}" />{q}{f"""<stroke android:width="1dp" android:color="#{stroke[i]}" />""" if stroke else ""}</shape>'
        w(f'drawable/{n}_{t}.xml',f'''<selector {NS}>
    <item android:state_pressed="true">{f(f'<solid android:color="#{press[i]}" />')}</item>
    <item>{f(fill[i])}</item>
</selector>''')
    alias(n)
G=lambda a,b:f'<gradient android:angle="270" android:startColor="#{a}" android:endColor="#{b}" />'
S=lambda a:f'<solid android:color="#{a}" />'
g=(G('2BFFFAEF','12FFF9E9'),G('D9FFFFFF','8CFFFFFF')); e=('29FBF9EF','1F402E12')
shape('widget_btn',g,e,'99dp',('40F5F0E7','33402E12')); shape('widget_tile',g,e,'16dp',('40F5F0E7','33402E12'))
shape('widget_go',(S('2EF1D59E'),S('EBFFFDF7')),('80F1D59E','668A6420'),'99dp',('59F1D59E','4D8A6420'))
shape('widget_flat',(S('00000000'),)*2,None,'12dp',('22F5F0E7','1F402E12')); shape('widget_day',(S('00000000'),)*2,None,'99dp',('26F5F0E7','1F402E12'))
for n,(edge,ic,mid,pap,arc) in {'d':('746345','2C2926','E4131722','E4131722','F1D59E'),'l':('D9CAA7','F0E9D7','ECFCFAF4','ECFCFAF4','79551F')}.items():
    w(f'drawable/widget_pill_{n}.xml',f'<shape {NS}>\n    <gradient android:angle="0" android:startColor="#{ic}" android:centerColor="#{mid}" android:endColor="#{pap}" />\n    <stroke android:width="1dp" android:color="#{edge}" />\n    <corners android:radius="99dp" />\n</shape>')
    w(f'drawable/widget_pill_icon_{n}.xml',f'<shape {NS} android:shape="oval">\n    <solid android:color="#{ic}" />\n    <stroke android:width="1dp" android:color="#{edge}" />\n</shape>')
alias('widget_pill'); alias('widget_pill_icon')
import os
for n in('btn','tile','go','flat','day'):
    p=R+f'drawable/widget_{n}.xml'
    if os.path.exists(p): os.remove(p)
w('values/widget_skies.xml','<resources>\n    <!-- where the app follows the phone, its launcher turns these over by itself -->\n    <dimen name="widget_radius">26dp</dimen>\n'+al+'</resources>')
w('values-night/widget_skies.xml','<resources>\n'+an+'</resources>')
w('values-v31/widget_dimens.xml','<resources>\n    <dimen name="widget_radius">@android:dimen/system_app_widget_background_radius</dimen>\n</resources>')
