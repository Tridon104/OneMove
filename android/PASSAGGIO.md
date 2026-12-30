# ChessFive Android

La versione 1.6.2 ha codice 10 e identificativo com.chessfive.daily. I sorgenti aggiornati sono nel repository Tridon104/OneMove, ramo main. Per modificare l’app usa un account con accesso a quel repository e parti dall’ultima versione di main.

## Dove intervenire

- `android/app/src/main` contiene il launcher Android, la gestione audio e AdMob, le risorse e il manifest.
- `android/art/crown-lake.svg` è il disegno di avvio. Per aggiornarlo esegui `node android/art/render.mjs` dalla radice e includi nel commit entrambi i WebP generati in `drawable-nodpi`. La barra e le scintille sono disegnate da `LaunchScreen.java`.
- `android/ui/samples.mjs` genera gli effetti WAV durante la build. `GameAudio.java` precarica e alterna tre varianti per tocco, navigazione e mossa.
- `android/ui/paint.tsx` e `android/ui/bonus.tsx` contengono il selettore colori e le illustrazioni dei bonus. Le regole dei premi rimangono in `src/lib/video-rewards.ts`.
- `android/ui` contiene l’interfaccia Android, gli stili, la scelta della fascia di età e il generatore degli asset. La build include il gioco nel pacchetto.
- `src/components` e `src/lib` contengono la logica e i componenti condivisi con il sito. Verifica entrambe le versioni quando li modifichi.
- `public/privacy-android.html` e `public/elimina-account.html` sono le pagine pubbliche. Mantieni i sorgenti fuori da public e public_html.

## Flusso di aggiornamento

1. Crea un ramo di lavoro da main. Installa le dipendenze con `npm ci` dalla radice. Usa Node 22, JDK 17 o 21 e Android SDK 36.
2. Esegui `npm test` e `npm run build`. Per Android entra in `android` ed esegui `./gradlew assembleRelease bundleRelease lintRelease`.
3. Dalla radice esegui `node android/ui/age-smoke.mjs` e `node android/ui/smoke.mjs`, poi `node android/ui/studio-smoke.mjs` con Playwright e Chromium installati. Verifica anche su Android. Sotto i 13 anni l’accesso è bloccato. Dai 13 ai 17 anni il gioco resta locale, senza invii, account, pubblicità e classifiche online. Solo gli adulti possono accedere alle funzioni online. Il sito resta 18+.
4. Integra su main le modifiche testate. Hostinger riceve in automatico il contenuto del repository. Le modifiche fatte solo nel File Manager di Hostinger non tornano su GitHub e possono andare perse al deploy successivo.
5. Le installazioni Android si aggiornano tramite Google Play. Per una nuova versione incrementa versionCode e versionName in app/build.gradle, ricompila, firma fuori dal repository e carica il bundle sul canale autorizzato. La build predefinita usa AdMob di test.

Non inserire nel repository o nel server web chiavi di firma, password, segreti del server o dati dei giocatori. Per modificare i sorgenti non occorre l’accesso alle chiavi di firma o a Play Console.
