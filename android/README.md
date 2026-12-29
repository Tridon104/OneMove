# ChessFive Android

This Trusted Web Activity runs the production game at https://chessfive.com/?app=android using a compatible browser. The game and API remain on Hostinger. The tab marker hides web billing, advertising and install prompts. Existing membership is checked through the normal account API. This marker grants no paid entitlements. Avoid passing it in public share links.

## Build and sign

Use JDK 17 or 21, the Android SDK for API 36 and Build Tools 35.0.0. Set ANDROID_HOME and run the following in this directory.

```sh
./gradlew assembleRelease bundleRelease lintRelease
```

Sign the bundle with the existing upload key. Keep the keystore and passphrase outside the checkout. The commands prompt for the password. Set UPLOAD_KEY to the absolute path of the private PKCS12 keystore.

```sh
jarsigner -keystore "$UPLOAD_KEY" -signedjar ChessFive.aab app/build/outputs/bundle/release/app-release.aab upload
jarsigner -verify ChessFive.aab
tools="$ANDROID_HOME/build-tools/35.0.0"
"$tools/zipalign" -f -P 16 4 app/build/outputs/apk/release/app-release-unsigned.apk aligned.apk
"$tools/apksigner" sign --ks "$UPLOAD_KEY" --ks-key-alias upload --out ChessFive.apk aligned.apk
"$tools/apksigner" verify --verbose --print-certs ChessFive.apk
```

## Internal testing

- Increment versionCode before every new Play upload. The package name is com.chessfive.app.
- Use Play App Signing. Add the SHA-256 from the **app signing certificate** in Play Console to the existing fingerprints in `public/.well-known/assetlinks.json`. Keep the upload certificate for direct APK testing. Verify the public response is HTTP 200, application/json, with no redirects.
- The direct APK and Play builds can have different certificates. Sync progress and uninstall the direct build before testing the Play build if signatures differ. A browser toolbar indicates failed domain verification or an incompatible browser.
- Test first launch, launcher shortcuts, back, rotation, account sync and offline restart on a physical Android device. Check all account, privacy and deletion paths. Review the store listing and data safety disclosures against actual production behavior before distribution.
- Web tests from the repository root, against a local production server, use `node scripts/play-app-smoke.mjs` and `node --import tsx scripts/recap-smoke.mjs`.
