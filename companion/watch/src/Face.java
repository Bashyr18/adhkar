package com.adhkar.app.wear;

import android.app.PendingIntent;
import android.content.Intent;
import androidx.wear.watchface.complications.data.*;
import androidx.wear.watchface.complications.datasource.*;
import java.time.Instant;

public class Face extends ComplicationDataSourceService {
    public static final class Remaining extends Face {}
    public static final class Sunrise extends Face {}
    public static final class Hijri extends Face {}
    public static final class Iftar extends Face {}
    private ComplicationText plain(String v){return new PlainComplicationText.Builder(v).build();}
    private ComplicationData content(boolean preview){
        long now=System.currentTimeMillis();
        Dial d=new Dial(this,now);
        String title=d.name, value=d.time;
        long countdown=0;
        if(this instanceof Remaining)countdown=d.at;
        if(this instanceof Sunrise){title=d.ar?"الشروق":"Sunrise";value=d.sun;}
        if(this instanceof Hijri){title=d.ar?"هجري":"Hijri";value=d.hijri;}
        if(this instanceof Iftar){title=d.ar?"الإفطار":"Iftar";countdown=d.iftar;value="—";}
        if(preview){value=this instanceof Hijri?"9/9":"18:30";if(getClass()==Face.class||this instanceof Remaining)title="Maghrib";countdown=0;}
        if(value.isEmpty()){title="Adhkār";value=d.ar?"افتح":"Open";}
        ComplicationText text=countdown>now?new TimeDifferenceComplicationText.Builder(TimeDifferenceStyle.SHORT_SINGLE_UNIT,
            new CountDownTimeReference(Instant.ofEpochMilli(countdown))).build():plain(value);
        ShortTextComplicationData.Builder b=new ShortTextComplicationData.Builder(text,plain(title+" "+value)).setTitle(plain(title));
        if(!preview)b.setTapAction(PendingIntent.getActivity(this,0,new Intent(this,WearActivity.class),PendingIntent.FLAG_IMMUTABLE));
        return b.build();
    }
    @Override public void onComplicationRequest(ComplicationRequest r,ComplicationRequestListener listener){
        try{listener.onComplicationData(content(false));}catch(android.os.RemoteException ignored){}
    }
    @Override public ComplicationData getPreviewData(ComplicationType type){return content(true);}
}
