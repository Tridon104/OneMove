package com.chessfive.app;

import android.app.*;
import android.content.*;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.FirebaseApp;
import com.google.firebase.crashlytics.FirebaseCrashlytics;
import com.google.firebase.messaging.FirebaseMessaging;
import java.util.Calendar;

// Neither a push token nor a game identifier is sent to ChessFive.
public final class GameServices extends Application {
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("alerts",0);}
    static boolean adult(Context c){
        SharedPreferences p=c.getSharedPreferences("audience",0);
        return "adult".equals(p.getString("mode",""))&&p.getLong("until",0)>System.currentTimeMillis();
    }
    static boolean init(Context c){
        if(!adult(c)||!BuildConfig.HAS_FIREBASE)return false;
        try{return !FirebaseApp.getApps(c).isEmpty()||FirebaseApp.initializeApp(c)!=null;}
        catch(RuntimeException ignored){return false;}
    }
    @Override public void onCreate(){
        super.onCreate();
        if(!adult(this))return;
        SharedPreferences p=prefs(this);
        if(p.getBoolean("push",false)){
            if(init(this)&&(!p.getBoolean("joined",false)||!topic().equals(p.getString("topic",""))))
                push(this,true,()->{});
        }else if(p.getBoolean("crash",false))init(this);
    }
    static boolean allowed(Context c){return adult(c)&&NotificationManagerCompat.from(c).areNotificationsEnabled();}
    static boolean crash(Context c,boolean on){
        if(!init(c))return false;
        FirebaseCrashlytics sdk=FirebaseCrashlytics.getInstance();
        sdk.setCrashlyticsCollectionEnabled(on);
        if(!on)sdk.deleteUnsentReports();
        prefs(c).edit().putBoolean("crash",on).apply();
        return true;
    }
    static String topic(){return BuildConfig.TEST_ADS?"chessfive_internal":"chessfive_news";}
    static void push(Context c,boolean on,Runnable callback){
        if(!init(c)){callback.run();return;}
        FirebaseMessaging sdk=FirebaseMessaging.getInstance();
        prefs(c).edit().putBoolean("push",on).putBoolean("joined",false).apply();
        sdk.setAutoInitEnabled(on);
        if(on){
            String old=prefs(c).getString("topic","chessfive_internal");
            if(!old.equals(topic()))sdk.unsubscribeFromTopic(old);
            prefs(c).edit().putString("topic",topic()).apply();
            sdk.subscribeToTopic(topic()).addOnCompleteListener(result->{
                if(prefs(c).getBoolean("push",false))prefs(c).edit().putBoolean("joined",result.isSuccessful()).apply();
                callback.run();
            });
        }else{
            // The local preference blocks delivery even if the device is offline.
            sdk.unsubscribeFromTopic(topic()).addOnCompleteListener(result->{
                if(!prefs(c).getBoolean("push",false))sdk.deleteToken();
            });
            callback.run();
        }
    }
    static void schedule(Context c){
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,0,new Intent(c,DailyAlarm.class).setAction("chessfive.daily"),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        alarms.cancel(pi);
        int hour=prefs(c).getInt("hour",0);
        if(hour==0||!allowed(c))return;
        Calendar next=Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY,hour);next.set(Calendar.MINUTE,0);next.set(Calendar.SECOND,0);next.set(Calendar.MILLISECOND,0);
        if(next.getTimeInMillis()<=System.currentTimeMillis())next.add(Calendar.DATE,1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),pi);
    }
    static void show(Context c,boolean news){deliver(c,news,false);}
    static boolean testCrashReport(Context c){
        if(!BuildConfig.TEST_ADS||!prefs(c).getBoolean("crash",false)||!init(c))return false;
        FirebaseCrashlytics.getInstance().recordException(new IllegalStateException("ChessFive internal diagnostic test"));
        return true;
    }
    static boolean deliver(Context c,boolean news,boolean preview){
        if(!allowed(c)||(preview&&!BuildConfig.TEST_ADS))return false;
        SharedPreferences p=prefs(c);
        long now=System.currentTimeMillis(),day=now/86400000L;
        if(!preview&&(p.getLong("shown",-1)==day||(!news&&day==p.getLong("done",-1))))return false;
        if(news?!p.getBoolean("push",false):p.getInt("hour",0)==0)return false;
        Context local=Launcher.localized(c);
        String channel=news?"pico":"daily";
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(channel,
            news?"Pico Coach":local.getString(R.string.daily),NotificationManager.IMPORTANCE_DEFAULT));
        if(Build.VERSION.SDK_INT>=26){
            NotificationChannel active=manager.getNotificationChannel(channel);
            if(active==null||active.getImportance()==NotificationManager.IMPORTANCE_NONE)return false;
        }
        Intent game=new Intent(c,Launcher.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open=PendingIntent.getActivity(c,1,game,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        String body=local.getString(preview?R.string.test_notification:news?R.string.coach_notice:R.string.daily_notice);
        Notification n=new NotificationCompat.Builder(c,channel).setSmallIcon(R.drawable.rook_status)
            .setContentTitle(news?"Pico Coach":local.getString(R.string.daily)).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(open).setColor(0xff008c73).setAutoCancel(true).setTimeoutAfter(21600000L).build();
        try{
            manager.notify(preview?52:51,n);
            if(!preview)p.edit().putLong("shown",day).apply();
            return true;
        }catch(SecurityException ignored){return false;}
    }
}
