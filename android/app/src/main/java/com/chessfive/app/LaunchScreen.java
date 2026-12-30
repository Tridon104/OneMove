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
    private final TextView message;
    private final Button retry;
    private final Runnable timeout=this::error;
    private final Runnable revealed;
    private BitmapShader scene;
    private float scale, top, amount, target;
    private long last;
    private boolean motion, finished, failed;

    LaunchScreen(Context context, Runnable restart, Runnable revealed) {
        super(context);
        this.revealed=revealed;
        setWillNotDraw(false);
        setClickable(true);
        setBackgroundColor(0xff174b78);
        scene=new BitmapShader(BitmapFactory.decodeResource(getResources(),R.drawable.crown_lake),
            Shader.TileMode.CLAMP,Shader.TileMode.CLAMP);
        glint.moveTo(0,-10);
        glint.quadTo(1,-1,7,0);glint.quadTo(1,1,0,10);
        glint.quadTo(-1,1,-7,0);glint.quadTo(-1,-1,0,-10);
        message=new TextView(context);
        message.setTextColor(Color.WHITE);
        message.setGravity(Gravity.CENTER);
        message.setTypeface(Typeface.create("sans-serif-medium",Typeface.BOLD));
        message.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        addView(message,new LayoutParams(-1,-2,Gravity.TOP));
        retry=new Button(context);
        retry.setText(R.string.retry);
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
            Math.max(dp(13),Math.min(dp(20),scale*17)));
        placeMessage(h);
        retry.setTranslationY(Math.min(h-dp(56),top+687*scale));
    }
    private void placeMessage(int h){
        message.setTranslationY(failed?Math.min(h-dp(95),top+606*scale):Math.min(h-dp(36),top+650*scale));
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
        float phase=motion&&!failed?(now%2400)*.002618f:0;
        sparkle(c,-86,262,phase);
        sparkle(c,135,308,phase+2);
        sparkle(c,-129,528,phase+4);
        sparkle(c,58,217,phase+1);
        sparkle(c,66,566,phase+3);
        float step=Math.min(1,(now-last)/125f);
        last=now;
        amount=motion?Math.min(target,amount+step*62):target;
        if(!failed){
            ink.setColor(0xff133f68);c.drawRoundRect(-135,609,135,636,15,15,ink);
            ink.setColor(0xfff0ffff);c.drawRoundRect(-135,606,135,632,14,14,ink);
            ink.setColor(0xff0f506c);c.drawRoundRect(-131,610,131,628,10,10,ink);
            float end=-113+244*amount/100;
            ink.setColor(0xfff09522);c.drawRoundRect(-131,610,end,628,10,10,ink);
            ink.setColor(0xffffcc39);c.drawRoundRect(-131,610,end,624,9,9,ink);
            ink.setColor(0xffffeb8f);c.drawRoundRect(-125,612,end-6,616,2,2,ink);
            sparkle(c,end-8,617,phase);
        }
        c.restore();
        if(motion&&!failed&&(!finished||amount<target))postInvalidateOnAnimation();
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
        finished=false;failed=false;
        amount=target=0;
        last=SystemClock.uptimeMillis();
        placeMessage(getHeight());
        message.setText(R.string.launching);
        retry.setVisibility(GONE);
        invalidate();
        removeCallbacks(timeout);
        postDelayed(timeout,15000);
    }
    void progress(int value){
        if(!finished && !failed){target=Math.max(target,value);invalidate();}
    }
    void ready(){
        if(finished)return;
        finished=true;failed=false;
        removeCallbacks(timeout);
        retry.setVisibility(GONE);
        target=100;
        invalidate();
        if(motion)animate().alpha(0).setDuration(180).withEndAction(this::dismiss).start();
        else dismiss();
    }
    private void dismiss(){
        setVisibility(GONE);
        scene=null;
        revealed.run();
    }
    void error(){
        if(finished)return;
        failed=true;
        removeCallbacks(timeout);
        placeMessage(getHeight());
        message.setText(R.string.launch_error);
        retry.setVisibility(VISIBLE);
        invalidate();
    }
    @Override protected void onDetachedFromWindow(){
        removeCallbacks(timeout);
        animate().cancel();
        super.onDetachedFromWindow();
    }
}
