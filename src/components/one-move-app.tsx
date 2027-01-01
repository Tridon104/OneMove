"use client";

import {DeviceSettings,useDailyReminder} from "./device-settings";
import {rememberScroll} from "./remember-scroll";
import {AppArt} from "./app-art";
import {mobilePort} from "@/lib/mobile-ads";
import {isLocalPlay,isPlayApp,rememberPlayApp} from "@/lib/play-app";
import {Rewards,Bonus} from "./video-rewards";
import {PicoTraining, CoachLink,CoachActions} from "./pico-training";
import {DailySummary} from "./daily-summary";
import {useInstallPrompt} from "./next-daily";
import { Brand } from "@/components/brand";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {Information} from "./information";
import {Consent} from "./consent";
import {Sponsor,SponsorContext} from "./sponsor";
import {saveDisplayChoice} from "./adsterra";
import {adsterraEnabled} from "@/lib/advertising";
import { BookOpen, MessageCircleQuestion, Share2, ChevronRight, Languages, ShieldCheck, Sparkles, Vibrate, Volume2, VolumeX } from "lucide-react";
import {Account,AccountLink,SavePrompt,PublicScores,clearLocalSync,useCloud,type CloudState} from "./cloud";
import { useOnlinePlayers } from "./use-online-players";
import { Header, BottomNavigation, Home, Profile, dayLabel, type Screen } from "./home";
import { clock } from "@/lib/cup";
import { duelMargin, readInvite, type Invite } from "@/lib/challenge";
import { ShareChallenge } from "./share-challenge";
import { PicoCup } from "./pico-cup";
import { Friends } from "./friends";
import { DailyReview } from "./daily-review";
import { Chapters,type ChapterSelection } from "./chapters";
import { Premium, PremiumLink } from "./premium";
import { Cabinet } from "./cabinet";
import { PlayScreen } from "./play";
import { Modal } from "./modal";
import {BookArt} from "./art/modes";
import {SendArt} from "./art/round";
import {CupArt} from "./art/cup";
import {DailyReward} from "./daily-reward";
import { Chest } from "./art/chest";
import { Treasure, claimChest } from "./treasure";
import { RoundSummary } from "./round-summary";
import { Icon } from "./art/icon";
import {LanguageList} from "./language-picker";
import { languages, asLanguage, dailyDifficulty, labels, localName } from "@/lib/language";
import { claimMission, type Mission } from "@/lib/missions";
import { reserveReady,defaultProgress, getProgressSnapshot, getServerProgressSnapshot, loadProgress,
  parseProgress, saveProgress, seasonDays, subscribeProgress, type Progress } from "@/lib/progress";
import {practiceSet} from "@/lib/annual";
import {protectedIds} from "@/lib/focus";
import { smartCourse, accuracy } from "@/lib/training";
import { rankForXp } from "@/lib/rewards";
import {dailyTrack,tracks,yearCourse} from "@/lib/daily-level";
import { dailyPuzzles, rushPuzzles, todayKey, trainingPuzzles } from "@/lib/schedule";
import { countWins, recoverDaily, startRun, type Run } from "@/lib/session";
import { Basics } from "./basics";
import { Archive } from "./archive";
import { measure, consent, firstStart, visit, reminderVisit } from "@/lib/metrics";
import { prepareOffline } from "@/lib/offline";
import { playSound } from "@/lib/sound";
import { RELEASE } from "@/lib/release";

type Panel = "share" | "account" | "lessons" | "chapters" | "archive" | "invite" | "training" | "settings" | "chest" | "result" | "xp" | "streak" | "trophy" | "info" | "privacy" | "terms" | "contact" | "basics" | "play" | null;

const publicPanels = ["account","chapters","archive","training","settings","xp","streak","trophy","info","privacy","terms","contact","basics","play","chest"] as const;
function readView() {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const view = typeof window!=="undefined"&&/^#(login|unsubscribe)=[a-f0-9]{64}$/.test(location.hash)
    ? "account" : params.get("view");
  const requested = params.get("section") ?? view;
  const privateRoute=isLocalPlay() && [view,requested].some(v=>v==="account"||v==="cup"||v==="friends"||v==="premium");
  const section = requested;
  const screen: Screen = section === "premium" || section === "cup" || section === "friends" || section === "collection" ? section : section === "profile" ? "awards" : "home";
  const panel = publicPanels.find(p => p === view) ?? null;
  const day = params.get("day") ?? "";
  const band=params.get("band")??undefined;
  const lesson=params.get("lesson")??undefined;
  const unitText=params.get("unit");
  const unit=unitText!==null&&/^-?\d+$/.test(unitText)?Math.min(99,Math.max(-1,Number(unitText))):0;
  const chapter:ChapterSelection={band,lesson,unit};
  return {screen:privateRoute?"home" as const:screen,panel:privateRoute?null:panel,chapter,day:/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day && day <= todayKey() ? day : ""};
}

function subscribeDay(refresh: () => void) {
  const timer = window.setInterval(refresh, 30000);
  const midnight=window.setTimeout(refresh,86400000-Date.now()%86400000+10);
  window.addEventListener("focus", refresh);
  return () => { window.clearTimeout(midnight); window.clearInterval(timer); window.removeEventListener("focus", refresh); };
}

