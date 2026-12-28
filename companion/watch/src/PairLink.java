package com.adhkar.app.wear;
import android.content.*;
import androidx.wear.tiles.TileService;
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester;
import com.adhkar.app.PrayerCalc;
import com.adhkar.link.Transport;
import org.json.JSONObject;

public final class PairLink extends Transport {
    private static final Class<?>[] COMPLICATIONS = {
        Face.class, Face.Remaining.class, Face.Sunrise.class, Face.Hijri.class, Face.Iftar.class, Face.Tasbih.class
    };
    static void refreshSurfaces(Context c) {
        Context app = c.getApplicationContext();
        try {
            TileService.getUpdater(app).requestUpdate(PrayerTile.class);
            TileService.getUpdater(app).requestUpdate(TasbihTile.class);
        } catch (Throwable ignored) {}
        for (Class<?> cls : COMPLICATIONS) {
            try {
                ComplicationDataSourceUpdateRequester.create(app, new ComponentName(app, cls)).requestUpdateAll();
            } catch (Throwable ignored) {}
        }
    }
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("adhkar_wear",0);}
    private static final android.os.Handler ui=new android.os.Handler(android.os.Looper.getMainLooper());
    private static Runnable pending;
    static synchronized void publish(Context c) {
        Context app=c.getApplicationContext();
        SharedPreferences sp=prefs(c);
        if(!sp.getBoolean("paired",false))return;
        if(pending!=null)ui.removeCallbacks(pending);
        pending=()->{
            try {
                if(!sp.getBoolean("paired",false))return;
                String install=sp.getString("watchId","");
                if(install.isEmpty()){install=java.util.UUID.randomUUID().toString();sp.edit().putString("watchId",install).apply();}
                JSONObject data=new JSONObject().put("watchId",install);
                String cutoff=java.time.LocalDate.now().minusDays(7).toString();
                for(String k:sp.getAll().keySet()) {
                    if((k.startsWith("tap/") && k.length()>14 && k.substring(4,14).compareTo(cutoff)<0) ||
                       (k.startsWith("stamp/p_") && k.substring(8,18).compareTo(cutoff)<0)) {
                        sp.edit().remove(k).apply();continue;
                    }
                    if(k.startsWith("tap/"))data.put(k,sp.getInt(k,0));
                    if(k.startsWith("stamp/p_") && sp.getBoolean("track",true) && sp.getLong(k,0)>sp.getLong("pairStart",0))
                        data.put(k,sp.getLong(k,0)).put(k.substring(6),sp.getBoolean(k.substring(6),false));
                }
                send(app,"watch",data);
            }catch(Exception ignored){}
        };
        ui.postDelayed(pending,750);
        if(c instanceof WearActivity && !sp.getBoolean("applied",false))
            try{ apply(sp,new JSONObject(sp.getString("phoneSnapshot","{}"))); }catch(Exception ignored){}
    }
    protected void receive(String path,String node,JSONObject data) throws Exception {
        if(!"/adhkar/phone".equals(path))return;
        SharedPreferences sp=prefs(this);
        if(!data.optBoolean("enabled")) {
            SharedPreferences.Editor edit=sp.edit().remove("phoneSnapshot").remove("phoneAr").remove("phoneTr").remove("phoneId").remove("fastDays")
                .remove("applied").putBoolean("paired",false);
            if(sp.getBoolean("paired",false)) {
                for(String k:sp.getAll().keySet())if(k.startsWith("gps_")||k.startsWith("face")||k.equals("placeId"))edit.remove(k);
            }
            for(String k:sp.getAll().keySet())if(k.startsWith("tap/")||k.startsWith("stamp/"))edit.remove(k);
            edit.putLong("phoneRevision",System.currentTimeMillis()).apply();
            send(this,"watch",new JSONObject());
            refreshSurfaces(this);
            return;
        }
        sp.edit().putString("phoneSnapshot",data.toString()).apply();
        if(sp.getBoolean("paired",false)) { apply(sp,data); refreshSurfaces(this); }
        else if(!sp.contains("placeId")) sp.edit().putLong("phoneRevision",System.currentTimeMillis()).apply();
    }
    private static void apply(SharedPreferences sp,JSONObject data) throws Exception {
        JSONObject loc=data.getJSONObject("loc"), calc=data.getJSONObject("calc"), t=data.getJSONObject("phrase");
        SharedPreferences.Editor e=sp.edit().remove("gps_fixed").remove("gps_ar").putString("placeId","gps").putBoolean("applied",true).putInt("hijriAdj",data.optInt("adj")).putString("hold",data.optString("hold"))
            .putBoolean("phoneArLang","ar".equals(data.optString("lang"))).putBoolean("track",data.optBoolean("track"))
            .putString("fastDays",data.optString("fasts"))
            .putLong("gps_at",System.currentTimeMillis()).putString("highLat",calc.optString("highLat","angle"));
        for(String prefix:new String[]{"gps_","face"}) {
            boolean gps=prefix.equals("gps_");
            e.putFloat(gps?"gps_lat":"faceLat",(float)loc.getDouble("lat")).putFloat(gps?"gps_lng":"faceLng",(float)loc.getDouble("lng"))
             .putString(gps?"gps_name":"faceCity",loc.optString("name")).putString(gps?"gps_tz":"faceTz",loc.optString("tz"))
             .putString(gps?"gps_method":"faceMethod",calc.optString("method","mwl")).putString(gps?"gps_asr":"faceAsr",calc.optString("asr","std"));
        }
        e.putString("faceHigh",calc.optString("highLat","angle"));
        JSONObject adj=calc.optJSONObject("adj");
        for(int i=0;i<6;i++){
            int v=adj==null?0:adj.optInt(PrayerCalc.ORDER[i]);
            e.putInt("adj"+i,v).putInt("faceAdj"+i,v);
        }
        for(java.util.Iterator<String> it=data.keys();it.hasNext();) {
            String k=it.next();
            if(k.startsWith("stamp/p_") && data.optLong(k)>sp.getLong(k,0))
                e.putLong(k,data.getLong(k)).putBoolean(k.substring(6),data.getBoolean(k.substring(6)));
        }
        e.putString("phoneId",t.optString("id")).putString("phoneAr",t.optString("ar")).putString("phoneTr",t.optString("tr"))
            .putInt("phoneTarget",t.optInt("target",33));
        if(!sp.getBoolean("localPhrase",false) && !t.optString("id").isEmpty()){
            String key="tap/"+t.optString("day")+"/"+t.optString("id");
            JSONObject byWatch=data.optJSONObject("watchAcks");
            int ack=byWatch==null?data.optInt("ack"):byWatch.optInt(sp.getString("watchId",""));
            int pending=Math.max(0,sp.getInt(key,0)-ack);
            e.putInt("count",t.optInt("live")+pending);
        }
        e.putLong("phoneRevision",System.currentTimeMillis()).apply();
    }
}
