package com.adhkar.app.wear;

import android.content.*;
import java.util.Locale;

/** The counter as the watch app keeps it, for the Tile and the watch face. */
final class Count {
    final String phrase,label;
    final int count,target,round;
    final boolean ar;
    Count(Context c){
        SharedPreferences s=c.getSharedPreferences("adhkar_wear",0);
        boolean paired=s.getBoolean("paired",false);
        ar=paired?s.getBoolean("phoneArLang",false):"ar".equals(Locale.getDefault().getLanguage());
        int i=Math.floorMod(s.getInt("phrase",0),WearActivity.PHRASES_AR.length);
        boolean phone=paired && !s.getString("phoneId","").isEmpty() && !s.getBoolean("localPhrase",false);
        phrase=phone?s.getString("phoneAr",""):WearActivity.PHRASES_AR[i];
        label=phone?s.getString("phoneTr",""):WearActivity.PHRASES_TR[i];
        target=phone?Math.max(1,s.getInt("phoneTarget",33)):WearActivity.PHRASES_TGT[i];
        count=Math.max(0,s.getInt("count",0));
        round=count>0 && count%target==0?target:count%target;
    }
    String n(int v){return String.format(ar?new Locale("ar"):Locale.US,"%d",v);}
}
