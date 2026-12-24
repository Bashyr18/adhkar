package com.adhkar.app.wear;

import androidx.wear.tiles.*;
import androidx.wear.protolayout.LayoutElementBuilders.*;
import androidx.wear.protolayout.ModifiersBuilders.*;
import androidx.wear.protolayout.TimelineBuilders.*;
import com.google.common.util.concurrent.*;
import static androidx.wear.protolayout.DimensionBuilders.*;

/** The count so far. A tap opens the counter, where every touch is counted. */
public final class TasbihTile extends TileService {
    @Override protected ListenableFuture<TileBuilders.Tile> onTileRequest(RequestBuilders.TileRequest request){
        Count c=new Count(this);
        LayoutElement words=new Column.Builder()
            .addContent(PrayerTile.text(c.phrase,20,0xfff1d59e,true))
            .addContent(PrayerTile.text(c.n(c.count),44,0xfff5f0e7,true))
            .addContent(PrayerTile.text(c.ar?"من "+c.n(c.target):c.label,13,0xffaca79d,false))
            .setModifiers(new Modifiers.Builder().setPadding(new Padding.Builder().setStart(dp(22)).setEnd(dp(22)).build()).build()).build();
        Box.Builder box=new Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(new Modifiers.Builder().setClickable(PrayerTile.open(this,2))
                .setSemantics(new Semantics.Builder().setContentDescription((c.ar?c.phrase:c.label)+" "+c.n(c.count)+" / "+c.n(c.target)).build()).build())
            .addContent(PrayerTile.ring(360f,0xff2a2620));
        if(c.round>0)box.addContent(PrayerTile.ring(360f*c.round/c.target,c.round==c.target?0xff7fe0bb:0xfff1d59e));
        return Futures.immediateFuture(new TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setTileTimeline(new Timeline.Builder().addTimelineEntry(new TimelineEntry.Builder()
                .setLayout(new Layout.Builder().setRoot(box.addContent(words).build()).build()).build()).build()).build());
    }
    @Override protected ListenableFuture<androidx.wear.protolayout.ResourceBuilders.Resources> onTileResourcesRequest(RequestBuilders.ResourcesRequest r){
        return Futures.immediateFuture(new androidx.wear.protolayout.ResourceBuilders.Resources.Builder().setVersion("1").build());
    }
}
