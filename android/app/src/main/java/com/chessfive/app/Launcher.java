package com.chessfive.app;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.OutputStream;
import java.util.Collections;

public final class Launcher extends ComponentActivity {
    private static final String SITE="https://chessfive.com";
    // Separate origins keep adult cookies, settings and saves out of local play.
    private static final String LOCAL="https://local.chessfive.invalid";
    private static final String GATE="https://age.chessfive.invalid";
    private String origin;
    private String mode;
    private WebView web;
    private static final java.util.concurrent.ExecutorService WEB_START=
        java.util.concurrent.Executors.newSingleThreadExecutor(r->new Thread(r,"ChessFive-WebStart"));
    private GameAds ads;
    private PlayPass pass;
    private PlayStats stats;
    private androidx.webkit.JavaScriptReplyProxy serviceReply;
    private String pendingSetting;
    private final ActivityResultLauncher<String> permission=registerForActivityResult(
        new ActivityResultContracts.RequestPermission(),ok->{
            String next=pendingSetting;pendingSetting=null;
            if(ok&&next!=null)setting(next);else notifySettings("denied");
        });
    private void notifySettings(String result){
        if(serviceReply==null||isDestroyed())return;
        var p=GameServices.prefs(this);
        serviceReply.postMessage(result+":"+p.getInt("hour",0)+":"+p.getBoolean("push",false)+":"+
            p.getBoolean("crash",false)+":"+GameServices.allowed(this)+":"+p.getBoolean("joined",false)+":"+BuildConfig.TEST_ADS);
    }
    private void setting(String data){
        if(!GameServices.adult(this)||data==null||data.length()>35)return;
        if(BuildConfig.TEST_ADS&&data.equals("preview")){
            notifySettings(GameServices.deliver(this,GameServices.prefs(this).getInt("hour",0)==0,true)?"preview":"denied");
            return;
        }
        if(BuildConfig.TEST_ADS&&data.equals("analytics")){
            notifySettings(stats!=null&&stats.testEvent()?"analytics":"unavailable");
            return;
        }
        if(BuildConfig.TEST_ADS&&data.equals("diagnostic")){
            notifySettings(GameServices.testCrashReport(this)?"recorded":"error");
            return;
        }
        if(data.matches("done:[0-9]{5}")){
            long day=System.currentTimeMillis()/86400000;
            if(day==Long.parseLong(data.substring(5))){
                GameServices.prefs(this).edit().putLong("done",day).apply();
                getSystemService(android.app.NotificationManager.class).cancel(51);
            }
            return;
        }
        if(data.matches("hour:(9|18|20)|push:on")&&!GameServices.allowed(this)){
            if(android.os.Build.VERSION.SDK_INT>=33&&pendingSetting==null){
                pendingSetting=data;permission.launch(android.Manifest.permission.POST_NOTIFICATIONS);
            }else notifySettings("denied");
            return;
        }
        if(data.matches("hour:(0|9|18|20)")){
            GameServices.prefs(this).edit().putInt("hour",Integer.parseInt(data.substring(5))).apply();
            GameServices.schedule(this);
        }else if(data.matches("push:(on|off)")){
            boolean on=data.endsWith(":on");
            if(!GameServices.init(this)){notifySettings("error");return;}
            GameServices.push(getApplicationContext(),on,()->notifySettings("ok"));
        }else if(data.matches("crash:(on|off)")&&!GameServices.crash(this,data.endsWith(":on"))){
            notifySettings("error");return;
        }
        notifySettings("ok");
    }
    private static String supported(String tag){
        return tag!=null && tag.matches("it|es|fr|pt|en") ? tag : "en";
    }
    private static String language(android.content.Context c){
        String system=c.getResources().getConfiguration().getLocales().get(0).getLanguage();
        return supported(c.getSharedPreferences("ui",0).getString("language",system));
    }
    static android.content.Context localized(android.content.Context c){
        android.content.res.Configuration config=new android.content.res.Configuration(c.getResources().getConfiguration());
        config.setLocale(java.util.Locale.forLanguageTag(language(c)));
        return c.createConfigurationContext(config);
    }
    private String language(){return language(this);}
    private boolean gameVisible, resumed;
    private String deferredBanner="";
    private GameAudio sounds;
    private String start;
    private ValueCallback<Uri[]> choose;
    private byte[] export;

