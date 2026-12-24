package com.adhkar.app.wear;

import android.app.PendingIntent;
import android.content.Intent;
import androidx.wear.watchface.complications.data.*;
import androidx.wear.watchface.complications.datasource.*;
import java.time.Instant;

/** What a watch face can show: a short line, a long line, or a gauge, whichever the face has room for. */
public class Face extends ComplicationDataSourceService {
    public static final class Remaining extends Face {}
    public static final class Sunrise extends Face {}
    public static final class Hijri extends Face {}
    public static final class Iftar extends Face {}
    public static final class Tasbih extends Face {}

    private static String clock(String t){return t.replaceAll("[^\\p{Nd}:]","");}
    private static ComplicationText plain(String v){return new PlainComplicationText.Builder(v).build();}
    /** Counts down on the watch face itself, without waking the app. */
    private static ComplicationText left(long at,String words){
        TimeDifferenceComplicationText.Builder b=new TimeDifferenceComplicationText.Builder(
            words==null?TimeDifferenceStyle.SHORT_SINGLE_UNIT:TimeDifferenceStyle.SHORT_DUAL_UNIT,new CountDownTimeReference(Instant.ofEpochMilli(at)));
        if(words!=null)b.setText(words);
        return b.build();
    }

    private ComplicationData content(ComplicationType type,boolean preview){
        long now=System.currentTimeMillis();
        Dial d=new Dial(this,now);
        Count c=new Count(this);
        boolean ready=preview || d.at>now, ar=d.ar;
        // A prayer's name already says which half of the day it is in.
        String title=d.name, value=clock(d.time), wide=null, wideTitle=null;
        long countdown=0;
        float done=0;
        int page=0;
        if(preview){title=ar?"المغرب":"Maghrib";value="18:30";done=.6f;}
        else if(d.at>now && d.previous>0)done=(now-d.previous)/(float)(d.at-d.previous);
        ComplicationText text=null, longText=null, longTitle=null;
        if(this instanceof Remaining){
            countdown=d.at;
            longText=preview?plain(ar?"باقي ١:٢٠":"1h 20m left"):d.at>now?left(d.at,ar?"باقي ^1":"^1 left"):null;
            wideTitle=(title+" "+value).trim();
            if(preview)value=ar?"١س":"1h";
        }else if(this instanceof Sunrise){
            title=ar?"الشروق":"Sunrise";if(!preview)value=clock(d.sun);else value="06:40";
        }else if(this instanceof Hijri){
            page=4;
            title=ar?"هجري":"Hijri";
            value=preview?(ar?"٩/٩":"9/9"):d.hijri;
            if(preview)wide=ar?"٩ رمضان":"9 Ramaḍān";
            else if(d.month!=null)wide=c.n(d.month.day)+" "+d.month.name(ar);
            wideTitle=title;
        }else if(this instanceof Iftar){
            title=ar?"الإفطار":"Iftar";countdown=d.iftar;value=preview?(ar?"١س":"1h"):value.isEmpty()?"":"—";
        }else if(this instanceof Tasbih){
            page=2;ready=true;
            title=ar?"تسبيح":"Tasbīḥ";
            value=preview?c.n(21):c.n(c.count);
            done=preview?21/33f:c.round/(float)c.target;
        }else{
            wide=(title+" "+value).trim();
            longTitle=preview?plain(ar?"باقي ١:٢٠":"In 1h 20m"):d.at>now?left(d.at,ar?"باقي ^1":"In ^1"):null;
        }
        if(value.isEmpty()){title="Adhkār";value=ar?"افتح":"Open";wide=null;ready=false;}
        text=!preview && countdown>now?left(countdown,null):plain(value);
        ComplicationText says=plain(wide!=null?title+" "+wide:title+" "+value);
        PendingIntent tap=preview?null:PendingIntent.getActivity(this,page,
            new Intent(this,WearActivity.class).putExtra("page",page),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        if(type==ComplicationType.LONG_TEXT){
            LongTextComplicationData.Builder b=new LongTextComplicationData.Builder(longText!=null?longText:wide!=null?plain(wide):text,says);
            b.setTitle(longTitle!=null?longTitle:plain(wideTitle!=null && ready?wideTitle:title));
            return b.setTapAction(tap).build();
        }
        if(type==ComplicationType.RANGED_VALUE)
            return new RangedValueComplicationData.Builder(ready?Math.max(0f,Math.min(1f,done)):0f,0f,1f,says).setText(text).setTitle(plain(title)).setTapAction(tap).build();
        if(type==ComplicationType.SHORT_TEXT)
            return new ShortTextComplicationData.Builder(text,says).setTitle(plain(title)).setTapAction(tap).build();
        return null;
    }
    @Override public void onComplicationRequest(ComplicationRequest r,ComplicationRequestListener listener){
        try{listener.onComplicationData(content(r.getComplicationType(),false));}catch(android.os.RemoteException ignored){}
    }
    @Override public ComplicationData getPreviewData(ComplicationType type){return content(type,true);}
}
