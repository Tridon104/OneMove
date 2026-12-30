package com.chessfive.app;

import android.animation.ObjectAnimator;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.widget.*;

// Draw before the game runtime has started, even on a first launch without data.
final class LaunchScreen extends LinearLayout {
    private final ImageView rook;
    private final View[] steps=new View[5];
    private final Button retry;
    private final TextView message;
    private final ObjectAnimator bob;
    private boolean motion;
    private boolean finished;
    private final Runnable timeout=this::error;

    LaunchScreen(Context context, Runnable restart) {
        super(context);
        setOrientation(VERTICAL);
        setGravity(Gravity.CENTER);
        setClickable(true);
        setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
            new int[]{0xffc3f1ff,0xffe6fbff,0xffd7f9ef}));
        rook=new ImageView(context);
        rook.setImageResource(R.drawable.rook);
        rook.setRotation(-8);
        addView(rook,dp(172),dp(172));
        bob=ObjectAnimator.ofFloat(rook, View.TRANSLATION_Y,0,-dp(9),0);
        bob.setInterpolator(new AccelerateDecelerateInterpolator());
        bob.setDuration(1250);
        bob.setRepeatCount(ObjectAnimator.INFINITE);
        LinearLayout word=new LinearLayout(context);
        word.setGravity(Gravity.CENTER);
        word.addView(label("Chess",0xff193754,36));
        word.addView(label("Five",0xff008871,36));
        addView(word,-1,-2);
        LinearLayout line=new LinearLayout(context);
        line.setGravity(Gravity.CENTER);
        for(int i=0;i<5;i++){
            steps[i]=new View(context);
            LayoutParams params=new LayoutParams(dp(19),dp(9));
            params.setMargins(dp(3),dp(24),dp(3),dp(16));
            line.addView(steps[i],params);
        }
        addView(line,-1,-2);
        message=label("",0xff395670,15);
        message.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        addView(message,-1,-2);
        retry=new Button(context);
        retry.setText(R.string.retry);
        retry.setTextColor(Color.WHITE);
        retry.setBackground(pill(0xff00785e));
        retry.setOnClickListener(v->{begin();restart.run();});
        addView(retry,dp(190),dp(50));
        motion=context.getSharedPreferences("ui",0).getBoolean("motion",true);
    }
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private GradientDrawable pill(int color){
        GradientDrawable bg=new GradientDrawable();
        bg.setColor(color);
        bg.setCornerRadius(dp(24));
        return bg;
    }
    private TextView label(String text,int color,float size){
        TextView view=new TextView(getContext());
        view.setText(text);
        view.setTextColor(color);
        view.setTextSize(size);
        view.setGravity(Gravity.CENTER);
        view.setTypeface(Typeface.create("sans-serif-black",Typeface.NORMAL));
        return view;
    }
    void motion(boolean enabled){
        motion=enabled;
        getContext().getSharedPreferences("ui",0).edit().putBoolean("motion",enabled).apply();
        if(!enabled)bob.cancel();
    }
    void begin(){
        finished=false;
        message.setText(R.string.launching);
        retry.setVisibility(GONE);
        progress(0);
        if(motion)bob.start();
        removeCallbacks(timeout);
        postDelayed(timeout,15000);
    }
    void progress(int value){
        for(int i=0;i<5;i++)steps[i].setBackground(pill(i*20<value?0xff00ac86:0xffffffff));
    }
    void ready(){
        if(finished)return;
        finished=true;
        removeCallbacks(timeout);
        progress(100);
        bob.cancel();
        if(motion)animate().alpha(0).setDuration(200).withEndAction(()->setVisibility(GONE)).start();
        else setVisibility(GONE);
    }
    void error(){
        if(finished)return;
        removeCallbacks(timeout);
        bob.cancel();
        message.setText(R.string.launch_error);
        retry.setVisibility(VISIBLE);
    }
    @Override protected void onDetachedFromWindow(){
        removeCallbacks(timeout);
        bob.cancel();
        super.onDetachedFromWindow();
    }
}
