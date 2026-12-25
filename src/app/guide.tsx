import { Brand } from "@/components/brand";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {GameLink} from "./game-link";
import { labels,type Language } from "@/lib/language";
import { dailyPuzzles,todayKey } from "@/lib/schedule";
import { idea } from "@/lib/tactics";
import { Diagram } from "./landing";
import { StartLink } from "./start-link";

async function Archive({language}:{language:Language}){
  await connection();
  const t=labels(language);
  const today=Date.parse(todayKey());
  return <section><h2>{t("Archivio degli ultimi 7 giorni","Last seven days")}</h2>
    {Array.from({length:7},(_,i)=>{
      const day=todayKey(new Date(today-(i+1)*86400000));
      const puzzles=dailyPuzzles(day);
      const n=i%5,p=puzzles[n];
      return <details key={day}>
        <summary>{new Date(day).toLocaleDateString(language,{dateStyle:"long",timeZone:"UTC"})} · {t("Quesito","Puzzle")} {n+1}/5</summary>
        <figure><Diagram fen={p.fen}/></figure>
        <p>{p.fen.includes(" w ")?t("Muove il Bianco","White to move"):t("Muove il Nero","Black to move")} · {p.rating}</p>
        <GameLink href={"/?view=archive&day="+day+"&position="+(n+1)}>{t("Gioca questa posizione","Play this position")}</GameLink>
        <details><summary>{t("Spiegazione e soluzione","Explanation and solution")}</summary>
          <p>{p.tactic&&idea(p.tactic.motif,language)}</p>
          <p>{p.tactic?.line.split(" ").map(m=>m.slice(0,2)+" → "+m.slice(2)).join(" · ")}</p>
        </details>
      </details>;
    })}
  </section>;
}
export function Guide({language}:{language:Language}){
  const t=labels(language);
  return <main className="cf-guide" lang={language}>
    <header><Link className="guide-brand" href={t("/gioca","/play")} aria-label="ChessFive"><Brand/></Link><Link href={t("/tactics","/tattiche")}>{t("English","Italiano")}</Link></header>
    <section>
      <h1>{t("Tattiche di scacchi per principianti","Chess tactics for beginners")}</h1>
      <p>{t("Prima di toccare un pezzo, cerca il re avversario. Quali case di fuga ha? Controlla se puoi dare scacco senza perdere il pezzo che attacca.","Before touching a piece, locate the enemy king. Which escape squares are open? Check whether you can give check without losing your attacker.")}</p>
      <h2>{t("Doppio di cavallo","Knight fork")}</h2>
      <p>{t("Un cavallo bianco in c7 può attaccare sia il re in e8 sia una torre in a8. Se il Nero deve spostare il re e nessun pezzo può catturare il cavallo, la torre è in presa. Cerca due bersagli dello stesso colore di casa.","A white knight on c7 can attack both a king on e8 and a rook on a8. If Black must move the king and cannot capture the knight, White can take the rook. Look for two targets on squares of the same colour.")}</p>
      <h2>{t("Inchiodatura","Pin")}</h2>
      <p>{t("Immagina un alfiere bianco in b5, un cavallo nero in c6 e il re nero in e8. Se d7 è libera, spostare il cavallo lascerebbe il re sotto scacco. Ora verifica quali case il cavallo non può più difendere.","Picture a white bishop on b5, a black knight on c6 and the black king on e8. With d7 empty, moving the knight would expose the king to check. Which squares can the knight no longer defend?")}</p>
      <h2>{t("Pezzi indifesi","Loose pieces")}</h2>
      <p>{t("Prima di catturare, immagina la scacchiera dopo la tua mossa. Il pezzo che sposti copriva una torre o il tuo re? Se la casa di arrivo è difesa, calcola anche la ricattura.","Before capturing, picture the board after your move. Was your piece shielding a rook or your king? If the destination is guarded, calculate the recapture too.")}</p>
      <StartLink language={language}/>
    </section>
    <Suspense fallback={<p>…</p>}><Archive language={language}/></Suspense>
  </main>;
}
