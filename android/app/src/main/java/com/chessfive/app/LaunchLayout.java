package com.chessfive.app;

/** Artwork coordinates from android/art/render.mjs, cropped without stretching. */
final class LaunchLayout {
    final boolean wide;
    final float scale, centerX, centerY, left, top, width, height, rankX, rankY;

    LaunchLayout(int w, int h) {
        wide = w > 1.08f * h;
        if (wide) {
            // Keep the title and the pieces on opposite sides in landscape.
            scale = Math.max(Math.max(h / 960f, w / 1440f), Math.min(h / 680f, w / 1040f));
            centerX = 0;
            left = -720;
            top = 0;
            width = 1440;
            height = 960;
            rankX = -283;
            rankY = 600;
        } else {
            // A tall phone reveals sky and foreground. A tablet reveals the hills.
            scale = Math.max(h / 1280f, Math.min(w / 480f, h / 864f));
            centerX = 240;
            left = -240;
            top = -160;
            width = 960;
            height = 1280;
            rankX = 240;
            rankY = 685 + .44f * (h / (2 * scale) - 210);
        }
        centerY = 480;
    }
}
