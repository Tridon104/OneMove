# ChessFive su Hostinger

## Prima di attivare gli account

Il sito resta giocabile senza configurazione email. Usare un ambiente di prova con un database separato e caselle di test. Non inserire segreti nel repository, in variabili NEXT_PUBLIC o nelle richieste dell’assistenza.

1. In hPanel verificare Node.js 22, build npm run build, avvio npm start e dominio HTTPS chessfive.com. Conservare una copia del database prima di ogni migrazione. Il file predefinito onemove-cup.db nella directory di deploy potrebbe essere sostituito al prossimo rilascio.
2. Configurare TURSO_DATABASE_URL. Per un solo processo su Hostinger si può usare un percorso SQLite assoluto file:/percorso/persistente/chessfive.db fuori dalla directory pubblica e dai deploy. Verificarne persistenza e permessi. Con più processi usare libSQL condiviso e TURSO_AUTH_TOKEN. Prima di cambiare DB, trasferire i dati già presenti e confrontare il numero di righe di cup_best, cup_profile e cup_group. Fare una prova di ripristino.
3. Creare le caselle sul dominio. Verificare SPF, DKIM, DMARC, consegna e ricezione. Impostare APP_ORIGIN=https://chessfive.com (oppure https://staging.chessfive.com per le prove), SMTP_HOST, SMTP_PORT (465 TLS o 587 STARTTLS), SMTP_USER, SMTP_PASS e MAIL_FROM con il mittente verificato sul dominio. Impostare ACCOUNTS_ENABLED=true solo dopo le prove di persistenza, revisione privacy e recapiti operativi. Ricostruire e riavviare.
4. Per i promemoria impostare CRON_SECRET con un segreto casuale di almeno 32 caratteri. Usare un processo pianificato sicuro che ogni 10 minuti chiami POST /api/reminders con Authorization Bearer. Evitare segreti nelle URL e nei log. Fino a 25 invii per esecuzione. Controllare i fallimenti SMTP. Ogni invio viene prenotato una sola volta al giorno UTC per evitare doppioni.
5. Provare due dispositivi, richiesta e conferma nello stesso browser entro 15 minuti, link scaduto, secondo accesso, partita offline e riconnessione, esportazione, uscita, disiscrizione ed eliminazione. Controllare i messaggi nella casella e lo stato del DB.

## Posta con Hostinger Mail API

In alternativa a SMTP, configurare MAILBOX_ID con l’identificativo della sola casella mittente, MAIL_FROM con il suo indirizzo e MAIL_API_TOKEN_FILE con il percorso assoluto del file privato. Il file contiene una riga MAIL_API_TOKEN= seguita dal token, senza spazi o virgolette. Usare permessi 600 in una directory 700 fuori dal sito. Non pubblicare il file. Creare un token limitato a questa casella, controllarne gli accessi e revocarlo quando non serve più. Il token del servizio Mail consente anche la lettura, ma il gioco usa solo l’API di invio. Se MAILBOX_ID è impostato non viene tentato SMTP. Aggiornare il file in modo atomico per ruotare il token.

Il piano di prova prevede 100 destinatari in 24 ore. L’app prenota un massimo di 95 invii in una finestra mobile di 24 ore e sospende i promemoria dopo i primi 40 invii complessivi. I tentativi falliti sono inclusi per prudenza. La quota effettiva comprende anche gli invii manuali della casella, che l’app non vede. Prima delle campagne controllare la disponibilità e le regole del piano. Per verificare l’attivazione controllare /api/cup/account e provare il link dalla stessa istanza del browser che lo ha richiesto.

## Chiavi e deploy automatico

Per tenere le chiavi sul server si possono usare ADMIN_SECRET_FILE e CRON_SECRET_FILE al posto di ADMIN_SECRET e CRON_SECRET. In hPanel indicare percorsi assoluti di file privati fuori dal sito, dal repository e da hbuilds. Creare due chiavi casuali distinte di almeno 32 caratteri, file con permessi 600 e cartella 700. Se il percorso è configurato, la chiave viene letta a ogni uso. Un file assente, condiviso, troppo corto o un link simbolico disabilita quell’accesso anche se la vecchia variabile è ancora presente. Per ruotare una chiave sostituire il file in modo atomico. Non inviare chiavi in chat o negli URL.

