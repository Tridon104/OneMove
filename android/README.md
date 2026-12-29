# ChessFive Android 1.1

The Android app loads https://chessfive.com/?app=android in a WebView. A restricted AndroidX message listener accepts only the main frame of https://chessfive.com. External sites open outside the game. Keep installation prompts, Stripe checkout, Adsterra and web rewarded ads disabled inside the app. A URL flag alone cannot invoke the SDK. No paid entitlements are granted by the Android marker.

Version 1.0 used a Trusted Web Activity. Sign in with email before switching to 1.1 because the system browser and WebView use separate guest storage. Accounts sync through the existing API.

## Test build

Use JDK 17 or 21, API 36, Build Tools 35.0.0 and set ANDROID_HOME. From this directory run

```sh
./gradlew assembleRelease bundleRelease lintRelease
```

All default builds use Google's official Android demo app, adaptive banner and rewarded units. They do not generate revenue. Local test consent is stored separately from production. To change it use Settings → AdMob privacy. A device with an outdated WebView may not expose the Android message listener. Update Android System WebView before investigating missing ads.

## Signing

Keep the PKCS12 upload key and its passphrase outside the checkout. Point UPLOAD_KEY at the absolute keystore path. These commands prompt for its password.

```sh
jarsigner -keystore "$UPLOAD_KEY" -signedjar ChessFive.aab app/build/outputs/bundle/release/app-release.aab upload
jarsigner -verify ChessFive.aab
tools="$ANDROID_HOME/build-tools/35.0.0"
"$tools/zipalign" -f -P 16 4 app/build/outputs/apk/release/app-release-unsigned.apk aligned.apk
"$tools/apksigner" sign --ks "$UPLOAD_KEY" --ks-key-alias upload --out ChessFive.apk aligned.apk
"$tools/apksigner" verify --verbose --print-certs ChessFive.apk
```

## Verification

Run the web checks from the repository root against a local production build with Playwright installed. The AdMob test simulates the message channel and blocks external ad requests.

```sh
node scripts/admob-smoke.mjs
node scripts/play-app-smoke.mjs
node scripts/rewards-smoke.mjs
node scripts/ads-smoke.mjs --adsterra
```

On an Android device test consent and revocation, offline startup, sign-in, data export and import, sharing, rotation, back and shortcuts. Check banner removal when a puzzle or Cup round opens, early close and no-fill, one reward per completed ad, the daily cap and ad-free Premium. Check both the test label and the delayed reward after dismissing the full-screen ad. Rewards are granted on the client and are cosmetic or for non-competitive play. No server-side ad verification is configured.

## Before live distribution

- Register com.chessfive.app in AdMob, link the published store entry when possible and verify app-ads.txt using the exact seller line supplied by AdMob. Configure the Google UMP message for this app. Test in each target region. Only enable live IDs after account, inventory and privacy review.
- Set admobApp, admobBanner and admobRewarded in local Gradle properties. Build with -PchessfiveLiveAds=true to explicitly opt in to a production build. Missing or mixed IDs fail configuration. The native consent choice and Google UMP gate SDK initialization.
- Increment versionCode before every new Play upload. Verify Play App Signing. If installing from Play over an APK signed using a different key, sync first and uninstall the direct build if necessary.
- Update the store's ads, advertising ID, privacy, data safety, age and account deletion declarations, covering Google Mobile Ads and all game data. Recheck store screenshots against the installed version.
