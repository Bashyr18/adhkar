"""The widgets' layouts, their icons, names and provider files. Run from the repository root:
     python tools/widget_layouts.py && python tools/widget_skins.py
   The skies and buttons are widget_skins.py's; what goes in them is Widgets.java's."""
import os
R='android/res/'
NS='xmlns:android="http://schemas.android.com/apk/res/android"'
def w(p,s):
    open(R+p,'w',encoding='utf8',newline='\n').write('<?xml version="1.0" encoding="utf-8"?>\n'+s.strip()+'\n')
def icon(n,d,sw=2):
    w(f'drawable/ic_w_{n}.xml',f'''<vector {NS} android:width="20dp" android:height="20dp" android:viewportWidth="24" android:viewportHeight="24"{' android:autoMirrored="true"' if n in('left','right') else ''}>
    <path android:pathData="{d}" android:strokeColor="#FFF5F0E7" android:strokeWidth="{sw}" android:strokeLineCap="round" android:strokeLineJoin="round" />
</vector>''')
icon('left','M15,5l-7,7 7,7'); icon('right','M9,5l7,7 -7,7'); icon('check','M5,12.5l4.5,4.5L19,7.5',2.2)
icon('undo','M9,5L4.5,9.5 9,14M4.5,9.5H14a5,5 0,0 1,0 10h-3'); icon('clock','M12,3a9,9 0,1 0,0 18,9 9,0 0,0 0,-18zM12,7.5V12l3,2')
icon('reset','M4,12a8,8 0,1 0,2.4 -5.7M4,4v4.5h4.5'); icon('list','M4,7h16M4,12h16M4,17h10'); icon('plus','M12,5v14M5,12h14'); icon('swap','M7,4L3.5,7.5 7,11M3.5,7.5H17M17,13l3.5,3.5L17,20M20.5,16.5H7')
def shape(n,fill,stroke,r,press='#33F5F0E7'):
    s=lambda f:f'<shape><corners android:radius="{r}" />{f}{f"""<stroke android:width="1dp" android:color="{stroke}" />""" if stroke else ""}</shape>'
    w(f'drawable/{n}.xml',f'''<selector {NS}>
    <item android:state_pressed="true">{s(f'<solid android:color="{press}" />')}</item>
    <item>{s(fill)}</item>
</selector>''')
G='<gradient android:angle="270" android:startColor="#26FFFAEF" android:endColor="#0EFFF9E9" />'
w('drawable/widget_go_fill.xml',f'''<layer-list {NS}>
    <item android:id="@android:id/background"><shape><corners android:radius="99dp" /><solid android:color="#00000000" /></shape></item>
    <item android:id="@android:id/progress"><clip><shape><corners android:radius="99dp" /><solid android:color="#40F1D59E" /></shape></clip></item>
</layer-list>''')
w('drawable/widget_line.xml',f'''<layer-list {NS}>
    <item android:id="@android:id/background"><shape><corners android:radius="99dp" /><solid android:color="#38A09684" /></shape></item>
    <item android:id="@android:id/progress"><scale android:scaleWidth="100%" android:scaleGravity="start"><shape><corners android:radius="99dp" /><solid android:color="#FFF1D59E" /></shape></scale></item>
</layer-list>''')
os.makedirs(R+'anim',exist_ok=True)
w('anim/widget_in.xml',f'''<set {NS} android:duration="190" android:interpolator="@android:interpolator/decelerate_quad"><translate android:fromYDelta="42%" android:toYDelta="0" /><alpha android:fromAlpha="0" android:toAlpha="1" /></set>''')
w('anim/widget_out.xml',f'''<set {NS} android:duration="120" android:interpolator="@android:interpolator/accelerate_quad"><translate android:fromYDelta="0" android:toYDelta="-42%" /><alpha android:fromAlpha="1" android:toAlpha="0" /></set>''')
w('values/widget_styles.xml','''<resources>
    <!-- one set of words, buttons and margins for all the widgets -->
    <style name="W"><item name="android:layout_width">wrap_content</item><item name="android:layout_height">wrap_content</item><item name="android:includeFontPadding">false</item><item name="android:maxLines">1</item><item name="android:ellipsize">end</item><item name="android:textAlignment">viewStart</item></style>
    <style name="W.Label"><item name="android:textColor">#CCF5F0E7</item><item name="android:textSize">12sp</item><item name="android:fontFamily">sans-serif-medium</item></style>
    <style name="W.Big"><item name="android:textColor">#FFFDF8</item><item name="android:textSize">26sp</item><item name="android:fontFamily">sans-serif-medium</item></style>
    <style name="W.Mid"><item name="android:textColor">#FFF5F0E7</item><item name="android:textSize">15sp</item><item name="android:fontFamily">sans-serif-medium</item></style>
    <style name="W.Go"><item name="android:textColor">#FFF1D59E</item><item name="android:textSize">14sp</item><item name="android:fontFamily">sans-serif-medium</item></style>
    <style name="WRound"><item name="android:layout_width">40dp</item><item name="android:layout_height">40dp</item><item name="android:background">@drawable/widget_btn</item><item name="android:scaleType">center</item></style>
</resources>''')
# ---------- shared pieces
def tv(id,style,extra='',text=''): return f'<TextView android:id="@+id/{id}" style="@style/{style}" {extra} android:text="{text}" android:fallbackLineSpacing="false" />'
def iv(id,extra,src=''): return f'<ImageView android:id="@+id/{id}" {extra} {f"""android:src="@drawable/{src}" """ if src else ""}/>'
def rnd(id,src,extra=''): return iv(id,f'style="@style/WRound" {extra}',src)
def go(h=40,extra='android:layout_width="0dp" android:layout_weight="1"',size='14sp'):
    return f'''<FrameLayout android:id="@+id/go" {extra} android:layout_height="{h}dp" android:background="@drawable/widget_go">
            <ProgressBar android:id="@+id/go_fill" style="@android:style/Widget.ProgressBar.Horizontal" android:layout_width="match_parent" android:layout_height="match_parent" android:max="1000" android:progressDrawable="@drawable/widget_go_fill" android:importantForAccessibility="no" />
            <LinearLayout android:layout_width="wrap_content" android:layout_height="match_parent" android:layout_gravity="center" android:gravity="center" android:paddingHorizontal="{12 if 'layout_width="wrap' in extra else 8}dp" android:orientation="horizontal">
                <ImageView android:id="@+id/go_i" android:layout_width="17dp" android:layout_height="17dp" android:layout_marginEnd="6dp" android:importantForAccessibility="no" android:src="@drawable/ic_w_check" />
                <ViewFlipper android:id="@+id/go_roll" android:layout_width="wrap_content" android:layout_height="wrap_content" android:inAnimation="@anim/widget_in" android:outAnimation="@anim/widget_out">
                    <TextView android:id="@+id/go_t" style="@style/W.Go" android:textSize="{size}" android:fallbackLineSpacing="false" />
                    <TextView android:id="@+id/go_t2" style="@style/W.Go" android:textSize="{size}" android:fallbackLineSpacing="false" />
                </ViewFlipper>
            </LinearLayout>
        </FrameLayout>'''
