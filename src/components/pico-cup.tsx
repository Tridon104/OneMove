import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Globe2, RotateCcw, Target, Timer, Trophy } from "lucide-react";
import { CupArt } from "./art/cup";
import { Medal, Confetti } from "./art/medal";
import { CupGame, Pace, type CupStart } from "./cup-game";
import { Leaderboard, WeeklyGoal } from "./cup-standings";
import { ShareChallenge } from "./share-challenge";
import { dayLabel } from "./home";
import { badgeInfo } from "@/lib/achievements";
import { labels } from "@/lib/language";
import { loadProgress, recordCup, saveProgress, type Progress } from "@/lib/progress";
import { todayKey, cupPuzzles } from "@/lib/schedule";
import { CUP_ADVANCE_MS, clock, compareScores, type CupRound, type CupScore, type CupTable, type CupTicket } from "@/lib/cup";
import type { Invite } from "@/lib/challenge";
import type { Puzzle } from "@/lib/puzzles";
import { measure, firstStart } from "@/lib/metrics";
import { playSound } from "@/lib/sound";

type Props = {
  progress: Progress;
  today: string;
  opponent: Invite | null;
  header: ReactNode;
  practice: (puzzles: Puzzle[]) => void;
  clear: () => void;
};

type Finish = {
  start: CupStart;
  round: CupRound;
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

async function prepareRound(date: string, ranked: boolean) {
  const ticket = ranked ? await cupApi<CupTicket>({ action: "start", date }) : null;
  if (ticket && (!ticket.id || ticket.date !== date)) throw new Error("session");
  return { date, ticket, started: performance.now() };
}

function showRankings() {
  const panel = document.getElementById("cup-rankings");
  const still = document.documentElement.dataset.still === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel?.focus({ preventScroll: true });
  panel?.scrollIntoView({ behavior: still ? "instant" : "smooth", block: "start" });
}

function CupResult({ finish, progress, again, review, close, pending, error, rank }: {
  finish: Finish; progress: Progress; again: (ranked: boolean) => void; review: () => void;
  close: () => void; pending: boolean; error: string; rank?: number;
}) {
  const { round, start, posted, rewards } = finish;
  const t = labels(progress.language);
  const target = start.target;
  const diff = target ? compareScores(round, target) : 0;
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
        {rewards && rewards.xp > 0 && <span>+{rewards.xp} XP</span>}
        {posted && rank && <button className="my-place" onClick={showRankings}>
          <Globe2 size={16}/> {t("Oggi", "Today")} #{rank}<ChevronDown size={16}/>
        </button>}
        {rewards?.improved && round.hits > 0 && <span><Check size={16}/>{t("Record del giorno","Personal best")}</span>}
      </div>
      {rewards?.badges.map(id => <div key={id} className="cup-badge"><Medal id={id}/>{badgeInfo(id,progress.language).name}</div>)}
      {rewards?.bonus && <p>{t("Tripla corona! I tuoi XP includono 120 punti extra.", "Triple Crown! Your XP includes a 120 point bonus.")}</p>}
      {start.ticket && !posted && <p>{t("Invio non riuscito. Il risultato resta su questo dispositivo.", "Couldn’t post. Your score is saved on this device.")}</p>}
      {posted && round.hits === 0 && <p>{t("Serve almeno un punto per entrare in classifica.", "Score at least one point to enter the rankings.")}</p>}
      {error && <p role="alert">{error}</p>}
      <ShareChallenge language={progress.language} invite={{kind:"cup", date:start.date, round}}/>
      <button className="action" disabled={pending} onClick={() => again(false)}>
        <RotateCcw size={20}/>{t("Riprova in privato","Retry privately")}
      </button>
      {round.hits < 8 && <button className="plain-btn cup-review" onClick={review}>
        <Target size={19}/>{t("Allenati sugli errori", "Practise missed boards")} · {8 - round.hits}
      </button>}
      <button className="plain-btn" onClick={close}>{t("Torna alla Coppa", "Back to the Cup")}</button>
    </div>
  </section>;
}

export function PicoCup({ progress, today, opponent, header, practice, clear }: Props) {
  const [game, setGame] = useState<CupStart | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [table, setTable] = useState<CupTable | undefined | null>();
  const [refresh, setRefresh] = useState(0);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const date = opponent?.date ?? today;
  const archive = date !== today;
  const best = progress.cup[date];
  const t = labels(progress.language);

  useEffect(() => {
    if (game) return;
    let active = true;
    const controller = new AbortController();
    const update = async () => {
      if (document.hidden) return;
      try {
        const board = await cupApi<CupTable>(undefined, AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]));
        if (active) setTable(board.date === today ? board : null);
      } catch {
        if (active) setTable(null);
      }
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

  async function begin(ranked: boolean) {
    if (starting) return;
    setError("");
    setStarting(true);
    try {
      const round = await prepareRound(date, ranked);
      setTable(undefined);
      firstStart();
      measure("cup");
      setGame({ ...round, target: opponent?.round ?? best, friend: !!opponent });
      setFinish(null);
      window.scrollTo(0, 0);
    } catch (reason) {
      setError(reason instanceof Error && reason.message === "429" ?
        t("Tentativo già usato. Gioca in privato.", "Attempt used. Play privately.") :
        t("La classifica non risponde. Riprova o gioca in privato.", "The leaderboard is unavailable. Try again or play privately."));
    } finally { setStarting(false); }
  }

  async function complete(local: CupRound, moves: string[]) {
    if (!game) return;
    const ticket = game.ticket;
    const [remote] = await Promise.all([
      ticket ? cupApi<CupScore>({ action: "finish", id: ticket.id, moves }).catch(() => null) : null,
      new Promise(resolve => setTimeout(resolve, CUP_ADVANCE_MS)),
    ]);
    const posted = !!remote && remote.hits === local.hits && Number.isFinite(remote.ms);
    const round = posted ? { ...local, ms: remote.ms } : local;
    const draft = loadProgress();
    const rewards = game.date === todayKey() ? recordCup(draft, game.date, round) : undefined;
    if (rewards) saveProgress(draft);
    playSound(rewards?.badges.length ? "rank" : round.hits >= 4 ? "win" : "select", draft.muted);
    setFinish({ start: game, round, posted, rewards });
    setGame(null);
    window.scrollTo(0, 0);
  }

  function lobby() {
    setGame(null);
    setFinish(null);
    setError("");
    clear();
    window.scrollTo(0, 0);
  }

  if (game) return <CupGame start={game} progress={progress} leave={lobby} finish={complete}/>;
  const mine = table?.today.rows.find(row => row.mine);
  return <>{header}
    <main className="wrap content cup-page">
      <div className="cup-left">
        {finish ? <CupResult finish={finish} progress={progress} again={begin} pending={starting}
          close={lobby} error={error} rank={finish.start.date === table?.date ? mine?.rank : undefined}
          review={() => practice(cupPuzzles(finish.start.date).filter((_,i) => !finish.round.marks[i]))}/> :
          <section className="panel cup-lobby">
            <div className="cup-ticket">
              <div className="cup-kicker"><Globe2 size={17}/>{dayLabel(date, progress.language)}</div>
              <h1>{t("Coppa Pico", "Pico Cup")}</h1>
              <p>{t("8 puzzle, una sola mossa per ciascuno.", "8 puzzles. One move each.")}</p>
              <CupArt/>
            </div>
            <div className="cup-controls">
              {opponent && <div className="challenge-ribbon"><Target size={38}/>
                <div><small>{t("Batti il tuo amico", "Beat your friend")}</small>
                  <strong>{opponent.round.hits}/8 · {clock(opponent.round.ms)}</strong></div>
              </div>}
              {archive && <p>{t("È una sfida passata. Gioca in privato sulle stesse posizioni, senza punti o premi.",
                "This is a past challenge. Play privately on the same boards, outside the rankings and rewards.")}</p>}
              {best && !opponent && <div className="cup-personal">
                <b>{t("Il tuo record di oggi","Your best today")}</b>
                <span>{best.hits}/8 · {clock(best.ms)}</span>
              </div>}
              <p>{t("Niente aiuti. Dopo ogni mossa passi subito alla prossima posizione. Vince chi risolve più puzzle, poi conta il tempo.",
                "No hints. Each move takes you straight to the next board. Most solves wins, then fastest time.")}</p>
              {error && <p role="alert">{error}</p>}
              {!archive && !table?.played && table !== null && <>
                <button className="action ranked" disabled={starting || !table} onClick={() => begin(true)}>
                  <Trophy size={20}/>{starting ? t("Preparati…","Get ready…") : t("Gioca in classifica","Play ranked")}
                </button>
                <small>{t("Un solo tentativo ufficiale al giorno, anche se esci. Il risultato è pubblico con uno pseudonimo.", "One ranked start per day, even if you leave. Scores are public under a nickname.")}</small>
              </>}
              {table?.played && !archive && <small>{t("Tentativo ufficiale usato. Puoi ancora allenarti.", "Ranked attempt used. You can still practise.")}</small>}
              <button className={"action private" + (archive || table === null ? "" : " light")} disabled={starting} onClick={() => begin(false)}>
                {t("Gioca in privato","Play privately")} <ArrowRight size={19}/>
              </button>
              <button className="plain-btn see-rankings" onClick={showRankings}>
                <Globe2 size={18}/>{t("Classifica mondiale", "World rankings")} <ChevronDown size={18}/>
              </button>
              {opponent && <button className="plain-btn" onClick={lobby}>{t("Vai alla Coppa di oggi", "Go to today’s Cup")} <ArrowUpRight size={16}/></button>}
              {!opponent && best && <ShareChallenge invite={{kind:"cup", date, round:best}} language={progress.language}/>}
            </div>
          </section>}
        <WeeklyGoal date={today} progress={progress}/>
      </div>
      <Leaderboard table={table} language={progress.language} refresh={() => setRefresh(n => n + 1)} pending={table === undefined}/>
    </main>
  </>;
}
