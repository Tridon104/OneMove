"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { ChartColumn, ChevronRight, Languages, ShieldCheck, Sparkles, Vibrate, Volume2, VolumeX } from "lucide-react";
import { useOnlinePlayers } from "./use-online-players";
import { Header, BottomNavigation, Home, Profile, dayLabel, type Screen } from "./home";
import { clock } from "@/lib/cup";
import { duelMargin, readInvite, type Invite } from "@/lib/challenge";
import { ShareChallenge } from "./share-challenge";
import { PicoCup } from "./pico-cup";
import { Friends } from "./friends";
import { DailyReview } from "./daily-review";
import { Chapters,type ChapterSelection } from "./chapters";
import { Cabinet } from "./cabinet";
import { PlayScreen } from "./play";
import { Modal } from "./modal";
import { Treasure } from "./treasure";
import { Confetti } from "./art/medal";
import { Pico } from "./art/pico";
import { Icon } from "./art/icon";
import { labels, localName, type Language } from "@/lib/language";
import { claimMission, type Mission } from "@/lib/missions";
import { defaultProgress, getProgressSnapshot, getServerProgressSnapshot, loadProgress,
  parseProgress, saveProgress, seasonDays, subscribeProgress, type Progress } from "@/lib/progress";
import { smartCourse, accuracy, ratedPractice } from "@/lib/training";
import { rankForXp } from "@/lib/rewards";
import { dailyPuzzles, rushPuzzles, todayKey, trainingPuzzles } from "@/lib/schedule";
import { countWins, recoverDaily, startRun, type Run } from "@/lib/session";
import { Basics } from "./basics";
import { Archive } from "./archive";
import { measure, consent, firstStart, visit } from "@/lib/metrics";
import { prepareOffline } from "@/lib/offline";
import { playSound } from "@/lib/sound";
import { RELEASE } from "@/lib/release";

type Panel = "lessons" | "chapters" | "archive" | "invite" | "training" | "settings" | "chest" | "result" | "xp" | "streak" | "trophy" | "info" | "privacy" | "terms" | "contact" | "basics" | "play" | null;