LL='LinearLayout'
def col(inner,a): return f'<LinearLayout {a} android:orientation="vertical">\n{inner}\n</LinearLayout>'
def row(inner,a): return f'<LinearLayout {a} android:orientation="horizontal">\n{inner}\n</LinearLayout>'
FULL='android:layout_width="match_parent" android:layout_height="match_parent"'
WIDE='android:layout_width="match_parent" android:layout_height="wrap_content"'
WRAP='android:layout_width="wrap_content" android:layout_height="wrap_content"'
GROW='android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content"'
SKY='<ImageView android:id="@+id/sky_image" '+FULL+' android:scaleType="fitXY" android:importantForAccessibility="no" android:src="@drawable/widget_sky_night_d" />'
CHRON='<Chronometer android:id="@+id/countdown" '+WRAP+' android:textColor="#FFFFFF" android:textSize="13sp" android:fontFamily="sans-serif-medium" android:includeFontPadding="false" android:background="@drawable/widget_chip" android:paddingHorizontal="10dp" android:paddingVertical="4dp" android:maxLines="1" android:fallbackLineSpacing="false" />'
def frame(inner): return f'<FrameLayout {NS} android:id="@+id/root" {FULL} android:background="@drawable/widget_flat">\n{inner}\n</FrameLayout>'
def panel(inner,pad=14,bg='widget_sky_night'): return f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="vertical" android:background="@drawable/{bg}" android:padding="{pad}dp">\n{inner}\n</LinearLayout>'
# ---------- prayer
w('layout/w_prayer_small.xml',frame(SKY+col(
  tv('place','W.Label','android:shadowColor="#66000000" android:shadowRadius="6"','Makkah')+
  tv('name','W.Big','android:textSize="23sp" android:layout_marginTop="4dp"','ʿAṣr')+
  tv('at','W.Mid','android:textSize="13sp" android:textColor="#FFF3D7" android:layout_marginTop="3dp"','3:29 pm')+
  CHRON.replace('/>','android:layout_marginTop="6dp" />'),WIDE+' android:id="@+id/words" android:padding="14dp"')+
  '<FrameLayout '+WIDE+' android:layout_gravity="bottom" android:padding="10dp">'+go(38,'android:layout_width="match_parent"','13sp')+'</FrameLayout>'))
