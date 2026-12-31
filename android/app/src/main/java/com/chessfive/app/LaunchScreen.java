package com.chessfive.app;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.drawable.GradientDrawable;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.animation.AccelerateInterpolator;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebView;
import java.util.Locale;

// Native artwork, progress and recovery, independent of WebView and the network.
final class LaunchScreen extends FrameLayout implements SkyFlight.Surface {
    private static final int EXIT_MS=160;
    private final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Rect source=new Rect();
    private final RectF dest=new RectF();
    private final SkyFlight flight=new SkyFlight(this);
    private final LinearLayout recovery;
    private final Runnable timeout=this::error;
    private final Runnable revealed;
    private Bitmap sky,cast;
    private Canvas frame;
    private float scale,amount,target,sceneTime;
    private long last,started,exiting,attempt;
    private boolean motion,finished,failed,waitingForFrame;
    private final boolean systemMotion=android.os.Build.VERSION.SDK_INT<26 ||
        android.animation.ValueAnimator.areAnimatorsEnabled();

    LaunchScreen(Context context,Runnable restart,Runnable revealed) {
        super(context);
        Configuration config=new Configuration(getResources().getConfiguration());
        config.setLocale("it".equals(context.getSharedPreferences("ui",0).getString("language","en"))?
            Locale.ITALIAN:Locale.ENGLISH);
        Context local=context.createConfigurationContext(config);
        this.revealed=revealed;
        motion=context.getSharedPreferences("ui",0).getBoolean("motion",true);
        setWillNotDraw(false);
        setClickable(true);
        setContentDescription(local.getText(R.string.launching));
        BitmapFactory.Options skyOptions=new BitmapFactory.Options();
        if(getResources().getDisplayMetrics().widthPixels<=800)skyOptions.inSampleSize=2;
        sky=BitmapFactory.decodeResource(getResources(),R.drawable.flight_sky,skyOptions);
        cast=BitmapFactory.decodeResource(getResources(),R.drawable.flight_cast);
        sky.prepareToDraw();
        cast.prepareToDraw();

        recovery=new LinearLayout(context);
        recovery.setOrientation(LinearLayout.VERTICAL);
        recovery.setGravity(Gravity.CENTER);
        recovery.setPadding(dp(18),dp(20),dp(18),dp(16));
        recovery.setBackground(rounded(0xffffffff,24));
        TextView message=new TextView(context);
        message.setText(local.getText(R.string.launch_error));
        message.setTextColor(0xff133550);
        message.setTextSize(17);
        message.setGravity(Gravity.CENTER);
        message.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        recovery.addView(message);
        Button retry=new Button(context);
        retry.setText(local.getText(R.string.retry));
        retry.setTextColor(0xff133550);
        retry.setAllCaps(false);
        retry.setBackground(rounded(0xffffd551,24));
        retry.setOnClickListener(v->{begin();restart.run();});
        LinearLayout.LayoutParams action=new LinearLayout.LayoutParams(dp(176),dp(48));
        action.topMargin=dp(14);
        recovery.addView(retry,action);
        LayoutParams card=new LayoutParams(-2,-2,Gravity.CENTER);
        card.setMargins(dp(12),0,dp(12),0);
        addView(recovery,card);
    }

    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private GradientDrawable rounded(int colour,int radius){
        GradientDrawable bg=new GradientDrawable();
        bg.setColor(colour);
        bg.setCornerRadius(dp(radius));
        return bg;
    }
    @Override protected void onSizeChanged(int w,int h,int oldW,int oldH){
        super.onSizeChanged(w,h,oldW,oldH);
        if(w>0 && h>0)scale=flight.resize(w,h);
    }
    @Override public void sprite(SkyFlight.Art art,float x,float y,float w,float h,float angle,
                                 float anchorX,float anchorY,float opacity){
        if(opacity<=0)return;
        Bitmap image;
        if(art==SkyFlight.Art.SKY){
            image=sky;
            source.set(0,0,sky.getWidth(),sky.getHeight());
        }else{
            image=cast;
            source.set(art.left*2,art.top*2,(art.left+art.w)*2,(art.top+art.h)*2);
        }
        dest.set(x-anchorX*w,y-anchorY*h,x+(1-anchorX)*w,y+(1-anchorY)*h);
        ink.setAlpha(Math.min(255,Math.round(255*opacity)));
        if(angle!=0){frame.save();frame.rotate(angle,x,y);}
        frame.drawBitmap(image,source,dest,ink);
        if(angle!=0)frame.restore();
    }
    @Override protected void onDraw(Canvas c){
        if(cast==null || scale<=0)return;
        long now=Math.max(last,getDrawingTime());
        boolean moving=motion && systemMotion && !failed;
        float exit=finished?Math.min(1,Math.max(0,now-exiting)/(float)EXIT_MS):0;
        // Never get ahead of WebView. Fill any remaining pieces during the
        // existing fade; fast launches never wait for the full animation.
        float dt=Math.min(48,now-last);
        float step=finished?dt*.008f:Math.min(.004f*dt,(target-amount)*dt*.022f+.0002f*dt);
        amount=moving?Math.min(target,amount+step):target;
        last=now;
        c.save();
        c.translate(getWidth()*.5f,0);
        c.scale(scale,scale);
        frame=c;
        // A background startup pause should never teleport the rider.
        sceneTime+=Math.min(dt,28)*.001f;
        flight.frame(sceneTime,amount,exit,moving);
        frame=null;
        c.restore();
        if(failed)c.drawColor(0x95133564);
        if(moving && exit<1 && isShown())postInvalidateOnAnimation();
    }

    void motion(boolean enabled){
        motion=enabled;
        getContext().getSharedPreferences("ui",0).edit().putBoolean("motion",enabled).apply();
        invalidate();
    }
    void begin(){
        attempt++;
        finished=false;failed=false;waitingForFrame=false;
        amount=target=sceneTime=0;
        last=started=SystemClock.uptimeMillis();
        recovery.setVisibility(GONE);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        invalidate();
        removeCallbacks(timeout);
        postDelayed(timeout,15000);
    }
    void progress(int value){
        if(finished || failed)return;
        // Snap the target to a complete piece if progress stalls mid-load.
        // Only a committed first frame can unlock the last one.
        target=Math.max(target,Math.min(4,value/20)*.2f);
        invalidate();
    }
    void whenDrawn(WebView web){
        if(finished || failed || waitingForFrame)return;
        waitingForFrame=true;
        web.postVisualStateCallback(attempt,new WebView.VisualStateCallback(){
            @Override public void onComplete(long id){
                if(id==attempt && isAttachedToWindow() && waitingForFrame && !failed)ready();
            }
        });
    }
    private void ready(){
        if(finished)return;
        finished=true;
        removeCallbacks(timeout);
        exiting=SystemClock.uptimeMillis();
        target=1;
        invalidate();
        if(motion && systemMotion)animate().alpha(0).setDuration(EXIT_MS)
            .setInterpolator(new AccelerateInterpolator()).withEndAction(this::dismiss).start();
        else dismiss();
    }
    private void dismiss(){
        setVisibility(GONE);
        sky=null;
        cast=null;
        revealed.run();
    }
    void error(){
        if(finished)return;
        failed=true;
        waitingForFrame=false;
        removeCallbacks(timeout);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        recovery.setVisibility(VISIBLE);
        invalidate();
    }
    @Override protected void onDetachedFromWindow(){
        removeCallbacks(timeout);
        animate().cancel();
        super.onDetachedFromWindow();
    }
}
