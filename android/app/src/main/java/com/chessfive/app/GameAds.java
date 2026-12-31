package com.chessfive.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.webkit.WebView;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewFeature;

import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;
import java.util.Arrays;

final class GameAds {
    private final Activity host;
    private final FrameLayout slot;
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final SharedPreferences preferences;
    private ConsentInformation consent;
    private boolean ready, initializing, asking, closed, foreground;
    private String placement = "";
    private AdView banner;
    private final WebView game;
    private int center, limit;
    private boolean fixed, filled;
    private long nextLoad;
    private final Runnable discard=this::removeBanner;
    private final Runnable requestBanner=this::loadBanner;
    private Request pending;

    private static SharedPreferences permissions(Activity activity) {
        return activity.getSharedPreferences(BuildConfig.TEST_ADS ? "demo" : "production",0);
    }

    static boolean needsChoice(Activity activity) {
        return !permissions(activity).contains("allowed");
    }

    // Only the adult origin has this bridge. Remember the choice before a
    // banner request, leaving SDK initialization and the Google check to prepare().
    void firstChoice(boolean allow) {
        if(closed || asking || preferences.contains("allowed"))return;
        preferences.edit().putBoolean("allowed",allow).apply();
    }

    GameAds(Activity activity, FrameLayout container, WebView web) {
        game=web;
        host = activity;
        slot = container;
        preferences = permissions(host);
        game.setOnScrollChangeListener((view,x,y,oldX,oldY)->{
            if(filled && !fixed && y!=oldY)align();
        });
        game.addOnLayoutChangeListener((view,l,t,r,b,ol,ot,oright,ob)->{
            if (r-l!=oright-ol || b-t!=ob-ot) {
                center=0;
                align();
                render();
            }
        });
        slot.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,orr,ob)->align());
    }

    private ConsentInformation consent(){
        if(consent==null)consent=UserMessagingPlatform.getConsentInformation(host);
        return consent;
    }

    private String tr(String it,String en) { return "it".equals(host.getSharedPreferences("ui",0).getString("language","en")) ? it : en; }
    private boolean permitted() {
        return !closed && preferences.getBoolean("allowed",false)
            && (BuildConfig.TEST_ADS || consent().canRequestAds());
    }

    void preferences() {
        if (closed || asking || initializing || !foreground) return;
        asking=true;
        AlertDialog.Builder dialog = new AlertDialog.Builder(host)
            .setTitle(BuildConfig.TEST_ADS ? tr("Annunci di prova","Test ads") : tr("Annunci nell’app","In-app ads"))
            .setMessage(tr("AdMob di Google usa dati del dispositivo per mostrare banner fuori dalle partite e annunci facoltativi con premio. Puoi cambiare scelta nelle Impostazioni.",
                "Google AdMob uses device data to show banners outside play and optional rewarded ads. You can change this in Settings."))
            .setNegativeButton(tr("Disattiva","Disable"),(d,i)->choose(false))
            .setPositiveButton(tr("Accetta","Accept"),(d,i)->choose(true))
            .setOnCancelListener(d->choose(false));
        if (!BuildConfig.TEST_ADS && consent().getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
            dialog.setNeutralButton(tr("Privacy Google","Google privacy"),(d,i)->{
                removeBanner();
                UserMessagingPlatform.showPrivacyOptionsForm(host,error->{
                    asking=false;
                    if(error!=null || !consent().canRequestAds()) choose(false);
                    else render();
                });
            });
        }
        AlertDialog shown=dialog.show();
        shown.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(0xff008469);
    }

    private void choose(boolean allow) {
        preferences.edit().putBoolean("allowed",allow).apply();
        asking=false;
        if(!allow) { removeBanner(); finish(pending,false); return; }
        prepare();
    }

    private void prepare() {
        if (closed || asking || !foreground) return;
        if (!preferences.contains("allowed")) {
            // Fallback for an older WebView or a missing startup response.
            if (pending!=null || "daily".equals(placement) || "rush".equals(placement) || "lesson".equals(placement)) preferences();
            return;
        }
        if (!preferences.getBoolean("allowed",false)) { finish(pending,false); return; }
        if (ready && permitted()) { render(); loadReward(); return; }
        if (initializing) return;
        initializing=true;
        // The demo app has no published UMP message. Its local permission never
        // carries over to the live build, which also requires Google's check.
        if (BuildConfig.TEST_ADS) { initialize(); return; }
        consent().requestConsentInfoUpdate(host,new ConsentRequestParameters.Builder().build(),()->{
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
        // The SDK can initialise adapters on a worker. Actual views and
        // consent changes remain on the main looper.
        java.util.concurrent.ForkJoinPool.commonPool().execute(()->{
          try{MobileAds.initialize(host.getApplicationContext(), status->host.runOnUiThread(()->{
            if(closed)return;
            initializing=false;
            if (!permitted()) { unavailable(); return; }
            ready=true;
            render();
            loadReward();
          }));}catch(RuntimeException failure){
            host.runOnUiThread(()->{if(!closed)unavailable();});
          }
        });
    }

    void banner(String name) {
        placement = Arrays.asList("home","daily","archive","rush","learn","lesson","cup").contains(name) ? name : "";
        timer.removeCallbacks(discard);
        timer.removeCallbacks(requestBanner);
        center=0;
        slot.setVisibility(View.INVISIBLE);
        if (placement.isEmpty()) {
            // Don't destroy and recreate a second WebView during a tab switch.
            // A parked banner is invisible, paused and never refreshes.
            if (banner!=null) {
                banner.pause();
                timer.postDelayed(discard,30000);
            }
            return;
        }
        prepare();
    }

    private void render() {
        if (!ready || !permitted() || placement.isEmpty() || asking || pending!=null || !foreground) return;
        if (game.getWidth()<AdSize.BANNER.getWidthInPixels(host)) { removeBanner(); return; }
        if (banner!=null) {
            banner.resume();
            if (filled) notifySlot(placement);
            return;
        }
        timer.removeCallbacks(requestBanner);
        timer.postDelayed(requestBanner,180);
    }

    private void loadBanner() {
        if (banner!=null || !ready || !permitted() || placement.isEmpty() || asking ||
                pending!=null || !foreground || android.os.SystemClock.elapsedRealtime()<nextLoad ||
                game.getWidth()<AdSize.BANNER.getWidthInPixels(host))return;
        AdView view=new AdView(host);
        banner=view;
        view.setAdSize(AdSize.BANNER);
        view.setAdUnitId(BuildConfig.BANNER);
        view.setAdListener(new AdListener(){
            @Override public void onAdLoaded(){
                if(banner!=view || closed)return;
                filled=true;
                if (!placement.isEmpty() && foreground && permitted())notifySlot(placement);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (banner==view) {
                    nextLoad=android.os.SystemClock.elapsedRealtime()+60000;
                    removeBanner();
                }
            }
        });
        slot.addView(view,new FrameLayout.LayoutParams(AdSize.BANNER.getWidthInPixels(host),
            AdSize.BANNER.getHeightInPixels(host),Gravity.CENTER_HORIZONTAL));
        view.loadAd(new AdRequest.Builder().build());
    }

    private void notifySlot(String name){
        // Only the allowlisted placement name or the empty string reaches JS.
        if(!closed)game.evaluateJavascript("window.dispatchEvent(new CustomEvent('game-ad',{detail:'"+name+"'}))",null);
    }

    void position(String data){
        if(!filled || placement.isEmpty() || !data.startsWith(placement+":"))return;
        center=0;
        String pos=data.substring(placement.length()+1);
        if(pos.matches("[0-9]{1,7},[0-9]{1,5},[0-9]{1,5},[01]")){
            String[] values=pos.split(",");
            int viewport=Integer.parseInt(values[1]);
            if(viewport>=320){
                float scale=game.getWidth()/(float)viewport;
                center=Math.round(Integer.parseInt(values[0])*scale);
                limit=Math.round(Integer.parseInt(values[2])*scale);
                fixed="1".equals(values[3]);
            }
        }
        align();
    }

    private void align(){
        // Privacy changes and lifecycle events invalidate the slot immediately.
        // Do not call UMP or SharedPreferences on each scroll tick.
        int h=slot.getHeight();
        int top=center-h/2-(fixed?0:game.getScrollY());
        if(!filled || center<=0 || h==0 || top<0 || top+h>Math.min(game.getHeight(),limit)
                || !foreground || pending!=null || placement.isEmpty()){
            if(slot.getVisibility()!=View.INVISIBLE)slot.setVisibility(View.INVISIBLE);
            return;
        }
        if(slot.getTranslationY()!=top)slot.setTranslationY(top);
        if(slot.getVisibility()!=View.VISIBLE)slot.setVisibility(View.VISIBLE);
    }

    private void removeBanner() {
        timer.removeCallbacks(requestBanner);
        timer.removeCallbacks(discard);
        center=0;
        slot.setVisibility(View.INVISIBLE);
        if(filled)notifySlot("");
        filled=false;
        if(banner!=null) {
            AdView old=banner;
            banner=null;
            slot.removeView(old);
            old.destroy();
        }
    }

    private static final class Request {
        final String id;
        final JavaScriptReplyProxy reply;
        boolean loading, showing, earned;
        Request(String id,JavaScriptReplyProxy reply) { this.id=id;this.reply=reply; }
        void send(boolean earned) {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                reply.postMessage((earned?"earned:":"closed:")+id);
            }
        }
    }

    void reward(String id,JavaScriptReplyProxy reply) {
        if(!id.matches("[0-9a-f-]{36}"))return;
        Request request=new Request(id,reply);
        if(pending!=null || closed || asking || !foreground) { request.send(false); return; }
        pending=request;
        align();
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
        align();
        if(!closed)r.send(earned);
        render();
    }

    void resume() {
        foreground=true;
        if(banner!=null && !permitted())removeBanner();
        align();
        if(!placement.isEmpty() || pending!=null) prepare();
    }

    void pause() {
        foreground=false;
        align();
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
