package com.adhkar.app;
import android.content.*;
import com.adhkar.link.Transport;
import org.json.JSONObject;

/** Explicit allowlist. Never copy the native config, notes, profile or personal exemptions. */
public final class PairLink extends Transport {
    static synchronized void publish(Context c) {
        SharedPreferences sp=Store.prefs(c);
        JSONObject cfg=Store.config(c);
        boolean enabled=cfg.optBoolean("wear") && cfg.optJSONObject("loc")!=null;
        if(!enabled && !sp.getBoolean("linked",false))return;
        try {
            JSONObject out=new JSONObject().put("enabled",enabled);
            if(enabled) {
                JSONObject loc=cfg.getJSONObject("loc"), place=new JSONObject();
                for(String k:new String[]{"lat","lng","tz","name"})place.put(k,loc.opt(k));
                out.put("adj",cfg.optInt("hijriAdj")).put("hold",cfg.optString("hijriHold")).put("loc",place).put("calc",cfg.optJSONObject("calc")).put("lang",cfg.optString("lang"))
                    /* "fast" is read by a watch still on 14.20.0 */
                    .put("fasts",fastDays(cfg)).put("fast",fastDays(cfg).contains(cfg.getJSONObject("today").getString("key"))).put("track",cfg.optBoolean("trackPrayers",true));
                JSONObject t=cfg.optJSONObject("tasbih"), phrase=new JSONObject();
                if(t!=null)for(String k:new String[]{"id","ar","tr","target","live","day"})phrase.put(k,t.opt(k));
                out.put("phrase",phrase);
                String tap="tap/"+phrase.optString("day")+"/"+phrase.optString("id");
                if(Store.trackerEvents(c).length()==0)sp.edit().putInt("ack/"+tap,sp.getInt("latest/"+tap,0)).apply();
                out.put("ack",sp.getInt("ack/"+tap,0));
                for(String which:new String[]{"today","yesterday"}) {
                    JSONObject day=cfg.getJSONObject(which);
                    String key=day.getString("key");
                    if(which.equals("today"))out.put("date",key);
                    if(!out.getBoolean("track"))continue;
                    for(String p:PrayerCalc.PRAYERS) {
                        String name="p_"+key+"_"+p;
                        Boolean override=Store.widgetPrayed(c,key,p);
                        boolean value=override!=null?override:day.getJSONObject("prayed").optLong(p)>0;
                        if(!sp.contains(name)||sp.getBoolean(name,false)!=value)
                            sp.edit().putBoolean(name,value).putLong("stamp/"+name,System.currentTimeMillis()).apply();
                        out.put(name,value).put("stamp/"+name,sp.getLong("stamp/"+name,0));
                    }
                }
            }
            String cutoff=java.time.LocalDate.now().minusDays(7).toString();
            SharedPreferences.Editor cleanup=sp.edit().putBoolean("linked",enabled);
            for(String k:sp.getAll().keySet()){
                int i=k.indexOf("tap/");
                if(i>=0 && (k.startsWith("ack/")||k.startsWith("seen/")||k.startsWith("latest/")) &&
                        (!enabled || k.length()<i+14 || k.substring(i+4,i+14).compareTo(cutoff)<0))cleanup.remove(k);
                if(k.matches("(stamp/)?p_\\d{4}-\\d{2}-\\d{2}_.*") &&
                        (!enabled || k.substring(k.indexOf("p_")+2,k.indexOf("p_")+12).compareTo(cutoff)<0))cleanup.remove(k);
            }
            cleanup.apply();
            send(c,"phone",out);
        } catch(Exception e) {android.util.Log.w("Adhkar","Incomplete companion configuration");}
    }
    /** The days outside Ramaḍān whose Maghrib is an ifṭār: today when a fast is kept, and those planned for the week ahead. */
    private static String fastDays(JSONObject cfg) {
        if(cfg.optBoolean("excused"))return "";
        StringBuilder out=new StringBuilder(cfg.optString("fastToday"));
        String end=java.time.LocalDate.now().plusDays(8).toString();
        org.json.JSONArray plan=cfg.optJSONArray("fastPlan");
        for(int i=0;plan!=null && i<plan.length();i++)
            if(plan.optString(i).compareTo(end)<0)out.append(' ').append(plan.optString(i));
        return out.toString().trim();
    }
    protected void receive(String path,String node,JSONObject data) throws Exception {
        if(!"/adhkar/watch".equals(path))return;
        synchronized(PairLink.class) {
            SharedPreferences sp=Store.prefs(this);
            JSONObject cfg=Store.config(this);
            if(!cfg.optBoolean("wear"))return;
            boolean changed=false;
            for(java.util.Iterator<String> it=data.keys();it.hasNext();) {
                String k=it.next();
                if(k.matches("tap/\\d{4}-\\d{2}-\\d{2}/.{1,150}")) {
                    String id="seen/"+node+"/"+k;
                    int old=sp.getInt(id,0), now=data.getInt(k);
                    if(now>old) {
                        Store.trackerEvent(this,"tap",k.substring(15),now-old,k.substring(4,14));
                        sp.edit().putInt(id,now).putInt("latest/"+k,now).apply();
                        changed=true;
                    }
                } else if(cfg.optBoolean("trackPrayers",true) && k.matches("p_\\d{4}-\\d{2}-\\d{2}_(fajr|dhuhr|asr|maghrib|isha)")) {
                    long stamp=data.optLong("stamp/"+k);
                    if(stamp<=sp.getLong("stamp/"+k,0))continue;
                    boolean value=data.getBoolean(k);
                    Store.togglePrayed(this,k.substring(2,12),k.substring(13),!value);
                    sp.edit().putLong("stamp/"+k,stamp).putBoolean(k,value).apply();
                    changed=true;
                }
            }
            if(changed)Widgets.updateAll(this);
        }
    }
}