w('layout/w_prayer_wide.xml',frame(SKY+col(
  tv('place','W.Label','','Makkah')+
  tv('name','W.Big','android:layout_marginTop="4dp"','ʿAṣr')+
  row(CHRON+tv('at','W.Mid','android:textSize="13sp" android:textColor="#FFF3D7" android:layout_marginStart="9dp"','3:29 pm'),WRAP+' android:gravity="center_vertical" android:layout_marginTop="6dp"')
  ,FULL+' android:gravity="center_vertical" android:paddingHorizontal="18dp"')+
  '<FrameLayout '+WRAP+' android:layout_gravity="bottom|end" android:padding="12dp">'+go(38,'android:layout_width="wrap_content" android:minWidth="96dp"','13sp')+'</FrameLayout>'))
cell=lambda i:f'''<LinearLayout android:id="@+id/c{i}" android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:orientation="vertical" android:gravity="center" android:background="@drawable/widget_cell">
            <TextView android:id="@+id/n{i}" style="@style/W" android:layout_width="match_parent" android:textAlignment="center" android:textSize="11sp" android:fontFamily="sans-serif-medium" android:textColor="#CCF5F0E7" android:fallbackLineSpacing="false" />
            <TextView android:id="@+id/t{i}" style="@style/W" android:layout_width="match_parent" android:layout_marginTop="2dp" android:textAlignment="center" android:textSize="14sp" android:fontFamily="sans-serif-medium" android:textColor="#FFF5F0E7" android:fallbackLineSpacing="false" />
            <ImageView android:id="@+id/m{i}" android:layout_width="14dp" android:layout_height="14dp" android:layout_marginTop="4dp" android:importantForAccessibility="no" android:src="@drawable/widget_mark" />
        </LinearLayout>'''
w('layout/w_prayer_full.xml',frame(SKY+
  row(col(
    tv('place','W.Label','','Makkah')+tv('name','W.Big','android:layout_marginTop="4dp"','ʿAṣr')+
    row(CHRON+tv('at','W.Mid','android:textSize="13sp" android:textColor="#FFF3D7" android:layout_marginStart="9dp"','3:29 pm'),WRAP+' android:gravity="center_vertical" android:layout_marginTop="6dp"')+
    tv('sub','W.Label','android:layout_marginTop="7dp"')
    ,GROW)+
    '<TextView android:id="@+id/day" style="@style/W" android:layout_height="32dp" android:gravity="center" android:textAlignment="center" android:paddingHorizontal="12dp" android:background="@drawable/widget_btn_d" android:textColor="#FFF5F0E7" android:textSize="12sp" android:fontFamily="sans-serif-medium" android:text="" android:fallbackLineSpacing="false" />'
   ,WIDE+' android:paddingStart="18dp" android:paddingEnd="12dp" android:paddingTop="13dp" android:baselineAligned="false"')+
  col(row(''.join(cell(i) for i in range(5)),'android:id="@+id/row" android:layout_width="match_parent" android:layout_height="58dp"')+
      tv('extra','W.Label','android:layout_width="match_parent" android:textAlignment="center" android:layout_marginTop="7dp" android:layout_marginBottom="4dp"')
     ,WIDE+' android:layout_gravity="bottom" android:padding="9dp"')))
# ---------- adhkar
HEAD=lambda sz='13sp':row(
  '<TextView android:id="@+id/title" style="@style/W" android:layout_width="wrap_content" android:layout_height="30dp" android:gravity="center_vertical" android:paddingHorizontal="8dp" android:layout_marginStart="-8dp" android:background="@drawable/widget_flat" android:textColor="#FFF1D59E" android:textSize="'+sz+'" android:fontFamily="sans-serif-medium" android:text="Morning adhkār" android:fallbackLineSpacing="false" />'
  +'<ImageView android:id="@+id/list" android:layout_width="16dp" android:layout_height="16dp" android:importantForAccessibility="no" android:src="@drawable/ic_w_list" />'
  +'<FrameLayout android:layout_width="0dp" android:layout_weight="1" android:layout_height="1dp" />'
  +tv('of','W.Label','android:layout_marginStart="6dp"','3 / 16'),WIDE+' android:id="@+id/top" android:gravity="center_vertical"')
LINE='<ImageView android:id="@+id/stories" android:layout_width="match_parent" android:layout_height="3dp" android:scaleType="fitXY" android:importantForAccessibility="no" />'
BODY=lambda a:f'''<FrameLayout {a}>
        <FrameLayout android:id="@+id/page" {FULL} />
{ROLL('scroll')}
{ROLL('scroll2')}
    </FrameLayout>'''
