# ChessFive Android 1.17.0

The Android shell opens a signed local React bundle at the ChessFive origin through a WebView request allowlist. It works offline on first launch. Login, score submission, ads and sync require connectivity. The Play bundle and its companion APK use com.chessfive.daily. Legacy direct builds used com.chessfive.app. A locally signed APK may have a different signing certificate from the Play install. Sync guest progress before switching apps. Keep the same signing key and application ID for subsequent Play uploads. Game and puzzle changes require a new APK. Run npm ci in the repository root before starting Gradle. The task bundleGame builds the APK assets from android/ui and the shared components. No Next.js service or production credential is needed for this step. A restricted AndroidX message listener accepts only the main frame of the active origin. Only the adult game can reach the account API and the native ad bridge. External sites open outside the game. Keep installation prompts, Stripe checkout, Adsterra and web rewarded ads disabled inside the app. A URL flag alone cannot invoke the SDK. No paid entitlements are granted by the Android marker.

Version 1.0 used a Trusted Web Activity. Sign in with email before switching to 1.1 because the system browser and WebView use separate guest storage. Accounts sync through the existing API.

## Source and deployment

This directory and the shared code under ../src are one project. See PASSAGGIO.md for the Italian handoff. The launcher uses a local age screen, a local-only game for ages 13–17, and a separate adult game. A blocked selection stays on the age screen. No date of birth is collected. The choice is stored on the device for 365 days. The website stays 18+.

## First launch

Adults choose analytics and AdMob permissions before reaching the game when either choice is missing. Existing choices are preserved. The local game skips this step. Both modes ask for a Daily Five level once and offer changes from Home. Each day uses one band. After the first answer or hint the level is locked for that day. Three consecutive completions with at least four first-try solves each at the same level unlock an optional suggestion, never an automatic promotion. Historical challenges keep their own course.

## Release 31 checks

Use the default test build for both existing test tracks. Upload the signed AAB once to internal testing, then select that same version from the library on the existing closed Alpha track. Keep countries, tester groups and enrollment unchanged. Review the publishing overview before submitting. Billing eligibility still depends on the server test allowlist and Play license testing.

On a device installed from Play, open an invitation from messaging with the app closed and again while playing. Only /sfida and /gruppo should open the game. A game in progress takes precedence. Web fallback keeps the fragment. Check the association with `adb shell pm get-app-links com.chessfive.daily`. The app-links certificate is the Play signing certificate.

On an adult test account, try the optional Settings checks for a local reminder, a non-fatal Crashlytics test and the chessfive_test event. Confirm the results on the device and in Firebase. Check opt-out separately. A local reminder does not test remote FCM delivery.

The separate live-ads candidate uses code 32. Keep it offline until production is approved, the store association and consent flow are confirmed and billing is ready. Building it never authorizes production rollout.

## Test build

Use JDK 17 or 21, API 36, Build Tools 35.0.0 and set ANDROID_HOME. From this directory run

```sh
./gradlew assembleRelease bundleRelease lintRelease
```

All default builds use Google's official Android demo app, fixed 320×50 banner and rewarded units. They do not generate revenue. Local test consent is stored separately from production. To change it use Settings → AdMob privacy. A device with an outdated WebView may not expose the Android message listener. Update Android System WebView before investigating missing ads.

## In-content banner

The WebView sends bounds for one reserved space after a demo banner loads. The Android AdView follows this space as the document or a sheet scrolls. A banner appears only when the entire creative fits clear of other controls. Home places it between the daily challenge and Explore. Cup, Archive, Learn and the daily, Rush and lesson results have their own slots. The bottom navigation has no ad footer. Check scrolling, tab switches, opening and dismissing sheets, keyboard, gestures, ad failure and resizing on a physical device.

The Android scroll callback tracks the banner during document scrolling. The game sends layout updates for sheet movement, size changes and visibility changes. When profiling, scroll through Home and switch between Cup, Friends and Profile. Check that the navigation stays mounted and there are no repeated storage writes during the gesture.

## Sound effects

The offline build generates ten short original WAV effects in android/ui/samples.mjs and packages them uncompressed. GameAudio preloads them through Android SoundPool. Play a move using both tap and drag, then test a capture and castling. Verify one sound per action, silence after muting in Settings and no playback while the app is in the background. The browser smoke test verifies the messages. Listen on a physical Android device to check latency, volume and speaker playback.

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

## Motion and rendering

The build renders shared React artwork into local WebP sheets for the pieces and medals, plus backgrounds at both landscape breakpoints. Keep the filenames in `sprites.mjs` and the asset allowlist in `Launcher.java` in sync. The website keeps its inline SVGs.

The board updates its dragging layer at most once per display frame. Android retains cells by screen position, even when the next puzzle reverses the board. The motion smoke test checks cancellation, landing, legal highlights, reuse and reduced motion. On Android 15 and later the app requests a high frame rate for active WebView rendering when animations are enabled. Android controls the actual refresh rate.

For physical checks, record a system trace on a 60 Hz device and a high refresh device. Open Profile, scroll through Collection, switch tabs, then play five puzzles with taps and drags. Check FrameTimeline for delayed frames, including after switching sides and with a test banner loaded. Run the same route with reduced motion enabled.

## Verification

Run the web checks from the repository root against a local production build with Playwright installed. The AdMob test simulates the message channel and blocks external ad requests.

```sh
node android/ui/build.mjs
node android/art/render.mjs
javac -encoding UTF-8 -d android/build android/app/src/main/java/com/chessfive/app/LaunchLayout.java android/art/LaunchLayoutTest.java
java -cp android/build com.chessfive.app.LaunchLayoutTest
node android/ui/smoke.mjs
node android/ui/age-smoke.mjs
node android/ui/first-run-smoke.mjs
node android/ui/studio-smoke.mjs
node android/ui/tiles-smoke.mjs
node android/ui/motion-smoke.mjs
node scripts/admob-smoke.mjs
node scripts/play-app-smoke.mjs
node scripts/rewards-smoke.mjs
node scripts/ads-smoke.mjs --adsterra
```

On an Android device test consent and revocation, offline startup, sign-in, data export and import, sharing, rotation, back and shortcuts. Check banner removal when a puzzle or Cup round opens, early close and no-fill, one reward per completed ad, the daily cap and ad-free Premium. Check both the test label and the delayed reward after dismissing the full-screen ad. Rewards are granted on the client and are cosmetic or for non-competitive play. No server-side ad verification is configured.

## Before live distribution

- Register com.chessfive.daily in AdMob, link the published store entry when possible and verify app-ads.txt using the exact seller line supplied by AdMob. Configure the Google UMP message for this app. Test in each target region. Only enable live IDs after account, inventory and privacy review.
- The public AdMob identifiers are in app/build.gradle. Put the Android Firebase client configuration for com.chessfive.daily in app/google-services.json (ignored by Git). The release build enables Analytics only with that file and adult opt-in. Build with -PchessfiveLiveAds=true to explicitly opt in to a production build. Missing or mixed IDs fail configuration. The native consent choice and Google UMP gate SDK initialization.
- Increment versionCode before every new Play upload. Verify Play App Signing. If installing from Play over an APK signed using a different key, sync first and uninstall the direct build if necessary.
- Update the store's ads, advertising ID, privacy, data safety, age and account deletion declarations, covering Google Mobile Ads and all game data. Recheck store screenshots against the installed version.
