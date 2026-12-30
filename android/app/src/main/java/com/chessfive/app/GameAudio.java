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
    private final HashMap<String,Integer> samples = new HashMap<>();
    private final HashSet<Integer> ready = new HashSet<>();
    private final int[] streams = new int[5];
    private int index;
    private boolean active;

    GameAudio(Context context) {
        pool.setOnLoadCompleteListener((p,id,status)->{if(status==0)ready.add(id);});
        for(String name : new String[]{"tap","tab","lift","move","capture","castle","bad","hint","reward","chest"}) {
            try(AssetFileDescriptor file=context.getAssets().openFd("sfx/"+name+".wav")){
                samples.put(name,pool.load(file,1));
            } catch(IOException ignored) {
                // A missing sound must not prevent launch or a move.
            }
        }
    }

    void play(String name) {
        Integer sample=samples.get(name);
        if(!active || sample==null || !ready.contains(sample))return;
        float rate=1f+ThreadLocalRandom.current().nextFloat()*.06f-.03f;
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
