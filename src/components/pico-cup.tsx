import {PuzzleReport} from "./report";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, BookOpen, Share2, Globe2, Target, Timer, Trophy } from "lucide-react";
import {ResetClock} from "./next-daily";
import {Sponsor} from "./sponsor";
import { Modal } from "./modal";
import { SolutionLine } from "./solution-line";
import { idea } from "@/lib/tactics";
import { explainMiss } from "@/lib/coach";
import { isWinningMove } from "@/lib/rules";
import { validUsername } from "@/lib/cup";
import { CupArt } from "./art/cup";
import { Medal, Confetti } from "./art/medal";
import { CupGame, Pace, type CupStart } from "./cup-game";
import { Leaderboard, WeeklyGoal } from "./cup-standings";
import { ShareChallenge } from "./share-challenge";
import { dayLabel } from "./home";
import { badgeInfo } from "@/lib/achievements";
import { labels } from "@/lib/language";
import { loadProgress, recordCup, saveProgress, type Progress } from "@/lib/progress";
import { todayKey, cupPuzzles, RATED_CUP_START } from "@/lib/schedule";
import { CUP_ADVANCE_MS, CUP_POINTS, CUP_TOTAL, cupPoints, clock, compareScores, type CupRound, type CupScore, type CupTable, type CupTicket } from "@/lib/cup";
import type { Invite } from "@/lib/challenge";
import type { Puzzle } from "@/lib/puzzles";
import { measure, firstStart } from "@/lib/metrics";
import { playSound } from "@/lib/sound";

type Props = {
  saveOffer: ReactNode;
  progress: Progress;
  today: string;
  opponent: Invite | null;
  header: ReactNode;
  bottomNav: ReactNode;
  footer: ReactNode;
  onPlaying:(playing:boolean)=>void;
  interrupted:boolean;
  practice: (puzzles: Puzzle[]) => void;
  clear: () => void;
};

type Finish = {
  start: CupStart;
  round: CupRound;
  moves: string[];
  posted: boolean;
  rewards?: ReturnType<typeof recordCup>;
};

async function cupApi<T>(body?: object, signal?: AbortSignal): Promise<T> {
  const request = await fetch("/api/cup", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
    signal: signal || AbortSignal.timeout(7000), cache: "no-store",
  });
  if (!request.ok) throw new Error(String(request.status));
  return request.json();
}

async function startRanked(date:string,name:string) {
  const ticket = await cupApi<CupTicket>({ action:"start", date, name });
  return {date,ticket,started:performance.now()};
}

function showRankings() {
  const panel = document.getElementById("cup-rankings");
  const still = document.documentElement.dataset.still === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel?.focus({ preventScroll: true });
  panel?.scrollIntoView({ behavior: still ? "instant" : "smooth", block: "start" });
}

function CupShare({invite,progress}:{invite:Invite;progress:Progress}){
  const t=labels(progress.language);
  return <details className="cup-share">
    <summary><Share2 size={18}/>{t("Sfida un amico","Challenge a friend")}<ChevronDown size={18}/></summary>
    <ShareChallenge language={progress.language} invite={invite}/>
  </details>;
}