Prima di ogni modifica alle variabili in hPanel conservare i percorsi esistenti. Il connettore può sostituire l’intero insieme e restituisce valori mascherati. Dopo ogni deploy controllare che /api/status riporti healthy e reports attivi, che il pannello /admin mostri i conteggi precedenti e che un accesso senza chiave riceva HTTP 403. Prima di attivare SMTP verificare anche la consegna e la ricezione su un dominio di prova.

## Avvio a freddo su Hostinger

Quando Node parte in domains/chessfive.com/hbuilds/versions/<versione>/nodejs o tramite current/nodejs, il server integra le variabili mancanti dalla configurazione privata hbuilds/config/.env gestita da hPanel. Importa solo le chiavi previste per ChessFive. Verificare che il file sia privato (600) e che il database SQLite sia già presente su un percorso assoluto. Se manca il database i servizi online si fermano per evitare di ricreare una classifica vuota. Prima di cambiare piattaforma, percorso o tipo di database, aggiornare e provare questo controllo.

Dopo un riavvio controllare insieme /api/status (healthy e reports), /api/cup/account (enabled e reminders) e i conteggi sul pannello privato. Verificare anche la presenza delle pianificazioni in hPanel. Una risposta HTTP 200 da sola non conferma che il database sia quello corretto.

## Passaggio di dominio

Il dominio principale è https://chessfive.com. La variante www reindirizza temporaneamente le pagine del gioco a questo indirizzo per evitare di separare cookie e salvataggi. Se hai giocato su www usa https://www.chessfive.com/recupera.html.

Se il vecchio sito non parte, pubblicare il file autonomo public/recupera.html come https://laparola.pro/recupera.html su hosting statico con HTTPS. Consentire quella pagina anche durante un redirect. Aprirla nello stesso browser e sullo stesso dominio esatto della partita originale. Il file scarica il salvataggio senza inviarlo in rete. Non può leggere i dati da un altro dominio o recuperare dati già cancellati.

Su laparola.pro lasciare il gioco raggiungibile per esportare i progressi dalle impostazioni. Importare il file su chessfive.com. I dati del browser e i cookie non attraversano i domini. Il file importa progressi personali e lezioni, mai punteggi ufficiali o appartenenza ai gruppi. Conservare i codici di invito in privato. Attivare il redirect permanente solo dopo la finestra di migrazione.

Gli XP giornalieri si uniscono per data. Per attività sovrapposte senza registro storico si conserva il saldo non giornaliero più alto. Il consenso alle statistiche e le preferenze del dispositivo restano locali. La partita aperta non si trasferisce. Al primo accesso un nuovo account acquisisce l’identità Coppa del browser. Un account già esistente conserva la propria identità competitiva.

## Privacy e assistenza

Prima dell’apertura pubblica validare finalità, basi giuridiche, fornitori effettivi, eventuali trasferimenti internazionali, registri dei consensi, tempi di conservazione, destinatari minorenni e condizioni con il consulente. Le pagine sono testi tecnici da revisionare. Non pubblicare contatti personali o dati fittizi.

