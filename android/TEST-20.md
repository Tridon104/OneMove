# ChessFive 1.14.0 (20)

## Test interno

Il canale interno usa le unità dimostrative AdMob. Per verificare Premium serve un'installazione da Play con l'account tester di licenza, lo stesso account dentro ChessFive e il piano mensile attivo. Confermare solo quando Google mostra una carta di prova. Il server vincola il diritto all'identità autenticata, alla ricevuta di test Google, al pacchetto, al prodotto e al piano. Verificare anche ripristino, rinnovo accelerato e scadenza. La ricevuta viene conservata cifrata. Gli ordini di test sono separati dagli incassi.

## Promemoria e Firebase

Per gli adulti le tre opzioni in Impostazioni partono disattivate. Il promemoria usa l'ora locale e il giorno UTC della sfida. Android può posticipare l'allarme per risparmiare batteria. Le notifiche di Pico usano Firebase Cloud Messaging HTTP v1 e il contenuto è localizzato sul telefono. Le due notifiche condividono il limite di una al giorno UTC. Verificare da un dispositivo con notifiche consentite. La diagnostica è indipendente dai promemoria e dalle statistiche. Crashlytics necessita di una segnalazione e del successivo riavvio per mostrare dati nella console. Nessun crash forzato nella release.

Usare un'identità autorizzata a inviare messaggi per chessfive-81a84. In Cloud Shell o con Google Cloud CLI autenticata, eseguire `node scripts/pico-push.mjs internal` per la sola convalida. La modalità predefinita imposta validate_only. Soltanto per una consegna espressamente richiesta aggiungere `--send-internal`. Il canale chessfive_internal è separato dal futuro chessfive_news. Il comando usa un token Google temporaneo in memoria. Non occorre caricare chiavi sul sito. Usare messaggi solo dati per rispettare il controllo locale. Il compositore di notifiche con visualizzazione automatica in background potrebbe saltarlo. Non inserire mai dati personali nei messaggi a topic.

## Pannello /admin

Il pannello richiede il segreto amministrativo. Per Android scegliere intervallo e campagna. Inserire una giornata o scaricare il modello CSV e caricare i rendiconti normalizzati in euro. Usare punto e virgola, decimali con punto o virgola, date UTC AAAA-MM-GG. La chiave è giorno più campagna. Una correzione sostituisce la riga intera. Usare unassigned per dati aggregati senza attribuzione. Evitare di sommare lo stesso ricavo in più righe. Ogni colonna incompleta rende indisponibile la metrica collegata. Per periodi incompleti consultare la copertura. I totali non vengono estrapolati.

Inserire il netto Play dopo imposte e commissioni, prima dei rimborsi. I rimborsi vanno inseriti come importi positivi. Il ROAS usa entrate dopo i rimborsi divise per spesa pubblicitaria. Il margine non include costi fissi o operativi. Gli ordini verificati vengono contati una volta alla prima osservazione del relativo identificativo Google. Sono un riscontro tecnico, non una fonte contabile. I volumi di gioco provengono da statistiche facoltative. Il rendiconto AdMob, la spesa Google Ads e gli accrediti Play richiedono l'inserimento manuale o il CSV. Le prove sono escluse. Stripe e Adsterra sono gestiti nella sezione web.
