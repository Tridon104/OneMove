"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronRight, Languages, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useOnlinePlayers } from "./use-online-players";
import { Header, Home, dayLabel, type Screen } from "./home";
import { clock } from "@/lib/cup";
import { duelMargin, readInvite, type Invite } from "@/lib/challenge";
import { ShareChallenge } from "./share-challenge";
import { PicoCup } from "./pico-cup";
import { FriendGroup } from "./friend-group";
import { DailyReview } from "./daily-review";
import { Chapters } from "./chapters";
import { Cabinet } from "./cabinet";
import { PlayScreen } from "./play";
import { Modal } from "./modal";
import { Treasure } from "./treasure";
import { Confetti } from "./art/medal";
import { Pico } from "./art/pico";
import { Icon } from "./art/icon";
import { labels, localName, type Language } from "@/lib/language";
import { claimMission, type Mission } from "@/lib/missions";
import { getProgressSnapshot, getServerProgressSnapshot, loadProgress,
  parseProgress, saveProgress, subscribeProgress, type Progress } from "@/lib/progress";
import { smartCourse, accuracy, ratedPractice } from "@/lib/training";
import { rankForXp } from "@/lib/rewards";
import { dailyPuzzles, rushPuzzles, todayKey, trainingPuzzles } from "@/lib/schedule";
import { countWins, recoverDaily, startRun, type Run } from "@/lib/session";
import { PUZZLES } from "@/lib/puzzles";
import { measure, consent, firstStart, visit } from "@/lib/metrics";
import { prepareOffline } from "@/lib/offline";
import { playSound } from "@/lib/sound";

type Panel = "lessons" | "chapters" | "archive" | "invite" | "training" | "settings" | "chest" | "result" | null;

function subscribeDay(refresh: () => void) {
  const timer = window.setInterval(refresh, 30000);
  window.addEventListener("focus", refresh);
  return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
}

function Training({ language, start }: { language: Language; start: (puzzles: Run["puzzles"]) => void }) {
  const [side, setSide] = useState<"w" | "b" | "any">("any");
  const t = labels(language);
  const { skills } = loadProgress();
  const choices = [
    ["hanging", "star", t("Pezzo indifeso", "Undefended piece")],
    ["mate", "crown", t("Matto in una", "Mate in one")],
    ["fork", "target", t("Doppio di cavallo", "Knight fork")],
  ] as const;
  return <div className="practice-menu">
    <div className="options">
      {(["any", "w", "b"] as const).map((id, i) =>
        <button key={id} aria-pressed={side === id} onClick={() => setSide(id)}>{[t("Misto","Mixed"),t("Bianco","White"),t("Nero","Black")][i]}</button>)}
    </div>
    <button className="action" onClick={() => start(smartCourse(skills,todayKey(),side))}><Sparkles/>Smart Training · 10</button>
    <p>{t("Ritrova gli errori delle sfide passate e allena i tuoi punti deboli.",
      "Review mistakes from previous challenges and practise your weakest tactics.")}</p>
    <h3>{t("Partite reali · 5 puzzle","Real games · 5 puzzles")}</h3>
    <div className="practice-levels">
      {([1,2,3] as const).map((level,i)=><button className="action light" key={level}
        onClick={()=>start(ratedPractice(skills,todayKey(),side,level,String(Date.now())))}>
        {[t("Base","Basic"),t("Medio","Medium"),t("Difficile","Hard")][i]}
        <small>{["< 1100","1100–1699","1700+"][i]}</small>
      </button>)}
    </div>
    <h3>{t("Per tema · 5 puzzle","By theme · 5 puzzles")}</h3>
    <p>{t("La percentuale indica quanti risolvi al primo colpo.","Percentages show your first-try accuracy.")}</p>
    {choices.map(([id, icon, name]) =>
      <button key={id} className="action light choice" onClick={() => start(trainingPuzzles(id, side, String(Date.now())))}>
        <Icon name={icon} />{name} <small>{accuracy(skills,id) === null ? "—" : accuracy(skills,id) + "%"}</small><ChevronRight />
      </button>)}
  </div>;
}

function saveSettings(changes: Partial<Progress>) {
  saveProgress({ ...loadProgress(), ...changes });
}

