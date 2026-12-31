package com.chessfive.app;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

// Data-only template. Never display arbitrary links or text from a remote message.
public final class PicoMessages extends FirebaseMessagingService {
    @Override public void onMessageReceived(RemoteMessage message){
        if(("/topics/"+GameServices.topic()).equals(message.getFrom())&&"coach".equals(message.getData().get("kind")))
            getMainExecutorCompat();
    }
    private void getMainExecutorCompat(){
        new android.os.Handler(getMainLooper()).post(()->GameServices.show(this,true));
    }
}