function Training({ saved, start, premium }: { premium:boolean;saved: Progress; start: (puzzles: Run["puzzles"],drill?:Run["drill"]) => void }) {
  const [side, setSide] = useState<"w" | "b" | "any">("any");
  const t = labels(saved.language);
  const { skills } = saved;
  const date=todayKey(),course=dailyTrack(saved,date);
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
    <PicoTraining progress={saved} date={date} side={side} start={start} premium={premium}/>
    <button className="practice-smart" onClick={() => start(smartCourse(skills,date,side,course))}>
      <BookArt/><span>{t("Ripasso intelligente","Smart Training")}<small>{t("10 puzzle su misura","10 puzzles for you")}</small></span><ChevronRight/>
    </button>

    <h3>{t("Partite reali · 5 puzzle","Real games · 5 puzzles")}</h3>
    <div className="practice-levels">
      {tracks.map((level,i)=><button className="action light" key={level}
        onClick={()=>start(practiceSet(level,side,protectedIds(saved,date),5,Date.now()))}>
        <AppArt kind={"skill-"+level}><Icon name={i===0?"star":i<3?"target":"crown"}/></AppArt>
        {dailyDifficulty(i,saved.language)}
        <small>{["0–799","800–1249","1250–1649","1650–2049","2050+"][i]}</small>
      </button>)}
    </div>
    <h3>{t("Per tema · 5 puzzle","By theme · 5 puzzles")}</h3>

    {choices.map(([id, icon, name]) =>
      <button key={id} className="action light choice" onClick={() => start(trainingPuzzles(id, side, String(Date.now())))}>
        <AppArt kind={"theme-"+id}><Icon name={icon}/></AppArt>
        <span>{name}<small>{accuracy(skills,id) === null ? t("Inizia a giocare","Start practising") : accuracy(skills,id) + t("% al primo colpo","% first try")}</small></span><ChevronRight />
      </button>)}
    <Bonus offer={{kind:"hint"}} label={t("Un indizio tattico per oggi","One tactical clue for today")}/>
  </div>;
}

function saveSettings(changes: Partial<Progress>) {
  saveProgress({ ...loadProgress(), ...changes });
}

function Settings({ progress, info, basics, cloud, access }: { access:()=>void; cloud:CloudState; progress: Progress; info:()=>void; basics:()=>void }) {
  const t = labels(progress.language);
  const [reset,setReset] = useState<"local"|"all"|null>(null);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  async function erase() {
    if (!reset || busy) return;
    setBusy(true);setStatus("");
    try {
      if (reset==="all") {
        const response=await fetch("/api/cup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete-data"}),signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw Error();
      }
      consent(false);
      window.dispatchEvent(new Event("cf-choice"));
      clearLocalSync();
      saveProgress({...defaultProgress(),language:progress.language,languageChosen:progress.languageChosen,...(reset==="local"?{username:progress.username,club:progress.club,clubName:progress.clubName}:{})});
      if(adsterraEnabled)saveDisplayChoice(false);
      setStatus(t("Progressi azzerati.","Progress reset."));setReset(null);
    } catch {setStatus(t("Non è stato possibile cancellare i dati sul server. Nessun progresso locale è stato modificato. Riprova.","Could not delete server data. Your local progress was not changed. Try again."));}
    finally {setBusy(false);}
  }
  return <div className="settings-list">
    <AccountLink cloud={cloud} progress={progress} open={access}/>
    <div className="setting language-setting"><div className="setting-label"><Languages/>{t("Lingua", "Language")}</div>
      <div className="language-options"><LanguageList language={progress.language}
        onSelect={language=>saveSettings({ language, languageChosen:true })}/></div>
    </div>
    {(["muted","reducedMotion","haptics"] as const).map(pref => {
      const sound = pref === "muted";
      const active = pref === "haptics" ? progress.haptics : !progress[pref];
      return <button key={pref} data-sound-switch={sound||undefined} className="setting" role="switch" aria-checked={active}
        onClick={() => { saveSettings({ [pref]: pref === "haptics" ? !active : active }); if (sound) playSound("hint", active); }}>
        {sound ? active ? <Volume2 /> : <VolumeX /> : pref === "haptics" ? <Vibrate/> : <Sparkles />}
        {sound ? t("Suoni","Sound") : pref === "haptics" ? t("Vibrazione","Haptics") : t("Animazioni", "Animations")}<span className="switch" />
      </button>;
    })}
    {!isLocalPlay()&&<DeviceSettings language={progress.language}/>}
    {!isLocalPlay()&&<Consent language={progress.language} settings/>}
    {!isLocalPlay()&&mobilePort()&&<button className="setting" onClick={()=>mobilePort()?.postMessage("privacy")}>
      <ShieldCheck size={21}/>{t("Privacy annunci AdMob","AdMob privacy")}<ChevronRight/>
    </button>}
    <button className="plain-btn" onClick={info}>{t("Privacy e dati","Privacy & data")}</button>
    <button className="plain-btn setting-link" onClick={basics}><Icon name="star"/>{t("Come si muovono i pezzi","How the pieces move")}<ChevronRight size={18}/></button>
    {!isLocalPlay()&&<PublicScores key={cloud.user?.id} progress={progress}/>}
    {!cloud.user?.id&&<>
    <button className="plain-btn danger-action" onClick={()=>{setStatus("");setReset("local");}}>{t("Azzera progressi locali","Reset local progress")}</button>
    {!isLocalPlay()&&<button className="plain-btn danger-action" onClick={()=>{setStatus("");setReset("all");}}>{t("Elimina progressi e dati della Coppa","Delete progress and Cup data")}</button>}
    </>}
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
  return typeof window === "undefined" || isLocalPlay() ? null : readInvite(window.location.hash, todayKey());
}

