package com.chessfive.app;

/** Logical stage for the native launch. All time inputs are in seconds. */
final class SkyFlight {
    // Crop rectangles in android/art/flight.svg, before 2x rasterization.
    enum Art {
        SKY(0,0,720,800),TITLE(0,0,380,216),RIDER(380,0,330,340),
        PAWN(0,954,64,64),KNIGHT(64,954,64,64),BISHOP(128,954,64,64),ROOK(192,954,64,64),QUEEN(256,954,64,64),
        P(320,954,64,64),N(384,954,64,64),B(448,954,64,64),R(512,954,64,64),Q(576,954,64,64),
        SOCKET(64,216,64,64),EYES(128,216,96,48),
        SPARK(224,216,48,48),SCARF(0,280,164,84),WING(166,268,160,116),
        CLOUD(0,384,276,156),CASTLE(280,384,240,228),BALLOON(520,384,96,128),
        LIGHT(624,384,84,84),SHADOW(0,548,184,40),BRIDGE(0,614,714,337);
        final int left,top,w,h;
        Art(int x,int y,int width,int height){left=x;top=y;w=width;h=height;}
    }
    interface Surface {
        // Position is the pivot. anchorX/Y are fractions within the sprite.
        void sprite(Art art,float x,float y,float width,float height,
                    float angle,float anchorX,float anchorY,float opacity);
    }
    private static final Art[] IVORY={Art.PAWN,Art.KNIGHT,Art.BISHOP,Art.ROOK,Art.QUEEN};
    private static final Art[] GOLD={Art.P,Art.N,Art.B,Art.R,Art.Q};
    private final Surface surface;
    private float w,h;
    private boolean wide;
    SkyFlight(Surface surface){this.surface=surface;}

    float resize(int width,int height){
        wide=width>height*1.25f;
        float unit=wide ? Math.min(width/740f,height/390f) : Math.min(width/390f,height/722f);
        w=width/unit;
        h=height/unit;
        return unit;
    }
    private void draw(Art art,float x,float y,float scale,float angle,float opacity){
        surface.sprite(art,x,y,art.w*scale,art.h*scale,angle,.5f,.5f,opacity);
    }
    private static float wave(float radians){return (float)Math.sin(radians);}
    private static float clamp(float x){return Math.max(0,Math.min(x,1));}
    private void glimmer(float x,float y,float size,float phase){
        float power=.65f+.35f*wave(phase);
        draw(Art.SPARK,x,y,size*power,10*wave(phase),power);
    }