ROLL=lambda n:f'''        <ListView android:id="@+id/{n}" {FULL} android:divider="@null" android:dividerHeight="0dp" android:listSelector="@android:color/transparent" android:scrollbars="none" android:requiresFadingEdge="vertical" android:fadingEdgeLength="16dp" android:cacheColorHint="#00000000" android:visibility="gone" />'''
w('layout/w_adhkar_page.xml',f'''<LinearLayout {NS} android:id="@+id/leaf" {WIDE} android:layout_gravity="center_vertical" android:orientation="vertical" android:gravity="center_horizontal" android:background="@drawable/widget_flat">
    <ImageView android:id="@+id/ar" {WRAP} android:adjustViewBounds="true" android:scaleType="fitCenter" />
    <TextView android:id="@+id/en" {WIDE} android:layout_marginTop="6dp" android:textColor="#D9F5F0E7" android:textSize="13.5sp" android:lineSpacingMultiplier="1.12" android:textAlignment="center" android:fallbackLineSpacing="false" />
    <TextView android:id="@+id/src" {WIDE} android:layout_marginTop="5dp" android:textColor="#99F5F0E7" android:textSize="11.5sp" android:textAlignment="center" android:maxLines="1" android:ellipsize="end" android:fallbackLineSpacing="false" />
</LinearLayout>''')
FOOT=lambda h=40:row(rnd('prev','ic_w_left','android:contentDescription="@string/w_prev" android:layout_marginEnd="8dp"')+go(h)+rnd('next','ic_w_right','android:contentDescription="@string/w_next" android:layout_marginStart="8dp"'),WIDE+' android:gravity="center_vertical"')
w('layout/w_adhkar_tall.xml',panel(HEAD()+LINE+BODY('android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginVertical="6dp"')+FOOT(),14))
w('layout/w_adhkar_small.xml',panel(HEAD('12.5sp').replace('android:layout_height="30dp"','android:layout_height="22dp"')+BODY('android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginVertical="4dp"')+row(go(38,size='13sp')+rnd('next','ic_w_right','android:layout_width="38dp" android:layout_height="38dp" android:contentDescription="@string/w_next" android:layout_marginStart="6dp"'),WIDE+' android:gravity="center_vertical"'),13))
w('layout/w_adhkar_wide.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:padding="14dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  col(HEAD('12.5sp').replace('android:layout_height="30dp"','android:layout_height="22dp"')+BODY('android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginTop="3dp"'),'android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:layout_marginEnd="10dp"')+
  col(go(40,'android:layout_width="match_parent"','13sp')+row(rnd('prev','ic_w_left','android:layout_width="0dp" android:layout_weight="1" android:layout_height="38dp" android:contentDescription="@string/w_prev" android:layout_marginEnd="6dp"')+rnd('next','ic_w_right','android:layout_width="0dp" android:layout_weight="1" android:layout_height="38dp" android:contentDescription="@string/w_next"'),WIDE+' android:layout_marginTop="6dp"'),'android:layout_width="104dp" android:layout_height="wrap_content"')+'</LinearLayout>')
tile=lambda i:f'''<LinearLayout android:id="@+id/k{i}" android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:orientation="vertical" android:gravity="center_vertical" android:paddingHorizontal="12dp" android:background="@drawable/widget_tile"{' android:layout_marginStart="8dp"' if i%2 else ''}>
            <TextView android:id="@+id/kl{i}" style="@style/W.Mid" android:layout_width="match_parent" android:textSize="13.5sp" android:fallbackLineSpacing="false" />
            <TextView android:id="@+id/kv{i}" style="@style/W.Label" android:layout_width="match_parent" android:layout_marginTop="3dp" android:fallbackLineSpacing="false" />
        </LinearLayout>'''
rw=lambda a,b,m:row(tile(a)+tile(b),f'android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginTop="{m}dp" android:baselineAligned="false"')
w('layout/w_adhkar_menu.xml',panel(rw(0,1,0)+rw(2,3,8),12))
# ---------- tasbih
FACE=lambda a:f'''<FrameLayout android:id="@+id/face" {a} android:background="@drawable/widget_day">
        <ImageView android:id="@+id/beads" {FULL} android:scaleType="fitCenter" android:importantForAccessibility="no" />
        <LinearLayout {WRAP} android:layout_gravity="center" android:orientation="vertical" android:gravity="center">
            <ViewFlipper android:id="@+id/roll" {WRAP} android:inAnimation="@anim/widget_in" android:outAnimation="@anim/widget_out">
                <TextView android:id="@+id/count" style="@style/W.Big" android:layout_gravity="center_horizontal" android:textAlignment="center" android:fontFeatureSettings="tnum" android:fallbackLineSpacing="false" />
                <TextView android:id="@+id/count2" style="@style/W.Big" android:layout_gravity="center_horizontal" android:textAlignment="center" android:fontFeatureSettings="tnum" android:fallbackLineSpacing="false" />
            </ViewFlipper>
            <TextView android:id="@+id/of" style="@style/W.Label" android:layout_marginTop="1dp" android:fallbackLineSpacing="false" />
        </LinearLayout>
    </FrameLayout>'''
