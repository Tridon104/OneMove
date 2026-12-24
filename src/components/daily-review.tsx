import { BookOpen, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Exercise } from "./chapters";
import { Modal } from "./modal";
import { labels } from "@/lib/language";
import { coaching } from "@/lib/coach";
import { loadPuzzle } from "@/lib/rules";
import type { Run } from "@/lib/session";
import type { Progress } from "@/lib/progress";

export function DailyReview({run,progress,close,solve}:{
  run:Run; progress:Progress; close:()=>void; solve:(index:number)=>void;
}) {
  const [index,select] = useState<number>();
  const t = labels(progress.language);
  const title = {
    mate:t("Scacco matto","Checkmate"),
    hanging:t("Pezzo indifeso","Loose piece"),
    fork:t("Doppio di cavallo","Knight fork"),
  };
  if (index === undefined) return <Modal title={t("Le tue lezioni","Your lessons")} closeLabel={t("Chiudi","Close")} onClose={close}>
    <p>{t("Riparti dalle posizioni più difficili. Risolvi quelle saltate per completare la sfida. Il punteggio al primo tentativo resta invariato.",
      "Revisit tricky positions. Solve the skipped ones to complete your daily set. Your first-try score stays the same.")}</p>
    {run.puzzles.map((p,i)=>run.marks[i]!=="first" && <button className="duel-row" key={p.id} onClick={()=>select(i)}>
      <BookOpen/><span>{i+1} · {title[p.theme]} {p.rating && " · "+p.rating}
        <strong>{run.marks[i]==="study"?t("Da risolvere","Unsolved"):t("Ripasso","Review")}</strong></span>
      <ChevronRight/>
    </button>)}
    <button className="plain-btn" onClick={close}>{t("Torna ai risultati","Back to results")}</button>
  </Modal>;
  const puzzle = run.puzzles[index];
  const chess = loadPuzzle(puzzle);
  const coach = coaching(puzzle,chess,progress.language);
  const orientation = chess.turn();
  const {from,to} = chess.move(coach.answer);
  const answer = {from,to};
  const forkTargets = chess.board().flat().filter(p=>p && p.color !== orientation &&
    ["k","q","r"].includes(p.type) && chess.attackers(p.square,orientation).some(s=>s===answer.to))
    .map(p=>p?.square).join(", ");
  const tip = puzzle.theme==="fork" ?
    t(`Individua i bersagli in ${forkTargets}. Cerca una casa da cui il cavallo li attacchi insieme senza poter essere catturato.`,
      `Find the targets on ${forkTargets}. Look for a square where the knight attacks both and cannot be captured.`) :
    puzzle.theme==="mate" ?
    t("Controlla le vie di fuga del re. Cerca uno scacco che non possa essere bloccato e un pezzo che il re non possa catturare.",
      "Check the king’s escape squares. Look for a check that cannot be blocked and a piece the king cannot take.") :
    t(`Guarda la casa ${answer.to}. Nessuno la difende. Quale dei tuoi pezzi può raggiungerla con una cattura?`,
      `Look at ${answer.to}. Nobody guards it. Which piece can reach it with a capture?`);
  return <Modal title={title[puzzle.theme]} closeLabel={t("Chiudi","Close")} onClose={()=>select(undefined)}>
    <Exercise position={{fen:puzzle.fen,orientation,answer,after:chess.fen()}} tip={tip}
      goal={coach.objective} progress={progress} complete={()=>solve(index)} next={()=>select(undefined)}
      nextLabel={t("Le tue lezioni","Your lessons")}/>
    <button className="plain-btn" onClick={()=>select(undefined)}>{t("Indietro","Back")}</button>
  </Modal>;
}