    // Render once for the reduced-motion setting, or sample the same scene at
    // display cadence. No path creation, bitmap filtering passes or layout here.
    void frame(float elapsed,float progress,float exit,boolean moving){
        float t=moving?elapsed:0;
        float enter=moving?1-clamp(t/.52f):0;
        enter=enter*enter*enter;
        float beat=wave(t*4.2f);
        float skyWidth=Math.max(w,h*.9f);
        surface.sprite(Art.SKY,0,0,skyWidth,h,0,.5f,0,1);
        float cx=wide?Math.min(w*.24f,204):0;
        float logoY=wide?h*.41f:h*.177f;
        float heroY=h*(wide?.477f:.528f);
        float shore=wide?h*.66f:h*.60f;
        draw(Art.CASTLE,wide?22:Math.min(w*.405f,216)-t*1.6f,heroY-69+4*wave(t*1.7f),.75f,0,.85f);
        draw(Art.BALLOON,wide?-w*.43f:-w*.404f+6*wave(t),heroY-134+5*wave(t*1.6f),wide?.5f:.48f,-8+3*wave(t*2),.86f);
        draw(Art.CLOUD,-w*.44f-10*wave(t*.9f),heroY+48,1.08f,0,.98f);
        draw(Art.CLOUD,w*.48f+16*wave(t*.7f),heroY+90,1.24f,0,1);

        // Five pieces light up across the projected board.
        float bridgeW=wide?700:Math.min(w*1.48f,617);
        float roadX=wide?-cx:0;
        float length=h-shore+1;
        surface.sprite(Art.BRIDGE,roadX,shore,bridgeW,length,0,.5f,0,1);
        float row=shore+length*182/337;
        float spacing=Math.min(bridgeW*80/714,(w*.5f-cx-8)/2.55f);
        if(moving){
            // Lights slip down the two rails in perspective.
            for(int i=0;i<4;i++){
                float s=(t*.86f+i*.259f)%1f;
                float z=s*s;
                float side=i%2==0?1:-1;
                float rail=(45+z*337*.85f)*1.04f*bridgeW/714;
                surface.sprite(Art.SPARK,roadX+side*rail,shore+z*length,
                    8+z*9,13+z*66,-side*38,.5f,.5f,wave(s*3.14159f)*.96f);
            }
        }
        if(!wide){
            draw(Art.CLOUD,-w*.53f-16*wave(t*1.4f),row-66+6*wave(t*2),.82f,-5,.93f);
            draw(Art.CLOUD,w*.56f+16*wave(t*1.4f),row-43+6*wave(t*2+.6f),.82f,5,.96f);
        }
        draw(Art.CLOUD,-w*.5f-25*wave(t*.9f),h+9+7*wave(t*1.6f),1.08f,0,1);
        draw(Art.CLOUD,w*.5f+28*wave(t*.9f),h+21+8*wave(t*1.6f+.8f),1.18f,0,1);
        float titleSize=wide?.95f:Math.min(.975f,h/818);
        draw(Art.TITLE,-cx,logoY-6*enter-18*exit,titleSize-.025f*enter,-1.5f*enter,1);
        glimmer(-cx-130*titleSize,logoY-60*titleSize,.80f,t*5);
        glimmer(-cx+111*titleSize,logoY+45*titleSize,.88f,t*4+2);
        glimmer(-cx+69*titleSize,logoY-98*titleSize,.61f,t*5+4);

        float scale=(wide?.92f:Math.min(.96f,h/800))-.04f*enter+.048f*exit;
        float x=cx+6+4*wave(t*2.7f)-21*enter+35*exit;
        float y=heroY+7*beat+12*enter-14*exit;
        if(!wide)draw(Art.SHADOW,cx,heroY+179*scale,.85f+beat*.06f,0,.92f-exit*.9f);
        float wind=wave(t*8-.45f);
        surface.sprite(Art.SCARF,x-97*scale,y-7*scale,154*scale,79*scale,
            11+9*wind,.92f,.5f,1);
        draw(Art.RIDER,x,y,scale,0,1);
        float blink=moving?clamp(Math.abs((t+.97f)%2.85f-1.69f)*12):1;
        surface.sprite(Art.EYES,x-30*scale,y-65*scale,96*scale,48*scale*(.065f+.935f*blink),
            0,.5f,.5f,1);
        surface.sprite(Art.WING,x-29*scale,y+87*scale,127*scale,91*scale,
            -3+17*wave(t*6.6f-1.15f),.91f,.58f,1);
        glimmer(x-86*scale,y-138*scale,.76f,t*5+1);
        glimmer(x+117*scale,y+96*scale,.63f,t*6+3);
        glimmer(x-144*scale,y+38*scale,.67f,t*5);
        if(moving){
            // Fine glints stream past the rider.
            for(int i=0;i<11;i++){
                float s=(t*.79f+i*.273f)%1f;
                float px=x+(i%2==0?1:-1)*(110+105*s);
                float py=y+26+(i*61)%136+50*s;
                draw(Art.SPARK,px,py,.24f+(i%3)*.10f,0,wave(s*3.14159f)*.8f);
            }
        }
        for(int i=0;i<5;i++){
            float sx=roadX+(i-2)*spacing;
            float fill=clamp(progress*5-i);
            float pop=wave(fill*3.14159f);
            float size=spacing/68;
            float lift=moving?1.5f*wave(t*4-i*.7f):0;
            draw(Art.SHADOW,sx,row+16*size,size*.37f,0,.58f);
            float pieceY=row-11*size-5*pop+lift;
            if(fill<1)draw(IVORY[i],sx,pieceY,size,0,1-fill);
            if(fill>0){
                draw(Art.LIGHT,sx,row-4,size*(1.11f+.4f*pop),0,.87f);
                draw(GOLD[i],sx,pieceY,size*(1+.10f*pop),0,fill);
                glimmer(sx-13,row-20+lift,.46f,t*5+i*2);
            }else if(moving && i==(int)(progress*5)){
                draw(Art.LIGHT,sx,row,size,0,.29f+.19f*wave(t*6));
            }
        }
    }
}