const publicPanels = ["chapters","archive","training","settings","xp","streak","trophy","info","privacy","terms","contact","basics","play","chest"] as const;
function readView() {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const view = params.get("view");
  const section = params.get("section") ?? view;
  const screen: Screen = section === "cup" || section === "friends" || section === "collection" ? section : section === "profile" ? "awards" : "home";
  const panel = publicPanels.find(p => p === view) ?? null;
  const day = params.get("day") ?? "";
  const band=params.get("band")??undefined;
  const lesson=params.get("lesson")??undefined;
  const unitText=params.get("unit");
  const unit=unitText!==null&&/^-?\d+$/.test(unitText)?Math.min(99,Math.max(-1,Number(unitText))):0;
  const chapter:ChapterSelection={band,lesson,unit};
  return {screen,panel,chapter,day:/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day && day <= todayKey() ? day : ""};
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

function Settings({ progress, info, basics }: { progress: Progress; info:()=>void; basics:()=>void }) {
  const t = labels(progress.language);
  const [reset,setReset] = useState<"local"|"all"|null>(null);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const nextReset = new Date(Date.parse(todayKey())+86400000);
  const resetTime = nextReset.toLocaleTimeString(progress.language,{hour:"2-digit",minute:"2-digit"});
  async function erase() {
    if (!reset || busy) return;
    setBusy(true);setStatus("");
    try {
      if (reset==="all") {
        const response=await fetch("/api/cup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete-data"}),signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw Error();
      }
      consent(false);
      saveProgress({...defaultProgress(),language:progress.language,languageChosen:progress.languageChosen,...(reset==="local"?{username:progress.username,club:progress.club,clubName:progress.clubName}:{})});
      setStatus(t("Progressi azzerati.","Progress reset."));setReset(null);
    } catch {setStatus(t("Non è stato possibile cancellare i dati sul server. Nessun progresso locale è stato modificato. Riprova.","Could not delete server data. Your local progress was not changed. Try again."));}
    finally {setBusy(false);}
  }
  return <div className="settings-list">
    <div className="setting language-setting"><div className="setting-label"><Languages/>{t("Lingua", "Language")}</div>
      <div className="language-options" role="group" aria-label={t("Lingua","Language")}>{(["it","en"] as const).map(lang =>
        <button key={lang} aria-pressed={lang === progress.language} onClick={() => saveSettings({ language: lang, languageChosen: true })}>
          <span>{lang.toUpperCase()}</span><small>{lang==="it"?"Italiano":"English"}</small>
        </button>)}</div>
    </div>
    {(["muted","reducedMotion","haptics"] as const).map(pref => {
      const sound = pref === "muted";
      const active = pref === "haptics" ? progress.haptics : !progress[pref];
      return <button key={pref} className="setting" role="switch" aria-checked={active}
        onClick={() => { saveSettings({ [pref]: pref === "haptics" ? !active : active }); if (sound) playSound("hint", active); }}>
        {sound ? active ? <Volume2 /> : <VolumeX /> : pref === "haptics" ? <Vibrate/> : <Sparkles />}
        {sound ? t("Suoni","Sound") : pref === "haptics" ? t("Vibrazione","Haptics") : t("Animazioni", "Animations")}<span className="switch" />
      </button>;
    })}
    <button className="setting" role="switch" aria-checked={!!progress.analytics}
      onClick={()=>{consent(!progress.analytics);saveSettings({analytics:!progress.analytics});}}>
      <ChartColumn/>{t("Statistiche facoltative","Optional analytics")}<span className="switch"/>
    </button>
    <p>{t("Invia conteggi aggregati di utilizzo, errori per tattica, condivisioni e ritorni, senza identificativi.",
      "Send aggregate usage, tactic errors, sharing and return counts without player IDs.")} <a href="?view=privacy" onClick={e=>{e.preventDefault();info();}}>{t("Privacy e dati","Privacy & data")}</a></p>
    <button className="plain-btn setting-link" onClick={basics}><Icon name="star"/>{t("Impara le basi con Pico","Learn the basics with Pico")}<ChevronRight size={18}/></button>
    <div className="settings-storage">
      <h3>{t("Salvataggio locale","Local storage")}</h3>
      <p>{t("I progressi restano in questo browser. Non si sincronizzano tra dispositivi.","Progress stays in this browser and does not sync across devices.")}</p>
      <p>{t("Nuove sfide e missioni alle ","New puzzles and quests at ")}<b>{resetTime}</b> {t("(ora locale).","(local time).")}</p>
    </div>
    <button className="plain-btn" onClick={()=>{const file=new Blob([JSON.stringify({format:"OneMove-progress-v1",exportedAt:new Date().toISOString(),progress:loadProgress()},null,2)],{type:"application/json"});const url=URL.createObjectURL(file);const link=document.createElement("a");link.href=url;link.download="onemove-progress.json";link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus(t("Esportazione avviata. Il file può contenere codici di invito: conservalo in privato.","Export started. The file may contain invitation codes: keep it private."));}}>{t("Esporta progressi (JSON)","Export progress (JSON)")}</button>
    <button className="plain-btn danger-action" onClick={()=>{setStatus("");setReset("local");}}>{t("Azzera progressi locali","Reset local progress")}</button>
    <button className="plain-btn danger-action" onClick={()=>{setStatus("");setReset("all");}}>{t("Elimina progressi e dati della Coppa","Delete progress and Cup data")}</button>
    {reset && <section className="reset-confirm">
      <h3>{t("Confermi la cancellazione?","Confirm deletion?")}</h3>
      <p>{reset==="all"?t("Elimina definitivamente i progressi locali, il profilo e i risultati della Coppa associati al cookie di questo browser. Il gruppo verrà lasciato.","Permanently delete local progress, the Cup profile and scores linked to this browser cookie. You will leave your group."):t("Elimina XP, lezioni, premi e record locali. I risultati pubblici e l’identità della Coppa sul server restano invariati.","Delete local XP, lessons, rewards and records. Public Cup scores and server identity remain unchanged.")}</p>
      <button className="action" disabled={busy} onClick={()=>void erase()}>{busy?t("Cancellazione…","Deleting…"):t("Conferma cancellazione","Confirm deletion")}</button>
      <button className="plain-btn" disabled={busy} onClick={()=>setReset(null)}>{t("Annulla","Cancel")}</button>
    </section>}
    {status && <p role="status">{status}</p>}
  </div>;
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
    const params=new URLSearchParams(window.location.search);
    const view=params.get("view");
    const resume = loadProgress().resume;
    if(view==="play"&&params.has("mode")&&resume?.run.mode!==params.get("mode"))return;
    if(view && view!=="play" && !(view==="archive" && params.get("playing")==="1" && resume?.archiveDay===params.get("day")))return;
    return resume?.run.date === todayKey() && resume.run.puzzles[resume.run.index] ? resume : undefined;
  });
  const [game, setGame] = useState<Run | null>(saved?.run ?? null);
  const [result, setResult] = useState<Run | null>(null);
  const [chestDate, setChestDate] = useState("");
  const [note, setNote] = useState("");
  const [invite, setInvite] = useState<Invite | null>(incoming);
  const [screen, setScreen] = useState<Screen>(()=>invite?.kind === "cup" ? "cup" : readView().screen);
  const [archiveDate,setArchiveDate] = useState(()=>saved?.archiveDay ?? readView().day);
  const [archiveGame,setArchiveGame] = useState(!!saved?.archiveDay);
  const [chapterSelection,setChapterSelection] = useState<ChapterSelection>(()=>readView().chapter);
  const [cupPlaying,setCupPlaying] = useState(false);
  const [cupInterrupted,setCupInterrupted] = useState(()=>typeof window!=="undefined"&&new URLSearchParams(location.search).get("view")==="cup"&&new URLSearchParams(location.search).get("playing")==="1");
  const [requestedMode,setRequestedMode] = useState<Run["mode"]>(()=>{const mode=typeof window!=="undefined"?new URLSearchParams(location.search).get("mode"):null;return mode==="rush"||mode==="training"?mode:"daily";});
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
    if(panel==="chapters")setChapterSelection({});
    if(panel==="archive"){setArchiveDate("");setArchiveGame(false);}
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
    setCupPlaying(false);setCupInterrupted(false);
    if (to === "collection") measure("collection");
    setScreen(to);
    setGame(null);
    dismiss();

  }

  function start(mode: Run["mode"], puzzles: Run["puzzles"], target: Invite | null = null, isReview = false, archiveDay = "") {
    setRequestedMode(mode);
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
      draft.resume = {run,target,review:isReview,...(archiveDay?{archiveDay}:{})};
    }
    else delete draft.resume;
    saveProgress(draft);
    navigate("home");
    if (archiveDay) { setArchiveDate(archiveDay); setArchiveGame(true); }
    setNote("");
    if (run.index >= puzzles.length) {
      showResult(run,target,archiveDay);
      if (run.marks.includes("study")) setPanel("lessons");
    }
    else setGame(run);
  }

  function showResult(run: Run, target = opponent, archiveOrigin = archiveGame ? archiveDate : "") {
    if (target?.kind === "daily") {
      const draft = loadProgress();
      const duel = {course:target.course,date:target.date,mine:dailyInvite(run,target.date).round,friend:target.round};
      draft.duels = [duel, ...draft.duels.filter(d=>JSON.stringify(d)!==JSON.stringify(duel))].slice(0,30);
      saveProgress(draft);
    }
    const past = archiveOrigin;
    if (past && countWins(run) === run.puzzles.length) {
      const draft = loadProgress();
      draft.archiveDone = {...draft.archiveDone,[past]:true};
      saveProgress(draft);
    }
    navigate("home");
    if (past) { setArchiveGame(true); setArchiveDate(past); }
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

  const openDaily=useEffectEvent((lang:string|null)=>{
    if(!progress.languageChosen && (lang==="it"||lang==="en"))saveSettings({language:lang,languageChosen:true});
    start("daily",dailyPuzzles(date));
  });
  const serverSnapshot=raw==="__server__";
  useEffect(()=>{
    if(!date||serverSnapshot||game||cupPlaying)return;
    const key="one-move-page-scroll:"+screen;
    try{window.scrollTo(0,Number(sessionStorage.getItem(key)||0));}catch{}
    const save=()=>{try{sessionStorage.setItem(key,String(window.scrollY));}catch{}};
    window.addEventListener("scroll",save,{passive:true});window.addEventListener("pagehide",save);
    return()=>{window.removeEventListener("scroll",save);window.removeEventListener("pagehide",save);};
  },[screen,date,game,cupPlaying,serverSnapshot]);

  useEffect(() => {
    if (!date || raw === "__server__") return;
    const params = new URLSearchParams(location.search);
    if(params.get("start")==="daily"&&!invite){
      const lang=params.get("lang");
      params.delete("start");params.delete("lang");
      history.replaceState(null,"",location.pathname+"?"+params.toString());
      queueMicrotask(()=>openDaily(lang));
      return;
    }
    const view = archiveGame ? "archive" : game ? "play" : panel && publicPanels.some(p=>p===panel) ? panel : panel ? "play" : screen === "awards" ? "profile" : screen;
    if (view === "home") params.delete("view"); else params.set("view",view);
    if(panel && screen!=="home") params.set("section",screen==="awards"?"profile":screen); else params.delete("section");
    if (view === "archive" && archiveDate) params.set("day",archiveDate); else params.delete("day");
    if (archiveGame && game || cupPlaying) params.set("playing","1"); else params.delete("playing");
    if(view==="chapters"){if(chapterSelection.band)params.set("band",chapterSelection.band);else params.delete("band");if(chapterSelection.lesson)params.set("lesson",chapterSelection.lesson);else params.delete("lesson");if(chapterSelection.band)params.set("unit",String(chapterSelection.unit??0));else params.delete("unit");}else{params.delete("band");params.delete("lesson");params.delete("unit");}
    if(view==="play") params.set("mode",game?.mode??requestedMode); else params.delete("mode");
    const query = params.toString();
    const href = location.pathname + (query ? "?" + query : "") + location.hash;
    if (restoring.current) { restoring.current = false; if(href!==location.pathname+location.search+location.hash)history.replaceState({oneMove:true},"",href); currentUrl.current = href; }
    else if (!routeReady.current) { routeReady.current = true; history.replaceState({oneMove:true},"",href); currentUrl.current=href; }
    else if (href !== currentUrl.current) { history.pushState({oneMove:true},"",href); currentUrl.current=href; }
    const names: Record<string,string> = {home:t("Gioca","Play"),cup:t("Coppa Pico","Pico Cup"),friends:t("Amici","Friends"),profile:t("Profilo","Profile"),collection:t("Collezione","Collection"),archive:t("Archivio","Archive"),chapters:t("Capitoli","Chapters"),training:t("Allenamento","Training"),settings:t("Impostazioni","Settings"),xp:"XP",streak:t("Serie","Streak"),trophy:t("Trofeo del mese","Monthly trophy"),info:t("Informazioni","Information"),privacy:t("Privacy","Privacy"),terms:t("Regole e condizioni","Rules and terms"),contact:t("Contatti","Contact"),basics:t("Impara le basi","Learn the basics"),chest:t("Forziere","Chest"),play:t("Sfida","Play")};
    document.title = "ChessFive · " + (names[view] ?? names.home) + (view==="archive" && archiveDate ? " · "+archiveDate : "");
  },[date,raw,screen,panel,game,archiveGame,archiveDate,language,t,requestedMode,chapterSelection,cupPlaying,invite]);
  useEffect(()=>{
    function back() {
      if (incoming()) return;
      if (game || document.querySelector(".cup-arena")) {
        history.pushState({oneMove:true},"",currentUrl.current || location.href);
        document.querySelector<HTMLButtonElement>(".game-bar button")?.click();
        return;
      }
      const next = readView();
      const mode=new URLSearchParams(location.search).get("mode");
      setRequestedMode(mode==="rush"||mode==="training"?mode:"daily");
      setChapterSelection(next.chapter);setCupPlaying(false);
      restoring.current=true;
      setGame(null); setInvite(null); setArchiveGame(false); setArchiveDate(next.day);
      setScreen(next.screen); setPanel(next.panel);
    }
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[game]);

  if (!date || raw === "__server__") return <main className="loading-shell" aria-busy="true"><div className="loading-brand">Chess<span>Five</span></div><div className="loading-placeholder" aria-hidden="true"/><p role="status">Loading · Caricamento…</p></main>;
  if (game) return <PlayScreen initial={game} progress={progress} onLeave={leave} onFinish={showResult} archiveDate={archiveGame ? archiveDate : undefined} />;

  const sameDaily = invite?.date === date && invite.course === (record ? record.course : 3);
  const header = <Header online={online} progress={progress} screen={screen} navigate={navigate} settings={() => setPanel("settings")} xp={() => setPanel("xp")} streak={() => setPanel("streak")} />;
  const bottomNav = <BottomNavigation progress={progress} screen={screen} navigate={navigate}/>;
  const footer = <footer className="app-footer wrap" aria-label={t("Informazioni sul sito","Site information")}><span>ChessFive</span>{(["privacy","terms","contact"] as const).map((view,i)=><a key={view} href={"?view="+view} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();setPanel(view);}}>{[t("Privacy","Privacy"),t("Regole e condizioni","Rules & terms"),t("Contatti","Contact")][i]}</a>)}</footer>;
  const basics = () => setPanel("basics");
  const toCup = () => navigate("cup");
  const titles = {
    basics:t("Impara le basi con Pico","Learn the basics with Pico"),play:t("Gioca","Play"),xp:t("Punti esperienza","Experience points"), streak:t("La tua serie","Your streak"), trophy:t("Trofeo del mese","Monthly trophy"), info:t("Informazioni","Information"),privacy:t("Privacy e dati","Privacy & data"),terms:t("Regole e condizioni","Rules & terms"),contact:t("Contatti","Contact"),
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
    {screen === "cup" ? <PicoCup key={invite ? invite.date + "-" + invite.round.ms + "-" + invite.round.hits : "open"} header={header} bottomNav={bottomNav} footer={footer} onPlaying={setCupPlaying} interrupted={cupInterrupted} today={date}
      progress={progress} opponent={invite?.kind === "cup" ? invite : null} clear={dismiss}
      practice={puzzles => start("training", puzzles, null, true)}/> : <>
    {header}
    <main className="wrap content" key={screen}>
      {screen === "home" ?
        <Home tutorial={basics} progress={progress} date={date} daily={() => start("daily", dailyPuzzles(date))} rush={rush}
          archive={() => {setArchiveDate("");setPanel("archive");}} chapters={() => setPanel("chapters")} cup={toCup} claim={collect} profile={() => setPanel("trophy")} chest={chest} info={()=>setPanel("info")}/> :
        screen === "friends" ? <Friends progress={progress} date={date} cup={toCup}
          daily={record?.completed ? dailyInvite(startRun("daily", dailyPuzzles(date, record.course ?? 1), progress, date),date) : null}
          play={()=>start("daily",dailyPuzzles(date))}
          rematch={target=>start("training",dailyPuzzles(target.date,target.course ?? 1),target)}/> : <>
          <div className="options profile-tabs sliding-tabs">
            <button aria-pressed={screen === "awards"} onClick={() => navigate("awards")}>{t("Traguardi","Awards")}</button>
            <button aria-pressed={screen === "collection"} onClick={() => navigate("collection")}>{t("Collezione","Collection")}</button>
          </div>
          <Cabinet date={date} progress={progress} screen={screen} save={saveSettings} />
        </>}
    </main>{footer}{bottomNav}</>}
    {panel === "chapters" && <Chapters close={dismiss} progress={progress} training={()=>setPanel("training")} selection={chapterSelection} select={setChapterSelection}/>}
    {panel==="lessons" && result && <DailyReview run={result} progress={progress} solve={recover} close={()=>setPanel("result")}/>}
    {panel && panel !== "lessons" && panel !== "chapters" && <Modal title={titles[panel]} scrollKey={"view:"+screen+":"+panel+(panel==="archive"?":"+archiveDate:"")} closeLabel={t("Chiudi", "Close")} onClose={panel==="result"&&archiveGame ? ()=>{setArchiveGame(false);setPanel("archive");} : panel === "settings" ? () => setPanel(null) : dismiss}>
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
      {panel === "archive" && <Archive progress={progress} date={date} day={archiveDate} select={setArchiveDate} play={(key,puzzles)=>key===date?start("daily",puzzles,null,false,key):start("training",puzzles,null,false,key)}/>}
      {panel === "basics" && <Basics progress={progress} finish={()=>setPanel(null)} chapters={()=>setPanel("chapters")}/>}
      {panel === "play" && <><p>{requestedMode==="training"?t("Scegli un allenamento. Il link non contiene i dati privati della partita originale.","Choose a training session. The link does not include private data from the original run."):requestedMode==="rush"?t("Tre vite, tanti puzzle. Inizia una nuova partita Rush.","Three lives, many puzzles. Start a new Rush run."):t("La sfida del giorno contiene cinque puzzle. Inizia o riprendi dal prossimo quesito.","Daily Five has five puzzles. Start or resume from your next puzzle.")}</p><button className="action" onClick={requestedMode==="training"?()=>setPanel("training"):requestedMode==="rush"?rush:()=>start("daily",dailyPuzzles(date))}>{requestedMode==="training"?t("Scegli allenamento","Choose training"):requestedMode==="rush"?t("Gioca Rush","Play Rush"):t("Gioca la sfida di oggi","Play today's challenge")}</button></>}
      {panel==="xp" && <>
        <div className="stat-total"><Icon name="gem"/>{progress.xp.toLocaleString(language)} XP</div>
        <Profile progress={progress} compact/>
        <p>{t("Guadagni punti esperienza risolvendo puzzle, completando missioni e aprendo forzieri.","Earn experience points by solving puzzles, completing quests and opening chests.")}</p>
        <p className="stat-tip">{t("Gli aiuti riducono solo il bonus. Conservi tutti gli XP già ottenuti.","Hints reduce the bonus. You keep all the XP you have earned.")}</p>
      </>}
      {panel==="streak" && <>
        <div className="stat-total streak-total">
          <Icon name="flame"/>{progress.streak} {progress.streak===1?t("giorno","day"):t("giorni","days")}
          <small>{t("Record","Best")} · {progress.bestStreak}</small>
        </div>
        <p>{t("Risolvi i 5 puzzle del giorno per continuare la serie.","Solve all 5 daily puzzles to keep your streak going.")}</p>
        <div className="streak-calendar">
          <strong>{t("Ultime 4 settimane","Last 4 weeks")}</strong>
          {Array.from({length:28},(_,i)=>{
            const key=new Date(Date.parse(date)-(27-i)*86400000).toISOString().slice(0,10);
            const done=!!progress.daily[key]?.completed;
            return <span key={key} data-done={done} aria-current={key===date?"date":undefined} title={key}
              aria-label={key+" · "+(done?t("Completato","Done"):t("Non completato","Not done"))}>
              {Number(key.slice(-2))}{done&&" ✓"}</span>;
          })}
        </div>
        <div className="stat-tip">
          <strong><ShieldCheck size={19}/>{progress.freezeAvailable?t("Salvaserie disponibile","Streak freeze ready"):t("Salvaserie in ricarica","Streak freeze recharging")}</strong>
          {t("Protegge la serie se salti un giorno. Si ricarica ogni 7 giorni di serie.","Covers one missed day. Recharges every 7 streak days.")}
        </div>
      </>}
      {panel==="trophy" && <>
        <p>{t("Completa cinque sfide del giorno nello stesso mese per raggiungere il traguardo.","Complete five Daily Fives in the same month to reach the goal.")}</p>
        <h3>{Math.min(5,seasonDays(progress,date))}/5</h3><div className="track"><span style={{width:Math.min(100,seasonDays(progress,date)*20)+"%"}}/></div>
        <p>{t("Scadenza","Deadline")}: {new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toLocaleDateString(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</p>
      </>}
      {panel==="info" && <>
        <p className="release-marker">ChessFive · {RELEASE}</p>
        <p>{t("ChessFive · cinque puzzle di scacchi al giorno, senza account.","ChessFive · five chess puzzles a day, no account.")}</p>
        <button className="action light" onClick={()=>setPanel("privacy")}>{t("Privacy e dati","Privacy & data")}<ChevronRight/></button>
        <button className="action light" onClick={()=>setPanel("terms")}>{t("Regole e condizioni","Rules & terms")}<ChevronRight/></button>
        <button className="action light" onClick={()=>setPanel("contact")}>{t("Contatti e segnalazioni","Contact & feedback")}<ChevronRight/></button>
        <h3>{t("Glossario","Glossary")}</h3>
        <dl className="glossary">
          <dt>XP</dt><dd>{t("Esperienza per salire di livello.","Experience to level up.")}</dd>
          <dt>Rating</dt><dd>{t("Difficoltà stimata del puzzle.","Estimated puzzle difficulty.")}</dd>
          <dt>{t("Punti Coppa","Cup points")}</dt><dd>{t("Determinano la classifica della Coppa.","Determine Cup rankings.")}</dd>
        </dl>
      </>}
      {panel==="privacy" && <>
        <h3>{t("Come funziona il salvataggio","How data is saved")}</h3>
        <p>{t("XP, progressi, preferenze, premi, duelli e lezioni sono conservati nel browser. Non c’è un account e non esiste sincronizzazione tra dispositivi. Eliminare i dati del browser può far perdere i progressi.","XP, progress, preferences, rewards, duels and lessons are stored in the browser. There is no account or cross-device sync. Clearing browser data can remove your progress.")}</p>
        <p>{t("La Coppa usa un cookie casuale, con durata fino a 180 giorni, per associare nome pubblico, tentativi e risultati. Il server controlla le mosse ricevute e conserva il punteggio e il tempo. I risultati più vecchi di 31 giorni vengono rimossi quando si avviano nuove partite ufficiali. Il profilo e il gruppo restano finché non vengono cancellati.","The Cup uses a random cookie lasting up to 180 days to associate a public nickname, attempts and scores. The server validates submitted moves and stores the score and time. Scores older than 31 days are removed when new ranked rounds start. Profiles and memberships remain until deleted.")}</p>
        <p>{t("I gruppi condividono nomi e risultati della Coppa con chi possiede il codice. Il nome del gruppo può restare anche se tutti i membri escono. Le statistiche facoltative inviano conteggi aggregati; puoi disattivarle dalle impostazioni. Il servizio può usare cookie tecnici e registri di rete del fornitore di hosting.","Groups share Cup names and scores with members who have the code. Group names can remain after all members leave. Optional analytics send aggregate counts; you can turn them off in settings. The service may use technical cookies and hosting network logs.")}</p>
        <p>{t("Puoi azzerare i progressi e cancellare il profilo Coppa associato a questo browser dalle impostazioni. Questa descrizione tecnica non sostituisce un’informativa legale completa; i riferimenti del titolare devono ancora essere pubblicati.","You can reset progress and delete the Cup profile linked to this browser in settings. This technical description is not a full legal privacy notice; controller details still need to be published.")}</p>
        <button className="action light" onClick={()=>setPanel("settings")}>{t("Gestisci i tuoi dati","Manage your data")}</button>
      </>}
      {panel==="terms" && <>
        <h3>{t("Regole di gioco e fair play","Game rules & fair play")}</h3>
        <p>{t("Daily Five: completa cinque puzzle. Gli aiuti e gli errori eliminano il bonus del primo tentativo. Rush: tre vite. Coppa: un tentativo ufficiale al giorno, senza aiuti; vince il punteggio più alto e, a parità, il tempo minore. Il server verifica le mosse e il tempo. Non usare motori, script o account multipli per alterare la classifica.","Daily Five: finish five puzzles. Hints and mistakes remove the first-try bonus. Rush: three lives. Cup: one ranked attempt per day, no hints; highest score wins, then lowest time. The server verifies moves and time. Do not use engines, scripts or multiple identities to manipulate rankings.")}</p>
        <p>{t("Usa uno pseudonimo e un nome gruppo rispettosi. Sono vietati motori, bot e tentativi multipli.","Engines, bots and repeated ranked attempts are not allowed. Use respectful nicknames and group names.")}</p>
        <p>{t("Il servizio è gratuito e può cambiare. Le condizioni legali definitive devono essere completate dal gestore.","The service is free and may change. Final legal terms must be completed by the operator.")}</p>
      </>}
      {panel==="contact" && <>
        <p>{t("Per segnalazioni tecniche consulta il repository pubblico di ChessFive. Non pubblicare dati personali o richieste relative alla privacy nelle segnalazioni pubbliche.","For technical feedback, visit the public ChessFive repository. Do not post personal data or privacy requests publicly.")}</p>
        <a className="action light" href="https://github.com/Tridon104/OneMove" target="_blank" rel="noreferrer">GitHub · ChessFive</a>
        <p>{t("Un recapito privato del gestore non è ancora stato indicato.","A private operator contact has not yet been provided.")}</p>
      </>}
      {panel === "settings" && <Settings progress={progress} info={()=>setPanel("privacy")} basics={basics} />}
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
            <button className="action" onClick={()=>setPanel("lessons")}>
              {result.marks.includes("study") ? t("Completa la sfida","Finish the challenge") : t("Ripassa le mosse","Review moves")}
            </button>}
          {!!dailyScore.round.ms && <strong className="center result-time">{t("Tempo","Time")} · {clock(dailyScore.round.ms)}</strong>}
          {opponent && <div className="challenge-ribbon">
            <Icon name="trophy"/><div><small>{t("Al primo colpo", "First try")}</small>
            <strong>{t("Tu", "You")} {dailyScore.round.hits} · {t("Amico", "Friend")} {opponent.round.hits} {opponent.round.ms ? "· "+clock(opponent.round.ms) : ""}</strong>
            <span>{duelMargin(dailyScore.round,opponent.round) === 0 ? t("Pareggio!", "It’s a tie!") :
              duelMargin(dailyScore.round,opponent.round) > 0 ? t("Hai vinto!", "You won!") : t("Vince il tuo amico", "Your friend wins")}</span></div>
          </div>}
          {result.mode === "daily" && record?.completed && !record.chestOpened && <button className="action" onClick={chest}>{t("Apri il forziere", "Open chest")}</button>}
          <button className="action cup-link" onClick={toCup}>
            <Icon name="trophy"/>{t("Vai alla Coppa Pico","Go to Pico Cup")}
          </button>
          {opponent && <button className="plain-btn" onClick={()=>start("training",dailyPuzzles(opponent.date, opponent.course ?? 1),opponent)}>{t("Rivincita","Rematch")}</button>}
          <ShareChallenge invite={dailyScore} language={language}/>
        </> : <>
          {result.mode === "rush" && <p>{t("Record personale", "Personal best")} · {progress.bestRush}</p>}
          {result.mode === "training" && result.puzzles.length === 1 && !review &&
            <button className="action" onClick={()=>start("daily",dailyPuzzles(date))}>{t("Vai alla sfida","Play Daily Five")}</button>}
          {archiveGame ? null : review ? <button className="action cup-link" onClick={toCup}><Icon name="trophy"/>{t("Torna alla Coppa", "Back to the Cup")}</button> :
          <button className="action" onClick={result.mode === "rush" ? rush : () => setPanel("training")}>{t("Gioca ancora", "Play again")}</button>}
        </>}
        {archiveGame ? <button className="action" onClick={()=>{setArchiveGame(false);setPanel("archive");}}>{t("Torna all’archivio","Back to archive")}</button> : <button className="plain-btn" onClick={() => navigate("home")}>{t("Torna alla home", "Go home")}</button>}
      </>}
      {panel === "chest" && <Treasure progress={progress} date={chestDate || date}
        cup={toCup} play={() => start("daily",dailyPuzzles(date))} collection={() => navigate("collection")} close={() => navigate("home")} />}
      {note && <p role="status" className="copy-note">{note}</p>}
    </Modal>}
    {note && !panel && <div role="status" className="notice">{note}</div>}
  </>;
}
