package com.adhkar.link;

import android.content.Context;
import com.google.android.gms.wearable.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Each device owns one persistent snapshot. Data Layer delivers the latest after reconnect. */
public abstract class Transport extends WearableListenerService {
    protected static void send(Context c, String path, JSONObject data) {
        PutDataRequest req=PutDataRequest.create("/adhkar/"+path);
        req.setData(data.toString().getBytes(StandardCharsets.UTF_8));
        Wearable.getDataClient(c).putDataItem(req.setUrgent());
    }
    protected abstract void receive(String path,String node,JSONObject data) throws Exception;
    @Override public void onDataChanged(DataEventBuffer events) {
        for(DataEvent event:events) {
            if(event.getType()!=DataEvent.TYPE_CHANGED)continue;
            DataItem item=event.getDataItem();
            byte[] body=item.getData();
            if(body==null || body.length>90000)continue;
            try {
                receive(item.getUri().getPath(),item.getUri().getHost(),
                    new JSONObject(new String(body,StandardCharsets.UTF_8)));
            } catch(Exception e) { android.util.Log.w("Adhkar","Ignored invalid wearable update"); }
        }
    }
}
