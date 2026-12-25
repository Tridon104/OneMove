import {Consent} from "@/components/consent";
import { Chess } from "chess.js";
import { ChessPiece } from "@/components/chess-piece";
import { Pico } from "@/components/art/pico";
import Link from "next/link";
import {GameLink} from "./game-link";
import { labels, type Language } from "@/lib/language";
import { StartLink } from "./start-link";
import "./landing.css";

export function Diagram({fen}:{fen:string}) {
  const chess=new Chess(fen);
  const cells=chess.board().flat();
  return <div className="cf-diagram" aria-hidden="true">
    {(chess.turn()==="b"?cells.reverse():cells).map((p,i)=><div key={i} style={{background:(i+Math.floor(i/8))%2?"#549593":"#fff2d6"}}>{p&&<ChessPiece {...p}/>}</div>)}
  </div>;
}

export function Landing({language}:{language:Language}) {
  const t=labels(language);
  return <main className="cf-guide" lang={language}>
    <header><span className="brand">Chess<span>Five</span></span><Link href={t("/play","/gioca")}>{t("English","Italiano")}</Link></header>
    <section className="cf-intro">
      <div>
        <strong>{t("LA SFIDA DEL GIORNO","DAILY FIVE")}</strong>
        <h1>{t("5 quesiti di scacchi. Una mossa per ciascuno.","5 chess puzzles. One move each.")}</h1>
        <p>{t("Due minuti al giorno. Inizia senza registrarti.","Two minutes a day. No sign-up needed.")}</p>
        <StartLink language={language}/>
      </div>
      <figure><Diagram fen="6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1"/><Pico mood="wave"/></figure>
    </section>
    <Consent language={language} landing/>
    <section>
      <h2>{t("Come si gioca","How to play")}</h2>
      <ol>
        <li>{t("Controlla il colore indicato sopra la scacchiera. Tocca il pezzo e poi la casa di arrivo.","Check your colour above the board. Tap a piece, then its destination.")}</li>
        <li>{t("Cerca prima gli scacchi, poi le catture e infine le minacce. Se sbagli, guarda la risposta e riprova.","Look for checks, captures and threats, in that order. If you miss, study the reply and try again.")}</li>
        <li>{t("Completa i cinque quesiti per continuare la serie. Condividi il risultato e invita un amico a batterti.","Finish all five to keep your streak. Share your result and challenge a friend to beat it.")}</li>
      </ol>
      <details><summary>{t("Come risolvo l’esempio?","How do I solve the example?")}</summary>
        <p>{t("Il Bianco muove la torre da e1 a e8. I tre pedoni davanti al re nero gli impediscono di scappare. La torre controlla tutta l’ultima traversa. È matto!","White moves the rook from e1 to e8. The black king is trapped behind its three pawns. The rook covers the whole back rank. Checkmate!")}</p>
      </details>
      <details><summary>{t("È adatto a chi inizia?","Can beginners play?")}</summary>
        <p>{t("Sì. I primi quesiti sono più facili. Puoi usare gli aiuti e riprovare senza perdere la serie.","Yes. The puzzles start easy. You can use hints and retry without breaking your streak.")}</p>
        <GameLink href="/?view=basics">{t("Impara a muovere i pezzi","Learn how the pieces move")}</GameLink>
      </details>
      <details><summary>{t("Quando cambiano i quesiti?","When do puzzles change?")}</summary>
        <p>{t("Ogni giorno alle 00:00 UTC, cioè all’una in Italia o alle due con l’ora legale.","Every day at 00:00 UTC. Older challenges are available for practice.")}</p>
        <GameLink href="/?view=archive">{t("Archivio delle sfide","Challenge archive")}</GameLink>
      </details>
    </section>
    <Link href={t("/tattiche","/tactics")}>{t("Tattiche per principianti e archivio","Beginner tactics and archive")} →</Link>
    <footer><GameLink href="/?view=privacy">Privacy</GameLink> · <GameLink href="/?view=terms">{t("Condizioni","Terms")}</GameLink> · <GameLink href="/?view=contact">{t("Assistenza","Support")}</GameLink></footer>
  </main>;
}
