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
    static Text text(String s,int size,int color,boolean bold){
        return new Text.Builder().setText(s).setMaxLines(1).setOverflow(androidx.wear.protolayout.LayoutElementBuilders.TEXT_OVERFLOW_ELLIPSIZE)
            .setFontStyle(new FontStyle.Builder().setSize(sp(size)).setColor(argb(color))
                .setWeight(bold?androidx.wear.protolayout.LayoutElementBuilders.FONT_WEIGHT_BOLD:androidx.wear.protolayout.LayoutElementBuilders.FONT_WEIGHT_MEDIUM).build()).build();
    }
    /** The app's own ring: it fills clockwise from the top, clear of the screen's edge. */
    static LayoutElement ring(float sweep,int color){
        return new Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(new Modifiers.Builder().setPadding(new Padding.Builder().setAll(dp(6)).build()).build())
            .addContent(new Arc.Builder().setAnchorAngle(degrees(0)).setAnchorType(androidx.wear.protolayout.LayoutElementBuilders.ARC_ANCHOR_START)
                .addContent(new ArcLine.Builder().setLength(degrees(sweep)).setColor(argb(color)).setThickness(dp(6)).build()).build()).build();
    }
    static Clickable open(android.content.Context c,int page){
        AndroidActivity target=new AndroidActivity.Builder().setPackageName(c.getPackageName()).setClassName(WearActivity.class.getName())
            .addKeyToExtraMapping("page",new AndroidIntExtra.Builder().setValue(page).build()).build();
        return new Clickable.Builder().setId("open").setOnClick(new LaunchAction.Builder().setAndroidActivity(target).build()).build();
    }
    private Layout layout(Dial d,long now) {
        Column.Builder col=new Column.Builder().addContent(text(d.name,18,0xfff1d59e,true));
        if(d.at>0) {
            long mins=(d.at-now+59999)/60000;
            col.addContent(text(d.time,24,0xfff5f0e7,true))
                .addContent(text(String.format(d.ar?new java.util.Locale("ar"):java.util.Locale.US,d.ar?"باقي %d:%02d":"In %d:%02d",mins/60,mins%60),14,0xff7fe0bb,true))
                .addContent(text(d.city,12,0xffaca79d,false));
        }
        Box.Builder box=new Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(new Modifiers.Builder().setClickable(open(this,0)).setSemantics(new Semantics.Builder().setContentDescription(d.name+" "+d.time+" "+d.city).build()).build());
        if(d.at>now && d.previous>0) box.addContent(ring(360f,0xff2a2620)).addContent(ring(360f*(now-d.previous)/(d.at-d.previous),0xfff1d59e));
        return new Layout.Builder().setRoot(box.addContent(col.build()).build()).build();
    }
    @Override protected ListenableFuture<TileBuilders.Tile> onTileRequest(RequestBuilders.TileRequest request){
        long now=System.currentTimeMillis();
        Timeline.Builder timeline=new Timeline.Builder();
        Dial d=new Dial(this,now);
        // Precompute minute changes without waking the app every minute.
        // Keep a useful absolute time if the system throttles the next refresh.
        Layout fallback=new Layout.Builder().setRoot(new Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(new Modifiers.Builder().setClickable(open(this,0)).setSemantics(new Semantics.Builder().setContentDescription(d.name+" "+d.time).build()).build())
            .addContent(new Column.Builder().addContent(text(d.name,18,0xfff1d59e,true)).addContent(text(d.time,24,0xfff5f0e7,true)).build()).build()).build();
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
