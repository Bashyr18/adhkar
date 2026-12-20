package com.adhkar.app.wear;

import android.content.ComponentName;
import androidx.wear.tiles.*;
import androidx.wear.protolayout.LayoutElementBuilders.*;
import androidx.wear.protolayout.TimelineBuilders.*;
import androidx.wear.protolayout.ModifiersBuilders.*;
import androidx.wear.protolayout.ActionBuilders.*;
import static androidx.wear.protolayout.DimensionBuilders.*;
import static androidx.wear.protolayout.ColorBuilders.argb;
import com.google.common.util.concurrent.*;

public final class PrayerTile extends TileService {
    private Text text(String s,int size,int color){
        return new Text.Builder().setText(s).setMaxLines(1)
            .setFontStyle(new FontStyle.Builder().setSize(sp(size)).setColor(argb(color)).build()).build();
    }
    private Layout layout(Dial d,long now) {
        AndroidActivity target=new AndroidActivity.Builder().setPackageName(getPackageName()).setClassName(WearActivity.class.getName()).build();
        Clickable open=new Clickable.Builder().setId("open").setOnClick(new LaunchAction.Builder().setAndroidActivity(target).build()).build();
        Column.Builder col=new Column.Builder().addContent(text(d.name,17,0xfff1d59e));
        if(d.at>0) {
            long mins=(d.at-now+59999)/60000;
            col.addContent(text(d.time,23,0xffffffff))
                .addContent(text(String.format(d.ar?new java.util.Locale("ar"):java.util.Locale.US,d.ar?"باقي %d:%02d":"In %d:%02d",mins/60,mins%60),13,0xffb8dcd0))
                .addContent(text(d.city,11,0xffc4c4c4));
        }
        Box.Builder box=new Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(new Modifiers.Builder().setClickable(open).setSemantics(new Semantics.Builder().setContentDescription(d.name+" "+d.time+" "+d.city).build()).build());
        if(d.at>now && d.previous>0) box.addContent(new Arc.Builder().addContent(new ArcLine.Builder()
            .setLength(degrees(360f*(now-d.previous)/(d.at-d.previous))).setColor(argb(0xfff1d59e)).setThickness(dp(3)).build()).build());
        return new Layout.Builder().setRoot(box.addContent(col.build()).build()).build();
    }
    @Override protected ListenableFuture<TileBuilders.Tile> onTileRequest(RequestBuilders.TileRequest request){
        long now=System.currentTimeMillis();
        Timeline.Builder timeline=new Timeline.Builder();
        Dial d=new Dial(this,now);
        // Precompute minute changes without waking the app every minute.
        // Keep a useful absolute time if the system throttles the next refresh.
        Layout fallback=new Layout.Builder().setRoot(new Column.Builder()
            .addContent(text(d.name,17,0xfff1d59e)).addContent(text(d.time,23,0xffffffff)).build()).build();
        timeline.addTimelineEntry(new TimelineEntry.Builder().setLayout(fallback).build());
        for(int i=0;i<30;i++){
            long start=i==0?now:now/60000*60000+i*60000;
            if(d.at>0 && start>=d.at)d=new Dial(this,start);
            timeline.addTimelineEntry(new TimelineEntry.Builder().setLayout(layout(d,start))
                .setValidity(new TimeInterval.Builder().setStartMillis(start).setEndMillis(start/60000*60000+60000).build()).build());
            if(d.at==0)break;
        }
        return Futures.immediateFuture(new TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setFreshnessIntervalMillis(1500000L).setTileTimeline(timeline.build()).build());
    }
    @Override protected ListenableFuture<androidx.wear.protolayout.ResourceBuilders.Resources> onTileResourcesRequest(RequestBuilders.ResourcesRequest r){
        return Futures.immediateFuture(new androidx.wear.protolayout.ResourceBuilders.Resources.Builder().setVersion("1").build());
    }
}