- PRIVACY_EMAIL, SUPPORT_EMAIL e MAIL_FROM richiedono indirizzi operativi sul dominio chessfive.com. OPERATOR_PUBLIC_NAME è l’identità da pubblicare. SUPPORT_HOURS è un tempo di risposta realmente sostenibile. DB_PROVIDER_PUBLIC_NAME identifica il fornitore effettivo se esterno. Usare MINIMUM_AGE=18, TERMS_LAW=IT e SUPPORT_HOURS=48 per le condizioni confermate dal gestore e la loro traduzione inglese. L’avviso di età non verifica l’identità. SERVICE_NOTICE mostra un avviso in home.
- ADMIN_SECRET abilita /admin con una chiave indipendente di almeno 32 caratteri. Usare HTTPS. Nessuna chiave va messa nei link. I moduli di segnalazione richiedono anche il database esplicito. La pagina consente di consultare i conteggi, eliminare le segnalazioni e bloccare nickname dopo verifica umana. Tenere disattivata la presenza live durante la beta.
- Ogni giorno chiamare POST /api/maintenance con Authorization Bearer e CRON_SECRET. Verificare che il job abbia successo. Cancella ticket, sessioni e link scaduti, segnalazioni oltre 30 giorni, risultati oltre 31 giorni, aggregati oltre 180 giorni e gruppi senza membri. La cancellazione dell’account elimina i dati attivi. Prevedere anche scadenza dei backup e applicazione delle cancellazioni in caso di ripristino.
- Verificare marchio e omonimie, handle social, licenze, fiscalità e trattamento dei minori. Il file ads.txt serve alla verifica. Prima di attivare gli annunci attendere l’approvazione e configurare una CMP certificata, aggiornando informative e preferenze. Non ci sono tag di terze parti. Qualunque futuro annuncio va testato sotto il risultato, a spazio riservato e fuori dal gioco a tempo.

## Beta e campagne

Usare /gioca e /play. Per due settimane raccogliere prima dati organici. Per esempio usare /gioca?utm_source=instagram&utm_medium=organic&utm_campaign=beta. Le sole etichette ammesse sono definite in src/lib/campaign.ts. Non inserire email o ID. I visitatori senza consenso non sono conteggiati. I dati sono riferiti al browser, possono essere incompleti, non costituiscono una contabilità pubblicitaria.

- Controllare ogni giorno /admin, segnalazioni, prima mossa, completamenti, ritorni D1 e D7, inviti, condivisioni e gruppi. Attendere la maturazione delle coorti. D30 richiede almeno un mese.
- Esempi di test dopo la beta. Per Meta usare /gioca?utm_source=meta&utm_medium=paid&utm_campaign=unique con un matto in una. Per TikTok usare /gioca?utm_source=tiktok&utm_medium=video&utm_campaign=five con cinque posizioni. Per la ricerca usare /gioca?utm_source=google&utm_medium=cpc&utm_campaign=friends con un invito al gruppo.
- Dividere la spesa della campagna per i completamenti iniziali seguiti da ritorno D1 nella stessa coorte. Confrontare con il margine atteso per utente. Non aumentare la spesa in assenza di un ritorno misurato.
- I dati sulle condivisioni indicano l’avvio di WhatsApp o l’esito di copia e condivisione nativa. Non dimostrano la consegna. Per un conteggio delle impression pubblicitarie servirà il fornitore scelto.

## Incidenti

Verificare /api/status, /api/version e un’apertura della sfida. In caso di problemi mettere SERVICE_NOTICE, sospendere le campagne, preservare il DB e ripubblicare l’ultimo commit verificato da Hostinger. Per un quesito contestato registrare ID, data UTC, posizione e variante. Verificare la prima mossa e le alternative con un secondo controllo motore. Conservare i record storici e gli inviti. Correggere una variante in modo compatibile sia nel verificatore client sia nel server e aggiungere un test. Non riscrivere il calendario in corso né cancellare le serie. Rivalutare manualmente gli impatti sui risultati perché il server non conserva le singole mosse di Coppa.

## Controlli operativi

- Con Node 22.13+ e SQLite locale, impostare TURSO_DATABASE_URL e CF_BACKUP_DIR (cartella privata assoluta, esterna alla web root) ed eseguire `node scripts/backup.mjs` ogni notte e prima dei rilasci. Il comando produce una nuova copia coerente e ne verifica l’integrità. Conservare una copia cifrata fuori dal server, limitare accesso e conservazione. Il comando non cancella vecchie copie. Per libSQL remoto usare snapshot del fornitore e provarne il ripristino in staging.
- Su GitHub Actions eseguire ChessFive availability manualmente. Il controllo è attivo sul repository pubblico originale. Per sospenderlo impostare la variabile CHESSFIVE_MONITOR a false. Su un repository privato serve attivarlo esplicitamente con true dopo aver verificato il piano. Il controllo interroga le pagine pubbliche, versione e database. La frequenza richiesta è ogni 15 minuti, soggetta ai ritardi del servizio. Verificare chi riceve gli avvisi.
- Prima della campagna provare il gioco su dispositivi fisici, in particolare Safari iOS e Chrome Android di fascia bassa. Controllare tap, trascinamento, voce, rete lenta, perdita di connessione a metà sfida, ripresa dopo mezzanotte UTC e orario delle email dopo un cambio di ora legale. Il server di prova deve usare un database diverso da quello di produzione. Non utilizzare il database reale per i test.

