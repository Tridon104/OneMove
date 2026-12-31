package com.chessfive.app;

import android.content.*;
import java.util.Calendar;

public final class DailyAlarm extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent){
        int hour=GameServices.prefs(c).getInt("hour",0);
        if(!GameServices.adult(c)||hour==0)return;
        int now=Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if("chessfive.daily".equals(intent.getAction())&&now>=hour&&now<hour+2)GameServices.show(c,false);
        GameServices.schedule(c);
    }
}
