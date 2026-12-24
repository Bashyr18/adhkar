package com.adhkar.app;

import android.content.Context;
import android.graphics.*;
import java.io.InputStream;
import java.util.Random;

/** Launcher-sized, bounded scene. Decode the same offline artwork as Today, without a WebView. */
final class SkyArt {
    private final Canvas canvas;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Context context;
    private final float w,h;
    private static final Shader.TileMode EDGE = Shader.TileMode.CLAMP;
    private SkyArt(Context c, Bitmap image) {
        context=c; canvas=new Canvas(image); w=image.getWidth(); h=image.getHeight();
    }
    /** A picture of the chosen land, or the first masjid's where an older setting names one that is not here. */
    private static InputStream open(Context c, String dir, String name) throws java.io.IOException {
        if (!dir.isEmpty()) try { return c.getAssets().open("www/img/today/"+dir+"/"+name+".webp"); } catch (java.io.IOException ignored) { }
        return c.getAssets().open("www/img/today/"+name+".webp");
    }
    /** Read no larger than it is drawn: a picture four times too wide costs sixteen times the memory. */
    private Bitmap read(String dir,String name,float width) {
        try (InputStream input=open(context,dir,name)) {
            BitmapFactory.Options opts=new BitmapFactory.Options();
            input.mark(Integer.MAX_VALUE);
            opts.inJustDecodeBounds=true;
            BitmapFactory.decodeStream(input,null,opts);
            input.reset();
            int full=opts.outWidth;
            opts.inJustDecodeBounds=false;
            opts.inSampleSize=1;
            while(full/(opts.inSampleSize*2f)>=width*.98f)opts.inSampleSize*=2;
            return BitmapFactory.decodeStream(input,null,opts);
        } catch (java.io.IOException e) { return null; }
    }
    private void art(String name,float x,float y,float width,float height,int alpha) { art("",name,x,y,width,height,alpha); }
    private void art(String dir,String name,float x,float y,float width,float height,int alpha) {
        Bitmap src=read(dir,name,width);
        if(src==null)return;
        p.setAlpha(alpha);
        canvas.drawBitmap(src,null,new RectF(x,y,x+width,y+height),p);
        p.setAlpha(255);
        src.recycle();
    }
    // The first land's palms, for a phone whose app has not been opened since it learnt the lands.
    private static final float[][] PALMS = {
        {1.2719f, 0.7775f, 0.1138f, 0.1710f, 0.4286f, 0.0000f, 0.6041f, 0.6925f, 0.0000f, 0.0000f},
        {-0.1483f, 0.6602f, 0.1827f, 0.3091f, 0.2245f, 0.0000f, 0.4265f, 0.8966f, 1.0000f, 0.0000f},
        {-0.1380f, 0.6656f, 0.1715f, 0.1293f, 0.6061f, 0.4057f, 0.7959f, 0.7804f, 1.0000f, 0.0000f},
        {-0.4897f, 0.6428f, 0.1960f, 0.3316f, 0.2245f, 0.0000f, 0.4265f, 0.8966f, 0.0000f, 0.0000f},
        {-0.4889f, 0.6486f, 0.1840f, 0.1387f, 0.6061f, 0.4057f, 0.7959f, 0.7804f, 0.0000f, 0.0000f},
        {1.0769f, 0.5865f, 0.2325f, 0.3967f, 0.0000f, 0.0000f, 0.2224f, 0.9948f, 1.0000f, 0.0000f},
        {1.0880f, 0.5856f, 0.2206f, 0.1594f, 0.6061f, 0.0000f, 0.8163f, 0.4005f, 1.0000f, 0.0000f},
        {-0.1941f, 0.5618f, 0.2531f, 0.4318f, 0.0000f, 0.0000f, 0.2224f, 0.9948f, 0.0000f, 0.0000f},
        {-0.1931f, 0.5609f, 0.2401f, 0.1735f, 0.6061f, 0.0000f, 0.8163f, 0.4005f, 0.0000f, 0.0000f},
        {-0.3349f, 0.7211f, 0.1823f, 0.2740f, 0.4286f, 0.0000f, 0.6041f, 0.6925f, 1.0000f, 0.0000f},
        {-0.3348f, 0.7194f, 0.1859f, 0.1308f, 0.8184f, 0.0000f, 0.9969f, 0.3308f, 1.0000f, 0.0000f},
        {0.9930f, 0.6697f, 0.2126f, 0.3195f, 0.4286f, 0.0000f, 0.6041f, 0.6925f, 1.0000f, 1.0000f},
        {0.9931f, 0.6677f, 0.2168f, 0.1526f, 0.8184f, 0.0000f, 0.9969f, 0.3308f, 1.0000f, 1.0000f},
        {0.2026f, 0.6947f, 0.2010f, 0.3021f, 0.4286f, 0.0000f, 0.6041f, 0.6925f, 0.0000f, 1.0000f},
        {0.1986f, 0.6928f, 0.2050f, 0.1443f, 0.8184f, 0.0000f, 0.9969f, 0.3308f, 0.0000f, 1.0000f},
        {0.0105f, 0.6073f, 0.2308f, 0.3906f, 0.2245f, 0.0000f, 0.4265f, 0.8966f, 0.0000f, 1.0000f},
        {0.0115f, 0.6141f, 0.2168f, 0.1634f, 0.6061f, 0.4057f, 0.7959f, 0.7804f, 0.0000f, 1.0000f}
    };
    private static org.json.JSONArray palms() {
        org.json.JSONArray rows=new org.json.JSONArray();
        try {
            for(float[] t:PALMS) {
                org.json.JSONArray r=new org.json.JSONArray();
                for(float v:t)r.put((double)v);
                rows.put(r);
            }
        } catch(org.json.JSONException ignored) { }
        return rows;
    }
    /** The trees as grove.js places them (A.grove.rows), behind the walls or before them. */
    private void trees(Bitmap atlas,org.json.JSONArray rows,int near,float left,float top,float size) {
        if(atlas==null||rows==null)return;
        int aw=atlas.getWidth(),ah=atlas.getHeight();
        for(int i=0;i<rows.length();i++) {
            org.json.JSONArray t=rows.optJSONArray(i);
            if(t==null||t.length()<10||t.optInt(9)!=near)continue;
            float x=left+size*(float)t.optDouble(0),y=top+size*1.038f*(float)t.optDouble(1),width=size*(float)t.optDouble(2);
            if(x>w||x+width<0)continue;
            canvas.save();
            if(t.optInt(8)>0)canvas.scale(-1,1,x+width/2,y);
            Rect src=new Rect(Math.round(aw*(float)t.optDouble(4)),Math.round(ah*(float)t.optDouble(5)),Math.round(aw*(float)t.optDouble(6)),Math.round(ah*(float)t.optDouble(7)));
            p.setColorFilter(season(t.optJSONArray(10)));
            canvas.drawBitmap(atlas,src,new RectF(x,y,x+width,y+size*1.038f*(float)t.optDouble(3)),p);
            canvas.restore();
        }
        p.setColorFilter(null);
    }
    /** The colour of the season, as grove.js has it: three numbers for a fruit, four for leaves that turn. */
    private static android.graphics.ColorFilter season(org.json.JSONArray c) {
        if(c==null)return null;
        if(c.length()==3)return new android.graphics.LightingColorFilter(Color.rgb(c.optInt(0),c.optInt(1),c.optInt(2)),0);
        float m=(float)c.optDouble(3,0),q=1-m;
        return new android.graphics.ColorMatrixColorFilter(new float[]{
            q,m*(float)c.optDouble(0,1),0,0,0, 0,q+m*(float)c.optDouble(1,1),0,0,0, 0,0,q+m*(float)c.optDouble(2,1),0,0, 0,0,0,1,0});
    }
    /** What a festival hangs from the roof to the crescent and on to the minaret, as on Today. */
    private void lamps(org.json.JSONArray cord,String kind,boolean eid,boolean lit,float left,float top,float size) {
        if(cord==null||cord.length()<4)return;
        float u=size/160f;
        float[][] runs={{cord.optInt(0),cord.optInt(1),86,cord.optInt(2),7,eid?12:5},{86,cord.optInt(2),cord.optInt(3),60,13,eid?16:6}};
        for(float[] r:runs) {
            float mx=(r[0]+r[2])/2,my=(r[1]+r[3])/2+r[4]*2;
            Path line=new Path();
            line.moveTo(left+r[0]*u,top+r[1]*u);line.quadTo(left+mx*u,top+my*u,left+r[2]*u,top+r[3]*u);
            p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(Math.max(1,.6f*u));p.setColor(lit?0x6bffe2a6:0x9e5c4624);
            canvas.drawPath(line,p);p.setStyle(Paint.Style.FILL);
            for(int i=1;i<r[5];i++) {
                float f=i/r[5],e=1-f;
                float x=left+(e*e*r[0]+2*f*e*mx+f*f*r[2])*u,y=top+(e*e*r[1]+2*f*e*my+f*f*r[3])*u;
                boolean bead=eid||"globe".equals(kind)||"round".equals(kind);
                float drop=bead?2.4f:5.6f;
                if(lit)glow(x,y+drop*u,(eid?5:10)*u,0x8cffc766);
                p.setColor(lit?0xfffff0c4:0xfff3cf86);
                if(bead)canvas.drawCircle(x,y+drop*u,(eid?1.3f:2.4f)*u,p);
                else {
                    Path l=new Path();
                    l.moveTo(x-1.6f*u,y+2*u);l.lineTo(x+1.6f*u,y+2*u);l.lineTo(x+2.6f*u,y+4.4f*u);l.lineTo(x+1.7f*u,y+8.4f*u);
                    l.lineTo(x-1.7f*u,y+8.4f*u);l.lineTo(x-2.6f*u,y+4.4f*u);l.close();
                    canvas.drawPath(l,p);
                }
            }
        }
    }
    private void glow(float x,float y,float radius,int color) {
        /* light thins out quickly, then slowly: an even fade would draw a rim round it */
        float[] stops={0,.12f,.28f,.48f,.7f,1},part={1,.7f,.36f,.14f,.04f,0};
        int[] ramp=new int[6];
        for(int i=0;i<6;i++)ramp[i]=Math.round((color>>>24)*part[i])<<24|color & 0xffffff;
        p.setShader(new RadialGradient(x,y,radius,ramp,stops,EDGE));
        canvas.drawCircle(x,y,radius,p);p.setShader(null);
    }
    private void moon(MoonCalc m,float x,float y,float r) {
        glow(x,y,r*2.1f,0x58d7e7ff);
        canvas.save();canvas.translate(x,y);
        p.setColor(0x303e5479);canvas.drawCircle(0,0,r,p);
        canvas.rotate((float)m.shade);
        Path lit=new Path();
        lit.arcTo(new RectF(-r,-r,r,r),-90,180,true);
        for(int i=0;i<=60;i++){
            double a=Math.PI*i/60;
            lit.lineTo((float)(r*(1-2*m.lit)*Math.sin(a)),(float)(r*Math.cos(a)));
        }
        lit.close();canvas.clipPath(lit);
        canvas.rotate((float)(m.north-m.shade));
        p.setColor(0xfff3eedf);canvas.drawCircle(0,0,r,p);
        art("moon",-r,-r,2*r,2*r,240);
        canvas.restore();
    }
    /** The moon by itself, as it stands over the place at that hour. */
    static Bitmap moon(Context c,MoonCalc m,int sizeDp) {
        int px=Math.max(1,Math.round(sizeDp*c.getResources().getDisplayMetrics().density));
        Bitmap image=Bitmap.createBitmap(px,px,Bitmap.Config.ARGB_8888);
        new SkyArt(c,image).moon(m,px/2f,px/2f,px*.36f);
        return image;
    }
    /** What a picture is asked to be: the moon alone; how much of its foot is kept for the row of times, in dp; and
     *  how far along the masjid stands, clear of the words and of what is pressed. */
    static Bitmap draw(Context c,int width,int height,PrayerCalc.Day day,long now,MoonCalc m,boolean lunar,int foot,float at) {
        // Every point of the screen, as far as a widget may carry: all its sizes together hold less than one and a half screens.
        android.util.DisplayMetrics dm=c.getResources().getDisplayMetrics();
        float density=Math.min(dm.density,(float)Math.sqrt(Math.min(1100000.0,.26*dm.widthPixels*dm.heightPixels)/((double)width*height)));
        Bitmap image=Bitmap.createBitmap(Math.max(1,Math.round(width*density)),Math.max(1,Math.round(height*density)),Bitmap.Config.ARGB_8888);
        new SkyArt(c,image).paint(day,now,m,lunar,density,foot*density,at);
        return image;
    }
    private void paint(PrayerCalc.Day day,long now,MoonCalc m,boolean lunar,float density,float foot,float at) {
        boolean words=at>0;
        float corner=words?context.getResources().getDimension(R.dimen.widget_radius)/context.getResources().getDisplayMetrics().density*density:0;
        if(words) {
            Path outline=new Path();
            outline.addRoundRect(new RectF(0,0,w,h),corner,corner,Path.Direction.CW);
            canvas.clipPath(outline);
        }
        org.json.JSONObject cfg=Store.config(context),land=cfg.optJSONObject("land");
        String dir=land==null?"":land.optString("dir"),sheet=land==null?"palms":land.optString("sheet","palms");
        boolean dusk=now>day.dhuhr;
        String light=lunar||m.sunAlt< -12?"night":m.sunAlt< -5?"blue":m.sunAlt<13?(dusk?"set":"rise"):"noon";
        boolean lit="night".equals(light)||"blue".equals(light);
        int[] colors="night".equals(light)?new int[]{0xff090e25,0xff222953,0xff675076}:
            "blue".equals(light)?new int[]{0xff17193d,0xff51497c,0xffde987a}:
            "noon".equals(light)?new int[]{0xff125589,0xff72aed3,0xffe9d3a6}:
            new int[]{0xff252650,0xffa55e6f,0xffffc680};
        float ground=h-foot;
        p.setShader(new LinearGradient(0,0,0,ground,colors,null,EDGE));
        canvas.drawPaint(p);p.setShader(null);
        if (lunar||m.sunAlt< -4) {
            Random rng=new Random(151);
            for(int i=0;i<95;i++){
                p.setColor(Color.argb(60+rng.nextInt(170),245,245,255));
                canvas.drawCircle(rng.nextFloat()*w,rng.nextFloat()*ground*.77f,density*(.22f+rng.nextFloat()*.6f),p);
            }
        }
        if(lunar) moon(m,w*.77f,h*.45f,Math.min(h*.28f,w*.16f));
        else {
            float f=Math.max(0,Math.min(1,(float)(now-day.sunrise)/Math.max(1,day.sunset-day.sunrise)));
            boolean narrow=words&&w<236*density;
            float x=w*(words?side(narrow?.7f+.18f*f:foot<=0?.32f+.60f*f:.41f+.50f*f):.08f+.84f*f),y=narrow?ground*(.34f-.2f*(float)Math.sin(f*Math.PI)):ground*(.61f-.4f*(float)Math.sin(f*Math.PI));
            if(m.sunAlt>-.833){
                glow(x,y,ground*.37f,0xdffff0bf);p.setColor(0xfffff6dd);canvas.drawCircle(x,y,Math.min(ground*.054f,9*density),p);
            } else if(m.altitude>-.83&&m.lit>.008)moon(m,w*(words?side(narrow?.85f:foot<=0?.72f:.57f):.24f),ground*(narrow?.17f:.28f),Math.min(ground*.08f,13*density));
            String cloud=m.sunAlt< -5?"night":m.sunAlt<13?"set":"noon";
            art("cloud-"+cloud+"-far",0,ground*.12f,w,ground*.63f,150);
            float size=Math.min(ground*.76f,w*.42f),base=foot>0?ground+2*density:h*.88f,left=words?w*side(at)-size*.5f:(w-size)*.56f;
            float top=base-size*1.038f;
            art(dir,"sand-"+light,left-size*3.5f,base-size*.64825f,size*5,size*1.21875f,255);
            float end=left+size*1.5f;
            if(end<w){ /* the ground runs on past the picture: its mirror carries it to the edge */
                canvas.save();canvas.scale(-1,1,end-.5f,0);
                art(dir,"sand-"+light,left-size*3.5f,base-size*.64825f,size*5,size*1.21875f,255);
                canvas.restore();
            }
            float under=base+size*.56f;
            if(under<h){ /* a tall card shows more ground than the picture holds */
                int soil=dirt(light);float melt=Math.min(26*density,size*.3f);
                p.setShader(new LinearGradient(0,under-melt,0,under-1,soil&0xffffff,soil,EDGE));canvas.drawRect(0,under-melt,w,h,p);p.setShader(null);
            }
            Bitmap atlas=read("",sheet+"-"+light,size*3.2f);
            org.json.JSONArray rows=land==null?palms():land.optJSONArray("trees");
            trees(atlas,rows,0,left,top,size);
            art(dir,"masjid-"+light,left,top,size,size*1.038f,255);
            int hm=Store.hijriMonth(cfg,day.y,day.m,day.d),hd=Store.hijriDay(cfg,day.y,day.m,day.d);
            boolean eid=hm==10&&hd==1||hm==12&&hd>=10&&hd<=13;
            if(land!=null&&(hm==9||eid))lamps(land.optJSONArray("cord"),land.optString("lamp"),eid,lit,left,top,size);
            trees(atlas,rows,1,left,top,size);
            if(atlas!=null)atlas.recycle();
        }
        if(!words)return;
        p.setShader(new LinearGradient(L.ar?w:0,0,L.ar?0:w,0,new int[]{0xd2091226,0x82091226,0x04091226},new float[]{0,.37f,.78f},EDGE));
        canvas.drawPaint(p);
        if(foot>0) {
            p.setShader(new LinearGradient(0,ground-18*density,0,ground+12*density,0x00070b18,0x9e070b18,EDGE));
            canvas.drawRect(0,ground-18*density,w,h,p);
        }
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.5f*density);p.setColor(0x33ffffff);
        canvas.drawRoundRect(.75f*density,.75f*density,w-.75f*density,h-.75f*density,corner,corner,p);
        p.setStyle(Paint.Style.FILL);
    }
    /** In Arabic the words stand on the right, so the scene is composed the other way about. */
    private static float side(float x) { return L.ar?1-x:x; }
    private static int dirt(String light) { return "noon".equals(light)?0xff4a3a26:"night".equals(light)?0xff0b0e1a:"blue".equals(light)?0xff1b1a2a:0xff3a2820; }
}