### Acquisizione 1.3.14

- /gioca (IT) e /play (EN) propongono un matto di prova. Il pulsante della sfida funziona anche senza risolverlo.
- Esempio A — /gioca?utm_source=instagram&utm_medium=paid&utm_campaign=launch&utm_content=reel-a
- Per abitudine e amici sostituire reel-a con reel-b e reel-c. La fonte viene fissata al primo consenso del browser. I click ID non entrano nei conteggi. Usare nuove etichette solo dopo aver aggiornato la lista in src/lib/campaign.ts.
- In /admin filtrare per etichetta e date UTC di adesione. Inserire la spesa della selezione, che non viene memorizzata. I costi sono stime sul campione consenziente, non dati di fatturazione. Per D1/7/30 attendere la fine del relativo giorno UTC e filtrare solo coorti successive al rilascio. Una mossa legale in partita o Coppa conta anche se errata. Demo e semplice apertura non contano come ritorno in gioco.

### Meta Conversions API facoltativa

Disattivata per impostazione predefinita. Prima di attivarla verificare l'informativa con il titolare e il consulente privacy, inclusi destinatari, trasferimenti e conservazione. Il consenso statistiche da solo non abilita Meta. La revoca interrompe invii futuri.

1. Configurare lato server APP_ORIGIN=https://chessfive.com, META_DATASET_ID e META_ACCESS_TOKEN_FILE (file privato contenente solo il token) oppure META_ACCESS_TOKEN. Configurare META_IP_HEADER solo se il proxy fidato sovrascrive sempre quel campo con un unico indirizzo client e l'origine non è esposta direttamente. Altrimenti lasciare spento.
2. Impostare META_TEST_EVENT_CODE da Gestione eventi e NEXT_PUBLIC_META_CONVERSIONS=true durante build ed esecuzione. Ricostruire. Provare rifiuto, solo statistiche, consenso separato e revoca. Verificare DemoSolved, FirstDailyComplete, CompleteRegistration, ReturnedToPlayD1, DailyCompletedD1, DailyCompletedD7 e Purchase (solo ritorno dopo pagamento live verificato, con consenso invariato nella stessa scheda) negli eventi di test prima di togliere il codice di test. Non c'è un pixel browser da deduplicare.
3. Il server comunica IP, user agent, orario, evento e percorso senza query o frammenti. Nessun identificativo di click, codice, nickname o email. L'attribuzione Meta può essere parziale. Le metriche interne continuano anche in caso di indisponibilità del fornitore.

### Promemoria di rientro

Il job esistente esegue il controllo ogni dieci minuti. Serve un account con scelta esplicita, data del consenso, orario e link di disiscrizione attivo. Chi ha finito ieri e non ha ancora iniziato la sfida di oggi riceve il messaggio di rientro al posto del promemoria ordinario. La verifica si basa sull’ultima sincronizzazione, con data di gioco UTC e orario nel fuso scelto. Chi ha già finito oggi viene escluso. Nessun recupero automatico di invii falliti o oltre quota. Verificare la disponibilità in /admin prima di aumentare il traffico.

Il link di rientro usa gli stessi parametri di campagna per tutti. Con il consenso alle statistiche si contano la visita dal link, una mossa legale e il completamento. Sono azioni del browser, non una conferma di consegna o apertura del messaggio. Nessun pixel nelle email.

### Monetizzazione con AdSense

L’integrazione è spenta per impostazione predefinita. Impostare le variabili pubbliche di build solo sul dominio approvato. Non servono password o token del circuito.