    private final ActivityResultLauncher<String[]> picker=registerForActivityResult(
        new ActivityResultContracts.OpenDocument(),uri->{
            if(choose!=null)choose.onReceiveValue(uri==null?null:new Uri[]{uri});
            choose=null;
        });
    private final ActivityResultLauncher<Intent> saver=registerForActivityResult(
        new ActivityResultContracts.StartActivityForResult(),result->{
            byte[] data=export;
            export=null;
            Intent intent=result.getData();
            if(result.getResultCode()!=RESULT_OK || intent==null || intent.getData()==null || data==null)return;
            try(OutputStream out=getContentResolver().openOutputStream(intent.getData())) {
                if(out!=null)out.write(data);
            } catch(Exception e) { Toast.makeText(this,localized(this).getText(R.string.save_error),Toast.LENGTH_SHORT).show(); }
        });

    private boolean trusted(Uri url) {
        return url!=null && "https".equals(url.getScheme()) && origin.equals("https://"+url.getEncodedAuthority());
    }

    // Never open an arbitrary incoming URL in the privileged WebView.
    private String pendingInvite;
    private static String invitation(Intent intent) {
        if(intent==null || !Intent.ACTION_VIEW.equals(intent.getAction()))return null;
        Uri uri=intent.getData();
        if(uri==null || !"https".equals(uri.getScheme()) || !"chessfive.com".equals(uri.getEncodedAuthority())
                || uri.getEncodedQuery()!=null)return null;
        String code=uri.getEncodedFragment();
        if(code==null||code.length()>64)return null;
        if("/gruppo".equals(uri.getEncodedPath()) && code.matches("group=[a-f0-9]{32}"))return code;
        if("/sfida".equals(uri.getEncodedPath()) && code.matches("(daily|cup|duel|five|tactics|level[1-5]|pico[1-5])=[0-9]{8}[.][01]{5,8}([.][0-9]{1,10})?"))return code;
        return null;
    }
    private void deliverInvitation(){
        if(pendingInvite==null || !SITE.equals(origin) || web==null || web.getUrl()==null ||
                !trusted(Uri.parse(web.getUrl())) || !GameServices.adult(this))return;
        final String code=pendingInvite;
        String js="window.dispatchEvent(new CustomEvent('cf-invitation',{cancelable:true,detail:"+
                org.json.JSONObject.quote("#"+code)+"}))";
        web.evaluateJavascript(js,result->{
            if("false".equals(result)&&code.equals(pendingInvite))pendingInvite=null;
        });
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        String code=invitation(intent);
        if(code==null){
            if(intent!=null && intent.getAction()!=null && intent.getAction().startsWith("com.chessfive.daily.")){
                setIntent(intent);recreate();
            }
            return;
        }
        if(GATE.equals(origin)){setIntent(intent);return;}
        if(!SITE.equals(origin))return;
        pendingInvite=code;
        deliverInvitation();
    }

    private String launchUrl() {
        String page=GATE.equals(origin)?"gate":"index";
        Uri.Builder game = Uri.parse(origin+"/_game/"+page+".html?app=android").buildUpon()
            .appendQueryParameter("ui",language());
        if(GATE.equals(origin))return game.appendQueryParameter("mode",mode).build().toString();
        if(SITE.equals(origin) && GameAds.needsChoice(this))game.appendQueryParameter("adChoice","ask");
        String code=SITE.equals(origin)?invitation(getIntent()):null;
        if(code!=null){
            if(code.startsWith("group="))game.appendQueryParameter("view","friends");
            game.encodedFragment(code);
            setIntent(new Intent(this,Launcher.class).setAction(Intent.ACTION_MAIN));
        }
        String action = getIntent().getAction();
        if ("com.chessfive.daily.DAILY".equals(action)) game.appendQueryParameter("start", "daily");
        if (SITE.equals(origin) && "com.chessfive.daily.CUP".equals(action)) game.appendQueryParameter("view", "cup");
        if ("com.chessfive.daily.LEARN".equals(action)) game.appendQueryParameter("view", "chapters");
        return game.build().toString();
    }

