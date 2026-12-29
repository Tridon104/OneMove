package com.chessfive.app;

import android.net.Uri;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Only launch the game origin, including when started by another app. */
public final class Launcher extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri.Builder game = Uri.parse("https://chessfive.com/?app=android").buildUpon();
        String action = getIntent().getAction();
        if ("com.chessfive.app.DAILY".equals(action)) game.appendQueryParameter("start", "daily");
        if ("com.chessfive.app.CUP".equals(action)) game.appendQueryParameter("view", "cup");
        if ("com.chessfive.app.LEARN".equals(action)) game.appendQueryParameter("view", "chapters");
        return game.build();
    }
}
