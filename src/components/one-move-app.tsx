"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, Languages, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useOnlinePlayers } from "./use-online-players";
import { Header, Home, dayLabel, type Screen } from "./home";
import { clock } from "@/lib/cup";
import { duelMargin, readInvite, type Invite } from "@/lib/challenge";
import { ShareChallenge } from "./share-challenge";
import { PicoCup } from "./pico-cup";
import { Friends } from "./friends";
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
  parseProgress, saveProgress, seasonDays, subscribeProgress, type Progress } from "@/lib/progress";
import { smartCourse, accuracy, ratedPractice } from "@/lib/training";
import { nextRank, rankForXp } from "@/lib/rewards";
import { dailyPuzzles, rushPuzzles, todayKey, trainingPuzzles } from "@/lib/schedule";
import { countWins, recoverDaily, startRun, type Run } from "@/lib/session";
import { PUZZLES } from "@/lib/puzzles";
import { measure, consent, firstStart, visit } from "@/lib/metrics";
import { prepareOffline } from "@/lib/offline";
import { playSound } from "@/lib/sound";

type Panel = "lessons" | "chapters" | "archive" | "invite" | "training" | "settings" | "chest" | "result" | "xp" | "streak" | "trophy" | "info" | null;

const publicPanels = ["chapters","archive","training","settings","xp","streak","trophy","info"] as const;
function readView() {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const view = params.get("view");
  const screen: Screen = view === "cup" || view === "friends" || view === "collection" ? view : view === "profile" ? "awards" : "home";
  const panel = publicPanels.find(p => p === view) ?? null;
  const day = params.get("day") ?? "";
  return {screen,panel,day:/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && day <= todayKey() ? day : ""};
}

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
    if (typeof window === "undefined" || incoming() || new URLSearchParams(window.location.search).has("view")) return;
    const resume = loadProgress().resume;
    return resume?.run.date === todayKey() && resume.run.puzzles[resume.run.index] ? resume : undefined;
  });
  const [game, setGame] = useState<Run | null>(saved?.run ?? null);
  const [result, setResult] = useState<Run | null>(null);
  const [chestDate, setChestDate] = useState("");
  const [note, setNote] = useState("");
  const [invite, setInvite] = useState<Invite | null>(incoming);
  const [screen, setScreen] = useState<Screen>(()=>invite?.kind === "cup" ? "cup" : readView().screen);
  const [archiveDate,setArchiveDate] = useState(()=>readView().day);
  const [archiveGame,setArchiveGame] = useState(false);
  const [archiveFilter,setArchiveFilter] = useState<"all"|"done"|"todo">("all");
  const routeReady = useRef(false);
  const restoring = useRef(false);
  const currentUrl = useRef("");
  const [review, setReview] = useState(saved?.review ?? false);
  const [opponent, setOpponent] = useState<Invite | null>(saved?.target ?? null);
  const [panel, setPanel] = useState<Panel>(()=>invite?.kind === "daily" ? "invite" : readView().panel);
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
    setArchiveGame(false);
    setArchiveDate("");
    if (to === "collection") measure("collection");
    setScreen(to);
    setGame(null);
    dismiss();
    window.scrollTo(0, 0);
  }

  function start(mode: Run["mode"], puzzles: Run["puzzles"], target: Invite | null = null, isReview = false, archiveDay = "") {
    setReview(isReview);
    setOpponent(target);
    const draft = loadProgress();
    if (mode === "daily" && draft.daily[date])
      puzzles = dailyPuzzles(date, draft.daily[date].course ?? 1);
    const run = startRun(mode, puzzles, draft, archiveDay || date);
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
    if (archiveDay) { setArchiveDate(archiveDay); setArchiveGame(true); }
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
    const past = archiveGame;
    navigate("home");
    if (past) { setArchiveGame(true); setArchiveDate(run.date); }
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
    if (archiveGame) { setGame(null); setArchiveGame(false); setPanel("archive"); return; }
    navigate(review ? "cup" : "home");
  }

  useEffect(() => {
    if (!date || raw === "__server__") return;
    const params = new URLSearchParams(location.search);
    const view = archiveGame ? "archive" : game ? "play" : panel && publicPanels.some(p=>p===panel) ? panel : panel ? "play" : screen === "awards" ? "profile" : screen;
    if (view === "home") params.delete("view"); else params.set("view",view);
    if (view === "archive" && archiveDate) params.set("day",archiveDate); else params.delete("day");
    const query = params.toString();
    const href = location.pathname + (query ? "?" + query : "") + location.hash;
    if (restoring.current) { restoring.current = false; currentUrl.current = href; }
    else if (!routeReady.current) { routeReady.current = true; history.replaceState({oneMove:true},"",href); currentUrl.current=href; }
    else if (href !== currentUrl.current) { history.pushState({oneMove:true},"",href); currentUrl.current=href; }
    const names: Record<string,string> = {home:t("Gioca","Play"),cup:t("Coppa Pico","Pico Cup"),friends:t("Amici","Friends"),profile:t("Profilo","Profile"),collection:t("Collezione","Collection"),archive:t("Archivio","Archive"),chapters:t("Capitoli","Chapters"),training:t("Allenamento","Training"),settings:t("Impostazioni","Settings"),xp:"XP",streak:t("Serie","Streak"),trophy:t("Trofeo del mese","Monthly trophy"),info:t("Informazioni","Information"),play:t("Sfida","Play")};
    document.title = "OneMove · " + (names[view] ?? names.home) + (view==="archive" && archiveDate ? " · "+archiveDate : "");
  },[date,raw,screen,panel,game,archiveGame,archiveDate,language,t]);
  useEffect(()=>{
    function back() {
      if (incoming()) return;
      if (game || document.querySelector(".cup-arena")) {
        history.pushState({oneMove:true},"",currentUrl.current || location.href);
        document.querySelector<HTMLButtonElement>(".game-bar button")?.click();
        return;
      }
      const next = readView();
      restoring.current=true;
      setGame(null); setInvite(null); setArchiveGame(false); setArchiveDate(next.day);
      setScreen(next.screen); setPanel(next.panel);
    }
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[game]);

  if (!date || raw === "__server__") return <main className="arena"><p className="brand">One<span>Move</span></p></main>;
  if (game) return <PlayScreen initial={game} progress={progress} onLeave={leave} onFinish={showResult} archiveDate={archiveGame ? game.date : undefined} />;

  const sameDaily = invite?.date === date && invite.course === (record ? record.course : 3);
  const header = <Header online={online} progress={progress} screen={screen} navigate={navigate} settings={() => setPanel("settings")} xp={() => setPanel("xp")} streak={() => setPanel("streak")} />;
  const toCup = () => navigate("cup");
  const titles = {
    xp:"XP", streak:t("La tua serie","Your streak"), trophy:t("Trofeo del mese","Monthly trophy"), info:t("Informazioni","Information"),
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
          archive={() => {setArchiveDate("");setPanel("archive");}} chapters={() => setPanel("chapters")} cup={toCup} claim={collect} profile={() => setPanel("trophy")} chest={chest} info={()=>setPanel("info")}/> :
        screen === "friends" ? <Friends progress={progress} date={date} cup={toCup}
          daily={record?.completed ? dailyInvite(startRun("daily", dailyPuzzles(date, record.course ?? 1), progress, date),date) : null}
          play={()=>start("daily",dailyPuzzles(date))}
          rematch={target=>start("training",dailyPuzzles(target.date,target.course ?? 1),target)}/> : <>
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
        <p>{t("Ultimi 30 giorni · Allenati senza cambiare la serie di oggi.","Last 30 days · Practise without changing today’s streak.")}</p>
        <label>{t("Vai a una data","Jump to a date")} <input type="date" value={archiveDate} max={date}
          min={new Date(Date.parse(date)-30*86400000).toISOString().slice(0,10)} onChange={e=>setArchiveDate(e.target.value)}/></label>
        <div className="options">{(["all","done","todo"] as const).map((filter,i)=><button key={filter} aria-pressed={archiveFilter===filter} onClick={()=>setArchiveFilter(filter)}>{[t("Tutti","All"),t("Fatti","Done"),t("Da fare","To do")][i]}</button>)}</div>
        {archiveDate && <div className="panel archive-detail">
          <h3>{new Date(archiveDate+"T00:00:00Z").toLocaleDateString(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</h3>
          <p>{t("5 puzzle · difficoltà crescente · tattica mista","5 puzzles · increasing difficulty · mixed tactics")}</p>
          <button className="action" onClick={()=>archiveDate===date?start("daily",dailyPuzzles(date)):start("training",dailyPuzzles(archiveDate,progress.daily[archiveDate]?.course??3),null,false,archiveDate)}>{t("Gioca","Play")}</button>
          <button className="plain-btn" onClick={()=>setArchiveDate("")}>{t("Tutte le date","All dates")}</button>
        </div>}
        {Array.from({length:31}, (_, i) => {
          const key = new Date(Date.parse(date) - i*86400000).toISOString().slice(0,10);
          const past = progress.daily[key];
          if (archiveFilter==="done"&&!past?.completed || archiveFilter==="todo"&&past?.completed || archiveDate && key!==archiveDate) return null;
          return <button key={key} className="action light choice" onClick={()=>setArchiveDate(key)}>
            <span>{i===0?t("Oggi","Today")+" · ":""}{new Date(key+"T00:00:00Z").toLocaleDateString(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}<small> · {past?.completed?t("Completata","Done"):past?.marks.length?t("In corso","In progress"):t("Da fare","To do")}</small></span><ChevronRight/>
          </button>;
        })}
      </>}
      {panel==="xp" && <>
        <p>{t("Gli XP sono punti esperienza: risolvendo puzzle e completando missioni o aprendo forzieri sali di livello. Gli aiuti riducono soltanto i bonus, non sottraggono XP già ottenuti.","XP are experience points: solve puzzles, complete quests and open chests to level up. Hints only reduce bonuses, never earned XP.")}</p>
        <h3>{progress.xp} XP · {localName(rankForXp(progress.xp).title,language)}</h3>
        <p>{nextRank(progress.xp)?(nextRank(progress.xp)!.minXp-progress.xp)+" XP · "+localName(nextRank(progress.xp)!.title,language):t("Livello massimo","Max level")}</p>
      </>}
      {panel==="streak" && <>
        <h3>{progress.streak} {t("giorni di serie","day streak")} · {t("Record","Best")} {progress.bestStreak}</h3>
        <p>{t("Completa tutti i cinque puzzle ogni giorno per continuare la serie. Il salva serie protegge un giorno saltato; si ricarica ogni 7 giorni di serie.","Complete all five daily puzzles to continue your streak. A freeze protects one missed day and recharges every seven streak days.")}</p>
        <div className="streak-calendar">{Array.from({length:28},(_,i)=>{const key=new Date(Date.parse(date)-(27-i)*86400000).toISOString().slice(0,10);return <span key={key} data-done={!!progress.daily[key]?.completed} title={key} aria-label={key+" · "+(progress.daily[key]?.completed?t("Completato","Done"):t("Non completato","Not done"))}>{Number(key.slice(-2))}{progress.daily[key]?.completed?" ✓":""}</span>})}</div>
      </>}
      {panel==="trophy" && <>
        <p>{t("Completa cinque sfide del giorno nello stesso mese per raggiungere il traguardo.","Complete five Daily Fives in the same month to reach the goal.")}</p>
        <h3>{Math.min(5,seasonDays(progress,date))}/5</h3><div className="track"><span style={{width:Math.min(100,seasonDays(progress,date)*20)+"%"}}/></div>
        <p>{t("Scadenza","Deadline")}: {new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toLocaleDateString(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</p>
      </>}
      {panel==="info" && <><p>{t("OneMove · cinque puzzle di scacchi al giorno, senza account.","OneMove · five chess puzzles a day, no account.")}</p><p>{t("I progressi sono salvati nel browser. La Coppa invia al server il nome pubblico, le mosse e i risultati; i gruppi usano un codice di invito. Le classifiche di esempio sono contrassegnate.","Progress is stored in your browser. The Cup sends your public name, moves and results to the server; groups use an invitation code. Sample rankings are labeled.")}</p><p>{t("Contatti e documenti legali definitivi non ancora pubblicati.","Final legal documents and contact details are not yet published.")}</p></>}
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
          {archiveGame ? <button className="action" onClick={()=>{setArchiveGame(false);setPanel("archive");}}>{t("Torna all’archivio","Back to archive")}</button> : review ? <button className="action cup-link" onClick={toCup}><Icon name="trophy"/>{t("Torna alla Coppa", "Back to the Cup")}</button> :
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