SM=lambda id,src,d,extra='':rnd(id,src,f'android:layout_width="36dp" android:layout_height="36dp" android:contentDescription="@string/{d}" {extra}')
PH=lambda a:f'<ImageView android:id="@+id/ar" {a} android:scaleType="fitCenter" android:background="@drawable/widget_flat" />'
w('layout/w_tasbih_small.xml',panel(PH('android:layout_width="match_parent" android:layout_height="30dp"')+FACE('android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginVertical="2dp"')+
  row(SM('undo','ic_w_undo','w_undo')+tv('today','W.Label','android:layout_width="0dp" android:layout_weight="1" android:textAlignment="center"')+SM('reset','ic_w_reset','w_reset'),WIDE+' android:gravity="center_vertical"'),10,'widget_sky_night'))
CHIP=lambda id,extra='':f'<TextView android:id="@+id/{id}" style="@style/W" android:layout_height="36dp" android:gravity="center" android:textAlignment="center" android:background="@drawable/widget_btn" android:paddingHorizontal="10dp" android:textColor="#FFF5F0E7" android:textSize="13sp" android:fontFamily="sans-serif-medium" {extra} android:fallbackLineSpacing="false" />'
TOOLS=row(CHIP('target','android:layout_width="0dp" android:layout_weight="1"')+CHIP('round','android:layout_width="0dp" android:layout_weight="1" android:layout_marginStart="6dp"')+SM('undo','ic_w_undo','w_undo','android:layout_marginStart="6dp"')+SM('reset','ic_w_reset','w_reset','android:layout_marginStart="6dp"'),WIDE+' android:gravity="center_vertical"')
PICK=row(SM('prev','ic_w_left','w_prev')+PH('android:layout_width="0dp" android:layout_weight="1" android:layout_height="38dp" android:layout_marginHorizontal="4dp"')+SM('next','ic_w_right','w_next'),WIDE+' android:gravity="center_vertical"')
DAYL=row(tv('today','W.Label','android:layout_width="0dp" android:layout_weight="1"')+tv('today_n','W.Label',''),WIDE)+'<ProgressBar android:id="@+id/tprog" style="@android:style/Widget.ProgressBar.Horizontal" android:layout_width="match_parent" android:layout_height="4dp" android:layout_marginTop="5dp" android:max="1000" android:progressDrawable="@drawable/widget_line" android:importantForAccessibility="no" />'
w('layout/w_tasbih_wide.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:padding="12dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  FACE('android:layout_width="0dp" android:layout_weight="0.72" android:layout_height="match_parent" android:layout_marginEnd="12dp"')+
  col(PICK+tv('tr','W.Label','android:layout_width="match_parent" android:textAlignment="center" android:layout_marginTop="2dp"')+col(DAYL,WIDE+' android:id="@+id/dayl" android:layout_marginTop="9dp"')+TOOLS.replace(WIDE,WIDE+' android:layout_marginTop="9dp"'),'android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content"')+'</LinearLayout>')
w('layout/w_tasbih_short.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:padding="9dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  FACE('android:layout_width="0dp" android:layout_weight="0.86" android:layout_height="match_parent"')+
  col(PH('android:layout_width="match_parent" android:layout_height="27dp"')+tv('today','W.Label','android:layout_width="match_parent" android:textAlignment="center" android:layout_marginTop="1dp"')+
  row(SM('undo','ic_w_undo','w_undo').replace('36dp','32dp')+SM('reset','ic_w_reset','w_reset','android:layout_marginStart="8dp"').replace('36dp','32dp'),WIDE+' android:layout_marginTop="4dp" android:gravity="center"'),'android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content"')+'</LinearLayout>')
w('layout/w_tasbih_tall.xml',panel(PICK+tv('tr','W.Label','android:layout_width="match_parent" android:textAlignment="center" android:layout_marginTop="2dp"')+FACE('android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:layout_marginVertical="8dp"')+col(DAYL,WIDE+' android:layout_marginBottom="11dp"')+TOOLS,14,'widget_sky_night'))
# ---------- days
w('layout/w_day_small.xml',panel(row('<ImageView android:id="@+id/moon" android:layout_width="46dp" android:layout_height="46dp" android:importantForAccessibility="no" />'+col(tv('num','W.Big','android:textSize="30sp"','14')+'' ,'android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content" android:layout_marginStart="10dp"'),WIDE+' android:gravity="center_vertical"')+
  tv('month','W.Mid','android:layout_marginTop="7dp"','Rajab 1448')+tv('greg','W.Label','android:layout_marginTop="2dp"')+tv('note','W.Label','android:layout_marginTop="4dp" android:textColor="#FFF1D59E"')+
  '<FrameLayout android:layout_width="1dp" android:layout_height="0dp" android:layout_weight="1" />'+go(38,'android:layout_width="match_parent"','13sp'),12))
