import { useState, type ReactNode } from "react";
import { BookOpen, Check, ChevronDown, Globe2, RotateCcw, Share2, Timer, X } from "lucide-react";
import { badgeInfo } from "@/lib/achievements";
import { explainMiss } from "@/lib/coach";
import { CUP_POINTS, clock, compareScores, cupPoints, type CupRound } from "@/lib/cup";
import { labels, type Language } from "@/lib/language";
import type { Progress, recordCup } from "@/lib/progress";
import { isWinningMove, type Miss } from "@/lib/rules";
import { CUP_SIZE, RATED_CUP_START, cupPuzzles } from "@/lib/schedule";
import { CupArt } from "./art/cup";
import { Icon } from "./art/icon";
import { Confetti, Medal } from "./art/medal";
import type { CupStart } from "./cup-game";
import { Modal } from "./modal";
import { PuzzleReport } from "./report";
import { ShareChallenge } from "./share-challenge";
import { SolutionLine } from "./solution-line";

export type Finish = {
  start: CupStart;
  round: CupRound;
  moves: string[];
  posted: boolean;
  rewards?: ReturnType<typeof recordCup>;
};

type Props = {
  saveOffer: ReactNode;
  finish: Finish;
  progress: Progress;
  review: () => void;
  close: () => void;
  rankings: () => void;
  error: string;
  rank?: number;
};

function PuzzleStrip({ finish, language, select, current }: {
  finish: Finish; language: Language; select: (i: number) => void; current?: number;
}) {
  const t = labels(language);
  const rated = finish.start.date >= RATED_CUP_START;
  return <div className="cup-strip" role="group" aria-label={t("Soluzioni dei puzzle","Puzzle solutions")}>
    {finish.round.marks.map((hit, i) => {
      const status = hit ? t("risolto","solved") : finish.moves[i] === "-" ? t("saltato","skipped") : t("errore","missed");
      const label = `Puzzle ${i+1}, ${status}`;
      const mark = <span data-hit={hit}>{current === undefined ? hit ? <Check/> : <X/> : i+1}</span>;
      return rated ? <button key={i} onClick={() => select(i)} aria-current={current === i ? "step" : undefined}
        aria-haspopup={current === undefined ? "dialog" : undefined} aria-label={label + t(". Vedi soluzione",". View solution")} title={label}>{mark}</button> :
        <div key={i} role="img" aria-label={label}>{mark}</div>;
    })}
  </div>;
}

function MissNote({ move, detail, language }: {
  move: string; detail: Miss; language: Language;
}) {
  const t = labels(language);
  const played = move.slice(0, 2) + " → " + move.slice(2);
  if (detail.kind !== "counter") {
    return <p className="cup-miss"><strong>{played}</strong> {explainMiss(detail, language)}</p>;
  }
  const reply = detail.from + (detail.captured ? " × " : " → ") + detail.to +
    (detail.promotion ? "=" + detail.promotion.toUpperCase() : "");
  return <dl className="cup-miss">
    <div><dt>{t("La tua mossa","Your move")}</dt><dd>{played}</dd></div>
    <div><dt>{detail.check ? t("Può dare scacco","Can check") :
      detail.captured ? t("Può catturare","Can capture") : t("Risposta possibile","Possible reply")}</dt><dd>{reply}</dd></div>
  </dl>;
}

function CupReplay({ finish, progress, index, select, close }: {
  finish: Finish; progress: Progress; index: number; select: (i: number) => void; close: () => void;
}) {
  const lang = progress.language;
  const t = labels(lang);
  const puzzle = cupPuzzles(finish.start.date)[index];
  const move = finish.moves[index];
  const hit = finish.round.marks[index];
  const verdict = !hit && move !== "-" ? isWinningMove(puzzle, {
    from: move.slice(0,2), to: move.slice(2), promotion: "q",
  }) : null;
  const target = finish.start.target;
  return <Modal title={t("Soluzione ", "Solution ") + (index + 1)} onClose={close} closeLabel={t("Chiudi", "Close")}>
    <PuzzleStrip finish={finish} language={lang} current={index} select={select}/>
    <div className="cup-puzzle-info" aria-live="polite">
      <strong>Rating {puzzle.rating}</strong>
      {target && <span>{finish.start.friend ? t("Amico","Friend") : t("Record","Best")} {target.marks[index] ?
        <Check aria-label={t("Risolto","Solved")}/> : <X aria-label={t("Errore","Missed")}/>}</span>}
      <span>{move === "-" && t("Saltato · ","Skipped · ")}{hit ? CUP_POINTS[index] : 0}/{CUP_POINTS[index]} {t("pt","pts")}</span>
    </div>
    <SolutionLine key={index} puzzle={puzzle} progress={progress} replay/>
    {verdict?.reason === "miss" && <MissNote move={move} detail={verdict.detail} language={lang}/>}
    <PuzzleReport key={puzzle.id} language={lang} context={["cup",finish.start.date,index+1,puzzle.id].join(" ")}/>
  </Modal>;
}