function Settings({ progress }: { progress: Progress }) {
  const t = labels(progress.language);
  return <>
    <div className="setting"><Languages/>{t("Lingua", "Language")}
      <div className="options">{(["it","en"] as const).map(lang =>
        <button key={lang} aria-pressed={lang === progress.language} onClick={() => saveSettings({ language: lang, languageChosen: true })}>
          {lang.toUpperCase()}
        </button>)}</div>
    </div>
    {(["muted","reducedMotion","haptics"] as const).map(pref => {
      const sound = pref === "muted";
      const active = pref === "haptics" ? progress.haptics : !progress[pref];
      return <button key={pref} className="setting" role="switch" aria-checked={active}
        onClick={() => { saveSettings({ [pref]: pref === "haptics" ? !active : active }); if (sound) playSound("hint", active); }}>
        {sound ? active ? <Volume2 /> : <VolumeX /> : <Sparkles />}
        {sound ? t("Suoni","Sound") : pref === "haptics" ? t("Vibrazione","Haptics") : t("Animazioni", "Animations")}<span className="switch" />
      </button>;
    })}
    <button className="setting" role="switch" aria-checked={!!progress.analytics}
      onClick={()=>{consent(!progress.analytics);saveSettings({analytics:!progress.analytics});}}>
      {t("Statistiche facoltative","Optional analytics")}<span className="switch"/>
    </button>
    <p>{t("Invia conteggi aggregati di utilizzo, errori per tattica, condivisioni e ritorni, senza identificativi.",
      "Send aggregate usage, tactic errors, sharing and return counts without player IDs.")}</p>
    <p>{t("I progressi restano in questo browser. Le sfide e le missioni cambiano a mezzanotte UTC.",
      "Your progress stays in this browser. Quests and puzzles refresh at midnight UTC.")}</p>
  </>;
}

function incoming() {
  return typeof window === "undefined" ? null : readInvite(window.location.hash, todayKey());
}

function dailyInvite(run: Run, date: string): Invite {
  const marks = run.marks.map(mark => mark === "first");
  return { course:run.puzzles[0]?.tactic ? 3 : run.puzzles[0]?.rating ? 2 : undefined, kind: "daily", date, round: { marks, hits: marks.filter(Boolean).length, ms: run.ms } };
}

