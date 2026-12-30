import {isLocalPlay,isPlayApp} from "@/lib/play-app";
import {mobilePort} from "@/lib/mobile-ads";
import {AdChoices} from "./sponsor";
import {placement,adsterraEnabled} from "@/lib/advertising";
import {labels,type Language} from "@/lib/language";
import {RELEASE} from "@/lib/release";
import {Transfer} from "./cloud";
import {Consent} from "./consent";
import {Report,useStatus} from "./report";

export function Information({page,language}:{page:"privacy"|"terms"|"contact";language:Language}){
  const t=labels(language);
  const c=useStatus();
  const age=<p>{t("Android è disponibile dai 13 anni. Dai 13 ai 17 anni si gioca solo sul dispositivo. Le funzioni online sono riservate ai maggiorenni. La fascia d’età resta sul dispositivo per 365 giorni.","ChessFive for Android is for ages 13+. Ages 13–17 play only on this device. Online features are for adults only. The age group stays on this device for 365 days.")}</p>;
  if(isLocalPlay())return <div className="cf-info">
    <h3>{t("Gioco offline","Offline play")}</h3>
    {age}
    {page==="terms"&&<>
      <p>{t("Risolvi cinque puzzle ogni giorno per continuare la serie. La sfida cambia alle 00:00 UTC. I premi non hanno valore in denaro.","Solve five puzzles a day to keep your streak. Puzzles refresh at 00:00 UTC. Rewards have no cash value.")}</p>
      <p>{t("Si applica la legge italiana nel rispetto dei tuoi diritti inderogabili.","Italian law applies, subject to your mandatory rights.")}</p>
    </>}
    <p>{t("Niente account, pubblicità, statistiche online o email. Le preferenze e i progressi restano sul dispositivo. Per ricominciare vai su Impostazioni → Azzera progressi locali. Cancellando i dati dell’app in Android elimini anche le preferenze e la fascia d’età.","No accounts, ads, online analytics or emails. Settings and progress stay on this device. To start over, go to Settings → Reset local progress. Clearing app data in Android also removes your settings and age group.")}</p>
    <p>{t("Titolare e assistenza","Data controller and support")} · Dario Barbagallo · info@chessfive.com</p>
  </div>;
  const address=(page==="contact"?c?.support:c?.privacy)??(mobilePort()?"info@chessfive.com":undefined);
  const contact=<>
    {c?.operator&&<p>{t("Gestore e titolare del trattamento","Operator and data controller")} · {c.operator}</p>}
    {address?<a className="action light" href={"mailto:"+address}>{address}</a>:<p>{t("Il recapito ufficiale è in corso di attivazione.","Our official email address is being set up.")}</p>}
  </>;
  if(page==="terms")return <div className="cf-info">
    <h3>{t("Regole di ChessFive","ChessFive rules")}</h3>
    {!isPlayApp()&&<p>{t("L’abbonamento facoltativo senza pubblicità costa 2,99 € al mese. Si rinnova automaticamente. Puoi disdire da Account → Gestisci abbonamento e usarlo fino alla fine del periodo pagato.","The optional ad-free plan costs €2.99 per month and renews automatically. Cancel in Account → Manage subscription and retain access until the end of your paid term.")}</p>}
    {contact}
    {isPlayApp()?age:c?.minimum&&<p>{t("Età minima","Minimum age")} · {c.minimum==="18"?t("18 anni","18 years"):c.minimum}</p>}
    <p>{t("Ogni giorno alle 00:00 UTC arrivano cinque quesiti. Risolvi tutti e cinque per continuare la serie. Dopo un errore o un aiuto mantieni gli XP base, ma perdi il bonus.","Five puzzles arrive at 00:00 UTC. Solve all five to keep your streak. Hints and mistakes remove the bonus but you keep base XP.")}</p>
    {!isPlayApp()&&<details><summary>{t("Rinnovo, disdetta e recesso","Renewal, cancellation and withdrawal")}</summary>
      <p>{t("Il gioco base resta gratuito. Premium richiede un account. Prima di confermare su Stripe verifica il totale e il venditore PreventiGO. Il pagamento si ripete ogni mese fino alla disdetta. Per evitare il prossimo addebito disattiva il rinnovo prima della scadenza e controlla la conferma su Stripe.","The base game is free. Premium requires an account. Check the total and the seller PreventiGO before confirming on Stripe. Payments repeat monthly until cancellation. To prevent your next charge, turn off renewal before it is due and check the confirmation on Stripe.")}</p>
      <p>{t("Alla scadenza mantieni progressi e premi guadagnati. Gli elementi riservati a Premium e l’uso dei colori personalizzati richiedono un abbonamento valido.","When the plan ends, you keep progress and earned rewards. Premium items and use of custom studio colours require a valid subscription.")}</p>
      <p>{t("Per assistenza su pagamenti, rimborsi o per esercitare il diritto di recesso scrivi al contatto indicato sopra con data di acquisto ed email dell’account. Non inviare dati della carta. Per i consumatori UE il termine ordinario di recesso per i servizi a distanza è di 14 giorni dalla conclusione del contratto, fatte salve le eccezioni di legge.","For payment help, refund requests or to exercise your right of withdrawal, contact us above with your account email and purchase date. Never send card details. For EU consumers the standard withdrawal period for distance service contracts is 14 days from conclusion, subject to statutory exceptions.")}</p>
    </details>}
    <p>{t("In Coppa conta solo il primo tentativo ufficiale del giorno. Il tempo parte sul server e continua anche se chiudi la pagina. A parità di punti vince chi ha impiegato meno tempo. Puoi nascondere il risultato pubblico dalle impostazioni.","Only the first ranked Cup attempt each day counts. Server time keeps running if you close the page. Faster time breaks ties. Hide public scores in settings.")}</p>
    <p>{t("Usa uno pseudonimo rispettoso. Sono vietati motori, bot, identità multiple per aggirare i limiti e nomi offensivi. Possiamo bloccare nomi e correggere risultati irregolari. La classifica è ricreativa e non dà diritto a premi in denaro.","Use a respectful nickname. Engines, bots, evading limits with multiple identities and offensive names are prohibited. We may block names and correct unfair scores. Rankings are recreational with no cash prizes.")}</p>
    <p>{t("Il servizio può cambiare o essere interrotto per manutenzione. Tieni una copia dei progressi. Restano validi i diritti inderogabili previsti dalla legge.","The service may change or pause for maintenance. Keep a backup. Your mandatory statutory rights remain unaffected.")}</p>
    {c?.law&&<p>{t("Legge applicabile","Applicable law")} · {c.law==="IT"?t("Si applica la legge italiana, fatti salvi i diritti inderogabili degli utenti.","Italian law applies, without prejudice to users’ mandatory rights."):c.law}</p>}
  </div>;
  if(page==="privacy")return <div className="cf-info">
    <h3>{t("Dati personali e cookie","Personal data and cookies")}</h3>
    {contact}
    {isPlayApp()&&age}
    <details><summary>{t("Copia e ripristino dei dati","Back up and restore your data")}</summary><Transfer language={language}/></details>
    <p>{t("Per fornire il gioco richiesto salviamo progressi e preferenze nel browser. Restano qui finché li elimini. Usa “Copia e ripristino dei dati” per trasferirli.","To provide the game you request, we store progress and preferences in your browser until you clear them. Use “Back up and restore your data” to transfer your progress.")}</p>
    <p>{t("Hosting, distribuzione ed email di servizio","Hosting, delivery and service emails")} · Hostinger{c?.provider&&" · "+c.provider}</p>
    <p>{t("Se scegli l’abbonamento, Stripe riceve l’email per gestire pagamenti e rinnovi. Conserviamo il riferimento cliente per verificare l’accesso fino alla cancellazione dell’account.","If you subscribe, Stripe receives your email to manage payments and renewals. We keep your customer reference to verify access until account deletion.")} <a href="https://stripe.com/privacy">Stripe Privacy</a></p>
    <p>{t("Per verificare gli incassi conserviamo per 180 giorni date, importi e stato delle fatture e delle disdette. Con il consenso alle statistiche associamo la campagna del checkout all’account per lo stesso periodo. Puoi scollegarla disattivando le statistiche mentre sei connesso.","To reconcile revenue we keep invoice and cancellation dates, amounts and status for 180 days. With analytics consent we link the checkout campaign to your account for the same period. Disconnect it by disabling analytics while signed in.")}</p>
    <details open><summary>{t("Dati necessari al servizio","Data needed for the service")}</summary>
      <p>{t("Il server usa un cookie casuale per la Coppa e i gruppi (180 giorni). Conserva lo pseudonimo e l’adesione al gruppo fino alla cancellazione o all’uscita. I membri vedono nome e risultati. Chi ha il link di invito può entrare. Puoi nascondere il punteggio pubblico.","The server uses a random Cup and group cookie (180 days). It stores the nickname until deletion and membership until you leave. Members see names and scores. Anyone with an invitation link can join. You can hide your public score.")}</p>
      <p>{t("Se crei un account, trattiamo email e progressi per fornirti il servizio di accesso, recupero e sincronizzazione fino alla cancellazione. Le copie di sicurezza giornaliere vengono sostituite dopo 14 backup riusciti. Codice e link condividono un solo accesso e cinque tentativi. Scadono con il cookie di verifica dopo 15 minuti. Il cookie di sessione dura 30 giorni. Le email di promemoria richiedono un consenso separato, revocabile dalle impostazioni o dal link nel messaggio.","If you create an account, we use your email and progress to provide sign-in, recovery and sync until deletion. Daily backup copies are rotated after 14 successful backups. The code and link share a single use and five attempts. Both expire with the verification cookie after 15 minutes. A session cookie lasts 30 days. Reminder emails require separate consent. Withdraw it in settings or using the email link.")}</p>
      <p>{t("Per il legittimo interesse a proteggere il gioco da abusi, verifichiamo le mosse e il tempo di gara. La pulizia programmata rimuove i tentativi dopo un giorno, i punteggi dopo 31 giorni e le segnalazioni dopo 30 giorni. Non inserire dati personali nelle segnalazioni.","We validate moves and elapsed time for our legitimate interest in preventing abuse. Scheduled cleanup removes attempts after a day, scores after 31 days and reports after 30 days. Leave personal information out of reports.")}</p>
    </details>
    <details><summary>{t("Statistiche e pubblicità","Analytics and advertising")}</summary>
      <p>{t("Solo con il consenso inviamo conteggi di utilizzo, canale, campagna e creatività, giorno di adesione e ritorni, senza identificativi del giocatore. La scelta con data e versione rimane sul dispositivo. I dati aggregati sono soggetti a pulizia dopo 180 giorni.","Only with consent do we send usage counts, source, campaign, creative, opt-in day and returns without player IDs. Your dated, versioned choice stays on this device. Aggregates are scheduled for deletion after 180 days.")}</p>
      {process.env.NEXT_PUBLIC_META_CONVERSIONS==="true"&&<p>{t("Solo con consenso aggiuntivo, per misurare le campagne inviamo a Meta tramite API indirizzo IP, user agent, pagina senza parametri, ora e tipo di evento (demo risolta, prima sfida completata, registrazione, ritorni, sfide completate a 1 e 7 giorni e acquisto verificato con importo, valuta e riferimento pseudonimo per evitare duplicati). Non inviamo email, link o codici di accesso. Puoi revocare il consenso qui sotto.",
        "With additional consent only, to measure campaigns we send Meta your IP address, user agent, page without query parameters, time and event type (demo solved, first challenge completed, registration, returns, challenges finished on days 1 and 7 and verified purchase with amount, currency and a pseudonymous deduplication reference) via API. We do not send email addresses, sign-in links or codes. Withdraw below.")} <a rel="noreferrer" href="https://www.facebook.com/privacy/policy/">Meta Privacy</a></p>}
      {adsterraEnabled&&<p>{t("Fuori dalle partite, solo se acconsenti, lo script Adsterra può accedere ai dati locali del browser e usare cookie e indirizzo IP per mostrare e misurare i banner. La scelta resta sul dispositivo per 180 giorni. Puoi cambiarla qui sotto.","Outside gameplay, only with your permission, the Adsterra script can access local browser data and use cookies and your IP address to show and measure banners. Your choice is saved on this device for 180 days. Change it below.")} <a href="https://adsterra.com/privacy-policy/" target="_blank" rel="noreferrer">Adsterra Privacy</a></p>}
      <Consent language={language} settings privacy/>
      {!isPlayApp()&&!adsterraEnabled&&!placement&&<p>{t("Gli annunci pubblicitari sono disattivati.","Advertising is disabled.")}</p>}
    </details>
    {mobilePort()&&<>
      <p>{t("Nell’app Android, Google AdMob può trattare indirizzo IP, identificatori del dispositivo, interazioni e dati diagnostici per fornire e misurare gli annunci. Puoi disattivarli senza interrompere il gioco. I premi richiedono la conferma di AdMob.",
        "In the Android app, Google AdMob may process your IP address, device identifiers, interactions and diagnostics to deliver and measure ads. You can turn them off and keep playing. Rewards require confirmation from AdMob.")} <a href="https://policies.google.com/privacy">Google Privacy</a></p>
      <button className="action light" onClick={()=>mobilePort()?.postMessage("privacy")}>{t("Privacy annunci AdMob","AdMob privacy")}</button>
    </>}
    <AdChoices language={language}/>
    <details><summary>{t("Fornitori e trasferimenti","Providers and transfers")}</summary>
      <p>{t("Per eseguire il contratto trattiamo i dati necessari all’account e ai pagamenti. Statistiche, promemoria e pubblicità si basano su scelte separate. Per i dati che i fornitori trattano fuori dallo Spazio economico europeo puoi consultare le loro informative o contattarci per le garanzie applicabili e una copia.","Account and payment processing are necessary to fulfil the contract. Analytics, reminders and ads depend on separate choices. For data processed outside the European Economic Area, consult provider policies or contact us about applicable safeguards and how to obtain a copy.")}</p>
      <a href="https://stripe.com/privacy" rel="noreferrer">Stripe Privacy</a> · <a href="https://www.hostinger.com/legal/privacy-policy" rel="noreferrer">Hostinger Privacy</a>
    </details>
    <details><summary>{t("I tuoi diritti","Your rights")}</summary>
      <p>{t("Puoi revocare il consenso in ogni momento senza effetti retroattivi. Puoi scaricare i dati da questa pagina ed eliminare il profilo nelle impostazioni. Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opposizione al titolare e presentare un reclamo al Garante.","Withdraw consent at any time without affecting prior processing. Download your data here and delete your profile in settings. You can request access, correction, erasure, restriction or portability, object to processing and complain to a supervisory authority.")}</p>
      <a href="https://www.garanteprivacy.it/" rel="noreferrer">Garante per la protezione dei dati personali</a>
    </details>
  </div>;
  return <div className="cf-info">
    <h3>{t("Assistenza","Support")}</h3>
    {contact}
    {c?.response&&<p>{t("Tempo di risposta previsto","Expected response time")} · {c.response==="48"?t("Entro 48 ore","Within 48 hours"):c.response}</p>}
    <Report language={language} type="bug" context="ChessFive" available={c?.reports}/>
    <details><summary>{t("Come recupero i progressi?","How do I recover progress?")}</summary><p>{t("Su un altro dispositivo accedi con la stessa email se hai attivato il salvataggio online. Come ospite esporta il file JSON dal vecchio browser e importalo nel nuovo. Il file non trasferisce il profilo ufficiale della Coppa.","If you enabled online saves, use the same email on another device. As a guest export a JSON file in your old browser and import it in the new one. The file does not transfer an official Cup identity.")}</p></details>
    <details><summary>{t("Perché non sono in classifica?","Why am I unranked?")}</summary><p>{t("Serve almeno un punto in un tentativo ufficiale completato online. Controlla la visibilità nelle impostazioni. L’allenamento non conta.","Earn at least one point in a ranked round completed online. Check visibility in settings. Practice does not count.")}</p></details>
    <details><summary>{t("Come elimino i miei dati?","How do I erase my data?")}</summary><p>{t("Nelle impostazioni scegli Elimina account se hai effettuato l’accesso. Come ospite usa Elimina progressi e dati della Coppa nello stesso browser. Rimuovi anche le copie salvate su altri dispositivi.","In settings choose Delete account when signed in. Guests should select Delete progress and Cup data in the same browser. Clear any other local copies too.")}</p></details>
    <details><summary>{t("Accessibilità","Accessibility")}</summary><p>{t("Puoi usare le frecce sulla scacchiera, Invio o Spazio per selezionare e muovere. Nelle impostazioni puoi ridurre il movimento e disattivare suoni e vibrazione. Nelle segnalazioni indica dispositivo, browser e ostacolo incontrato.","Use arrow keys on the board, then Enter or Space to select and move. Reduce motion and disable sound or vibration in settings. Report barriers with your device and browser.")}</p></details>
    <details><summary>{t("Fonti e aggiornamenti","Credits and updates")}</summary>
      <p>{RELEASE} · {t("Statistiche facoltative e segnalazioni. Nelle versioni precedenti abbiamo aggiunto 90 giorni di sfide, backup e pagine per principianti.","Optional analytics and reports. Earlier versions added 90 days of puzzles, backups and beginner guides.")}</p>
      <p><a href="https://database.lichess.org/#puzzles" rel="noreferrer">Lichess · CC0</a> · Stockfish · chess.js · Lucide · Fredoka · Nunito</p>
    </details>
    <a href={t("/tattiche","/tactics")}>{t("Guida alle tattiche","Tactics guide")}</a>
  </div>;
}