dc=lambda i,h:f'<TextView android:id="@+id/d{i}" android:layout_width="0dp" android:layout_weight="1" android:layout_height="{h}" android:gravity="center_horizontal|top" android:paddingTop="4dp" android:includeFontPadding="false" android:textColor="#F2F5F0E7" android:textSize="13sp" android:fontFamily="sans-serif-medium" android:background="@drawable/widget_flat" android:maxLines="1" android:fallbackLineSpacing="false" />'
w('layout/w_day_row.xml',f'<LinearLayout {NS} android:id="@+id/week" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="horizontal" android:baselineAligned="false">\n'+'\n'.join('    '+dc(i,'match_parent') for i in range(7))+'\n</LinearLayout>')
w('layout/w_day_short.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:paddingHorizontal="14dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  '<ImageView android:id="@+id/moon" android:layout_width="44dp" android:layout_height="44dp" android:importantForAccessibility="no" />'+
  col(tv('month','W.Mid','android:textSize="16sp"','14 Rajab')+tv('greg','W.Label','android:layout_marginTop="3dp"')+tv('note','W.Label','android:layout_marginTop="3dp" android:textColor="#FFF1D59E"'),GROW+' android:layout_marginStart="10dp"')+
  go(38,'android:layout_width="wrap_content" android:minWidth="96dp" android:layout_marginStart="8dp"','13sp')+rnd('fast','widget_mark','android:layout_marginStart="6dp" android:scaleType="centerInside" android:padding="11dp"')+'</LinearLayout>')
DOW=row(''.join(f'<TextView android:id="@+id/w{i}" android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content" android:textAlignment="center" android:includeFontPadding="false" android:textColor="#99F5F0E7" android:textSize="10.5sp" android:fontFamily="sans-serif-medium" android:maxLines="1" android:fallbackLineSpacing="false" />' for i in range(7)),WIDE)
FT=row(col(tv('sel','W.Mid','android:textSize="13.5sp"')+tv('note','W.Label','android:layout_marginTop="2dp"'),GROW+' android:id="@+id/about" android:background="@drawable/widget_flat"')+go(38,'android:layout_width="wrap_content" android:minWidth="104dp" android:layout_marginStart="8dp"','13sp'),WIDE+' android:gravity="center_vertical"')
w('layout/w_day_month.xml',panel(
  row('<ImageView android:id="@+id/moon" android:layout_width="36dp" android:layout_height="36dp" android:importantForAccessibility="no" />'+col(tv('month','W.Mid','android:textSize="16.5sp"','Rajab 1448')+tv('greg','W.Label','android:layout_marginTop="2dp"'),GROW+' android:id="@+id/head" android:layout_marginStart="10dp" android:background="@drawable/widget_flat"')+SM('prev','ic_w_left','w_prev')+SM('next','ic_w_right','w_next','android:layout_marginStart="6dp"'),WIDE+' android:gravity="center_vertical"')+
  DOW.replace('android:layout_height="wrap_content" android:orientation','android:layout_height="wrap_content" android:layout_marginTop="8dp" android:layout_marginBottom="3dp" android:orientation')+
  f'<FrameLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"><ImageView android:id="@+id/marks" {FULL} android:scaleType="fitXY" android:importantForAccessibility="no" /><LinearLayout android:id="@+id/weeks" {FULL} android:orientation="vertical" /></FrameLayout>'+
  FT.replace(WIDE+' android:gravity',WIDE+' android:layout_marginTop="7dp" android:gravity'),14))
w('layout/w_day_week.xml',panel(
  row('<ImageView android:id="@+id/moon" android:layout_width="38dp" android:layout_height="38dp" android:importantForAccessibility="no" />'+col(tv('month','W.Mid','android:textSize="16sp"','14 Rajab 1448')+tv('note','W.Label','android:layout_marginTop="2dp"'),GROW+' android:id="@+id/head" android:layout_marginStart="10dp" android:background="@drawable/widget_flat"')+go(38,'android:layout_width="wrap_content" android:minWidth="96dp" android:layout_marginStart="8dp"','13sp'),WIDE+' android:gravity="center_vertical"')+
  DOW.replace('android:layout_height="wrap_content" android:orientation','android:layout_height="wrap_content" android:layout_marginTop="6dp" android:layout_marginBottom="2dp" android:orientation')+
  f'<FrameLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"><ImageView android:id="@+id/marks" {FULL} android:scaleType="fitXY" android:importantForAccessibility="no" /><LinearLayout android:id="@+id/weeks" {FULL} android:orientation="vertical" /></FrameLayout>',12))