function dailyInvite(run: Run, date: string): Invite {
  const marks = run.marks.map(mark => mark === "first");
  return { course:run.puzzles[0]?.annual&&run.puzzles[0].track?yearCourse(run.puzzles[0].track):run.puzzles[0]?.track ?? (run.puzzles[0]?.tactic ? 3 : run.puzzles[0]?.rating ? 2 : undefined), kind: "daily", date, round: { marks, hits: marks.filter(Boolean).length, ms: run.ms } };
}

export function OneMoveApp({appHome}:{appHome?:typeof Home} = {}) {
  const HomeView=appHome??Home;
  useEffect(() => {
    rememberPlayApp();
    if(!appHome)void prepareOffline().catch(() => undefined);
    visit();
    reminderVisit("returnLink");
    const installed = () => measure("install",true);
    window.addEventListener("appinstalled",installed);
    window.addEventListener("focus",visit);
    return () => {
      window.removeEventListener("appinstalled",installed);
      window.removeEventListener("focus",visit);
    };
  }, [appHome]);
  const installOffer=useInstallPrompt();
  const cloud=useCloud();
  const adFree=!cloud.mismatch&&(cloud.user?.plan==="active"||cloud.user?.plan==="ending");
  const freePlan=(!isPlayApp()||!!mobilePort())&&!!cloud.user?.plan&&["off","available","manage"].includes(cloud.user.plan);
  const canAdvertise=!isLocalPlay()&&freePlan&&!cloud.offline&&!cloud.mismatch;
  const online = useOnlinePlayers();
  const raw = useSyncExternalStore(subscribeProgress, getProgressSnapshot, getServerProgressSnapshot);
  const date = useSyncExternalStore(subscribeDay, todayKey, () => "");
  const progress = useMemo(()=>parseProgress(raw),[raw]);
  useDailyReminder(date,!!progress.daily[date]?.completed);

  const language = progress.language;
  const t = useMemo(()=>labels(language),[language]);
  const [saved] = useState(() => {
    if (typeof window === "undefined" || incoming()) return;
    const params=new URLSearchParams(window.location.search);
    const view=params.get("view");
    // Web hydration initially sees the empty server snapshot. Read the
    // browser save once before deciding whether to show the play prompt.
    const resume = (raw==="__server__"?loadProgress():progress).resume;
    if(view==="play"&&params.has("mode")&&resume?.run.mode!==params.get("mode"))return;
    if(view && view!=="play" && !(view==="archive" && params.get("playing")==="1" && resume?.archiveDay===params.get("day")))return;
    return resume?.run.date === todayKey() && resume.run.puzzles[resume.run.index] ? resume : undefined;
  });
  const [game, setGame] = useState<Run | null>(saved?.run ?? null);
  const [newResult,setNewResult]=useState(false);
  const [result, setResult] = useState<Run | null>(null);
  const [opened,setOpened]=useState<ReturnType<typeof claimChest>>();
  const [fromResults,setFromResults]=useState(false);
  const [note, setNote] = useState("");
  const [invite, setInvite] = useState<Invite | null>(incoming);
  const [collectionTarget,setCollectionTarget]=useState<"scarves"|"boards">();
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
  const switchingAtTop=useRef(false);
  const [review, setReview] = useState(saved?.review ?? false);
  const [opponent, setOpponent] = useState<Invite | null>(saved?.target ?? null);
  const [linkRevision,setLinkRevision]=useState(0);
  const [accountReturn,setAccountReturn]=useState<Panel>(null);
  const [panel, setPanel] = useState<Panel>(()=>invite?.kind === "daily" ? "invite" : saved ? null : readView().panel);
  useEffect(() => {
    function receive() {
      if(isLocalPlay())return;
      // Pasting a magic link into the waiting tab may only change the fragment.
      if(!game&&/^#(login|unsubscribe)=[a-f0-9]{64}$/.test(location.hash)){
        setLinkRevision(revision=>revision+1);
        setPanel("account");
        return;
      }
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

  // Defer warm links while a game or modal owns input. Never discard an active run.
  const [pendingLink,queueLink]=useState("");
  const [groupRevision,setGroupRevision]=useState(0);
  useEffect(()=>{
    if(!appHome||isLocalPlay())return;
    const receive=(event:Event)=>{
      const hash=(event as CustomEvent).detail;
      if(typeof hash!=="string"||hash.length>65)return;
      if(!/^#group=[a-f0-9]{32}$/.test(hash)&&!readInvite(hash,todayKey()))return;
      event.preventDefault();
      queueLink(hash);
    };
    window.addEventListener("cf-invitation",receive);
    mobilePort()?.postMessage("invites-ready");
    return ()=>window.removeEventListener("cf-invitation",receive);
  },[appHome]);
  const openLink=useEffectEvent((hash:string)=>{
    queueLink("");
    if(hash.startsWith("#group=")){
      setGroupRevision(n=>n+1);
      setInvite(null);
      setScreen("friends");
      history.replaceState(history.state,"","/?view=friends"+hash);
    }else{
      history.replaceState(history.state,"",location.pathname+location.search+hash);
      window.dispatchEvent(new Event("hashchange"));
    }
  });
  useEffect(()=>{
    if(!pendingLink||game||cupPlaying||panel)return;
    // Some subviews, including Join group, manage their own dialog.
    if(!document.querySelector(".modal")){openLink(pendingLink);return}
    const observer=new MutationObserver(()=>{
      if(document.querySelector(".modal"))return;
      observer.disconnect();
      openLink(pendingLink);
    });
    observer.observe(document.body,{childList:true,subtree:true});
    return ()=>observer.disconnect();
  },[pendingLink,game,cupPlaying,panel]);

  function openAccount(){
    if(isLocalPlay())return;
    setAccountReturn(panel);
    setPanel("account");
  }

  function dismiss() {
    if(panel==="share"){setPanel("result");return;}
    if(panel==="account"){
      if(/^#(login|unsubscribe)=/.test(location.hash))history.replaceState(history.state,"",location.pathname+location.search);
      setPanel(accountReturn);
      setAccountReturn(null);
      return;
    }
    if(panel==="chapters")setChapterSelection({});
    if(panel==="archive"){setArchiveDate("");setArchiveGame(false);}
    if (invite) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setInvite(null);
    setPanel(null);
  }
  useEffect(() => {
    const scarf=progress.scarf??"red";
    document.documentElement.dataset.scarf=!adFree&&(scarf==="solar"||scarf==="ocean")?"red":scarf;
    document.documentElement.lang = language;
    if(appHome)mobilePort()?.postMessage("language:"+language);
    document.documentElement.dataset.still = String(progress.reducedMotion);
  }, [appHome, language, progress.reducedMotion, progress.scarf, adFree]);
  useEffect(() => {
    if (!note) return;
    const timeout = window.setTimeout(() => setNote(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [note]);

  function navigate(to: Screen) {
    setCollectionTarget(undefined);
    if(isLocalPlay() && (to==="cup" || to==="friends" || to==="premium"))return;
    if(appHome && screen===to)window.scrollTo({top:0,behavior:progress.reducedMotion?"instant":"smooth"});
    if(appHome && to!==screen)switchingAtTop.current=window.scrollY===0;
    setArchiveGame(false);
    setArchiveDate("");
    setCupPlaying(false);setCupInterrupted(false);
    if (to === "collection") measure("collection");
    setScreen(to);
    setGame(null);
    dismiss();

  }

  function start(mode: Run["mode"], puzzles: Run["puzzles"]=[], target: Invite | null = null, isReview = false, archiveDay = "", drill?:Run["drill"]) {
    setRequestedMode(mode);
    setReview(isReview);
    setOpponent(target);
    const draft = loadProgress();
    const course=dailyTrack(draft,date);
    if (mode === "daily") puzzles=dailyPuzzles(date,course);
    const run = startRun(mode, puzzles, draft, date);
    if(mode==="training"&&drill)run.drill=drill;
    if (mode === "daily" && !run.index && !draft.daily[date]) {
      draft.daily[date] = {course:course===1?undefined:course,marks:[],completed:false,chestOpened:false,started:run.started};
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
    if (past && run.puzzles.length===5 && countWins(run) === run.puzzles.length) {
      const draft = loadProgress();
      draft.archiveDone = {...draft.archiveDone,[past]:true};
      saveProgress(draft);
    }
    navigate("home");
    if (past) { setArchiveGame(true); setArchiveDate(past); }
    setNewResult(!!game);
    setResult(run);
    setPanel("result");
  }

  function recover(index:number) {
    if (!result || result.date !== todayKey()) return;
    const draft = loadProgress();
    const next = recoverDaily(draft,result,index);
    if (!next) return;
    if (draft.daily[result.date].completed) { measure("dailyDone"); setNewResult(true); }
    saveProgress(draft);
    setResult(next);
  }

  function rush() {
    start("rush", rushPuzzles(String(Date.now()),date,dailyTrack(progress,date)));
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
    setFromResults(panel==="result");
    setOpened(claimChest(day,language));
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
    if(!progress.languageChosen && lang && Object.hasOwn(languages,lang))saveSettings({language:asLanguage(lang),languageChosen:true});
    start("daily");
  });
  const serverSnapshot=raw==="__server__";
  useLayoutEffect(()=>{
    if(!date||serverSnapshot||game||cupPlaying)return;
    const atTop=switchingAtTop.current;
    switchingAtTop.current=false;
    const cleanup=rememberScroll("one-move-page-scroll:"+screen,undefined,atTop);
    if(screen==="collection"&&collectionTarget){
      const target=document.querySelector<HTMLElement>(collectionTarget==="boards"?".cabinet .cf-lab":".cabinet .collection-groups");
      if(target instanceof HTMLDetailsElement)target.open=true;
      target?.scrollIntoView({block:"start",behavior:"instant"});
    }
    return cleanup;
  },[screen,date,game,cupPlaying,serverSnapshot,collectionTarget]);

  useEffect(() => {
    if (!date || serverSnapshot) return;
    const params = new URLSearchParams(location.search);
    if(params.get("start")==="daily"&&!invite){
      const lang=params.get("lang");
      params.delete("start");params.delete("lang");
      history.replaceState(null,"",location.pathname+"?"+params.toString());
      queueMicrotask(()=>openDaily(lang));
      return;
    }
    const view = panel==="account" ? "account" : archiveGame ? "archive" : game ? "play" : panel && publicPanels.some(p=>p===panel) ? panel : panel ? "play" : screen === "awards" ? "profile" : screen;
    if (view === "home") params.delete("view"); else params.set("view",view);
    if(panel && screen!=="home") params.set("section",screen==="awards"?"profile":screen); else params.delete("section");
    if(view!=="archive"||params.get("day")!==archiveDate){params.delete("position");params.delete("course");}
    if (view === "archive" && archiveDate) params.set("day",archiveDate); else params.delete("day");
    if (archiveGame && game || cupPlaying) params.set("playing","1"); else params.delete("playing");
    if(view==="chapters"){if(chapterSelection.band)params.set("band",chapterSelection.band);else params.delete("band");if(chapterSelection.lesson)params.set("lesson",chapterSelection.lesson);else params.delete("lesson");if(chapterSelection.band)params.set("unit",String(chapterSelection.unit??0));else params.delete("unit");}else{params.delete("band");params.delete("lesson");params.delete("unit");}
    if(view==="play") params.set("mode",game?.mode??requestedMode); else params.delete("mode");
    const query = params.toString();
    const href = location.pathname + (query ? "?" + query : "") + location.hash;
    if (restoring.current) { restoring.current = false; if(href!==location.pathname+location.search+location.hash)history.replaceState({oneMove:true},"",href); currentUrl.current = href; }
    else if (appHome || !routeReady.current) {
      if(!routeReady.current || href!==location.pathname+location.search+location.hash)history.replaceState({oneMove:true},"",href);
      routeReady.current=true; currentUrl.current=href;
    }
    else if (href !== currentUrl.current) { history.pushState({oneMove:true},"",href); currentUrl.current=href; }
    const names: Record<string,string> = {premium:"Premium",account:t("Account","Account"),home:t("Gioca","Play"),cup:t("Coppa Pico","Pico Cup"),friends:t("Amici","Friends"),profile:t("Profilo","Profile"),collection:t("Collezione","Collection"),archive:t("Archivio","Archive"),chapters:t("Impara","Learn"),training:t("Allenamento","Training"),settings:t("Impostazioni","Settings"),xp:"XP",streak:t("Serie","Streak"),trophy:t("Trofeo del mese","Monthly trophy"),info:appHome?t("Regole e assistenza","Rules & support"):t("Informazioni","Information"),privacy:t("Privacy","Privacy"),terms:t("Regole e condizioni","Rules and terms"),contact:t("Contatti","Contact"),basics:t("Impara le basi","Learn the basics"),chest:t("Forziere","Chest"),play:t("Sfida","Play")};
    document.title = "ChessFive · " + (names[view] ?? names.home) + (view==="archive" && archiveDate ? " · "+archiveDate : "");
  },[appHome,date,serverSnapshot,screen,panel,game,archiveGame,archiveDate,language,t,requestedMode,chapterSelection,cupPlaying,invite]);
  useEffect(()=>{
    function back() {
      if (incoming()) return;
      if (game || document.querySelector(".cup-arena")) {
        history.pushState({oneMove:true},"",currentUrl.current || location.href);
        document.querySelector<HTMLButtonElement>(".game-bar button")?.click();
        return;
      }
      const next = readView();
      if(panel==="account"&&accountReturn==="result"&&result&&next.panel===(archiveGame?"archive":"play")){
        restoring.current=true;
        setAccountReturn(null);
        setPanel("result");
        return;
      }
      const mode=new URLSearchParams(location.search).get("mode");
      setRequestedMode(mode==="rush"||mode==="training"?mode:"daily");
      setChapterSelection(next.chapter);setCupPlaying(false);
      restoring.current=true;
      setGame(null); setInvite(null); setArchiveGame(false); setArchiveDate(next.day);
      setScreen(next.screen); setPanel(next.panel);
    }
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[game,panel,accountReturn,result,archiveGame]);

  const nativeBack=useEffectEvent((event:Event)=>{
    const modal=document.querySelectorAll<HTMLButtonElement>(".modal .modal-x");
    const exit=document.querySelector<HTMLButtonElement>(".game-bar button");
    if(modal.length)modal[modal.length-1].click();
    else if(exit)exit.click();
    else if(panel)dismiss();
    else if(screen!=="home")navigate(screen==="collection"?"awards":"home");
    else if(window.scrollY>5)window.scrollTo(0,0);
    else return;
    event.preventDefault();
  });
  useEffect(()=>{
    if(!appHome)return;
    const back=(e:Event)=>nativeBack(e);
    const privacy=()=>setPanel("privacy");
    window.addEventListener("game-back",back);
    window.addEventListener("game-privacy",privacy);
    return ()=>{
      window.removeEventListener("game-back",back);
      window.removeEventListener("game-privacy",privacy);
    };
  },[appHome]);
  useLayoutEffect(()=>{
    if(appHome)document.documentElement.dataset.muted=String(progress.muted);
  },[appHome,progress.muted]);
  useEffect(()=>{
    if(!appHome)return;
    document.documentElement.dataset.haptics=String(progress.haptics);
    mobilePort()?.postMessage(progress.reducedMotion?"motion:off":"motion:on");
  },[appHome,progress.haptics,progress.reducedMotion]);
  useEffect(()=>{
    if(!appHome||serverSnapshot||!date)return;
    const frame=requestAnimationFrame(()=>mobilePort()?.postMessage("ready"));
    return ()=>cancelAnimationFrame(frame);
  },[appHome,serverSnapshot,date]);

  if (!date || raw === "__server__") return <main className="loading-shell" aria-busy="true"><div className="loading-brand"><Brand/></div><div className="loading-placeholder" aria-hidden="true"/><p role="status">Loading · Caricamento…</p></main>;
  if (game) return <Rewards progress={progress} pass={adFree} ads={false}><PlayScreen initial={game} progress={progress} onLeave={leave} onFinish={showResult} archiveDate={archiveGame ? archiveDate : undefined} /></Rewards>;

  const install=installOffer&&Object.values(progress.daily).filter(d=>d?.completed).length>=2?installOffer:null;
  const sameDaily = invite?.date === date && (invite.course??1) === dailyTrack(progress,date);
  const saveOffer=isLocalPlay()?null:<SavePrompt progress={progress} cloud={cloud} open={openAccount}/>;
  // These are synchronous, local screens. Commit the tap in the input event
  // instead of letting background updates interrupt and restart navigation.
  const switchTab=navigate;
  const header = <Header online={online} progress={progress} screen={screen} navigate={switchTab} settings={() => setPanel("settings")} xp={() => setPanel("xp")} streak={() => setPanel("streak")} />;
  const bottomNav = <BottomNavigation progress={progress} screen={screen} navigate={switchTab}/>;
  const footer = appHome ? null : <footer className="app-footer wrap" aria-label={t("Informazioni sul sito","Site information")}><span>ChessFive</span>{(["privacy","terms","contact"] as const).map((view,i)=><a key={view} href={"?view="+view} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();setPanel(view);}}>{[t("Privacy","Privacy"),t("Regole e condizioni","Rules & terms"),t("Contatti","Contact")][i]}</a>)}</footer>;
  const basics = () => setPanel("basics");
  const toCup = () => navigate("cup");
  const premiumLink=!isLocalPlay()&&<PremiumLink cloud={cloud} progress={progress} date={date} open={()=>navigate("premium")}/>;
  const needsLesson=result?.mode==="daily"&&result.marks.includes("study");
  const chestReady=result?.mode==="daily"&&record?.completed&&!record.chestOpened&&!needsLesson;
  const primaryShare=!isLocalPlay()&&dailyScore&&!needsLesson&&!chestReady;
  const backPanel=panel==="share"||panel==="account"&&!!accountReturn;
  const titles = {
    basics:t("Come si muovono i pezzi","How the pieces move"),play:t("Gioca","Play"),xp:t("Punti esperienza","Experience points"), streak:t("La tua serie","Your streak"), trophy:t("Trofeo del mese","Monthly trophy"), info:appHome?t("Regole e assistenza","Rules & support"):t("Informazioni","Information"),privacy:t("Privacy e dati","Privacy & data"),terms:t("Regole e condizioni","Rules & terms"),contact:t("Contatti","Contact"),
    lessons: t("Le tue lezioni","Your lessons"),
    chapters: t("Impara","Learn"),
    archive: t("Archivio sfide", "Daily archive"),
    invite: t("Una sfida per te", "You’ve been challenged"),
    account: cloud.user?.id?t("Il tuo account","Your account"):location.hash.startsWith("#unsubscribe=")?t("Promemoria","Reminders"):t("Accedi a ChessFive","Sign in to ChessFive"),
    settings: t("Impostazioni","Settings"),
    training: "Pico Coach",
    chest: t("Forziere del giorno", "Daily chest"),
    share: t("Condividi risultato","Share result"),
    result: needsLesson ? t("Le tue mosse","Your moves") : result?.mode==="rush" ? t("Fine Rush","Rush complete") : result?.mode==="daily" ? t("Sfida del giorno","Daily Five") : t("Risultati","Results"),
  };
  const surface=panel==="archive"||panel==="chapters"?panel:
    panel==="result"?(archiveGame?null:result?.mode==="rush"?"rush":result?.mode==="daily"?"daily":null):
    screen==="home"||screen==="cup"?screen:null;
  const sponsor=surface&&freePlan&&!cupPlaying&&!cloud.mismatch&&!invite&&!location.hash?
    {surface,language,paused:cloud.offline||!!panel&&(surface==="home"||surface==="cup")} as const:null;
  return <SponsorContext.Provider value={isLocalPlay()?null:sponsor}><Rewards progress={progress} pass={adFree} ads={canAdvertise&&screen!=="cup"&&!invite&&!location.hash}>
    {appHome&&!cupPlaying&&header}
    {screen === "cup" ? <PicoCup saveOffer={saveOffer} key={invite ? invite.date + "-" + invite.round.ms + "-" + invite.round.hits : "open"} header={appHome?null:header} bottomNav={appHome?null:bottomNav} footer={footer} onPlaying={setCupPlaying} interrupted={cupInterrupted} today={date}
      progress={progress} opponent={invite?.kind === "cup" ? invite : null} clear={dismiss}
      practice={puzzles => start("training", puzzles, null, true)}/> : <>
    {!appHome&&header}
    <main className="wrap content" key={screen}>
      {screen === "home" ?
        <HomeView coach={()=>setPanel("training")} week={()=>setPanel("streak")} premiumLink={premiumLink} reminder={cloud.user?.id&&cloud.user.reminders&&!cloud.user.reminder&&!cloud.offline&&!cloud.mismatch?openAccount:undefined} install={install} progress={progress} date={date} daily={() => start("daily")} rush={rush}
          archive={() => {setArchiveDate("");setPanel("archive");}} chapters={() => setPanel("chapters")} cup={toCup} claim={collect} profile={() => setPanel("trophy")} chest={chest} info={()=>setPanel("info")}/> :
        screen === "premium" ? <Premium progress={progress} date={date} cloud={cloud} account={openAccount} coach={()=>setPanel("training")} collection={target=>{navigate("collection");setCollectionTarget(target);}}/> :
        screen === "friends" ? <Friends key={groupRevision} progress={progress} date={date} cup={toCup}
          daily={record?.completed ? dailyInvite(startRun("daily", dailyPuzzles(date, record.course ?? 1), progress, date),date) : null}
          play={()=>start("daily")}
          rematch={target=>start("training",dailyPuzzles(target.date,target.course ?? 1),target)}/> : <>
          <AppArt kind={screen==="awards"?"profile":"collection"}
            title={screen==="awards"?progress.username||t("Profilo","Profile"):t("Collezione","Collection")}
            detail={screen==="awards"?localName(rankForXp(progress.xp).title,language):t("I tuoi premi","Your rewards")}/>
          <AccountLink cloud={cloud} progress={progress} open={openAccount} profile/>
          {premiumLink}
          {screen==="awards"&&<CoachLink progress={progress} open={()=>setPanel("training")}/>}
          <div className="options profile-tabs sliding-tabs">
            <button aria-pressed={screen === "awards"} onClick={() => switchTab("awards")}>{t("Traguardi","Awards")}</button>
            <button aria-pressed={screen === "collection"} onClick={() => switchTab("collection")}>{t("Collezione","Collection")}</button>
          </div>
          <Cabinet initialGroup={collectionTarget} premium={adFree&&!cloud.mismatch} date={date} progress={progress} screen={screen} save={saveSettings} />
        </>}
    </main>{footer}{!appHome&&bottomNav}</>}
    {appHome&&!cupPlaying&&bottomNav}
    {panel === "chapters" && <Chapters close={dismiss} progress={progress} training={()=>setPanel("training")} selection={chapterSelection} select={setChapterSelection}/>}
    {panel==="lessons" && result && <DailyReview run={result} progress={progress} solve={recover} close={()=>setPanel("result")}/>}
    {panel && panel !== "lessons" && panel !== "chapters" && <Modal key={panel} art={["settings","archive","account","streak","xp","trophy","training","info"].includes(panel)?panel:undefined} title={titles[panel]} scrollKey={["account","share","result","chest","settings"].includes(panel)?undefined:"view:"+screen+":"+panel+(panel==="archive"?":"+archiveDate:"")} back={backPanel} closeLabel={backPanel?t("Indietro","Back"):t("Chiudi", "Close")} onClose={panel==="result"&&archiveGame ? ()=>{setArchiveGame(false);setPanel("archive");} : panel === "settings" ? () => setPanel(null) : dismiss}>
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
      {panel === "play" && <><p>{requestedMode==="training"?t("Scegli un allenamento. Il link non contiene i dati privati della partita originale.","Choose a training session. The link does not include private data from the original run."):requestedMode==="rush"?t("Tre vite, tanti puzzle. Inizia una nuova partita Rush.","Three lives, many puzzles. Start a new Rush run."):t("La sfida del giorno contiene cinque puzzle. Inizia o riprendi dal prossimo quesito.","Daily Five has five puzzles. Start or resume from your next puzzle.")}</p><button className="action" onClick={requestedMode==="training"?()=>setPanel("training"):requestedMode==="rush"?rush:()=>start("daily")}>{requestedMode==="training"?t("Scegli allenamento","Choose training"):requestedMode==="rush"?t("Gioca Rush","Play Rush"):t("Gioca la sfida di oggi","Play today's challenge")}</button></>}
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
        <DailySummary date={date} progress={progress} premium={adFree}/>
        <div className="stat-tip">
          <strong><ShieldCheck size={19}/>{reserveReady(progress)?t("Salvaserie di riserva disponibile","Spare streak freeze ready"):progress.freezeAvailable?t("Salvaserie disponibile","Streak freeze ready"):t("Salvaserie in ricarica","Streak freeze recharging")}</strong>
          {t("Protegge la serie se salti un giorno. Ogni 7 giorni di serie si ricarica e ricevi 100 XP.","Covers one missed day. Every 7 streak days it refills and you earn 100 XP.")}
        </div>
        <Bonus offer={{kind:"freeze"}} label={t("Ricarica il salvaserie","Refill streak protection")}/>
      </>}
      {panel==="trophy" && <>
        <p>{t("Completa cinque sfide del giorno nello stesso mese per raggiungere il traguardo.","Complete five Daily Fives in the same month to reach the goal.")}</p>
        <h3>{Math.min(5,seasonDays(progress,date))}/5</h3><div className="track"><span style={{width:Math.min(100,seasonDays(progress,date)*20)+"%"}}/></div>
        <p>{t("Scadenza","Deadline")}: {new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toLocaleDateString(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</p>
      </>}
      {panel==="info" && <>
        {appHome?<p className="how-to">{t("Tocca un pezzo, poi la casella di arrivo. Puoi anche trascinarlo. Risolvi i cinque puzzle di oggi per aprire il forziere.","Tap a piece and its destination, or drag it into place. Solve today’s five puzzles to open the chest.")}</p>:<>
          <p className="release-marker">ChessFive · {RELEASE}</p>
          <p>{t("ChessFive · cinque puzzle di scacchi al giorno, senza account.","ChessFive · five chess puzzles a day, no account.")}</p>
        </>}
        <button className="action light" onClick={()=>setPanel("privacy")}>{appHome&&<ShieldCheck size={22} aria-hidden="true"/>}{t("Privacy e dati","Privacy & data")}<ChevronRight/></button>
        <button className="action light" onClick={()=>setPanel("terms")}>{appHome&&<BookOpen size={22} aria-hidden="true"/>}{t("Regole e condizioni","Rules & terms")}<ChevronRight/></button>
        <button className="action light" onClick={()=>setPanel("contact")}>{appHome&&<MessageCircleQuestion size={22} aria-hidden="true"/>}{t("Contatti e segnalazioni","Contact & feedback")}<ChevronRight/></button>
        <h3>{t("Glossario","Glossary")}</h3>
        <dl className="glossary">
          <dt>XP</dt><dd>{t("Esperienza per salire di livello.","Experience to level up.")}</dd>
          <dt>Rating</dt><dd>{t("Difficoltà stimata del puzzle.","Estimated puzzle difficulty.")}</dd>
          {!isLocalPlay()&&<><dt>{t("Punti Coppa","Cup points")}</dt><dd>{t("Determinano la classifica della Coppa.","Determine Cup rankings.")}</dd></>}
        </dl>
        {appHome&&<p className="release-marker">ChessFive · {RELEASE}</p>}
      </>}
      {(panel==="privacy"||panel==="terms"||panel==="contact")&&<>
        <Information page={panel} language={language}/>
        <button className="action light" onClick={()=>setPanel("settings")}>{t("Gestisci i tuoi dati","Manage your data")}</button>
      </>}
      {panel==="account"&&<Account premium={screen==="premium"&&!isPlayApp()} key={linkRevision} cloud={cloud} progress={progress} close={dismiss}/>}
      {panel === "settings" && <Settings access={openAccount} cloud={cloud} progress={progress} info={()=>setPanel("privacy")} basics={basics} />}
      {panel === "training" && <Training saved={progress} premium={adFree} start={(puzzles,drill) => start("training", puzzles,null,false,"",drill)} />}
      {panel==="share"&&dailyScore&&<ShareChallenge sheet invite={dailyScore} language={language}/>}
      {panel === "result" && result && <>
        <RoundSummary run={result} language={language}>
          {appHome&&chestReady&&dailyScore&&<DailyReward language={language} onOpen={chest}/>}
        </RoundSummary>
        {(result.mode==="daily"&&!needsLesson||result.drill==="rematch")&&<CoachActions progress={progress} date={date} result={result} week={()=>setPanel("streak")} train={()=>setPanel("training")} start={(p,d)=>start("training",p,null,false,"",d)}/>}
        {dailyScore ? <>
          {opponent && <div className="challenge-ribbon">
            <Icon name="trophy"/><div><small>{t("Al primo colpo", "First try")}</small>
            <strong>{t("Tu", "You")} {dailyScore.round.hits} · {t("Amico", "Friend")} {opponent.round.hits} {opponent.round.ms ? "· "+clock(opponent.round.ms) : ""}</strong>
            <span>{duelMargin(dailyScore.round,opponent.round) === 0 ? t("Pareggio!", "It’s a tie!") :
              duelMargin(dailyScore.round,opponent.round) > 0 ? t("Hai vinto!", "You won!") : t("Vince il tuo amico", "Your friend wins")}</span></div>
          </div>}
          {needsLesson&&<button className="action" onClick={()=>setPanel("lessons")}>
            <BookOpen size={20}/>{t("Completa la sfida","Finish the challenge")}</button>}
          {!appHome&&chestReady&&<button className="action open-chest" onClick={chest}>
            <Chest/>{t("Apri il forziere","Open chest")}<ChevronRight size={20}/></button>}
          {primaryShare&&<button className="action result-share" onClick={()=>setPanel("share")}>
            <Share2 size={20}/>{t("Condividi risultato","Share result")}</button>}
          <div className="result-actions">
            {result.mode==="daily"&&!needsLesson&&
              <button onClick={()=>setPanel("lessons")} aria-label={t("Ripassa le mosse","Review moves")}>{appHome?<BookArt/>:<BookOpen/>}{t("Ripassa","Review")}</button>}
            {!isLocalPlay()&&!primaryShare&&<button className="result-share" onClick={()=>setPanel("share")} aria-label={t("Condividi risultato","Share result")}>{appHome?<SendArt/>:<Share2/>}{t("Condividi","Share")}</button>}
            {isLocalPlay()?<button onClick={()=>navigate("home")}><Icon name="house"/>{t("Gioca","Play")}</button>:<button onClick={toCup} className="result-cup">{appHome?<CupArt/>:<Icon name="trophy"/>}{t("Coppa Pico","Pico Cup")}</button>}
          </div>
          {opponent && <button className="plain-btn" onClick={()=>start("training",dailyPuzzles(opponent.date, opponent.course ?? 1),opponent)}>{t("Rivincita","Rematch")}</button>}
        </> : <>
          {result.mode==="rush"&&<Bonus offer={{kind:"life",run:result}} label={t("Continua con una vita extra","Continue with one extra life")} resume={p=>{
            if(p.resume){setPanel(null);setResult(null);setGame(p.resume.run);}
          }}/>}
          {result.mode === "rush" && <p>{t("Record personale", "Personal best")} · {progress.bestRush}</p>}
          {result.mode === "training" && result.puzzles.length === 1 && !review &&
            <button className="action" onClick={()=>start("daily")}>{t("Vai alla sfida","Play Daily Five")}</button>}
          {archiveGame||result.mode==="training"&&result.puzzles.length===1&&!review ? null : review ? <button className="action cup-link" onClick={toCup}><Icon name="trophy"/>{t("Torna alla Coppa", "Back to the Cup")}</button> :
          <button className="action" onClick={result.mode === "rush" ? rush : () => setPanel("training")}>{t("Gioca ancora", "Play again")}</button>}
        </>}
        {newResult&&saveOffer}
        {result.mode==="daily"&&record?.completed&&result.date===date&&<Sponsor slot="daily"/>}
        {result.mode==="rush"&&<Sponsor slot="rush"/>}
        {archiveGame&&<button className="action" onClick={()=>{setArchiveGame(false);setPanel("archive");}}>{t("Torna all’archivio","Back to archive")}</button>}
      </>}
      {panel === "chest" && <Treasure progress={progress} date={opened?.date || date} initial={opened}
        play={() => start("daily")} collection={() => navigate("collection")}
        close={()=>fromResults&&result?setPanel("result"):navigate("home")} />}
      {note && <p role="status" className="copy-note">{note}</p>}
    </Modal>}
    {note && !panel && <div role="status" className="notice">{note}</div>}
  </Rewards></SponsorContext.Provider>;
}
