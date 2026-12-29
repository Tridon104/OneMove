package com.chessfive.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.webkit.JavaScriptReplyProxy;

import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;
import java.util.Arrays;
import java.util.Locale;

final class GameAds {
    private final Activity host;
    private final FrameLayout slot;
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final SharedPreferences preferences;
    private final ConsentInformation consent;
    private final boolean italian;
    private boolean ready, initializing, asking, closed, foreground;
    private String placement = "";
    private AdView banner;
    private int width;
    private long nextLoad;
    private Request pending;

    GameAds(Activity activity, FrameLayout container) {
        host = activity;
        slot = container;
        italian = "it".equals(Locale.getDefault().getLanguage());
        preferences = host.getSharedPreferences(BuildConfig.TEST_ADS ? "demo" : "production", 0);
        consent = UserMessagingPlatform.getConsentInformation(host);
        slot.addOnLayoutChangeListener((view,l,t,r,b,oldL,oldT,oldR,oldB) -> {
            if (r-l != oldR-oldL) render();
        });
    }

    private String tr(String it,String en) { return italian ? it : en; }
    private boolean permitted() {
        return !closed && preferences.getBoolean("allowed",false)
            && (BuildConfig.TEST_ADS || consent.canRequestAds());
    }

    void preferences() {
        if (closed || asking || initializing || !foreground) return;
        asking=true;
        AlertDialog.Builder dialog = new AlertDialog.Builder(host)
            .setTitle(BuildConfig.TEST_ADS ? tr("Annunci di prova","Test ads") : tr("Annunci nell’app","In-app ads"))
            .setMessage(tr("AdMob di Google usa dati del dispositivo per mostrare banner fuori dalle partite e annunci facoltativi con premio. Puoi cambiare scelta nelle Impostazioni.",
                "Google AdMob uses device data to show banners outside play and optional rewarded ads. You can change this in Settings."))
            .setNegativeButton(tr("Disattiva","Disable"),(d,i)->choose(false))
            .setPositiveButton(tr("Attiva","Enable"),(d,i)->choose(true))
            .setOnCancelListener(d->choose(false));
        if (!BuildConfig.TEST_ADS && consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
            dialog.setNeutralButton(tr("Privacy Google","Google privacy"),(d,i)->{
                removeBanner();
                UserMessagingPlatform.showPrivacyOptionsForm(host,error->{
                    asking=false;
                    if(error!=null || !consent.canRequestAds()) choose(false);
                    else render();
                });
            });
        }
        dialog.show();
    }

    private void choose(boolean allow) {
        preferences.edit().putBoolean("allowed",allow).apply();
        asking=false;
        if(!allow) { removeBanner(); finish(pending,false); return; }
        prepare();
    }

    private void prepare() {
        if (closed || asking || !foreground) return;
        if (!preferences.contains("allowed")) { preferences(); return; }
        if (!preferences.getBoolean("allowed",false)) { finish(pending,false); return; }
        if (ready && permitted()) { render(); loadReward(); return; }
        if (initializing) return;
        initializing=true;
        // The demo app has no published UMP message. Its local permission never
        // carries over to the live build, which also requires Google's check.
        if (BuildConfig.TEST_ADS) { initialize(); return; }
        consent.requestConsentInfoUpdate(host,new ConsentRequestParameters.Builder().build(),()->{
            if (closed) return;
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(host,error->{
                if (error==null && permitted()) initialize(); else unavailable();
            });
        }, error->unavailable());
    }

    private void unavailable() {
        initializing=false;
        removeBanner();
        finish(pending,false);
    }

    private void initialize() {
        if (!permitted()) { unavailable(); return; }
        MobileAds.initialize(host, status->host.runOnUiThread(()->{
            initializing=false;
            if (!permitted()) { unavailable(); return; }
            ready=true;
            render();
            loadReward();
        }));
    }