    @SuppressLint({"SetJavaScriptEnabled","UnsafeOptInUsageError"})
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        androidx.core.view.WindowCompat.setDecorFitsSystemWindows(getWindow(),false);
        android.content.SharedPreferences age=getSharedPreferences("audience", MODE_PRIVATE);
        mode=age.getString("mode","ask");
        if(System.currentTimeMillis()>=age.getLong("until",0))mode="ask";
        origin="adult".equals(mode)?SITE:"teen".equals(mode)?LOCAL:GATE;
        start=launchUrl();
        LinearLayout root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xffc3f1ff);
        ViewCompat.setOnApplyWindowInsetsListener(root,(view,insets)->{
            androidx.core.graphics.Insets edges=insets.getInsets(WindowInsetsCompat.Type.systemBars()
                |WindowInsetsCompat.Type.displayCutout()|WindowInsetsCompat.Type.ime());
            view.setPadding(edges.left,edges.top,edges.right,edges.bottom);
            return insets;
        });
        sounds=new GameAudio(this);
        FrameLayout stage=new FrameLayout(this);
        FrameLayout slot=new FrameLayout(this);
        slot.setVisibility(View.INVISIBLE);
        stage.addView(slot,new FrameLayout.LayoutParams(-1,-2));
        LaunchScreen splash=new LaunchScreen(this,()->web.loadUrl(start),()->{
            stage.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
            gameVisible=true;
            if(ads!=null && !deferredBanner.isEmpty())ads.banner(deferredBanner);
        });
        // The illustration extends under transparent system bars. Keep the
        // game itself inside the safe insets and out of TalkBack until ready.
        stage.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        root.addView(stage,new LinearLayout.LayoutParams(-1,0,1));
        FrameLayout screen=new FrameLayout(this);
        screen.addView(root,-1,-1);
        screen.addView(splash,-1,-1);
        setContentView(screen);
        androidx.core.view.WindowCompat.getInsetsController(getWindow(),screen)
            .setAppearanceLightStatusBars(true);
        splash.begin();
        // Keep Chromium library loading off the animation thread. Only create
        // the View when startup has completed. Old providers retain a fallback.
        Runnable attach=()->{
            if(web==null && !isDestroyed() && !isFinishing())mountGame(stage,slot,splash,age);
        };
        root.postOnAnimation(()->{
            root.postDelayed(attach,4000);
            try{
                WebViewCompat.startUpWebView(getApplicationContext(),
                    new androidx.webkit.WebViewStartUpConfig.Builder(WEB_START).build(),
                    result->{root.removeCallbacks(attach);root.post(attach);});
            }catch(RuntimeException|LinkageError unavailable){
                root.removeCallbacks(attach);root.post(attach);
            }
        });
    }

    private void mountGame(FrameLayout stage,FrameLayout slot,LaunchScreen splash,android.content.SharedPreferences age){
        web=new WebView(this);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setSoundEffectsEnabled(false);
        web.setBackgroundColor(0xffc3f1ff);
        stage.addView(web,0,new FrameLayout.LayoutParams(-1,-1));
        if(SITE.equals(origin)){
            ads=new GameAds(this,slot,web);
            if(resumed)ads.resume();
        }
        WebSettings settings=web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView view,int value) {
                if(splash.getVisibility()==View.VISIBLE)splash.progress(Math.min(value,80));
            }
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params) {
                if(ads==null || view.getUrl()==null || !trusted(Uri.parse(view.getUrl())) || choose!=null)return false;
                choose=result;
                picker.launch(new String[]{"application/json","text/plain"});
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest request) {
                Uri uri=request.getUrl();
                String path=uri.getEncodedPath();
                if(!trusted(uri) || path==null || !path.startsWith("/_game/")){
                    if(SITE.equals(origin) && trusted(uri) && path!=null && path.startsWith("/api/"))return null;
                    return new WebResourceResponse("text/plain","UTF-8",403,"Offline",Collections.emptyMap(),null);
                }
                String name=path.substring(7);
                boolean sprite=name.equals("pieces.webp") || name.equals("medals.webp")
                        || name.equals("valley.webp") || name.equals("hills.webp") || name.equals("plinth.webp")
                        || name.equals("paths.webp") || name.equals("symbols.webp") || name.equals("locked.webp")
                        || name.matches("(book|rush|prize|chest|pico-(red|mint|polar|violet|solar|ocean))[.]webp");
                if("GET".equals(request.getMethod()) && (sprite || name.matches("((index|gate)[.]html|(game|gate)[.](js|css)|chunk-[A-Za-z0-9_-]+[.]js|[A-Za-z0-9._-]+[.]woff2)"))){
                    String mime=sprite?"image/webp":name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":
                        name.endsWith(".woff2")?"font/woff2":"text/html";
                    try {
                        return new WebResourceResponse(mime,sprite||name.endsWith(".woff2")?null:"UTF-8",
                            200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open("game/"+name));
                    }catch(java.io.IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not found",Collections.emptyMap(),null);
            }
            @Override public void onPageFinished(WebView w,String url){
                // Fallback for older WebViews without origin-bound messaging.
                if(trusted(Uri.parse(url)))checkMounted(w,40);
            }
            private void checkMounted(WebView w,int remaining){
                if(isDestroyed() || remaining<=0 || splash.getVisibility()!=View.VISIBLE)return;
                w.evaluateJavascript("!!document.querySelector('#game main:not(.loading-shell),#game .modal')",value->{
                    if("true".equals(value))splash.whenDrawn(web);
                    else w.postDelayed(()->checkMounted(w,remaining-1),250);
                });
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest request) {
                Uri url=request.getUrl();
                if(GATE.equals(origin)){
                    if("ask".equals(mode) && request.isForMainFrame() && trusted(url)
                        && w.getUrl()!=null && trusted(Uri.parse(w.getUrl())) && url.getEncodedPath()!=null
                        && url.getEncodedPath().matches("/choose/(adult|teen|blocked)")){
                        mode=url.getLastPathSegment();
                        getSharedPreferences("ui",0).edit().putString("language",supported(url.getQueryParameter("ui"))).apply();
                        // Recheck periodically. No date of birth or identifier leaves this device.
                        age.edit().putString("mode",mode).putLong("until",System.currentTimeMillis()+365L*86400000).apply();
                        recreate();
                    }
                    return true;
                }
                if(!SITE.equals(origin))return true;
                if(!request.isForMainFrame() && trusted(url))return false;
                // Sign-out, deletion and stale session recovery use location.replace.
                // Keep those resets inside the installed game with a fresh JS context.
                if(request.isForMainFrame() && trusted(url) && "/".equals(url.getEncodedPath())) {
                    String target=SITE+"/_game/index.html?app=android&ui="+language();
                    if("account".equals(url.getQueryParameter("view")))target+="&view=account";
                    w.loadUrl(target);
                    return true;
                }
                if(request.isForMainFrame() && ("https".equals(url.getScheme()) || "mailto".equals(url.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url)); }
                    catch(android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
            @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap icon) {
                deferredBanner="";
                if(ads!=null)ads.reset();
                if(!trusted(Uri.parse(url))) w.stopLoading();
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest request,WebResourceError error) {
                if(request.isForMainFrame())failed();
            }
            @Override public void onReceivedHttpError(WebView w,WebResourceRequest request,WebResourceResponse error) {
                if(request.isForMainFrame())failed();
            }
            private void failed() {
                deferredBanner="";
                if(ads!=null)ads.reset();
                splash.error();
            }
        });

        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            if(SITE.equals(origin)){
                WebViewCompat.addWebMessageListener(web,"ChessFiveSettings",Collections.singleton(SITE),
                    (view,message,source,main,reply)->{
                        if(main&&trusted(source)&&view.getUrl()!=null&&trusted(Uri.parse(view.getUrl()))){
                            serviceReply=reply;setting(message.getData());
                        }
                    });
                stats=new PlayStats(this);
                WebViewCompat.addWebMessageListener(web,"ChessFiveStats",Collections.singleton(SITE),
                    (view,message,source,main,reply)->{
                        if(main && trusted(source) && view.getUrl()!=null && trusted(Uri.parse(view.getUrl())))
                            stats.receive(message.getData(),reply);
                    });
                pass=new PlayPass(this);
                WebViewCompat.addWebMessageListener(web,"ChessFiveBilling",Collections.singleton(SITE),
                    (view,message,source,main,reply)->{
                        if(main && trusted(source) && view.getUrl()!=null && trusted(Uri.parse(view.getUrl()))
                            && message.getData()!=null)pass.request(message.getData(),reply);
                    });
            }
            WebViewCompat.addWebMessageListener(web,"ChessFiveMobile",Collections.singleton(origin),
                (view,message,origin,main,reply)->{
                    if(!main || !trusted(origin) || view.getUrl()==null || !trusted(Uri.parse(view.getUrl())))return;
                    String data=message.getData();
                    if(data==null)return;
                    if(data.equals("invites-ready"))deliverInvitation();
                    else if(data.equals("ready"))splash.whenDrawn(web);
                    else if(data.matches("language:(it|es|fr|pt|en)")){
                        getSharedPreferences("ui",0).edit().putString("language",data.substring(9)).apply();
                    }
                    else if(data.equals("motion:on") || data.equals("motion:off")){
                        boolean enabled=data.endsWith(":on");
                        splash.motion(enabled);
                        // Let Android choose the rate of active frames. Never
                        // pin the whole window to a display mode while idle.
                        if(android.os.Build.VERSION.SDK_INT>=35){
                            web.setRequestedFrameRate(enabled && android.animation.ValueAnimator.areAnimatorsEnabled()
                                    ? View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
                                    : View.REQUESTED_FRAME_RATE_CATEGORY_DEFAULT);
                        }
                    }
                    else if(data.startsWith("sfx:") && data.length()<16)sounds.play(data.substring(4));
                    else if(data.equals("tap"))web.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY);
                    else if(ads==null)return;
                    else if(data.startsWith("banner:")){
                        if(gameVisible)ads.banner(data.substring(7));
                        else deferredBanner=data.substring(7);
                    }
                    else if(data.startsWith("position:") && data.length()<100)ads.position(data.substring(9));
                    else if(data.startsWith("reward:"))ads.reward(data.substring(7),reply);
                    else if(data.startsWith("cancel:"))ads.cancel(data.substring(7));
                    else if(data.equals("first-ads:yes") || data.equals("first-ads:no"))ads.firstChoice(data.endsWith(":yes"));
                    else if(data.equals("privacy"))ads.preferences();
                    else if(data.startsWith("share:") && data.length()<8192) {
                        Intent text=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,data.substring(6));
                        startActivity(Intent.createChooser(text,"ChessFive"));
                    } else if(data.startsWith("save:") && data.length()<5000000 && export==null) save(data.substring(5));
                });
        }
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed() {
                web.evaluateJavascript("window.dispatchEvent(new Event('game-back',{cancelable:true}))",result->{
                    if(!"false".equals(result) && !isDestroyed())moveTaskToBack(true);
                });
            }
        });
        if(!resumed)web.onPause();
        web.loadUrl(start);
    }

    private void save(String data) {
        boolean png=data.startsWith("data:image/png;base64,");
        if(!png && !data.startsWith("data:application/json;base64,"))return;
        try {
            export=Base64.decode(data.substring(data.indexOf(',')+1),Base64.DEFAULT);
            saver.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(png?"image/png":"application/json")
                .putExtra(Intent.EXTRA_TITLE,png?"ChessFive.png":"chessfive-progress.json"));
        } catch(IllegalArgumentException e){ export=null; }
    }

    @Override protected void onPause() { resumed=false;sounds.pause();if(ads!=null)ads.pause();if(web!=null)web.onPause();super.onPause(); }
    @Override protected void onResume() { super.onResume();resumed=true;if(web!=null)web.onResume();
        if(GameServices.adult(this)&&GameServices.prefs(this).getInt("hour",0)!=0)GameServices.schedule(this);
        sounds.resume();if(ads!=null)ads.resume(); }
    @Override protected void onDestroy() { sounds.destroy();if(stats!=null)stats.close();if(pass!=null)pass.close();if(ads!=null)ads.destroy();if(web!=null)web.destroy();super.onDestroy(); }
}
