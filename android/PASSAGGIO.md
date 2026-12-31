# ChessFive Android

La versione 1.11.0 ha codice 16 e identificativo com.chessfive.daily. I sorgenti aggiornati sono nel repository Tridon104/OneMove, ramo main. Per modificare l’app usa un account con accesso a quel repository e parti dall’ultima versione di main.

## Primo avvio e livello della sfida

Dopo la verifica dell’età, gli adulti vedono una finestra in primo piano per le scelte privacy ancora da effettuare. Le scelte già registrate restano valide. I giocatori dai 13 ai 17 anni passano direttamente alla scelta del livello, sempre in modalità locale.

La Home permette di cambiare livello. Dopo una risposta o un aiuto il nuovo livello parte il giorno successivo. Tre sfide consecutive allo stesso livello con almeno quattro soluzioni al primo tentativo per ciascuna fanno comparire il suggerimento di salire. La scelta resta al giocatore. I codici da 4 a 8 identificano i cinque livelli nei salvataggi e negli inviti. Conserva gli identificativi e l’ordine dei puzzle per mantenere compatibili archivio e sfide condivise.

## Dove intervenire

- `android/app/src/main` contiene il launcher Android, la gestione audio e AdMob, le risorse e il manifest.
- La scena di avvio è in `android/art/flight.svg` e `android/art/sky.svg`. Dopo una modifica, esegui `node android/art/render.mjs` dalla radice e includi i tre WebP generati in `drawable-nodpi`. In `SkyFlight.java` trovi le coordinate, il movimento e le cinque stelle. `LaunchScreen.java` gestisce avanzamento, accessibilità e riprova. Il simbolo alato appare all’avvio di sistema da Android 12.
- `android/ui/sprites.mjs` genera durante la compilazione le immagini WebP di pezzi, medaglie e paesaggi dai disegni React condivisi. `android/ui/motion.css` regola le transizioni. Verifica le mosse al tocco e con trascinamento dopo aver cambiato la grafica o i gesti.
- `android/ui/samples.mjs` genera gli effetti WAV durante la build. `GameAudio.java` precarica e alterna tre varianti per tocco, navigazione e mossa.
- `android/ui/paint.tsx` e `android/ui/bonus.tsx` contengono il selettore colori e le illustrazioni dei bonus. Le regole dei premi rimangono in `src/lib/video-rewards.ts`.
- `android/ui` contiene l’interfaccia Android, gli stili, la scelta della fascia di età e il generatore degli asset. La build include il gioco nel pacchetto.
- `src/components` e `src/lib` contengono la logica e i componenti condivisi con il sito. Verifica entrambe le versioni quando li modifichi.
- `public/privacy-android.html` e `public/elimina-account.html` sono le pagine pubbliche. Mantieni i sorgenti fuori da public e public_html.

## Flusso di aggiornamento

1. Crea un ramo di lavoro da main. Installa le dipendenze con `npm ci` dalla radice. Usa Node 22, JDK 17 o 21 e Android SDK 36.
2. Esegui `npm test` e `npm run build`. Per Android entra in `android` ed esegui `./gradlew assembleRelease bundleRelease lintRelease`.
3. Dalla radice esegui `node android/ui/age-smoke.mjs`, `node android/ui/first-run-smoke.mjs` e `node android/ui/smoke.mjs`, poi `node android/ui/studio-smoke.mjs` con Playwright e Chromium installati. Verifica anche su Android. Sotto i 13 anni l’accesso è bloccato. Dai 13 ai 17 anni il gioco resta locale, senza invii, account, pubblicità e classifiche online. Solo gli adulti possono accedere alle funzioni online. Il sito resta 18+.
4. Integra su main le modifiche testate. Hostinger riceve in automatico il contenuto del repository. Le modifiche fatte solo nel File Manager di Hostinger non tornano su GitHub e possono andare perse al deploy successivo.
5. Le installazioni Android si aggiornano tramite Google Play. Per una nuova versione incrementa versionCode e versionName in app/build.gradle, ricompila, firma fuori dal repository e carica il bundle sul canale autorizzato. La build predefinita usa AdMob di test.

Non inserire nel repository o nel server web chiavi di firma, password, segreti del server o dati dei giocatori. Per modificare i sorgenti non occorre l’accesso alle chiavi di firma o a Play Console.

## Pico Coach · build 16

Dopo un tentativo con una risposta disponibile, Mostrami riproduce le due mosse. Con movimento ridotto si avanza a mano. Il replay usa una difesa di esempio e non valuta la posizione come un motore. In Profilo → Pico Coach trovi le statistiche per tecnica, gli esercizi suggeriti e, dopo la sfida, la rivincita di ieri se disponibile. Per salvare un puzzle tattico risolto, tocca gli XP. I preferiti che coincidono con una sfida in corso restano nascosti fino al completamento.

Per i controlli usa `npm test`, `node --import tsx scripts/check-alternatives.ts` e, dopo la generazione delle risorse, `node android/ui/coach-smoke.mjs` con Playwright e Chromium disponibili. Il controllo offline cerca matti alternativi in due mosse. Non esclude altre linee vincenti più lunghe.
