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
                JSONObject byWatch = new JSONObject();
                for (String key : sp.getAll().keySet()) {
                    if (!key.startsWith("watch/") || !key.endsWith("/"+tap)) continue;
                    String id = key.substring(6, key.length()-tap.length()-1);
                    if (Store.trackerEvents(c).length()==0)
                        sp.edit().putInt("ack/"+id+"/"+tap,sp.getInt(key,0)).apply();
                    byWatch.put(id,sp.getInt("ack/"+id+"/"+tap,0));
                }
                out.put("watchAcks", byWatch);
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
                /* a mark refused for a day the app has not reported yet, so the watch lets go of it too */
                String last=out.getString("date");
                if(out.getBoolean("track"))for(String k:sp.getAll().keySet())
                    if(k.startsWith("stamp/p_") && k.length()>18 && k.substring(8,18).compareTo(last)>0)
                        out.put(k,sp.getLong(k,0)).put(k.substring(6),sp.getBoolean(k.substring(6),false));
            }
            String cutoff=java.time.LocalDate.now().minusDays(7).toString();
            SharedPreferences.Editor cleanup=sp.edit().putBoolean("linked",enabled);
            for(String k:sp.getAll().keySet()){
                int i=k.indexOf("tap/");
                if(i>=0 && (k.startsWith("watch/")||k.startsWith("ack/")||k.startsWith("seen/")||k.startsWith("latest/")) &&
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
    private static boolean takes(JSONObject cfg,boolean on,String day,String p) {
        JSONObject today=cfg.optJSONObject("today");
        boolean excused=false;
        for(String at:new String[]{"today","yesterday"}) {
            JSONObject d=cfg.optJSONObject(at), ex=d!=null && day.equals(d.optString("key"))?d.optJSONObject("excused"):null;
            if(ex!=null && ex.optBoolean(p))excused=true;
        }
        PrayerCalc.Opts o=Store.opts(cfg);
        long at=o==null?0:PrayerCalc.day(Integer.parseInt(day.substring(0,4)),Integer.parseInt(day.substring(5,7)),Integer.parseInt(day.substring(8)),o).get(p);
        return WatchMark.taken(on,day,today==null?"":today.optString("key"),at,System.currentTimeMillis(),excused,cfg.optBoolean("excused"));
    }
    protected void receive(String path,String node,JSONObject data) throws Exception {
        if(!"/adhkar/watch".equals(path))return;
        synchronized(PairLink.class) {
            SharedPreferences sp=Store.prefs(this);
            JSONObject cfg=Store.config(this);
            if(!cfg.optBoolean("wear"))return;
            boolean changed=false, refused=false;
            for(java.util.Iterator<String> it=data.keys();it.hasNext();) {
                String k=it.next();
                if(k.matches("tap/\\d{4}-\\d{2}-\\d{2}/.{1,150}")) {
                    String id="seen/"+node+"/"+k;
                    int old=sp.getInt(id,0), now=data.getInt(k);
                    if(now>old) {
                        Store.trackerEvent(this,"tap",k.substring(15),now-old,k.substring(4,14));
                        SharedPreferences.Editor update=sp.edit().putInt(id,now).putInt("latest/"+k,now);
                        String install=data.optString("watchId");
                        if(install.matches("[0-9a-f-]{36}"))update.putInt("watch/"+install+"/"+k,now);
                        update.apply();
                        changed=true;
                    }
                } else if(cfg.optBoolean("trackPrayers",true) && k.matches("p_\\d{4}-\\d{2}-\\d{2}_(fajr|dhuhr|asr|maghrib|isha)")) {
                    long stamp=data.optLong("stamp/"+k);
                    if(stamp<=sp.getLong("stamp/"+k,0))continue;
                    boolean value=data.getBoolean(k);
                    String day=k.substring(2,12), p=k.substring(13);
                    if(takes(cfg,value,day,p)) {
                        Store.togglePrayed(this,day,p,!value);
                        sp.edit().putLong("stamp/"+k,stamp).putBoolean(k,value).apply();
                        changed=true;
                    } else {
                        /* the watch is told what stands, and never why */
                        sp.edit().putLong("stamp/"+k,WatchMark.newer(stamp,System.currentTimeMillis()))
                            .putBoolean(k,Widgets.isPrayed(this,day,p)).apply();
                        refused=true;
                    }
                }
            }
            if(changed)Widgets.updateAll(this);
            if(refused)publish(this);
        }
    }
}
