package com.chessfive.app;

/** Verify the illustration's focal area and loading controls through rotation. */
public final class LaunchLayoutTest {
    public static void main(String[] args){
        for(int w=360;w<=2500;w++){
            int h=960;
            LaunchLayout frame=new LaunchLayout(w,h);
            float dx=w/(2*frame.scale),dy=h/(2*frame.scale);
            if(frame.centerX-dx<frame.left-.01f || frame.centerY-dy<frame.top-.01f
                ||frame.centerX+dx>frame.left+frame.width+.01f
                ||frame.centerY+dy>frame.top+frame.height+.01f)
                throw new AssertionError("Edges at "+w);
            if(Math.abs(frame.rankX-frame.centerX)+195>dx || frame.rankY+70>frame.centerY+dy)
                throw new AssertionError("Loading caption at "+w);
            if(frame.wide){
                if(dx<517||dy<243)throw new AssertionError("Wide artwork at "+w);
            }else if(dy<420||dx<204||frame.rankY<760){
                throw new AssertionError("Portrait artwork at "+w);
            }
        }
        System.out.println("Launch frames passed");
    }
}
