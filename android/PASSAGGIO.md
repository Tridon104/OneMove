# ChessFive Android

La versione 1.13.0 ha codice 19 e identificativo com.chessfive.daily. I sorgenti aggiornati sono nel repository Tridon104/OneMove, ramo main. Per modificare l’app usa un account con accesso a quel repository e parti dall’ultima versione di main.

## Build 19 · test interno

- Usa il file Android di Firebase per com.chessfive.daily in `android/app/google-services.json`. Git lo ignora. Il file è necessario per misurare gli eventi Firebase e per compilare una versione con annunci reali. I dati del servizio di verifica acquisti restano sul server.
- Le build standard contengono le unità dimostrative di Google. Tieni gli annunci reali fuori dai test. Per il lancio incrementa il codice versione, verifica lo stato del publisher e dell’app in AdMob e compila con `-PchessfiveLiveAds=true`.
- Il gioco locale 13–17 non ha accesso al canale delle statistiche. Su Android gli adulti possono scegliere se attivare Analytics. Controlla in GA4 `first_move`, `first_solve`, `first_daily_complete`, `played_d1`, `played_d7`, `play_checkout_start` e `premium_activated`. Verifica i ricavi in Play. Non sommare attivazioni ed eventi di acquisto automatici.
- Per la prova di licenza usa `PLAY_BILLING_LICENSE_TESTER` con il solo Gmail del tester oppure il suo digest SHA-256 esadecimale in minuscolo. Su Hostinger il digest può essere salvato in `hbuilds/config/chessfive-license.key` (64 caratteri senza a capo, permessi 600). Le credenziali sono `chessfive-service.json` e `chessfive-receipts.key` nella stessa directory con permessi 600. Mantieni separati i backup. Rinnova il certificato del servizio prima del 30 dicembre 2028.
- Verifica che `/api/status` riporti `playLicenseTest=true` e `playBilling=false`. Usa il medesimo account sia nello store sia nel gioco. Se non appare la carta di prova di Google interrompi il flusso. Il server accetta solo ricevute di prova durante questa fase. Dopo il collaudo rimuovi il filtro e il file del tester prima di passare alla vendita. Il flag esplicito `PLAY_BILLING_ENABLED=false` disabilita entrambe le modalità.

## Primo avvio e livello della sfida

Dopo la verifica dell’età, gli adulti vedono una finestra in primo piano per le scelte privacy ancora da effettuare. Le scelte già registrate restano valide. I giocatori dai 13 ai 17 anni passano direttamente alla scelta del livello, sempre in modalità locale.

La Home permette di cambiare livello. Dopo una risposta o un aiuto il nuovo livello parte il giorno successivo. Tre sfide consecutive allo stesso livello con almeno quattro soluzioni al primo tentativo per ciascuna fanno comparire il suggerimento di salire. La scelta resta al giocatore. I codici da 4 a 8 identificano le preferenze e i set storici, quelli da 9 a 13 i set annuali. Conserva gli identificativi e l’ordine dei puzzle per mantenere compatibili archivio e sfide condivise.

## Dove intervenire

- `android/app/src/main` contiene il launcher Android, la gestione audio e AdMob, le risorse e il manifest.
- La schermata di avvio riprende Pico e la torre della Home. Per modificare la scena parti da `strategy.svg`, `valley.svg`, `rank.svg` e `wordmark.svg` in `android/art`. Esegui `node android/art/render.mjs` dalla radice per generare le due composizioni, l’icona di avvio e i cinque pezzi in `drawable-nodpi`.
- La scritta usa Fredoka, incluso nel pacchetto Android. Per aggiornare il carattere dal pacchetto web usa `python3 android/art/type.py` con fontTools e Brotli. La licenza si trova in `android/app/src/main/res/raw/fredoka_license.txt`.
- `LaunchLayout.java` calcola il ritaglio in base alle dimensioni dello schermo. `LaunchScreen.java` carica la scena in un thread separato e illumina i pezzi in base al caricamento della WebView. Il primo fotogramma del gioco completa la sequenza.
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

## Build 17 · nuova stagione e allenamento

I cinque percorsi annuali contengono ciascuno 1.825 posizioni da partite reali. Il livello iniziale proposto è Base, da 0 a 799. Il numero indica la difficoltà del puzzle su Lichess. Non misura la forza del giocatore. La scelta resta modificabile. Il sito mantiene anche la modalità mista per chi non ha mai scelto il livello.

Le posizioni vengono dal [database Lichess](https://database.lichess.org/#puzzles) con licenza CC0. La selezione considera rating, affidabilità, popolarità, tipo di tattica e differenza tra le prime mosse valutate da Stockfish. Il secondo passaggio ha esaminato le posizioni diverse dal matto in una con 11.000 nodi, fino a 48.000 nei casi dubbi. Le risposte illustrative hanno una ricerca più breve. Il controllo approfondito verifica anche le difese che concedono matto alla mossa successiva. Le valutazioni a ricerca limitata non provano l’unicità di ogni variante lunga.

Esegui dalla radice con python-chess installato.

```sh
python3 scripts/verify-tactics.py
python3 scripts/verify-year.py --deep
npm test
```

Conserva l’ordine di ogni gruppo in `src/lib/year-bank.ts`. Un nuovo ordinamento richiede codici separati per non alterare i salvataggi. La rivincita di ieri assegna 10 XP extra una volta, senza modificare il risultato. Sono gratuiti il ripasso, le spiegazioni e tre esercizi mirati al giorno. I promemoria usano la pianificazione esistente, richiedono adesione e propongono il matto in due solo quando presente tra i puzzle rimasti.

## Attivazione di Google Play Billing

La build include la libreria Play Billing 8.3.0. Il pagamento è disabilitato finché manca la configurazione. Il gioco locale per minorenni non espone il canale acquisti. Per i clienti web rimane disponibile il riconoscimento del piano Stripe tramite account.

1. In Play Console per `com.chessfive.daily` crea l’abbonamento `chessfive_premium` e un piano base `monthly` con rinnovo mensile automatico a 2,99 € in Italia. Il pulsante usa il prezzo localizzato fornito da Play. Non è previsto un piano annuale.
2. Aggiorna le dichiarazioni sui beni digitali, la sicurezza dei dati e l’informativa prima dell’attivazione. Configura un tester con licenza e una versione nel canale interno.
3. Abilita Google Play Android Developer API nel progetto Google Cloud. Concedi all’account di servizio i permessi di lettura degli acquisti e gestione degli abbonamenti per la sola app. Salva il JSON sul server fuori dalla radice pubblica e indica il percorso assoluto in `PLAY_SERVICE_ACCOUNT_FILE`. In un altro file privato metti una chiave casuale stabile di 32 byte in esadecimale e imposta `PLAY_TOKEN_KEY_FILE`. Conserva una copia protetta della chiave. Non usare la chiave di firma dell’app.
4. Solo quando pronto imposta `PLAY_BILLING_ENABLED=true` sul server e riavvia. Testa prima con Play e pagamenti di prova. Conferma acquisto, ripristino, annullamento, scadenza, ricezione in sospeso e cambio account. Se una transazione è rimasta in sospeso riapri Premium e usa Ripristina acquisti dopo il pagamento.
5. Il server consulta subscriptionsv2, verifica prodotto, piano, ID pseudonimo, stato e scadenza, poi conferma la ricezione a Google. Ricontrolla ai successivi accessi con cache fino a 15 minuti. Non ci sono notifiche in tempo reale da Google. Il report incassi Stripe non include le liquidazioni di Play. Per il test simulato esegui `node android/ui/pass-smoke.mjs` dopo la generazione delle risorse.
