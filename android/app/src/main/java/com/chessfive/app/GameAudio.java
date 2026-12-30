package com.chessfive.app;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.SoundPool;
import java.io.IOException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.concurrent.ThreadLocalRandom;

/** Preloaded, short game effects. Only the names below may cross the bridge. */
final class GameAudio {
    private final SoundPool pool = new SoundPool.Builder()
        .setMaxStreams(5)
        .setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_GAME)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        .build();
    private final HashMap<String,int[]> samples = new HashMap<>();
    private final HashSet<Integer> ready = new HashSet<>();
    private final int[] streams = new int[5];
    private int index;
    private int lastSample;
    private boolean active;

    GameAudio(Context context) {
        pool.setOnLoadCompleteListener((p,id,status)->{if(status==0)ready.add(id);});
        for(String name : new String[]{"tap","tab","lift","move","capture","castle","bad","hint","reward","chest"}) {
            int count=("tap".equals(name)||"tab".equals(name)||"move".equals(name)) ? 3 : 1;
            int[] variations=new int[count];
            for(int i=0;i<count;i++){
                String suffix=i==0?"":Integer.toString(i+1);
                try(AssetFileDescriptor file=context.getAssets().openFd("sfx/"+name+suffix+".wav")){
                    variations[i]=pool.load(file,1);
                } catch(IOException ignored) {
                    // A missing sound must not prevent launch or a move.
                }
            }
            samples.put(name,variations);
        }
    }

    void play(String name) {
        int[] choices=samples.get(name);
        if(!active || choices==null)return;
        ThreadLocalRandom rng=ThreadLocalRandom.current();
        int start=rng.nextInt(choices.length);
        int sample=0;
        for(int i=0;i<choices.length;i++){
            int candidate=choices[(start+i)%choices.length];
            if(!ready.contains(candidate))continue;
            sample=candidate;
            if(sample!=lastSample)break;
        }
        if(sample==0)return;
        lastSample=sample;
        float rate=.985f+rng.nextFloat()*.03f;
        streams[index]=pool.play(sample,1f,1f,1,0,rate);
        index=(index+1)%streams.length;
    }

    void resume() { active=true; }
    void pause() {
        active=false;
        for(int stream:streams)if(stream!=0)pool.stop(stream);
    }
    void destroy() { active=false;pool.release(); }
}
