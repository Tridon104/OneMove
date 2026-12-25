# ChessFive su Hostinger

## Prima di attivare gli account

Il sito resta giocabile senza configurazione email. Usare un ambiente di prova con un database separato e caselle di test. Non inserire segreti nel repository, in variabili NEXT_PUBLIC o nelle richieste dell’assistenza.

1. In hPanel verificare Node.js 22, build npm run build, avvio npm start e dominio HTTPS chessfive.com. Conservare una copia del database prima di ogni migrazione. Il file predefinito onemove-cup.db nella directory di deploy potrebbe essere sostituito al prossimo rilascio.
2. Configurare TURSO_DATABASE_URL. Per un solo processo su Hostinger si può usare un percorso SQLite assoluto file:/percorso/persistente/chessfive.db fuori dalla directory pubblica e dai deploy. Verificarne persistenza e permessi. Con più processi usare libSQL condiviso e TURSO_AUTH_TOKEN. Prima di cambiare DB, trasferire i dati già presenti e confrontare il numero di righe di cup_best, cup_profile e cup_group. Fare una prova di ripristino.
3. Creare le caselle sul dominio. Verificare SPF, DKIM, DMARC, consegna e ricezione. Impostare APP_ORIGIN=https://chessfive.com, SMTP_HOST, SMTP_PORT (465 TLS o 587 STARTTLS), SMTP_USER, SMTP_PASS e MAIL_FROM con il mittente verificato sul dominio. Impostare ACCOUNTS_ENABLED=true solo dopo le prove di persistenza, revisione privacy e recapiti operativi. Ricostruire e riavviare.
4. Per i promemoria impostare CRON_SECRET con un segreto casuale di almeno 32 caratteri. Usare un processo pianificato sicuro che ogni 10 minuti chiami POST /api/reminders con Authorization Bearer. Evitare segreti nelle URL e nei log. Fino a 25 invii per esecuzione. Controllare i fallimenti SMTP. Ogni invio viene prenotato una sola volta al giorno UTC per evitare doppioni.
5. Provare due dispositivi, richiesta e conferma nello stesso browser entro 15 minuti, link scaduto, secondo accesso, partita offline e riconnessione, esportazione, uscita, disiscrizione ed eliminazione. Controllare i messaggi nella casella e lo stato del DB.

## Passaggio di dominio

Su laparola.pro lasciare il gioco raggiungibile per esportare i progressi dalle impostazioni. Importare il file su chessfive.com. I dati del browser e i cookie non attraversano i domini. Il file importa progressi personali e lezioni, mai punteggi ufficiali o appartenenza ai gruppi. Conservare i codici di invito in privato. Attivare il redirect permanente solo dopo la finestra di migrazione.

Gli XP giornalieri si uniscono per data. Per attività sovrapposte senza registro storico si conserva il saldo non giornaliero più alto. Il consenso alle statistiche e le preferenze del dispositivo restano locali. La partita aperta non si trasferisce. Al primo accesso un nuovo account acquisisce l’identità Coppa del browser. Un account già esistente conserva la propria identità competitiva.
