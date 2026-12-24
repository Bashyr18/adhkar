package com.adhkar.app.wear;

import android.content.*;
import com.adhkar.app.PrayerCalc;
import java.util.*;
import java.text.SimpleDateFormat;

/** One source for the Tile and all complication providers. */
final class Dial {
    private static final String[] EN={"Fajr","Dhuhr","ʿAṣr","Maghrib","ʿIshāʾ"};
    private static final String[] AR={"الفجر","الظهر","العصر","المغرب","العشاء"};
    String name,city,time,sun,hijri;
    boolean ar,fast;
    long at,rise,iftar,previous;
    Month month;
    Dial(Context c,long now) {
        SharedPreferences s=c.getSharedPreferences("adhkar_wear",0);
        ar=s.getBoolean("paired",false)?s.getBoolean("phoneArLang",false):"ar".equals(Locale.getDefault().getLanguage());
        name=ar?"افتح أذكار":"Open Adhkār";
        city=time=sun=hijri="";
        if(!s.contains("faceLat")||!s.contains("placeId"))return;
        PrayerCalc.Opts o=new PrayerCalc.Opts();
        o.lat=s.getFloat("faceLat",0);o.lng=s.getFloat("faceLng",0);
        o.tz=s.getString("faceTz","");o.method=s.getString("faceMethod","mwl");
        o.asr=s.getString("faceAsr","std");o.highLat=s.getString("faceHigh","angle");
        for(int i=0;i<6;i++)o.adj[i]=s.getInt("faceAdj"+i,0);
        city=s.getString("faceCity","");
        SimpleDateFormat fmt=new SimpleDateFormat(android.text.format.DateFormat.is24HourFormat(c)?"HH:mm":"h:mm a",ar?new Locale("ar"):Locale.US);
        fmt.setTimeZone(PrayerCalc.zone(o));
        PrayerCalc.Day d=PrayerCalc.dayAt(now,0,o);
        rise=d.sunrise>now?d.sunrise:PrayerCalc.dayAt(now,1,o).sunrise;
        sun=fmt.format(rise);
        for(int delta=-1;delta<=1 && at==0;delta++) {
            PrayerCalc.Day day=delta==0?d:PrayerCalc.dayAt(now,delta,o);
            for(int i=0;i<5;i++){
                long t=day.get(PrayerCalc.PRAYERS[i]);
                if(t>now){at=t;name=(ar?AR:EN)[i];time=fmt.format(at);break;}
                previous=t;
            }
        }
        month=new Month(now,o,d,s.getInt("hijriAdj",0)+(PrayerCalc.key(d).equals(s.getString("hold",""))?1:0));
        // The fast belongs to the daytime, so the month is the one before sunset.
        fast=now<d.maghrib && (month.month==9 || PrayerCalc.key(PrayerCalc.dayAt(now,-1,o)).equals(s.getString("fastDate","")));
        iftar=fast?d.maghrib:0;
        hijri=String.format(ar?new Locale("ar"):Locale.US,"%d/%d",month.day,month.month);
    }
}
