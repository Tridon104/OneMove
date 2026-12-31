package com.chessfive.app;

import com.chessfive.app.SkyFlight.Art;
import java.util.ArrayList;
import java.util.List;

/** Exercise the actual scene timeline on a desktop JDK, without an emulator. */
final class SkyFlightTest implements SkyFlight.Surface {
    private final SkyFlight scene=new SkyFlight(this);
    private final List<Float> positions=new ArrayList<>();
    private float halfWidth,height;
    private int sockets,stars;

    @Override public void sprite(Art art,float x,float y,float width,float h,float angle,
                                 float anchorX,float anchorY,float opacity){
        assert opacity>=0 && opacity<=1 && width>0 && h>0 : art;
        assert Float.isFinite(angle) && Float.isFinite(x) && Float.isFinite(y);
        positions.add(x);
        positions.add(y);
        positions.add(angle);
        if(art==Art.SHADOW&&width<100)sockets++;
        if(art.ordinal()>=Art.P.ordinal()&&art.ordinal()<=Art.Q.ordinal())stars++;
        if(art==Art.TITLE || art==Art.RIDER || art.top==954){
            assert Math.abs(x)+width*.5f<=halfWidth+1 : art+" clipped horizontally";
            assert y-h*.5f>=0 && y+h*.5f<=height : art+" clipped vertically";
        }
    }

    private void check(int w,int h){
        float unit=scene.resize(w,h);
        halfWidth=w*.5f/unit;
        height=h/unit;
        for(int i=0;i<120;i++){
            int progress=i/20;
            positions.clear();
            sockets=stars=0;
            scene.frame(i/30f,progress*.2f,0,true);
            assert sockets==5 && stars==progress;
        }
        positions.clear();
        scene.frame(0,.8f,0,false);
        List<Float> still=List.copyOf(positions);
        positions.clear();
        scene.frame(7,.8f,0,false);
        assert still.equals(positions);
    }

    public static void main(String[] args){
        if(!SkyFlightTest.class.desiredAssertionStatus())throw new IllegalStateException("Use java -ea");
        SkyFlightTest test=new SkyFlightTest();
        for(int[] size:new int[][]{{320,480},{360,720},{393,873},{432,960},{600,800},{700,700},{800,1280}}){
            test.check(size[0],size[1]);
            test.check(size[1],size[0]);
        }
        System.out.println("SkyFlight bounds, five progress milestones and reduced motion passed.");
    }
}