function CupResult({ saveOffer, finish, progress, review, close, error, rank }: {
  saveOffer: ReactNode; finish: Finish; progress: Progress; review: () => void;
  close: () => void; error: string; rank?: number;
}) {
  const { round, start, posted, rewards } = finish;
  const t = labels(progress.language);
  const target = start.target;
  const diff = target ? compareScores(round, target, start.date) : 0;
  const rated = start.date >= RATED_CUP_START;
  const [replay, setReplay] = useState<number>();
  const course = cupPuzzles(start.date);
  const puzzle = replay === undefined ? undefined : course[replay];
  const title = start.friend ? diff === 0 ? t("Pareggio!", "It’s a tie!") :
    diff > 0 ? t("Hai vinto!", "You won!") : t("Vince il tuo amico", "Your friend wins") :
    round.hits === 8 ? t("Otto su otto!", "Perfect eight!") :
    rewards?.improved && target ? t("Nuovo record!", "New best!") : t("Coppa completata", "Round complete");

  return <section className="panel cup-result">
    <div className="cup-ticket">
      <div className="cup-kicker"><Trophy size={17}/>{t("Coppa Pico","Pico Cup")} · {dayLabel(start.date, progress.language)}</div>
      <h1>{title}</h1>
      <div className="cup-score">
        <strong>{round.hits}<small>/8</small></strong><span><Timer size={19}/>{clock(round.ms)}</span>
      </div>
      <CupArt/>
      {round.hits >= 4 && (!target || diff > 0) && <Confetti/>}
      <Pace label={t("Tu","You")} marks={round.marks}/>
      {target && <Pace label={start.friend ? t("Amico","Friend") : t("Record","Best")} marks={target.marks} />}
      {target && <p>{t("Tempo da battere", "Target time")} · {clock(target.ms)}</p>}
    </div>
    <div className="cup-recap">
      <div className="cup-gains" role="status">
        {rated && <span>{cupPoints(round.marks)} / {CUP_TOTAL} {t("punti", "points")}</span>}
        {rewards && rewards.xp > 0 && <span>+{rewards.xp} XP</span>}
        {posted && rank && <button className="my-place" onClick={showRankings}>
          <Globe2 size={16}/> {t("Oggi", "Today")} #{rank}<ChevronDown size={16}/>
        </button>}
        {rewards?.improved && round.hits > 0 && <span><Check size={16}/>{t("Record del giorno","Personal best")}</span>}
      </div>
      {saveOffer}
      {rewards?.badges.map(id => <div key={id} className="cup-badge"><Medal id={id}/>{badgeInfo(id,progress.language).name}</div>)}
      {rewards?.bonus && <p>{t("Tripla corona! I tuoi XP includono 120 punti extra.", "Triple Crown! Your XP includes a 120 point bonus.")}</p>}
      {start.ticket && !posted && <p>{t("Invio non riuscito. Il risultato resta su questo dispositivo.", "Couldn’t post. Your score is saved on this device.")}</p>}
      {posted && round.hits === 0 && <p>{t("Serve almeno un punto per entrare in classifica.", "Score at least one point to enter the rankings.")}</p>}
      {error && <p role="alert">{error}</p>}
      {finish.moves.some((move, i) => move !== "-" && !round.marks[i]) && <details className="cup-errors">
        <summary>{t("Perché ho sbagliato?", "Why did I miss?")}</summary>
        {course.map((puzzle, i) => {
          const move = finish.moves[i];
          if (round.marks[i] || move === "-") return null;
          const from = move.slice(0, 2), to = move.slice(2);
          const verdict = isWinningMove(puzzle, { from, to, promotion: "q" });
          return verdict.reason === "miss" && <p key={puzzle.id}>
            <b>#{i + 1} · {from} → {to}</b> {explainMiss(verdict.detail, progress.language)}
          </p>;
        })}
      </details>}
      {round.hits < 8 && <button className="action cup-review" onClick={review}>
        <Target size={19}/>{t("Riprova in allenamento", "Retry in practice")} · {8 - round.hits}
      </button>}
      {rated && <details className="cup-lines">
        <summary>{t("Esplora le soluzioni", "Explore solutions")}</summary>
        {course.map((p, i) => <button key={p.id} onClick={() => setReplay(i)}>
          <b>#{i + 1} · {p.rating}</b><span>{round.marks[i] ? "+" + CUP_POINTS[i] : "0"} {t("pt","pts")}</span>
        </button>)}
      </details>}
      {puzzle?.tactic && replay !== undefined && <Modal title={t("Soluzione", "Solution") + " · " + (replay + 1)}
        onClose={() => setReplay(undefined)} closeLabel={t("Chiudi", "Close")}>
        <SolutionLine puzzle={puzzle} progress={progress}/>
        <PuzzleReport language={progress.language} context={["cup",start.date,replay+1,puzzle.id].join(" ")}/>
        <p>{idea(puzzle.tactic.motif, progress.language)}</p>
      </Modal>}
      <CupShare progress={progress} invite={{kind:"cup", date:start.date, round}}/>
      <button className="plain-btn" onClick={close}>{t("Torna alla Coppa", "Back to the Cup")}</button>
    </div>
  </section>;
}