1. Per chessfive.com il codice pubblico ca-pub-3394497759215986 genera il meta tag google-adsense-account e /ads.txt per la verifica. Un valore esplicito di NEXT_PUBLIC_ADSENSE_CLIENT sostituisce il codice di verifica. Un valore vuoto disattiva la verifica e /ads.txt restituisce 404. Ricostruire il sito dopo le modifiche. Usare DIRECT solo per vendite dirette.
2. L’unità display ChessFive - Home (2292300309) è associata all’editore verificato. Il riquadro ha larghezza fluida e altezza di 100 px. Per cambiare unità usare NEXT_PUBLIC_ADSENSE_SLOT con 10 cifre. Disattivare gli annunci automatici, ancorati e interstitial. Impostare gli annunci non personalizzati nel pannello del fornitore. Aggiornare le informazioni sul trattamento effettivo e sottoporle a revisione.
3. Verificare in Privacy e messaggi di Google che chessfive.com disponga del messaggio europeo pubblicato con le opzioni Accetta, Rifiuta e Gestisci. Verificare il collegamento a https://chessfive.com/?view=privacy. Con NEXT_PUBLIC_ADSENSE_CMP=true e ricompilazione si può provare il solo modulo di consenso di Google dopo la sfida e in Privacy. Controllare da una regione coperta che il modulo funzioni sul dominio e fornisca __tcfapi e googlefc.showRevocationMessage. Non basta accettare le statistiche. Questa versione copre solo i casi TCF con GDPR applicabile e consensi espliciti alle finalità 1 e 2 e al fornitore 755. Se il modulo non è disponibile o non restituisce questi segnali il riquadro resta nascosto.
4. Per il test locale con Playwright compilare e avviare Next con NEXT_PUBLIC_ADSENSE_CMP=true e NEXT_PUBLIC_ADSENSE_ENABLED=true. Eseguire node scripts/ads-smoke.mjs sul server locale. Il test intercetta tutti i collegamenti esterni e simula le risposte di Google. Per verificare la versione spenta ricompilare e riavviare senza i due flag ed eseguire node scripts/ads-smoke.mjs --off. Non cliccare gli annunci del proprio sito.
5. Solo dopo l’approvazione del dominio e le verifiche di consenso impostare anche NEXT_PUBLIC_ADSENSE_ENABLED=true e ricostruire. La Home mostra lo spazio sotto l’archivio solo a sfida completata e dopo consenso. È ammessa una sola richiesta pubblicitaria per caricamento dell’app quando lo spazio entra nell’area visibile. Per spegnere la funzione rimuovere i due flag e ricostruire. Impressioni e ricavi vanno letti nel pannello del fornitore.

### Banner Adsterra e abbonamento senza pubblicità

- Le due unità Adsterra sono riutilizzate in sette schermate. Il 320 × 50 appare sotto la sfida completata in Home, dopo le azioni nei risultati del giorno, al termine del quiz di una lezione e dopo la classifica della Coppa. Il 300 × 250 compare dopo sette date nell’archivio completo, dopo tre percorsi in Impara e a fine Rush.
- Una sola unità per volta. Il tag viene inserito direttamente nel documento quando lo spazio entra nello schermo. Il parametro del fornitore `format: 'iframe'` identifica il formato del banner. È vietato racchiudere il tag in un iframe. Il banner è separato dai premi. Nessun incentivo per impressioni, clic o altre azioni. Adsterra non richiede una riga in ads.txt per questo sito.
- Con consenso specifico e piano verificato senza abbonamento si effettua al massimo una richiesta per montaggio dello spazio. I pannelli con un proprio banner sostituiscono quello della schermata sottostante. Forziere e impostazioni lo sospendono senza ricaricarlo. Lo script ha accesso al contesto della pagina. Un precedente rifiuto resta valido. Un consenso alla vecchia integrazione isolata non abilita lo script diretto. La scelta iniziale riunisce statistiche e banner. «Personalizza» consente scelte indipendenti. Per revocare usare «Banner pubblicitari» in Impostazioni oppure in Privacy e dati. Per spegnere impostare `NEXT_PUBLIC_ADSTERRA_ENABLED=false` e rifare la build. Lo slot AdSense attivo ha precedenza.
- Eseguire `node scripts/ads-smoke.mjs --adsterra` sulla build locale predefinita. Il test intercetta il tag senza contattare Adsterra. Tenere disattivati popunder, reindirizzamenti e contenuti adulti.

