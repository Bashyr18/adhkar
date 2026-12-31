package com.adhkar.app.wear;

import android.content.*;
import com.adhkar.app.PrayerCalc;
import java.util.*;
import java.text.SimpleDateFormat;

/** One source for the Tile and all complication providers. */
final class Dial {
    private static final String[] EN={"Fajr","Sunrise","Dhuhr","ʿAṣr","Maghrib","ʿIshāʾ"};
    private static final String[] AR={"الفجر","الشروق","الظهر","العصر","المغرب","العشاء"};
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
        o.hijriAdj=s.getInt("hijriAdj",0);
        city=s.getString("faceCity","");
        SimpleDateFormat fmt=new SimpleDateFormat(android.text.format.DateFormat.is24HourFormat(c)?"HH:mm":"h:mm a",ar?new Locale("ar"):Locale.US);
        fmt.setTimeZone(PrayerCalc.zone(o));
        PrayerCalc.Day d=PrayerCalc.dayAt(now,0,o);
        PrayerCalc.Day tomorrow=PrayerCalc.dayAt(now,1,o);
        rise=d.sunrise>now?d.sunrise:tomorrow.sunrise;
        sun=fmt.format(rise);
        NextTime next=NextTime.of(now,PrayerCalc.dayAt(now,-1,o),d,tomorrow);
        at=next.at;previous=next.previous;time=fmt.format(at);
        name=(ar?AR:EN)[Arrays.asList(PrayerCalc.ORDER).indexOf(next.key)];
        month=new Month(now,o,d,s.getInt("hijriAdj",0)+(PrayerCalc.key(d).equals(s.getString("hold",""))?1:0));
        // The fast belongs to the daytime, so the month is the one before sunset.
        fast=now<d.maghrib && (month.month==9 || s.getString("fastDays","").contains(PrayerCalc.key(d)));
        iftar=fast?d.maghrib:0;
        hijri=String.format(ar?new Locale("ar"):Locale.US,"%d/%d",month.day,month.month);
    }
}