export function CupResult({ saveOffer, finish, progress, review, close, rankings, error, rank }: Props) {
  const { round, start, posted, rewards } = finish;
  const lang = progress.language;
  const t = labels(lang);
  const { target, date, friend } = start;
  const rated = date >= RATED_CUP_START;
  const diff = target ? compareScores(round, target, date) : 0;
  const missed = CUP_SIZE - round.hits;
  const retry = t(`Riprova ${missed} puzzle`, `Retry ${missed} ${missed === 1 ? "puzzle" : "puzzles"}`);
  const [dialog, setDialog] = useState<number | "share" | null>(null);
  const day = new Date(date+"T00:00:00Z").toLocaleDateString(lang === "it" ? "it-IT" : "en-US",
    {month:"short",day:"numeric",timeZone:"UTC"});
  const outcome = friend ? diff === 0 ? t("Pareggio!", "It’s a tie!") :
    diff > 0 ? t("Hai vinto!", "You won!") : t("Vince il tuo amico", "Your friend wins") :
    !missed ? t("Perfetto!", "Perfect!") : target && rewards?.improved ? t("Nuovo record!", "New best!") : "";
  const share = <button className={missed ? "result-share" : "action result-share"} onClick={() => setDialog("share")}>
    <Share2/>{missed ? t("Condividi","Share") : t("Condividi risultato","Share result")}
  </button>;

  return <section className="panel cup-result">
    <div className="cup-ticket">
      <div className="cup-headline">
        <h1>{t("Coppa Pico","Pico Cup")} · {day}</h1>
        <div className="cup-score">
          <strong>{round.hits}<small>/{CUP_SIZE}</small></strong>
          <span>{t("Risolti","Solved")}</span>
        </div>
        {posted && rank && <button className="my-place" aria-label={t("Classifica di oggi","Rank today") + " #" + rank} onClick={rankings} aria-controls="cup-rankings">
          <Globe2 size={17}/>{t("Classifica","Rank")} #{rank}<ChevronDown size={16}/>
        </button>}
      </div>
      <CupArt/>
      {round.hits >= 4 && (!target || diff > 0) && <Confetti/>}
      <PuzzleStrip finish={finish} language={lang} select={setDialog}/>
    </div>
    <dl className="result-breakdown">
      {rated && <div><dt><Icon name="trophy"/>{t("Punti","Points")}</dt><dd>{cupPoints(round.marks)}</dd></div>}
      <div><dt><Timer/>{t("Tempo","Time")}</dt><dd>{clock(round.ms)}</dd></div>
      {rewards && <div><dt><Icon name="gem"/>XP</dt><dd>+{rewards.xp}</dd></div>}
    </dl>
    <div className="cup-recap">
      {(outcome || target) && <div className="cup-outcome">
        {outcome && <strong>{outcome}</strong>}
        {target && <span>{friend ? t("Amico","Friend") : t("Record","Best")} · {rated ?
          cupPoints(target.marks) + t(" pt"," pts") : target.hits + "/" + CUP_SIZE} · {clock(target.ms)}</span>}
      </div>}
      {start.ticket && !posted && <p role="status">{t("Invio fallito. Risultato salvato sul dispositivo.", "Couldn’t post. Score saved on this device.")}</p>}
      {posted && !round.hits && <p>{t("Risolvi almeno un puzzle per entrare in classifica.", "Solve one puzzle to enter the rankings.")}</p>}
      {error && <p role="alert">{error}</p>}
      {missed ? <button className="action cup-review" onClick={review}
        aria-label={retry + t(" in allenamento"," in practice")}>
        <RotateCcw size={20}/>{retry}
      </button> : share}
      <div className="result-actions">
        {rated && <button className="cup-solutions" onClick={() => setDialog(missed ? round.marks.indexOf(false) : 0)}>
          <BookOpen/>{t("Soluzioni","Solutions")}</button>}
        {missed > 0 && share}
        <button className="result-cup" onClick={close} aria-label={t("Torna alla Coppa","Back to the Cup")}>
          <Icon name="trophy"/>{t("Coppa","Cup")}</button>
      </div>
      {rewards?.badges.map(id => <div key={id} className="cup-badge"><Medal id={id}/>{badgeInfo(id,lang).name}</div>)}
      {rewards?.bonus && <p>{t("Tripla corona · 120 XP inclusi", "Triple Crown · 120 XP included")}</p>}
      {saveOffer}
    </div>
    {dialog === "share" && <Modal title={t("Sfida un amico","Challenge a friend")} onClose={()=>setDialog(null)} closeLabel={t("Chiudi","Close")}>
      <ShareChallenge sheet language={lang} invite={{kind:"cup", date, round}}/>
    </Modal>}
    {typeof dialog === "number" && <CupReplay finish={finish} progress={progress} index={dialog} select={setDialog} close={()=>setDialog(null)}/>}
  </section>;
}