### ChessFive Premium su Stripe

- Il server usa il [Payment Link di PreventiGO](https://buy.stripe.com/28EaEX4fF3zAazmcZMaIM05) come riferimento del catalogo. Non serve cercare il codice del prezzo. Se è già presente, `STRIPE_PRICE_ID` deve coincidere con il prezzo del link. Per le prove impostare `STRIPE_PAYMENT_LINK` su un link di test con credenziali test e database separato.
- In hPanel configurare `APP_ORIGIN=https://chessfive.com` e `STRIPE_SECRET_KEY_FILE` con il percorso assoluto di un file privato 0600 fuori dalla directory pubblica oppure `STRIPE_SECRET_KEY` tramite segreti. La chiave deve appartenere allo stesso account del link. Autorizzare la lettura di Payment Links, prezzi e abbonamenti, la gestione dei clienti e delle sessioni Checkout e la creazione di sessioni del portale. Non usare NEXT_PUBLIC, chat o repository per le chiavi.
- Configurare il Customer Portal con disdetta a fine periodo e senza cambi di piano. Provare acquisto, ricarica, disdetta, scadenza e pagamento non riuscito. Verificare IVA, recesso e testi prima di configurare le credenziali live.
- Verificare da ospite che `GET /api/cup/account` restituisca `plan` uguale ad `available`. Se indica `off`, controllare origine, chiave, permessi, link attivo e prezzo. Il server accetta una sola unità ricorrente fissa da 2,99 EUR al mese. Verifica l’offerta per un massimo di 60 secondi in cache e ricontrolla i dati prima del checkout.
- Gli utenti devono acquistare dall’account ChessFive. Il pulsante apre una sessione Stripe associata al giocatore. I pagamenti effettuati autonomamente sul link pubblico non vengono attribuiti a un account. Il server verifica l’abbonamento su Stripe a ogni sincronizzazione, senza fidarsi del redirect. I nuovi abbonamenti conservano il riferimento del prezzo in Stripe anche se il link viene ritirato. Per gli abbonamenti precedenti mantenere il prezzo originario configurato. Se la verifica fallisce, per i clienti già associati gli annunci restano sospesi.

### Video facoltativi e premi

- Serve un'unità **Rewarded web** Google Ad Manager con domanda video idonea e configurazione del premio coerente con le offerte del gioco. Il banner Adsterra e lo slot display AdSense non soddisfano questo requisito. Tenere spenti gli annunci automatici. Validare il messaggio europeo, il rifiuto al primo livello e la revoca. Non avviare campagne incentivate su unità display.
- Solo dopo l'abilitazione configurare in fase di build `NEXT_PUBLIC_ADSENSE_CMP=true` e `NEXT_PUBLIC_REWARDED_UNIT=/codiceRete/percorsoUnita`. Il percorso è quello di Ad Manager. Per mantenere il banner Adsterra lasciare disattivato `NEXT_PUBLIC_ADSENSE_ENABLED`. Togliere il percorso e rifare la build per spegnere i video. Verificare su dispositivi supportati la disponibilità e le regole del circuito, prima in modalità di prova.
- Il video richiede una scelta esplicita per ogni visione, consenso TCF e segnale di assegnazione dal circuito. La chiusura da sola non dà premi. I titolari di un abbonamento attivo hanno le stesse tre opportunità giornaliere senza annunci.
- Le opportunità si rinnovano alle 00:00 UTC. Rush concede una sola vita per partita, la protezione si può ricaricare ogni 7 giorni, il forziere bonus dà 50 XP e il raddoppio usa gli XP del primo forziere. L'allenamento offre due indizi extra al giorno, spendibili entro il reset. La prova di una scacchiera bloccata dura 24 ore. Quella personalizzata richiede tre opportunità anche su giorni diversi e dura 24 ore dal completamento.
- Le quote sono locali, sincronizzate con i progressi dell'account e protette tra schede tramite Web Locks dove disponibili. Non sono un controllo anti-frode lato server. Nessun premio influenza i punteggi della Coppa. Non utilizzare queste quote per premi trasferibili o di valore monetario.
- Eseguire `npm test` e `node scripts/rewards-smoke.mjs` sul server locale con Playwright. Il test intercetta lo stato del piano e blocca le richieste esterne.

### Ricavi in /admin

- I dati Stripe si aggiornano dal pulsante di gestione o durante la manutenzione. Ogni esecuzione verifica fino a 40 clienti in ordine di ultimo controllo. Servono permessi di lettura per fatture e abbonamenti. Eventuali errori sono indicati nella sezione Ricavi. Le fatture live pagate in EUR contano una volta per ID e devono appartenere al prezzo ChessFive. Gli incassi sono lordi, senza dedurre rimborsi o costi. Le disdette programmate poi revocate escono dal conteggio.
- In «Inserisci o correggi i ricavi Adsterra» inserire per giorno UTC e formato le impressioni e i ricavi convertiti in EUR. Un nuovo salvataggio sostituisce la stessa riga. I dati del circuito prevalgono sui conteggi degli spazi, che servono soltanto a stimare la ripartizione tra campagne.
- I filtri Ricavi riguardano il giorno dell’operazione, quelli di Acquisizione il primo consenso. La spesa per il calcolo del ROAS è temporanea. Le metriche del browser non determinano né pagamenti né diritti Premium.

### Verifica della versione 1.3.48

- La pagina italiana di ingresso è `/gioca`, quella inglese è `/play`. Verificare anche il browser interno di Instagram, Safari iOS e Chrome Android. Provare una prima partita senza consenso, una con sole statistiche e una con rifiuto. Il consenso agli annunci è indipendente. Non generare clic di prova su annunci reali.
- La dashboard usa il giorno UTC dell'adesione come D0. Il gruppo di riferimento per i completamenti ripetuti parte dalla 1.3.45 con `dailyCohort`. Contare solo i gruppi per cui l'intero giorno in esame è terminato. `playedD1` è una mossa legale in qualsiasi modalità. `dailyCompletedD1`, `dailyCompletedD7` e `dailyCompletedD30` richiedono la conclusione della sfida giornaliera. La spesa filtrata va riferita agli stessi giorni e campagne. Il costo osservato riguarda il campione consenziente.
- Le conversioni Meta restano facoltative e disattivate in assenza della configurazione descritta sopra. Un acquisto richiede un account attivo, consenso Meta invariato nella stessa scheda, una sessione Stripe recente del cliente, live, completa, pagata e con una sola riga mensile da 299 centesimi. L’evento include importo, valuta e un riferimento pseudonimo stabile per la deduplicazione. I rinnovi e le fatture restano nella riconciliazione Stripe. Per la verifica commerciale controllare venditore, dati fiscali, totale, conferma di acquisto, gestione del rinnovo, disdetta e accesso fino a scadenza.
- Per la verifica del login richiedere il codice dal dispositivo su cui si vuole accedere. Il cookie è vincolato a quel browser. Verificare separatamente arrivo della mail, accesso, ripristino dei progressi e revoca delle preferenze.
- Le sette tappe decorrono dalla prima Daily completata con la 1.3.46 o successiva. Le tappe si conservano se si salta un giorno e le date coincidenti non raddoppiano gli XP in sincronizzazione. Il primo premio è il normale forziere del giorno. Il sesto viene accreditato automaticamente con il titolo e 50 XP. La riserva della quinta tappa copre una singola assenza quando la normale protezione è già stata usata.
- Dopo due giornate completate, verificare l'invito su un telefono. In modalità autonoma oppure dopo averlo chiuso non deve ricomparire. Eseguire `scripts/welcome-smoke.mjs` su un server locale con Playwright per controllare anche la selezione degli esclusivi, la scadenza del piano e il calendario in entrambe le lingue.
