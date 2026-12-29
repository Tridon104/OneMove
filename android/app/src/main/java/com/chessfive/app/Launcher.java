package com.chessfive.app;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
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
    private WebView web;
    private GameAds ads;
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
            } catch(Exception e) { Toast.makeText(this,R.string.save_error,Toast.LENGTH_SHORT).show(); }
        });

    private static boolean trusted(Uri url) {
        return url!=null && "https".equals(url.getScheme()) && "chessfive.com".equals(url.getEncodedAuthority());
    }

    private String launchUrl() {
        Uri.Builder game = Uri.parse(SITE+"/?app=android").buildUpon();
        String action = getIntent().getAction();
        if ("com.chessfive.app.DAILY".equals(action)) game.appendQueryParameter("start", "daily");
        if ("com.chessfive.app.CUP".equals(action)) game.appendQueryParameter("view", "cup");
        if ("com.chessfive.app.LEARN".equals(action)) game.appendQueryParameter("view", "chapters");
        return game.build().toString();
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        start=launchUrl();
        LinearLayout root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundResource(R.color.cloud);
        ViewCompat.setOnApplyWindowInsetsListener(root,(view,insets)->{
            androidx.core.graphics.Insets edges=insets.getInsets(WindowInsetsCompat.Type.systemBars()
                |WindowInsetsCompat.Type.displayCutout()|WindowInsetsCompat.Type.ime());
            view.setPadding(edges.left,edges.top,edges.right,edges.bottom);
            return insets;
        });
        web=new WebView(this);
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        FrameLayout slot=new FrameLayout(this);
        slot.setVisibility(View.INVISIBLE);
        root.addView(slot,new LinearLayout.LayoutParams(-1,-2));
        setContentView(root);
        ads=new GameAds(this,slot);
        WebSettings settings=web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params) {
                if(view.getUrl()==null || !trusted(Uri.parse(view.getUrl())) || choose!=null)return false;
                choose=result;
                picker.launch(new String[]{"application/json","text/plain"});
                return true;
            }
        });
        Button retry=new Button(this);
        retry.setText(R.string.retry);
        retry.setVisibility(View.GONE);
        retry.setOnClickListener(v->{retry.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.loadUrl(start);});
        LinearLayout.LayoutParams button=new LinearLayout.LayoutParams(-2,-2);
        button.gravity=Gravity.CENTER;
        root.addView(retry,button);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest request) {
                Uri url=request.getUrl();
                if(trusted(url))return false;
                if(request.isForMainFrame() && ("https".equals(url.getScheme()) || "mailto".equals(url.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url)); }
                    catch(android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
            @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap icon) {
                ads.reset();
                if(!trusted(Uri.parse(url))) w.stopLoading();
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest request,WebResourceError error) {
                if(request.isForMainFrame())failed();
            }
            @Override public void onReceivedHttpError(WebView w,WebResourceRequest request,WebResourceResponse error) {
                if(request.isForMainFrame())failed();
            }
            private void failed() {
                ads.reset();
                web.setVisibility(View.INVISIBLE);
                retry.setVisibility(View.VISIBLE);
            }
        });

        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web,"ChessFiveMobile",Collections.singleton(SITE),
                (view,message,origin,main,reply)->{
                    if(!main || !trusted(origin) || view.getUrl()==null || !trusted(Uri.parse(view.getUrl())))return;
                    String data=message.getData();
                    if(data==null)return;
                    if(data.startsWith("banner:"))ads.banner(data.substring(7));
                    else if(data.startsWith("reward:"))ads.reward(data.substring(7),reply);
                    else if(data.startsWith("cancel:"))ads.cancel(data.substring(7));
                    else if(data.equals("privacy"))ads.preferences();
                    else if(data.startsWith("share:") && data.length()<8192) {
                        Intent text=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,data.substring(6));
                        startActivity(Intent.createChooser(text,"ChessFive"));
                    } else if(data.startsWith("save:") && data.length()<5000000 && export==null) save(data.substring(5));
                });
        }
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed() {
                if(web.canGoBack())web.goBack(); else finish();
            }
        });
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

    @Override protected void onPause() { ads.pause();web.onPause();super.onPause(); }
    @Override protected void onResume() { super.onResume();web.onResume();ads.resume(); }
    @Override protected void onDestroy() { ads.destroy();web.destroy();super.onDestroy(); }
}
