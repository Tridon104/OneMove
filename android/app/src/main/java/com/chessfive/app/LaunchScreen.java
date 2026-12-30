package com.chessfive.app;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.TextView;

// The artwork, feedback and recovery path must all work before JS has booted.
final class LaunchScreen extends FrameLayout {
    private final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Path glint=new Path();
    private final android.content.res.Resources copy;
    private final TextView message;
    private final Button retry;
    private final Runnable timeout=this::error;
    private final Runnable revealed;
    private BitmapShader scene;
    private Bitmap raft;
    private final RectF floatingBounds=new RectF();
    private final Shader gold=new LinearGradient(0,604,0,618,0xffffed97,0xffffac29,Shader.TileMode.CLAMP);
    private float scale, top, amount, target;
    private long last, started;
    private boolean motion, finished, failed, waitingForFrame;
    private final boolean systemMotion=android.os.Build.VERSION.SDK_INT<26 ||
        android.animation.ValueAnimator.areAnimatorsEnabled();

    LaunchScreen(Context context, Runnable restart, Runnable revealed) {
        super(context);
        android.content.res.Configuration config=new android.content.res.Configuration(getResources().getConfiguration());
        config.setLocale("it".equals(context.getSharedPreferences("ui",0).getString("language","en"))?
            java.util.Locale.ITALIAN:java.util.Locale.ENGLISH);
        copy=context.createConfigurationContext(config).getResources();
        this.revealed=revealed;
        setWillNotDraw(false);
        setClickable(true);
        raft=BitmapFactory.decodeResource(getResources(),R.drawable.pico_raft);
        scene=new BitmapShader(BitmapFactory.decodeResource(getResources(),R.drawable.crown_lake),
            Shader.TileMode.MIRROR,Shader.TileMode.CLAMP);
        glint.moveTo(0,-10);
        glint.quadTo(1,-1,7,0);glint.quadTo(1,1,0,10);
        glint.quadTo(-1,1,-7,0);glint.quadTo(-1,-1,0,-10);
        message=new TextView(context);
        message.setTextColor(0xffe6f4ff);
        message.setLetterSpacing(.035f);
        message.setGravity(Gravity.CENTER);
        message.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        message.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        addView(message,new LayoutParams(-1,-2,Gravity.TOP));
        retry=new Button(context);
        retry.setText(copy.getText(R.string.retry));
        retry.setTextColor(0xff133550);
        retry.setAllCaps(false);
        GradientDrawable pill=new GradientDrawable();
        pill.setColor(0xffffd551);
        pill.setCornerRadius(dp(28));
        retry.setBackground(pill);
        retry.setOnClickListener(v->{begin();restart.run();});
        addView(retry,new LayoutParams(dp(176),dp(48),Gravity.TOP|Gravity.CENTER_HORIZONTAL));
        motion=context.getSharedPreferences("ui",0).getBoolean("motion",true);
    }
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    @Override protected void onSizeChanged(int w,int h,int oldW,int oldH){
        super.onSizeChanged(w,h,oldW,oldH);
        scale=Math.min(w/375f,h/740f);
        top=(h-760*scale)/2;
        if(scene!=null){
            Matrix map=new Matrix();
            map.setScale(scale/2,scale/2);
            map.postTranslate(w*.5f-320*scale,top);
            scene.setLocalMatrix(map);
        }
        message.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,
            Math.max(dp(13),Math.min(dp(18),scale*15)));
        placeMessage(h);

    }
    private void placeMessage(int h){
        float buttonTop=Math.min(h-dp(56),top+676*scale);
        retry.setTranslationY(buttonTop);
        message.setTranslationY(failed?Math.min(buttonTop-dp(35),top+612*scale):top+637*scale);
    }
    @Override protected void onDraw(Canvas c){
        if(scene==null)return;
        ink.setShader(scene);
        ink.setAlpha(255);
        c.drawRect(0,0,getWidth(),getHeight(),ink);
        ink.setShader(null);
        c.save();
        c.translate(getWidth()*.5f,top);
        c.scale(scale,scale);
        long now=SystemClock.uptimeMillis();
        boolean animate=motion && !failed && systemMotion;
        float phase=animate ? (now-started)%3200 * (float)(Math.PI*2/3200) : 0;
        float bob=-4*(float)Math.sin(phase);
        floatingBounds.set(-164,228+bob,164,548+bob);
        c.drawBitmap(raft,null,floatingBounds,ink);
        sparkle(c,-86,276,phase);
        sparkle(c,107,239,phase+2);
        sparkle(c,-135,525,phase+4);
        sparkle(c,57,211,phase+1);
        sparkle(c,120,419,phase+3);
        float elapsed=Math.max(0,now-last);
        last=now;
        amount=animate?Math.min(target,amount+elapsed*(finished?1.1f:.34f)):target;
        if(!failed)drawProgress(c,phase);
        c.restore();
        if(animate && (!finished || amount<target)){
            if(amount<target)postInvalidateOnAnimation();
            else postInvalidateDelayed(32);
        }
    }
    private void drawProgress(Canvas c,float phase){
        ink.setColor(0x608dbde9);
        c.drawRoundRect(-125,600,125,622,11,11,ink);
        ink.setColor(0xff101f42);
        c.drawRoundRect(-124,601,124,621,10,10,ink);
        float end=-106+226*amount/100;
        if(amount>0){
            ink.setShader(gold);
            c.drawRoundRect(-120,604,end,618,7,7,ink);
            ink.setShader(null);
            ink.setColor(0x95ffffff);
            c.drawRoundRect(-116,605,end-4,608,2,2,ink);
        }
        // Five sections echo the five puzzles in each daily challenge.
        for(int i=1;i<5;i++){
            float x=-120+48*i;
            ink.setColor(x<end?0x704e2706:0x5076a9da);
            c.drawRoundRect(x-1,605,x+1,617,1,1,ink);
        }
        if(amount>0)sparkle(c,end-7,611,phase);
    }
    private void sparkle(Canvas c,float x,float y,float phase){
        float pulse=.72f+.45f*(float)Math.sin(phase);
        c.save();c.translate(x,y);c.scale(pulse,pulse);
        ink.setColor(0xfffffff1);
        c.drawPath(glint,ink);c.restore();
    }
    void motion(boolean enabled){
        motion=enabled;
        getContext().getSharedPreferences("ui",0).edit().putBoolean("motion",enabled).apply();
        invalidate();
    }
    void begin(){
        finished=false;failed=false;waitingForFrame=false;
        amount=target=0;
        last=started=SystemClock.uptimeMillis();
        placeMessage(getHeight());
        message.setText(copy.getText(R.string.launching));
        retry.setVisibility(GONE);
        invalidate();
        removeCallbacks(timeout);
        postDelayed(timeout,15000);
    }
    void progress(int value){
        if(!finished && !failed){target=Math.max(target,value);invalidate();}
    }
    void whenDrawn(android.webkit.WebView web){
        if(finished || waitingForFrame)return;
        waitingForFrame=true;
        web.postVisualStateCallback(0,new android.webkit.WebView.VisualStateCallback(){
            @Override public void onComplete(long id){
                if(isAttachedToWindow() && waitingForFrame)ready();
            }
        });
    }
    private void ready(){
        if(finished)return;
        finished=true;failed=false;
        removeCallbacks(timeout);
        retry.setVisibility(GONE);
        target=100;
        invalidate();
        if(motion && systemMotion)animate().alpha(0).setDuration(180).withEndAction(this::dismiss).start();
        else dismiss();
    }
    private void dismiss(){
        setVisibility(GONE);
        scene=null;
        raft=null;
        revealed.run();
    }
    void error(){
        if(finished)return;
        failed=true;
        removeCallbacks(timeout);
        placeMessage(getHeight());
        message.setText(copy.getText(R.string.launch_error));
        retry.setVisibility(VISIBLE);
        invalidate();
    }
    @Override protected void onDetachedFromWindow(){
        removeCallbacks(timeout);
        animate().cancel();
        super.onDetachedFromWindow();
    }
}