# ---------- the Qurʾān
PIC=lambda id,a:f'<ImageView android:id="@+id/{id}" {a} android:scaleType="centerInside" android:importantForAccessibility="no" />'
STRIP=PIC('shares','android:layout_width="match_parent" android:layout_height="wrap_content" android:adjustViewBounds="true"')
UNDO=lambda d=38:rnd('undo','ic_w_undo',f'android:layout_width="{d}dp" android:layout_height="{d}dp" android:layout_marginStart="6dp" android:contentDescription="@string/w_undo"')
ZERO='android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"'
TOP2=lambda a='':row(tv('title','W.Label','android:layout_width="0dp" android:layout_weight="1" android:textColor="#FFF1D59E"')+tv('of','W.Label','android:layout_marginStart="6dp"'),WIDE+' android:id="@+id/top" android:gravity="center_vertical" '+a)
FACEQ=lambda inner,a:f'<LinearLayout android:id="@+id/face" {a} android:orientation="vertical" android:gravity="center_horizontal" android:background="@drawable/widget_flat">\n{inner}\n</LinearLayout>'
w('layout/w_quran_small.xml',panel(FACEQ(TOP2()+PIC('sura',ZERO+' android:layout_marginVertical="3dp"')+tv('name','W.Mid','android:layout_marginBottom="7dp" android:textSize="13.5sp"'),ZERO)+
  row(go(38,size='13sp')+UNDO(),WIDE+' android:gravity="center_vertical"'),12))
w('layout/w_quran_wide.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:padding="14dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  FACEQ(TOP2()+PIC('sura',ZERO+' android:layout_marginVertical="4dp"')+STRIP,'android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:layout_marginEnd="12dp"')+
  col(tv('name','W.Mid','android:layout_width="match_parent" android:textAlignment="center"')+tv('page','W.Label','android:layout_width="match_parent" android:textAlignment="center" android:layout_marginTop="2dp" android:layout_marginBottom="8dp"')+row(go(40,size='13sp')+UNDO(40),WIDE+' android:gravity="center_vertical"'),'android:layout_width="124dp" android:layout_height="wrap_content"')+'</LinearLayout>')
w('layout/w_quran_tall.xml',panel(FACEQ(TOP2()+PIC('sura',ZERO+' android:layout_marginVertical="6dp"')+row(tv('name','W.Mid','android:textSize="16.5sp"')+tv('page','W.Label','android:layout_width="0dp" android:layout_weight="1" android:layout_marginStart="8dp"'),WIDE+' android:gravity="center_vertical"')+STRIP.replace('/>','android:layout_marginTop="9dp" />'),ZERO+' android:layout_marginBottom="12dp"')+
  row(go(40)+CHIP('open','android:layout_width="wrap_content" android:minWidth="92dp" android:layout_marginStart="6dp"').replace('36dp','40dp')+UNDO(40),WIDE+' android:gravity="center_vertical"'),14))
# ---------- for prayer
NUM=lambda i:f'<TextView android:id="@+id/r{i}n" style="@style/W" android:layout_width="24dp" android:layout_height="24dp" android:gravity="center" android:textAlignment="center" android:background="@drawable/widget_btn" android:textColor="#FFF1D59E" android:textSize="12sp" android:fontFamily="sans-serif-medium" android:fallbackLineSpacing="false" />'
def rak(i,pic,m):
    words=col(tv(f'r{i}a','W.Mid','android:textSize="14.5sp"')+tv(f'r{i}v','W.Label','android:layout_marginTop="1dp"'),GROW+' android:layout_marginStart="9dp"')
    return row(NUM(i)+words+(PIC(f'r{i}s','android:layout_width="112dp" android:layout_height="match_parent" android:layout_marginVertical="5dp"') if pic else ''),f'android:id="@+id/r{i}" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:gravity="center_vertical" android:paddingHorizontal="10dp" android:background="@drawable/widget_tile"{f""" android:layout_marginTop="{m}dp" """ if m else ""} android:baselineAligned="false"')
SWAP=lambda a='':rnd('swap','ic_w_swap',f'android:layout_width="38dp" android:layout_height="38dp" android:contentDescription="@string/w_swap" {a}')
BLANK=tv('none','W.Mid',ZERO+' android:gravity="center" android:textAlignment="center" android:maxLines="3" android:visibility="gone"').replace('style="@style/W.Mid"','style="@style/W.Mid"')
w('layout/w_lead_small.xml',panel(TOP2()+rak(0,False,6)+rak(1,False,5)+BLANK+row(go(38,size='13sp')+SWAP('android:layout_marginStart="6dp"'),WIDE+' android:gravity="center_vertical" android:layout_marginTop="7dp"'),11).replace('android:paddingHorizontal="10dp"','android:paddingHorizontal="7dp"'))
w('layout/w_lead_wide.xml',f'<LinearLayout {NS} android:id="@+id/root" {FULL} android:orientation="horizontal" android:background="@drawable/widget_sky_night" android:padding="12dp" android:gravity="center_vertical" android:baselineAligned="false">'+
  col(TOP2()+rak(0,False,6)+rak(1,False,5)+BLANK,'android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:layout_marginEnd="10dp"')+
  col(go(40,'android:layout_width="match_parent"','13sp')+rnd('swap','ic_w_swap','android:layout_width="match_parent" android:layout_height="38dp" android:layout_marginTop="6dp" android:contentDescription="@string/w_swap"'),'android:layout_width="104dp" android:layout_height="wrap_content"')+'</LinearLayout>')
