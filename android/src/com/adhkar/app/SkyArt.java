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
    private void art(String name,float x,float y,float width,float height,int alpha) {
        try (InputStream input=context.getAssets().open("www/img/today/"+name+".webp")) {
            BitmapFactory.Options opts=new BitmapFactory.Options();
            if(name.startsWith("sand")||name.startsWith("cloud")) opts.inSampleSize=2;
            Bitmap src=BitmapFactory.decodeStream(input,null,opts);
            if(src==null)return;
            p.setAlpha(alpha);
            canvas.drawBitmap(src,null,new RectF(x,y,x+width,y+height),p);
            p.setAlpha(255);
            src.recycle();
        } catch (java.io.IOException ignored) { }
    }
    // Source and destination fractions from the same palm atlas as the Today renderer.
    private static final float[][] PALMS = {
        {-0.19330f, 0.56270f, 0.25120f, 0.43000f, 0.57578f, 0.00000f, 0.74453f, 1.00000f, 0.00000f},
        {-0.19330f, 0.56070f, 0.24020f, 0.17350f, 0.74609f, 0.00000f, 0.90703f, 0.40365f, 0.00000f},
        {-0.33510f, 0.72220f, 0.18220f, 0.27290f, 0.30156f, 0.00000f, 0.43594f, 0.69531f, 1.00000f},
        {-0.33420f, 0.72040f, 0.18490f, 0.12990f, 0.43750f, 0.00000f, 0.57422f, 0.33073f, 1.00000f},
        {0.01090f, 0.60750f, 0.22970f, 0.38940f, 0.00000f, 0.00000f, 0.15391f, 0.90367f, 0.00000f},
        {0.01190f, 0.61430f, 0.21560f, 0.16330f, 0.15547f, 0.00000f, 0.30000f, 0.37760f, 0.00000f},
        {0.20260f, 0.69570f, 0.20100f, 0.30110f, 0.30156f, 0.00000f, 0.43594f, 0.69531f, 0.00000f},
        {0.19860f, 0.69380f, 0.20400f, 0.14330f, 0.43750f, 0.00000f, 0.57422f, 0.33073f, 0.00000f}
    };
    private void palms(String light,float left,float top,float size) {
        try (InputStream input=context.getAssets().open("www/img/today/palms-"+light+".webp")) {
            Bitmap atlas=BitmapFactory.decodeStream(input);
            if(atlas==null)return;
            int aw=atlas.getWidth(),ah=atlas.getHeight();
            for(float[] part:PALMS) {
                float x=left+size*part[0], y=top+size*1.038f*part[1], width=size*part[2];
                canvas.save();
                if(part[8]>0)canvas.scale(-1,1,x+width/2,y);
                Rect src=new Rect(Math.round(aw*part[4]),Math.round(ah*part[5]),Math.round(aw*part[6]),Math.round(ah*part[7]));
                canvas.drawBitmap(atlas,src,new RectF(x,y,x+width,y+size*1.038f*part[3]),p);
                canvas.restore();
            }
            atlas.recycle();
        } catch(java.io.IOException ignored) { }
    }
    private void glow(float x,float y,float radius,int color) {
        p.setShader(new RadialGradient(x,y,radius,color,color & 0xffffff,EDGE));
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
    static Bitmap draw(Context c,int width,int height,PrayerCalc.Day day,long now,MoonCalc m,boolean lunar) {
        // Keep even a foldable landscape instance below one MiB in RemoteViews.
        float density=Math.min(c.getResources().getDisplayMetrics().density,
            (float)Math.sqrt(244000.0/((double)width*height)));
        Bitmap image=Bitmap.createBitmap(Math.max(1,Math.round(width*density)),Math.max(1,Math.round(height*density)),Bitmap.Config.ARGB_8888);
        new SkyArt(c,image).paint(day,now,m,lunar,density);
        return image;
    }
    private void paint(PrayerCalc.Day day,long now,MoonCalc m,boolean lunar,float density) {
        float corner=Math.min(26*density,h*.23f);
        Path outline=new Path();
        outline.addRoundRect(new RectF(0,0,w,h),corner,corner,Path.Direction.CW);
        canvas.clipPath(outline);
        boolean dusk=now>day.dhuhr;
        String light=lunar||m.sunAlt< -12?"night":m.sunAlt< -5?"blue":m.sunAlt<13?(dusk?"set":"rise"):"noon";
        int[] colors="night".equals(light)?new int[]{0xff090e25,0xff222953,0xff675076}:
            "blue".equals(light)?new int[]{0xff17193d,0xff51497c,0xffde987a}:
            "noon".equals(light)?new int[]{0xff125589,0xff72aed3,0xffe9d3a6}:
            new int[]{0xff252650,0xffa55e6f,0xffffc680};
        p.setShader(new LinearGradient(0,0,0,h,colors,null,EDGE));
        canvas.drawPaint(p);p.setShader(null);
        if (lunar||m.sunAlt< -4) {
            Random rng=new Random(151);
            for(int i=0;i<95;i++){
                p.setColor(Color.argb(60+rng.nextInt(170),245,245,255));
                canvas.drawCircle(rng.nextFloat()*w,rng.nextFloat()*h*.77f,density*(.22f+rng.nextFloat()*.6f),p);
            }
        }
        if(lunar) moon(m,w*.77f,h*.45f,Math.min(h*.28f,w*.16f));
        else {
            float f=Math.max(0,Math.min(1,(float)(now-day.sunrise)/Math.max(1,day.sunset-day.sunrise)));
            float x=w*(.41f+.50f*f),y=h*(.61f-.4f*(float)Math.sin(f*Math.PI));
            if(m.sunAlt>-.833){
                glow(x,y,h*.37f,0xdffff0bf);p.setColor(0xfffff6dd);canvas.drawCircle(x,y,h*.054f,p);
            } else if(m.altitude>-.83&&m.lit>.008)moon(m,w*.57f,h*.28f,h*.08f);
            String cloud=m.sunAlt< -5?"night":m.sunAlt<13?"set":"noon";
            art("cloud-"+cloud+"-far",0,h*.12f,w,h*.63f,150);
            float size=Math.min(h*.76f,w*.42f),base=h*.88f,left=w*.8f-size*.5f;
            art("sand-"+light,left-size*3.5f,base-size*.64825f,size*5,size*1.21875f,255);
            art("masjid-"+light,left,base-size*1.038f,size,size*1.038f,255);
            palms(light,left,base-size*1.038f,size);
        }
        p.setShader(new LinearGradient(0,0,w,0,new int[]{0xe2091226,0x96091226,0x08091226},new float[]{0,.37f,.8f},EDGE));
        canvas.drawPaint(p);p.setShader(null);
        p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.5f*density);p.setColor(0x40ffffff);
        canvas.drawRoundRect(0,0,w,h,corner,corner,p);
    }
}
