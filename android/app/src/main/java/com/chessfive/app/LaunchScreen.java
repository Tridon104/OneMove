package com.chessfive.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Path;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.animation.AccelerateInterpolator;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebView;

// Native artwork, progress and recovery, independent of WebView and the network.
final class LaunchScreen extends FrameLayout {
    private static final int EXIT_MS=160;
    private final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final RectF dest=new RectF();
    private final Rect cell=new Rect();
    private final Path jewels=new Path(), rays=new Path();
    private final String status;
    private final LinearLayout recovery;
    private final Runnable timeout=this::error;
    private final Runnable revealed;
    private Bitmap art,rank;
    private LaunchLayout layout;
    private int generation;
    private float amount,target;
    private long last,attempt;
    private boolean motion,finished,failed,waitingForFrame;
    private final boolean systemMotion=android.os.Build.VERSION.SDK_INT<26 ||
        android.animation.ValueAnimator.areAnimatorsEnabled();

    LaunchScreen(Context context,Runnable restart,Runnable revealed) {
        super(context);
        Context local=Launcher.localized(context);
        status=local.getString(R.string.launching);
        this.revealed=revealed;
        motion=context.getSharedPreferences("ui",0).getBoolean("motion",true);
        setWillNotDraw(false);
        setClickable(true);
        setContentDescription(local.getText(R.string.launching));
        setBackgroundColor(0xffa8eaff);
        ink.setTextAlign(Paint.Align.CENTER);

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
        retry.setAllCaps(false);
        retry.setBackground(rounded(0xff00866e,24));
        retry.setTextColor(0xffffffff);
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
        if(w<=0 || h<=0 || finished)return;
        LaunchLayout previous=layout;
        layout=new LaunchLayout(w,h);
        if(previous!=null && previous.wide==layout.wide)return;
        int request=++generation;
        int scene=layout.wide?R.drawable.chess_wide:R.drawable.chess_launch;
        float scale=layout.scale;
        art=null;
        // Only the active composition is decoded. Never hold the game for artwork.
        android.content.res.Resources resources=getResources();
        new Thread(()->{
            BitmapFactory.Options options=new BitmapFactory.Options();
            if(scale<=.83f)options.inSampleSize=2;
            Bitmap image=BitmapFactory.decodeResource(resources,scene,options);
            Bitmap pieces=BitmapFactory.decodeResource(resources,R.drawable.chess_rank);
            Typeface caption=androidx.core.content.res.ResourcesCompat.getFont(getContext(),R.font.fredoka_launch);
            if(image!=null)image.prepareToDraw();
            if(pieces!=null)pieces.prepareToDraw();
            post(()->{
                if(finished || request!=generation || !isAttachedToWindow())return;
                prepareCaption(caption);
                art=image;
                rank=pieces;
                invalidate();
            });
        },"ChessFive-art").start();
    }

    private void prepareCaption(Typeface caption){
        ink.setTypeface(caption);
        ink.setTextSize(24);
        float width=ink.measureText(status);
        if(width>280)ink.setTextSize(24*280/width);
        float a=Math.round(ink.measureText(status)*.5f)+17;
        jewels.rewind();
        rays.rewind();
        for(int dir=-1;dir<=1;dir+=2){
            jewels.moveTo(dir*(a-5),54);
            jewels.lineTo(dir*a,47);
            jewels.lineTo(dir*(a+5),54);
            jewels.lineTo(dir*a,61);
            jewels.close();
            rays.moveTo(dir*(a+11),53);
            rays.lineTo(dir*(a+(layout.wide?20:38)),54);
            rays.lineTo(dir*(a+11),55);
            rays.close();
        }
    }

    private void drawPiece(Canvas canvas,int column,int row,int opacity){
        int size=rank.getWidth()/5;
        cell.set(column*size,row*size,(column+1)*size,(row+1)*size);
        ink.setAlpha(opacity);
        canvas.drawBitmap(rank,cell,dest,ink);
    }

    @Override protected void onDraw(Canvas c){
        if(layout==null || art==null)return;
        long now=Math.max(last,getDrawingTime());
        boolean moving=motion && systemMotion && !failed;
        float dt=Math.min(48,now-last);
        float step=finished?dt*.008f:Math.min(.004f*dt,(target-amount)*dt*.022f+.0002f*dt);
        amount=moving?Math.min(target,amount+step):target;
        last=now;

        c.save();
        c.translate(getWidth()*.5f,getHeight()*.5f);
        c.scale(layout.scale,layout.scale);
        c.translate(-layout.centerX,-layout.centerY);
        dest.set(layout.left,layout.top,layout.left+layout.width,layout.top+layout.height);
        ink.setAlpha(255);
        c.drawBitmap(art,null,dest,ink);

        c.translate(layout.rankX,layout.rankY);
        if(rank!=null){
            // Five board pieces for five puzzles. Only the current piece blends.
            for(int i=0;i<5;i++){
                float fill=Math.min(1,Math.max(0,amount*5-i));
                float x=(i-2)*62;
                dest.set(x-36,-36,x+36,36);
                if(fill<1)drawPiece(c,i,0,255);
                if(fill>0)drawPiece(c,i,1,Math.round(255*fill));
            }
        }
        ink.setColor(0xffffcd59);
        c.drawPath(jewels,ink);
        ink.setColor(0xffffec9c);
        c.drawPath(rays,ink);
        ink.setColor(0xff0b233b);
        c.drawText(status,0,65,ink);
        ink.setColor(0xfffff9e9);
        c.drawText(status,0,62,ink);
        c.restore();
        if(failed)c.drawColor(0x95133564);
        if(moving && amount<target && isShown())postInvalidateOnAnimation();
    }

    void motion(boolean enabled){
        motion=enabled;
        getContext().getSharedPreferences("ui",0).edit().putBoolean("motion",enabled).apply();
        invalidate();
    }
    void begin(){
        attempt++;
        finished=false;failed=false;waitingForFrame=false;
        amount=target=0;
        last=SystemClock.uptimeMillis();
        recovery.setVisibility(GONE);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        invalidate();
        removeCallbacks(timeout);
        postDelayed(timeout,15000);
    }
    void progress(int value){
        if(finished || failed)return;
        // Reserve the final segment for the first committed WebView frame.
        target=Math.max(target,Math.min(.93f,value*.0093f));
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
        target=1;
        invalidate();
        if(motion && systemMotion)animate().alpha(0).setDuration(EXIT_MS)
            .setInterpolator(new AccelerateInterpolator()).withEndAction(this::dismiss).start();
        else dismiss();
    }
    private void dismiss(){
        setVisibility(GONE);
        art=null;
        rank=null;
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
        generation++;
        removeCallbacks(timeout);
        animate().cancel();
        super.onDetachedFromWindow();
    }
}