w('layout/w_lead_tall.xml',panel(TOP2()+rak(0,True,9)+rak(1,True,8)+BLANK+row(go(40)+SWAP('android:layout_marginStart="8dp"').replace('38dp','40dp'),WIDE+' android:gravity="center_vertical" android:layout_marginTop="10dp"'),14))
S=[('w_prev','Previous','السابق'),('w_next','Next','التالي'),('w_undo','Undo','تراجع'),('w_reset','Reset','إعادة')]
S2=[('w_swap','Other passages','مقاطع أخرى'),('w_quran','Qurʾān','القرآن'),('w_quran_d','Your page, and the share of the day','صفحتك وورد اليوم'),('w_lead','For prayer','للصلاة'),('w_lead_d','A passage for each rakʿah, and tonight’s night prayer','مقطع لكل ركعة، وصلاة الليل')]
def strings(p,k,ren):
    s=open(R+p,encoding='utf8').read()
    for a,v in ren.items():
        import re
        s,n=re.subn(rf'(<string name="{a}">).*?(</string>)',lambda m:m.group(1)+v+m.group(2),s); assert n==1,a
    if 'w_prev"' not in s: s=s.replace('</resources>',''.join(f'    <string name="{x[0]}">{x[k]}</string>\n' for x in S)+'</resources>')
    if 'w_swap"' not in s: s=s.replace('</resources>',''.join(f'    <string name="{x[0]}">{x[k]}</string>\n' for x in S2)+'</resources>')
    open(R+p,'w',encoding='utf8',newline='\n').write(s)
strings('values/strings.xml',1,{'w_prayer':'Prayer','w_prayer_d':'Mark your prayers, with a live countdown to each','w_adhkar':'Adhkār','w_adhkar_d':'Read and count the adhkār of the hour','w_tasbih':'Tasbīḥ','w_tasbih_d':'Count any dhikr','w_moon':'Hijri calendar','w_moon_d':'The moon, the Hijri month and your fasts','w_prayer_pill':'Now and next','w_sky':'Living sky'})
strings('values-ar/strings.xml',2,{'w_prayer':'الصلاة','w_prayer_d':'علّم صلواتك، مع عدّ تنازلي لكل صلاة','w_adhkar':'الأذكار','w_adhkar_d':'اقرأ أذكار الوقت وعُدّها','w_tasbih':'التسبيح','w_tasbih_d':'عُدّ أي ذكر','w_moon':'التقويم الهجري','w_moon_d':'القمر والشهر الهجري وصيامك','w_prayer_pill':'الآن والتالية','w_sky':'السماء الآن'})
def info(n,mw,mh,cw,ch,rw,rh,init,prev,desc,hide=False):
    w(f'xml/widget_{n}.xml',f'''<appwidget-provider {NS}
    android:minWidth="{mw}dp" android:minHeight="{mh}dp" android:targetCellWidth="{cw}" android:targetCellHeight="{ch}"
    android:minResizeWidth="{rw}dp" android:minResizeHeight="{rh}dp" android:resizeMode="horizontal|vertical" android:widgetCategory="home_screen"
    android:updatePeriodMillis="86400000" android:initialLayout="@layout/{init}"{f' android:previewImage="@drawable/widget_pic_{n}"' if not hide and os.path.exists(R+f'drawable-nodpi/widget_pic_{n}.webp') else ''}
    android:description="@string/{desc}"{' android:widgetFeatures="hide_from_picker"' if hide else ''} />''')
info('prayer',250,110,4,2,110,40,'w_prayer_wide','','w_prayer_d')
info('adhkar',250,180,4,3,110,110,'w_adhkar_tall','','w_adhkar_d')
info('tasbih',110,110,2,2,110,110,'w_tasbih_small','','w_tasbih_d')
info('moon',250,250,4,4,110,48,'w_day_small','','w_moon_d')
info('quran',250,110,4,2,110,110,'w_quran_wide','','w_quran_d')
info('lead',250,110,4,2,110,110,'w_lead_wide','','w_lead_d')
info('sky',250,110,4,2,110,40,'w_prayer_wide','','w_prayer_d',True)
info('prayer_pill',166,40,3,1,110,40,'widget_prayer_pill','','w_prayer_d',True)
info('dhikr',250,110,4,2,110,110,'w_adhkar_wide','','w_adhkar_d',True)