    void banner(String name) {
        placement = Arrays.asList("home","daily","archive","rush","learn","lesson","cup").contains(name) ? name : "";
        if (placement.isEmpty()) { removeBanner(); return; }
        prepare();
    }

    private void render() {
        if (!ready || !permitted() || placement.isEmpty() || asking || pending!=null || !foreground) return;
        int dp=(int)(slot.getWidth()/host.getResources().getDisplayMetrics().density);
        if(dp<300) { removeBanner(); return; }
        if(banner!=null && width==dp) return;
        removeBanner();
        if(android.os.SystemClock.elapsedRealtime()<nextLoad)return;
        width=dp;
        AdView view=new AdView(host);
        banner=view;
        view.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(host,dp));
        view.setAdUnitId(BuildConfig.BANNER);
        view.setAdListener(new AdListener(){
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (banner==view) {
                    nextLoad=android.os.SystemClock.elapsedRealtime()+60000;
                    removeBanner();
                }
            }
        });
        FrameLayout.LayoutParams bounds=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.CENTER);
        // Keep the ad separated from the bottom navigation. The margin disappears with the ad.
        bounds.topMargin=Math.round(12*host.getResources().getDisplayMetrics().density);
        slot.addView(view,bounds);
        slot.setVisibility(View.VISIBLE);
        view.loadAd(new AdRequest.Builder().build());
    }

    private void removeBanner() {
        // INVISIBLE plus zero height keeps the measured width for adaptive ads.
        if(banner!=null) {
            AdView old=banner;
            banner=null;
            slot.removeView(old);
            old.destroy();
        }
        slot.setVisibility(View.INVISIBLE);
    }

    private static final class Request {
        final String id;
        final JavaScriptReplyProxy reply;
        boolean loading, showing, earned;
        Request(String id,JavaScriptReplyProxy reply) { this.id=id;this.reply=reply; }
        void send(boolean earned) { reply.postMessage((earned?"earned:":"closed:")+id); }
    }

    void reward(String id,JavaScriptReplyProxy reply) {
        if(!id.matches("[0-9a-f-]{36}"))return;
        Request request=new Request(id,reply);
        if(pending!=null || closed || asking || !foreground) { request.send(false); return; }
        pending=request;
        if(banner!=null) banner.pause();
        timer.postDelayed(()->{ if(!request.showing)finish(request,false); },30000);
        prepare();
    }

    void cancel(String id) {
        if(pending!=null && pending.id.equals(id) && !pending.showing)finish(pending,false);
    }

    private void loadReward() {
        Request r=pending;
        if(r==null || r.loading || !ready || !permitted())return;
        r.loading=true;
        RewardedAd.load(host,BuildConfig.REWARDED,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
            @Override public void onAdFailedToLoad(LoadAdError error) { finish(r,false); }
            @Override public void onAdLoaded(RewardedAd ad) {
                if(pending!=r)return;
                if(!foreground || !permitted() || host.isFinishing()) { finish(r,false);return; }
                r.showing=true;
                ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                    @Override public void onAdDismissedFullScreenContent() { finish(r,r.earned); }
                    @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(r,false); }
                });
                // AdMob reports the actual reward before dismissal. Never reward a click or a close.
                ad.show(host, item->r.earned=true);
            }
        });
    }

    private void finish(Request r,boolean earned) {
        if(r==null || pending!=r)return;
        pending=null;
        if(!closed)r.send(earned);
        if(banner!=null && foreground)banner.resume();
        render();
    }

    void resume() {
        foreground=true;
        if(banner!=null) banner.resume();
        if(!placement.isEmpty() || pending!=null) prepare();
    }

    void pause() {
        foreground=false;
        if(banner!=null) banner.pause();
    }

    void reset() {
        placement="";
        pending=null;
        timer.removeCallbacksAndMessages(null);
        removeBanner();
    }
    void destroy() { closed=true; reset(); }
}