export function PicoCup({ saveOffer, progress, today, opponent, header, bottomNav, footer, onPlaying, interrupted, practice, clear }: Props) {
  const [game, setGame] = useState<CupStart | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [table, setTable] = useState<CupTable | undefined | null>();
  const [refresh, setRefresh] = useState(0);
  const [pending,setPending] = useState(true);
  const [updatedAt,setUpdatedAt] = useState<number>();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const date = opponent?.date ?? today;
  const archive = date !== today;
  const rated = date >= RATED_CUP_START;
  const best = progress.cup[date];
  const t = labels(progress.language);

  useEffect(() => {
    if (game) return;
    let active = true;
    const controller = new AbortController();
    const update = async () => {
      if (document.hidden) return;
      setPending(true);
      try {
        const board = await cupApi<CupTable>(undefined, AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]));
        if (active) {setTable(board.date === today ? board : null);if(board.date===today)setUpdatedAt(Date.now());}
      } catch {
        if (active) setTable(null);
      } finally {if(active)setPending(false);}
    };
    void update();
    const timer = window.setInterval(update, 45000);
    window.addEventListener("focus", update);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      controller.abort();
    };
  }, [game, today, refresh]);

  const [naming,setNaming] = useState(false);
  const [username,setUsername] = useState(progress.username ?? "");
  async function begin() {
    const name = username.trim();
    if (!validUsername(name)) return;
    if (starting) return;
    setError("");
    setStarting(true);
    try {
      const round = await startRanked(date,name);
      saveProgress({...loadProgress(),username:name});
      setNaming(false);
      setTable(undefined);
      firstStart();
      measure("cup");
      setGame({ ...round, target: opponent?.round ?? best, friend: !!opponent });
      onPlaying(true);
      setFinish(null);
      window.scrollTo(0, 0);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code === "429") { setNaming(false); setRefresh(n=>n+1); }
      setError(code === "409" ? t("Nome già in uso o giornata cambiata. Riprova.", "Name taken or day changed. Try again.") :
        code === "429" ? t("Tentativo già usato.", "Attempt already used.") :
        t("Classifica non disponibile. Riprova.", "Leaderboard unavailable. Try again."));
    } finally { setStarting(false); }
  }

  async function complete(local: CupRound, moves: string[]) {
    if (!game) return;
    const ticket = game.ticket;
    const [remote] = await Promise.all([
      ticket ? cupApi<CupScore>({ action: "finish", id: ticket.id, moves }).catch(() => null) : null,
      new Promise(resolve => setTimeout(resolve, CUP_ADVANCE_MS)),
    ]);
    const posted = !!remote && remote.hits === local.hits && (!rated || remote.points === cupPoints(local.marks)) && Number.isFinite(remote.ms);
    const round = posted ? { ...local, ms: remote.ms } : local;
    const draft = loadProgress();
    const rewards = game.date === todayKey() ? recordCup(draft, game.date, round) : undefined;
    if (rewards) saveProgress(draft);
    playSound(rewards?.badges.length ? "rank" : round.hits >= 4 ? "win" : "select", draft.muted);
    setFinish({ start: game, round, moves, posted, rewards });
    setGame(null);onPlaying(false);
    window.scrollTo(0, 0);
  }

  function lobby() {
    setGame(null);onPlaying(false);
    setFinish(null);
    setError("");
    clear();
    window.scrollTo(0, 0);
  }

  if (game) return <CupGame start={game} progress={progress} leave={lobby} finish={complete}/>;
  const mine = table?.today.rows.find(row => row.mine);
  const played = !archive && table?.date === today && table.played;
  const result = played ? mine ?? best : undefined;
  const score = mine?.points ?? (best && cupPoints(best.marks));
  return <>{header}
    {naming && <Modal title={t("Pronto a giocare?","Ready to play?")} closeLabel={t("Chiudi","Close")} onClose={()=>{if(!starting) setNaming(false);}}>
      <form className="cup-name" onSubmit={e=>{e.preventDefault();void begin();}}>
        <label htmlFor="cup-name">{table?.hidden ? t("Nome giocatore","Player name") : t("Nome pubblico in classifica","Public leaderboard name")}</label>
        <input id="cup-name" value={username} maxLength={16} autoFocus autoCapitalize="none" spellCheck={false}
          placeholder="Pico_24" onChange={e=>{setUsername(e.target.value);setError("");}}/>
        <p>{t("Da 3 a 16 caratteri. Usa lettere senza accenti, numeri o _.", "3–16 characters. Use A–Z, numbers or _.")}</p>
        {error && <p role="alert">{error}</p>}
        <button className="action cup-link" disabled={starting || !validUsername(username.trim())}><Trophy/>{t("Inizia la Coppa","Start Cup")}</button>
      </form>
    </Modal>}
    <main className="wrap content cup-page">
      <div className="cup-left">
        {finish ? <CupResult saveOffer={saveOffer} finish={finish} progress={progress}
          close={lobby} error={error} rank={finish.start.date === table?.date ? mine?.rank : undefined}
          review={() => practice(cupPuzzles(finish.start.date).filter((_,i) => !finish.round.marks[i]))}/> :
          <section className="panel cup-lobby">
            <div className="cup-ticket">
              <div className="cup-kicker"><Globe2 size={17}/>{dayLabel(date, progress.language)}</div>
              <h1>{t("Coppa Pico", "Pico Cup")}</h1>
              <p>{archive ? t("Edizione conclusa","Past event") : played ? t("Hai già giocato oggi","You’ve played today") : t("Una mossa per puzzle. Batti il tempo!", "One move per puzzle. Race the clock!")}</p>
              <CupArt/>
            </div>
            <div className="cup-controls">
              {opponent && <div className="challenge-ribbon"><Target size={38}/>
                <div><small>{t("Batti il tuo amico", "Beat your friend")}</small>
                  <strong>{rated ? cupPoints(opponent.round.marks) + t(" pt"," pts") : opponent.round.hits + "/8"} · {clock(opponent.round.ms)}</strong></div>
              </div>}
              {interrupted && table?.played && <p role="status">{t("La Coppa ufficiale non può essere ripresa dopo una ricarica. Il tentativo di oggi è già stato utilizzato.","Ranked Cup cannot resume after a reload. Today’s attempt has already been used.")}</p>}
              {archive && <p>{t("Questa Coppa è terminata.", "This Cup has ended.")}</p>}
              {result ? <div className="cup-stats">
                <div><b>{result.hits}/8</b>{t("Risolti","Solved")}</div>
                <div><b>{score ?? result.hits}</b>{rated?t("Punti","Points"):t("Corretti","Correct")}</div>
                <div><b>{clock(result.ms)}</b>{t("Tempo","Time")}</div>
              </div> : !archive && !played && <div className="cup-stats">
                <div><b>{CUP_POINTS.length}</b>Puzzle{t("","s")}</div>
                <div><b>1</b>{t("Tentativo","Attempt")}</div>
                <div><b>{rated?CUP_TOTAL:8}</b>{rated?t("Punti max","Max points"):t("Obiettivo","Goal")}</div>
              </div>}
              {error && <p role="alert">{error}</p>}
              {!archive && !table?.played && table !== null && <>
                <button className="action ranked" disabled={starting || !table} onClick={() => {setError(""); setNaming(true);}}>
                  {!table ? <span className="loading-wheel" aria-hidden="true"/> : <Trophy size={20}/>} {starting ? t("Preparati…","Get ready…") : !table ? t("Connessione alla classifica…","Connecting to rankings…") : t("Gioca la Coppa","Play the Cup")}
                </button>
                <small>{t("Il timer parte dopo la conferma del nome.","The clock starts after you confirm your name.")}</small>
              </>}
              {played && <>
                <div className="cup-return"><Timer size={18}/>{t("Prossima Coppa","Next Cup")} <ResetClock date={today} language={progress.language}/></div>
                {best && best.hits < 8 && <button className="action ranked" onClick={()=>practice(cupPuzzles(date).filter((_,i)=>!best.marks[i]))}>
                  <Target size={20}/>{t("Allenati sugli errori","Practise mistakes")} · {8-best.hits}
                </button>}
              </>}
              {table === null && <button className="action" onClick={()=>setRefresh(n=>n+1)}>{t("Riconnetti","Reconnect")}</button>}
              {opponent && <button className="plain-btn" onClick={lobby}>{t("Vai alla Coppa di oggi", "Go to today’s Cup")} <ArrowUpRight size={16}/></button>}
              {!archive && <div className="cup-shortcuts">
                <button onClick={showRankings}><Globe2 size={18}/>{t("Classifica","Rankings")}{played && mine && " #"+mine.rank}</button>
                <details className="cup-rules">
                  <summary><BookOpen size={18}/>{t("Regole","Rules")}<ChevronDown size={16}/></summary>
                  <p>{t("Hai un tentativo al giorno. Dopo ogni mossa passi al puzzle successivo, senza aiuti. Se esci non puoi riprendere la partita.","One attempt a day, without hints. Each move takes you to the next puzzle. You can’t resume if you leave.")}</p>
                  {rated && <><strong>{t("Punti per ogni puzzle risolto","Points per solved puzzle")}</strong>
                    <div>{CUP_POINTS.map((n,i)=><span key={n}><small>#{i+1}</small><b>{n}</b></span>)}</div></>}
                  <p>{rated?t("Vince chi fa più punti. A parità di punti vince chi impiega meno tempo.","Most points wins. Faster time breaks ties."):t("Conta il numero di soluzioni, poi il tempo.","Most solves wins, then fastest time.")}</p>
                </details>
              </div>}
              {!opponent && best && played && <CupShare invite={{kind:"cup", date, round:best}} progress={progress}/>}
            </div>
          </section>}
        <WeeklyGoal date={today} progress={progress}/>
      </div>
      <div className="cup-ranking-column">
        <Leaderboard table={table} language={progress.language} refresh={() => setRefresh(n => n + 1)} pending={pending || table === undefined} updatedAt={updatedAt}/>
        {table&&<Sponsor slot="cup" paused={naming||starting}/>}
      </div>
    </main>{footer}{bottomNav}
  </>;
}