export function OneMoveApp() {
  useEffect(() => {
    void prepareOffline().catch(() => undefined);
    visit();
    const installed = () => measure("install",true);
    window.addEventListener("appinstalled",installed);
    window.addEventListener("focus",visit);
    return () => {
      window.removeEventListener("appinstalled",installed);
      window.removeEventListener("focus",visit);
    };
  }, []);
  const online = useOnlinePlayers();
  const raw = useSyncExternalStore(subscribeProgress, getProgressSnapshot, getServerProgressSnapshot);
  const date = useSyncExternalStore(subscribeDay, todayKey, () => "");
  const progress = parseProgress(raw);
  const language = progress.language;
  const t = labels(language);
  const [saved] = useState(() => {
    if (typeof window === "undefined" || incoming()) return;
    const resume = loadProgress().resume;
    return resume?.run.date === todayKey() && resume.run.puzzles[resume.run.index] ? resume : undefined;
  });
  const [game, setGame] = useState<Run | null>(saved?.run ?? null);
  const [result, setResult] = useState<Run | null>(null);
  const [chestDate, setChestDate] = useState("");
  const [note, setNote] = useState("");
  const [invite, setInvite] = useState<Invite | null>(incoming);
  const [screen, setScreen] = useState<Screen>(invite?.kind === "cup" ? "cup" : "home");
  const [review, setReview] = useState(saved?.review ?? false);
  const [opponent, setOpponent] = useState<Invite | null>(saved?.target ?? null);
  const [panel, setPanel] = useState<Panel>(invite?.kind === "daily" ? "invite" : null);
  useEffect(() => {
    function receive() {
      const match = incoming();
      if (!match || game) return;
      setInvite(match);
      setOpponent(null);
      if (match.kind === "daily") setPanel("invite");
      else {
        setPanel(null);
        setScreen("cup");
      }
    }
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, [game]);

  function dismiss() {
    if (invite) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setInvite(null);
    setPanel(null);
  }
  useEffect(() => {
    document.documentElement.dataset.scarf = progress.scarf ?? "red";
    document.documentElement.lang = language;
    document.documentElement.dataset.still = String(progress.reducedMotion);
  }, [language, progress.reducedMotion, progress.scarf]);
  useEffect(() => {
    if (!note) return;
    const timeout = window.setTimeout(() => setNote(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [note]);

  function navigate(to: Screen) {
    if (to === "collection") measure("collection");
    setScreen(to);
    setGame(null);
    dismiss();
    window.scrollTo(0, 0);
  }

  function start(mode: Run["mode"], puzzles: Run["puzzles"], target: Invite | null = null, isReview = false) {
    setReview(isReview);
    setOpponent(target);
    const draft = loadProgress();
    if (mode === "daily" && draft.daily[date])
      puzzles = dailyPuzzles(date, draft.daily[date].course ?? 1);
    const run = startRun(mode, puzzles, draft, date);
    if (mode === "daily" && !run.index && !draft.daily[date]) {
      draft.daily[date] = {course:3,marks:[],completed:false,chestOpened:false,started:run.started};
    }
    if (run.index < puzzles.length) {
      firstStart();
      measure(mode);
      if (target) measure("duel");
      draft.resume = {run,target,review:isReview};
    }
    else delete draft.resume;
    saveProgress(draft);
    navigate("home");
    setNote("");
    if (run.index >= puzzles.length) {
      showResult(run,target);
      if (run.marks.includes("study")) setPanel("lessons");
    }
    else setGame(run);
  }

  function showResult(run: Run, target = opponent) {
    if (target?.kind === "daily") {
      const draft = loadProgress();
      const duel = {course:target.course,date:target.date,mine:dailyInvite(run,target.date).round,friend:target.round};
      draft.duels = [duel, ...draft.duels.filter(d=>JSON.stringify(d)!==JSON.stringify(duel))].slice(0,30);
      saveProgress(draft);
    }
    navigate("home");
    setResult(run);
    setPanel("result");
  }

  function recover(index:number) {
    if (!result || result.date !== todayKey()) return;
    const draft = loadProgress();
    const next = recoverDaily(draft,result,index);
    if (!next) return;
    if (draft.daily[result.date].completed) measure("dailyDone");
    saveProgress(draft);
    setResult(next);
  }

  function rush() {
    start("rush", rushPuzzles(String(Date.now())));
  }

  function announceReward(draft: Progress, title: string) {
    saveProgress(draft);
    const rank = rankForXp(draft.xp);
    const promoted = rank.id !== rankForXp(progress.xp).id;
    setNote(promoted ? t("Nuovo livello · ", "Level up · ") + localName(rank.title, language) : title);
    playSound(promoted ? "rank" : "good", draft.muted);
  }

  function collect(mission: Mission) {
    const draft = loadProgress();
    if (claimMission(draft, date, mission)) announceReward(draft, `+${mission.xp} XP`);
  }

  const day = panel === "result" && result ? result.date : date;
  const record = progress.daily[day];
  function chest() {
    setChestDate(day);
    setPanel("chest");
  }

  const dailyScore = result && (result.mode === "daily" || opponent?.kind === "daily") ?
    dailyInvite(result, opponent?.date ?? result.date) : null;

  function leave() {
    saveSettings({resume:undefined});
    navigate(review ? "cup" : "home");
  }

  const nested = !!game || !!panel || screen !== "home";
  useEffect(() => {
    if (!nested) {
      if (history.state?.oneMove) history.back();
      return;
    }
    if (!history.state?.oneMove) {
      const current = location.href;
      if (incoming()) history.replaceState(null,"",location.pathname + location.search);
      history.pushState({oneMove:true}, "", current);
    }
    function back() {
      if (incoming()) return;
      if (document.querySelector(".cup-arena, .game")) {
        history.pushState({oneMove:true},"",location.href);
        const button = document.querySelector<HTMLButtonElement>(".modal-x, .game-bar button");
        button?.click();
      } else if (panel) {
        setPanel(null);
        setInvite(null);
        if (screen !== "home") history.pushState({oneMove:true},"",location.href);
      } else {
        setScreen("home");
        setInvite(null);
      }
    }
    window.addEventListener("popstate",back);
    return () => window.removeEventListener("popstate",back);
  },[nested,panel,screen]);

  if (!date || raw === "__server__") return <main className="arena"><p className="brand">One<span>Move</span></p></main>;
  if (game) return <PlayScreen initial={game} progress={progress} onLeave={leave} onFinish={showResult} />;

  const sameDaily = invite?.date === date && invite.course === (record ? record.course : 3);
  const header = <Header online={online} progress={progress} screen={screen} navigate={navigate} settings={() => setPanel("settings")} />;
  const toCup = () => navigate("cup");
  const titles = {
    lessons: t("Le tue lezioni","Your lessons"),
    chapters: t("Capitoli","Chapters"),
    archive: t("Archivio sfide", "Daily archive"),
    invite: t("Una sfida per te", "You’ve been challenged"),
    settings: t("Impostazioni","Settings"),
    training: t("Allenamento","Training"),
    chest: t("Forziere del giorno", "Daily chest"),
    result: result?.marks.includes("study") ? t("Le tue mosse","Your moves") : result?.mode === "rush" ? t("Fine Rush", "Rush complete") : t("Ce l’hai fatta!", "You did it!"),
  };
  return <>
    {screen === "cup" ? <PicoCup key={invite ? invite.date + "-" + invite.round.ms + "-" + invite.round.hits : "open"} header={header} today={date}
      progress={progress} opponent={invite?.kind === "cup" ? invite : null} clear={dismiss}
      practice={puzzles => start("training", puzzles, null, true)}/> : <>
    {header}
    <main className="wrap content" key={screen}>
      {screen === "home" ?
        <Home tutorial={() => start("training",[PUZZLES.find(p=>p.id === "h002")!])} progress={progress} date={date} daily={() => start("daily", dailyPuzzles(date))} rush={rush}
          archive={() => setPanel("archive")} chapters={() => setPanel("chapters")} cup={toCup} claim={collect} profile={() => navigate("awards")} chest={chest}/> :
        screen === "friends" ? <section className="panel social">
          <Pico mood="cheer"/>
          <h1>OneMove Duel</h1>
          <p>{t("Gioca i cinque puzzle e invia il risultato. Il tuo amico potrà sfidarti quando vuole, senza registrarsi.",
            "Play five boards and send your score. Your friend can play the same positions anytime, no account needed.")}</p>
          {record?.completed ? <ShareChallenge language={language} invite={dailyInvite(startRun("daily", dailyPuzzles(date, record.course ?? 1), progress, date),date)}/> :
            <button className="action" onClick={() => start("daily",dailyPuzzles(date))}>{t("Gioca per sfidare", "Play to challenge")}</button>}
          {progress.cup[date] && <><h2>{t("Coppa Pico", "Pico Cup")}</h2><ShareChallenge language={language} invite={{kind:"cup",date,round:progress.cup[date]}}/></>}
          {progress.duels.length > 0 && <>
            <h2>{t("Duelli recenti","Recent duels")}</h2>
            {progress.duels.map(({date:key,mine,friend,course},i)=>{
              const diff = duelMargin(mine,friend);
              return <button className="duel-row" key={i} onClick={()=>start("training",dailyPuzzles(key, course ?? 1),{course,kind:"daily",date:key,round:friend})}>
                <span>{dayLabel(key,language)} · {diff > 0 ? t("Vittoria","Win") : diff < 0 ? t("Sconfitta","Loss") : t("Pari","Draw")}
                  <strong>{mine.hits}/5 · {clock(mine.ms)} vs {friend.hits}/5 {friend.ms ? "· "+clock(friend.ms) : ""}</strong>
                </span>{t("Rivincita","Rematch")}
              </button>;
            })}
          </>}
          <FriendGroup progress={progress} cup={toCup}/>
        </section> : <>
          <div className="options profile-tabs">
            <button aria-pressed={screen === "awards"} onClick={() => navigate("awards")}>{t("Traguardi","Awards")}</button>
            <button aria-pressed={screen === "collection"} onClick={() => navigate("collection")}>{t("Collezione","Collection")}</button>
          </div>
          <Cabinet date={date} progress={progress} screen={screen} save={saveSettings} />
        </>}
    </main></>}
    {panel === "chapters" && <Chapters close={dismiss} progress={progress} training={()=>setPanel("training")}/>}
    {panel==="lessons" && result && <DailyReview run={result} progress={progress} solve={recover} close={()=>setPanel("result")}/>}
    {panel && panel !== "lessons" && panel !== "chapters" && <Modal title={titles[panel]} closeLabel={t("Chiudi", "Close")} onClose={panel === "settings" ? () => setPanel(null) : dismiss}>
      {panel === "invite" && invite && <>
        <div className="challenge-ribbon">
          <Icon name="trophy"/>
          <div><small>{dayLabel(invite.date, language)} · {t("Sfida del giorno", "Daily Five")}</small>
            <strong>{invite.round.hits}/5 {t("al primo colpo", "on the first try")} {invite.round.ms ? "· "+clock(invite.round.ms) : ""}</strong></div>
        </div>
        <p>{sameDaily ? t("Giochi le stesse cinque posizioni del tuo amico. Ogni mossa senza errori o aiuti vale un punto.",
          "Play your friend’s five boards. Score a point for every first try without a hint.") :
          t("Puoi rigiocare le cinque posizioni del tuo amico in allenamento. La sfida di oggi resta disponibile.",
            "Play your friend’s five boards in training. Today's Daily Five stays available.")}</p>
        <button className="action" onClick={() => start(sameDaily ? "daily" : "training", dailyPuzzles(invite.date, invite.course ?? 1), invite)}>
          {sameDaily && record?.completed ? t("Confronta risultati", "Compare results") : t("Accetta la sfida", "Accept challenge")}
        </button>
        <button className="plain-btn" onClick={dismiss}>{t("Torna alla home", "Go home")}</button>
      </>}
      {panel === "archive" && <>
        <p>{t("Ultimi 30 giorni · Allenati senza cambiare la serie di oggi.", "Last 30 days · Practise without changing today’s streak.")}</p>
        {Array.from({length:30}, (_, i) => {
          const key = new Date(Date.parse(date) - (i+1)*86400000).toISOString().slice(0,10);
          const past = progress.daily[key];
          return <button key={key} className="action light choice" onClick={() => start("training", dailyPuzzles(key))}>
            {dayLabel(key,language)} {past?.completed && " · " + past.marks.filter(m => m === "first").length + "/5"}<ChevronRight/>
          </button>;
        })}
      </>}
      {panel === "settings" && <Settings progress={progress} />}
      {panel === "training" && <Training language={language} start={puzzles => start("training", puzzles)} />}
      {panel === "result" && result && <>
        <div className="finish-bird">
          <Pico mood={countWins(result) ? "cheer" : "think"} />
          {countWins(result) >= 5 && <Confetti/>}
        </div>
        <div className="summary">
          <div><strong>{countWins(result)}</strong>{t("Risolti", "Solved")}</div>
          <div><strong>{result.xp}</strong>XP</div>
          <div><strong>{result.mode === "rush" ? result.score : result.marks.filter(m => m === "first").length}</strong>
            {result.mode === "rush" ? t("Punti", "Score") : t("Al primo colpo", "First try")}</div>
        </div>
        {dailyScore ? <>
          {result.mode==="daily" && result.marks.some(mark=>mark!=="first") &&
            <button className="action" onClick={()=>setPanel("lessons")}>{t("Vai alle lezioni","View lessons")} · {result.marks.filter(mark=>mark!=="first").length}</button>}
          {!!dailyScore.round.ms && <strong className="center">OneMove Duel · {clock(dailyScore.round.ms)}</strong>}
          {opponent && <div className="challenge-ribbon">
            <Icon name="trophy"/><div><small>{t("Al primo colpo", "First try")}</small>
            <strong>{t("Tu", "You")} {dailyScore.round.hits} · {t("Amico", "Friend")} {opponent.round.hits} {opponent.round.ms ? "· "+clock(opponent.round.ms) : ""}</strong>
            <span>{duelMargin(dailyScore.round,opponent.round) === 0 ? t("Pareggio!", "It’s a tie!") :
              duelMargin(dailyScore.round,opponent.round) > 0 ? t("Hai vinto!", "You won!") : t("Vince il tuo amico", "Your friend wins")}</span></div>
          </div>}
          {result.mode === "daily" && record?.completed && !record.chestOpened && <button className="action" onClick={chest}>{t("Apri il forziere", "Open chest")}</button>}
          <button className="action cup-link" onClick={toCup}>
            <Icon name="trophy"/>{t("Coppa Pico · 8 nuovi puzzle","Pico Cup · 8 new puzzles")}
          </button>
          {opponent && <button className="plain-btn" onClick={()=>start("training",dailyPuzzles(opponent.date, opponent.course ?? 1),opponent)}>{t("Rivincita","Rematch")}</button>}
          <ShareChallenge invite={dailyScore} language={language}/>
        </> : <>
          {result.mode === "rush" && <p>{t("Record personale", "Personal best")} · {progress.bestRush}</p>}
          {result.mode === "training" && result.puzzles.length === 1 && !review &&
            <button className="action" onClick={()=>start("daily",dailyPuzzles(date))}>{t("Vai alla sfida","Play Daily Five")}</button>}
          {review ? <button className="action cup-link" onClick={toCup}><Icon name="trophy"/>{t("Torna alla Coppa", "Back to the Cup")}</button> :
          <button className="action" onClick={result.mode === "rush" ? rush : () => setPanel("training")}>{t("Gioca ancora", "Play again")}</button>}
        </>}
        <button className="plain-btn" onClick={() => navigate("home")}>{t("Torna alla home", "Go home")}</button>
      </>}
      {panel === "chest" && <Treasure progress={progress} date={chestDate}
        cup={toCup} play={() => start("daily",dailyPuzzles(date))} collection={() => navigate("collection")} close={() => navigate("home")} />}
      {note && <p role="status" className="copy-note">{note}</p>}
    </Modal>}
    {note && !panel && <div role="status" className="notice">{note}</div>}
  </>;
}
