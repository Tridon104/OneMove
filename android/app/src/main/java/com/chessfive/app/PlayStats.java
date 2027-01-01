package com.chessfive.app;

import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.webkit.JavaScriptReplyProxy;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;

import com.google.firebase.analytics.FirebaseAnalytics;
import java.util.EnumMap;

// Created only on the adult origin. No arbitrary event, URL, player ID or receipt crosses this port.
final class PlayStats {
    private final Context app;
    private FirebaseAnalytics analytics;
    private boolean enabled;
    private InstallReferrerClient client;
    private final Handler timer=new Handler(Looper.getMainLooper());

    PlayStats(Context context){app=context.getApplicationContext();}

    void receive(String data, JavaScriptReplyProxy reply){
        if(data==null||data.length()>48)return;
        if(data.equals("deny")){disable();return;}
        if(data.equals("allow")){
            if(enabled)return;
            enabled=true;
            if(!BuildConfig.HAS_FIREBASE)return;
            try {
                if(!GameServices.init(app))return;
                analytics=FirebaseAnalytics.getInstance(app);
                consent(true);
            }catch(RuntimeException ignored){analytics=null;}
            return;
        }
        if(!enabled)return;
        if(data.equals("source")){source(reply);return;}
        if(analytics==null||!data.startsWith("event:"))return;
        String name=switch(data.substring(6)){
            case "started" -> "first_game_start";
            case "firstMove" -> "first_move";
            case "firstSolve" -> "first_solve";
            case "firstDailyFinish" -> "first_daily_complete";
            case "dailyDone" -> "daily_complete";
            case "playedD1" -> "played_d1";
            case "playedD7" -> "played_d7";
            case "playedD30" -> "played_d30";
            case "premiumView" -> "premium_view";
            case "playCheckout" -> "play_checkout_start";
            case "playActivated" -> "premium_activated";
            case "firstShare" -> "first_share";
            case "cupDone" -> "cup_complete";
            default -> null;
        };
        if(name!=null)analytics.logEvent(name,new Bundle());
    }
    boolean testEvent(){
        if(!BuildConfig.TEST_ADS || !BuildConfig.HAS_FIREBASE || !enabled || analytics==null)return false;
        analytics.logEvent("chessfive_test",new Bundle());
        return true;
    }
    private void consent(boolean allow){
        var flags=new EnumMap<FirebaseAnalytics.ConsentType,FirebaseAnalytics.ConsentStatus>(FirebaseAnalytics.ConsentType.class);
        for(var type:FirebaseAnalytics.ConsentType.values())flags.put(type,FirebaseAnalytics.ConsentStatus.DENIED);
        if(allow)flags.put(FirebaseAnalytics.ConsentType.ANALYTICS_STORAGE,FirebaseAnalytics.ConsentStatus.GRANTED);
        analytics.setConsent(flags);
        analytics.setAnalyticsCollectionEnabled(allow);
    }
    private void disable(){
        enabled=false;
        close();
        if(analytics!=null){
            consent(false);
            analytics.resetAnalyticsData();
            analytics=null;
        }
    }
    private void source(JavaScriptReplyProxy reply){
        if(client!=null)return;
        try{
            InstallReferrerClient own=InstallReferrerClient.newBuilder(app).build();
            client=own;
            timer.postDelayed(()->finish(own,reply,""),2800);
            own.startConnection(new InstallReferrerStateListener(){
                public void onInstallReferrerSetupFinished(int code){
                    if(client!=own)return;
                    String result="";
                    try{
                        if(code==InstallReferrerClient.InstallReferrerResponse.OK)
                            result=filter(own.getInstallReferrer().getInstallReferrer());
                    }catch(Exception ignored){}
                    finish(own,reply,result);
                }
                public void onInstallReferrerServiceDisconnected(){finish(own,reply,"");}
            });
        }catch(RuntimeException ignored){close();reply.postMessage("");}
    }
    private void finish(InstallReferrerClient own,JavaScriptReplyProxy reply,String value){
        if(client!=own)return;
        close();
        if(enabled)reply.postMessage(value);
    }
    private static String filter(String raw){
        if(raw==null||raw.length()>8192)return "";
        Uri ref=Uri.parse("https://play.invalid/?"+raw);
        Uri.Builder out=new Uri.Builder();
        for(String key:new String[]{"utm_source","utm_medium","utm_campaign","utm_content"}){
            String value=ref.getQueryParameter(key);
            if(value!=null&&value.matches("[a-zA-Z0-9_-]{1,24}"))out.appendQueryParameter(key,value);
        }
        // Keep only the presence of a Google click, never its identifier.
        if(ref.getQueryParameter("gclid")!=null)out.appendQueryParameter("gclid","1");
        String query=out.build().getEncodedQuery();
        return query==null?"":query;
    }
    void close(){
        timer.removeCallbacksAndMessages(null);
        InstallReferrerClient previous=client;
        client=null;
        if(previous!=null)try{previous.endConnection();}catch(RuntimeException ignored){}
    }
}
