import {RankValley,ResultMedal} from "./art/highlights";
import {CoachLink} from "./pico-training";
import {dailyTrack,levelOf} from "@/lib/daily-level";
import {GameArt} from "./app-art";
import {mobilePort} from "@/lib/mobile-ads";
import {isLocalPlay} from "@/lib/play-app";
import {WeekLink} from "./daily-summary";
import {RoyalCrest} from "./art/royal-crest";
import {Sponsor} from "./sponsor";
import {WelcomeWeek} from "./welcome-week";
import {NextDaily} from "./next-daily";
import { Brand } from "@/components/brand";
import {Notice} from "./report";
import {Consent} from "./consent";
import { AnimatedNumber } from "./animated-number";
import { RankLadder } from "./rank-ladder";
import { CupArt } from "./art/cup";
import { useContext, useState, useEffect, type ReactNode } from "react";
import type { CupTable } from "@/lib/cup";
import { BookOpen, Users, CalendarDays, Check, ChevronRight, Clock3, Play, Puzzle, Settings } from "lucide-react";
import { Icon, type IconName } from "./art/icon";
import { Medal } from "./art/medal";
import { badgeInfo } from "@/lib/achievements";
import { Chest } from "./art/chest";
import { Landscape } from "./art/landscape";
import { Crest, RushArt, BookArt } from "./art/modes";
import { dailyDifficulty, labels, localName, type Language } from "@/lib/language";
import { journalFor, MISSIONS, type Mission } from "@/lib/missions";
import { seasonDays, loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ROYAL_TITLE,LEVEL_BOARDS, RANKS, nextRank, rankForXp } from "@/lib/rewards";
import { dailySteps } from "@/lib/session";

export type Screen = "home" | "premium" | "cup" | "friends" | "awards" | "collection";
type Navigate = (to: Screen) => void;

function LanguageFlag({ language }: { language: Language }) {
  const italian = language === "en";
  const label = italian ? "Passa all’italiano" : "Switch to English";
  return (
    <button className="language-flag" aria-label={`${language.toUpperCase()} · ${label}`} title={label} lang={language}
      onClick={() => saveProgress({ ...loadProgress(), language: italian ? "it" : "en", languageChosen: true })}>
      <span>{language.toUpperCase()}</span>
    </button>
  );
}

function Navigation({progress,screen,navigate,mobile=false}:{progress:Progress;screen:Screen;navigate:Navigate;mobile?:boolean}) {
  const t=labels(progress.language);
  const renderArt=useContext(GameArt);
  const links = [
    ["home", "house", t("Gioca", "Play")],
    ["cup", "trophy", t("Coppa", "Cup")],
    ["premium", "crown", "Premium"],
    ["friends", "users", t("Amici", "Friends")],
    ["awards", "star", t("Profilo", "Profile")],
  ] as const;

  return <nav className={mobile?"bottom-navigation":"desktop-navigation"} aria-label={t("Menu principale", "Main menu")}>
          {links.filter(([id])=>isLocalPlay()?id==="home"||id==="awards":true).map(([id, icon, title]) =>
            <button key={id} className={id==="premium"?"premium-tab":undefined} onClick={() => navigate(id)} aria-current={(screen === id || (screen === "collection" && id === "awards")) ? "page" : undefined}>
              {renderArt&&mobile&&(id==="awards"||id==="friends") ?
                renderArt({kind:id==="awards"?"profile-icon":"friends-icon"}) :
                icon === "users" ? <Users color="#7956d2" strokeWidth={3}/> : <Icon name={icon} />}{title}
            </button>)}
        </nav>;
}
export function BottomNavigation(props:{progress:Progress;screen:Screen;navigate:Navigate}) {
  return <Navigation {...props} mobile/>;
}

export function Header({ progress, screen, navigate, settings, online, xp, streak }: {
  online?: number;
  progress: Progress; screen: Screen; navigate: Navigate; settings: () => void; xp:()=>void; streak:()=>void;
}) {
  const t = labels(progress.language);
  return (
    <header className="top">
      <div className="wrap">
        <button className="identity" aria-label="ChessFive" onClick={() => navigate("home")}>
          <Brand/>
          {online && <small className="online-players" title={t("Browser attivi negli ultimi 2 minuti", "Active browsers in the last 2 minutes")}>
            <span>{t("Giocatori online", "Online players")} · </span>{online}<em>online</em>
          </small>}
        </button>
        <Navigation progress={progress} screen={screen} navigate={navigate}/>
        <div className="wallet">
          <button onClick={streak} title={t("La tua serie","Your streak")} aria-label={t(`Serie di ${progress.streak} giorni`, `${progress.streak} day streak`)}><Icon name="flame" />{progress.streak}</button>
          <button onClick={xp} title={t("Dettaglio XP","XP details")} aria-label={`${progress.xp} XP · ${t("Dettaglio XP","XP details")}`}><Icon name="gem" /><AnimatedNumber value={progress.xp} still={progress.reducedMotion} compact language={progress.language}/><span>XP</span></button>
          <LanguageFlag language={progress.language} />
          <button className="icon-btn" onClick={settings} title={t("Impostazioni","Settings")} aria-label={t("Impostazioni", "Settings")}><Settings /></button>
        </div>
      </div>
    </header>
  );
}

export function Profile({ progress, compact = false, premium = false }: { progress: Progress; compact?: boolean; premium?: boolean }) {
  const [open,setOpen] = useState(false);
  const lang = progress.language;
  const t = labels(lang);
  const rank = rankForXp(progress.xp);
  const level = RANKS.indexOf(rank) + 1;
  const upcoming = nextRank(progress.xp);
  const pct = upcoming ? (progress.xp - rank.minXp) * 100 / (upcoming.minXp - rank.minXp) : 100;
  const reward = LEVEL_BOARDS[level-1];


  return (
    <>
    <button data-royal={premium&&!compact} className={"panel profile" + (compact ? " ascent" : " rank-pass")} data-tier={Math.floor((level-1)/4)} onClick={()=>setOpen(true)}>
      {compact ? <div className="route">
        <Crest level={level}/>
        <div><small>{t("Livello","Level")} {level}</small><h2>{localName(rank.title,lang)}</h2></div>
        {upcoming && <><ChevronRight size={19}/><div><small>{t("Prossimo","Next")} · {level+1}</small><h2>{localName(upcoming.title,lang)}</h2></div>
          <Crest level={level+1}/></>}
      </div> : <div className="rank-scene">
        <RankValley/>
        <Crest level={level}/>
        <div className="rank-id">
          <div className="rank-number">{premium&&<span className="premium-badge"><RoyalCrest/> Premium</span>}
            <span>{t("Livello","Level")} {level}</span>
          </div>
          <h2>{localName(rank.title, lang)}</h2>
          <p>{localName(!premium&&progress.activeTitle===ROYAL_TITLE?"Quiet Eye":progress.activeTitle, lang)}</p>
        </div>
      </div>}
      {!compact&&<div className="rank-owner">
        <b>{progress.username || t("Giocatore","Player")}</b>
        <span><Icon name="gem"/>{progress.xp.toLocaleString(lang)} XP</span>
      </div>}
      {!compact&&progress.featured&&<span className="pinned-name"><Medal id={progress.featured}/>{badgeInfo(progress.featured,lang).name}</span>}
      <div className="track" role="progressbar" aria-label={t("Progresso livello","Level progress")} aria-valuenow={Math.floor(pct)}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="xp-line">
        <b>{upcoming ? (upcoming.minXp - progress.xp) + t(" XP mancanti", " XP to go") : t("Livello massimo", "Max level")}</b>
        {!compact && upcoming && <strong><ChevronRight size={16}/> {localName(upcoming.title,lang)}</strong>}
        {compact && reward && <span className="preview-board"><i style={{background:`conic-gradient(${reward.dark} 25%,${reward.light} 0 50%,${reward.dark} 0 75%,${reward.light} 0)`}}/>
          {localName(reward.name,lang)}</span>}
      </div>
      {!compact&&<div className="rank-footer">
        {reward&&<span className="rank-prize">
          <i style={{backgroundImage:`conic-gradient(${reward.dark} 25%,${reward.light} 0 50%,${reward.dark} 0 75%,${reward.light} 0)`}}/>
          <span><small>{t("Scacchiera","Board")}</small>{localName(reward.name,lang)}</span>
        </span>}
        <strong>{t("Tutti i livelli","All levels")}<ChevronRight size={17}/></strong>
      </div>}
    </button>
    {open && <RankLadder progress={progress} close={()=>setOpen(false)}/>}
    </>
  );
}

export function Missions({ progress, date, claim, solvedIcon }: { solvedIcon?:ReactNode; progress: Progress; date: string; claim: (mission: Mission) => void }) {
  const journal = journalFor(progress, date);
  const icons: Record<Mission["id"], IconName> = { solved: "star", mates: "crown", clean: "flame" };
  return (
    <section className="panel missions">
      <h2>{labels(progress.language)("Missioni di oggi", "Daily quests")}</h2>
      {MISSIONS.map(mission => {
        const { id, goal } = mission;
        const got = Math.min(goal, journal[id]);
        const claimed = journal.claimed.includes(id);
        const ready = got === goal && !claimed;
        return (
          <div className="quest" key={id}>
            {id==="solved"&&solvedIcon?solvedIcon:<Icon name={icons[id]} />}
            <div className="quest-info">
              <strong>{mission[progress.language]}</strong>
              <div><div className="track"><span style={{width: `${100 * got / goal}%`}}/></div>{got}/{goal}</div>
            </div>
            {ready ? <button className="claim" aria-label={labels(progress.language)("Riscatta", "Claim") + ` ${mission.xp} XP`} onClick={() => claim(mission)}>+{mission.xp} XP</button> :
              claimed ? <Check className="claimed" aria-label={labels(progress.language)("Riscattato", "Claimed")} /> :
                <span className="bonus">+{mission.xp} XP</span>}
          </div>
        );
      })}
    </section>
  );
}

export function dayLabel(date: string, language: Language) {
  return new Date(date + "T00:00:00Z").toLocaleDateString(language === "it" ? "it-IT" : "en-US",
    { day: "numeric", month: "long", timeZone: "UTC" });
}

type Props = {
  progress: Progress; date: string; daily: () => void; rush: () => void;
  coach:()=>void; week:()=>void; premiumLink:ReactNode; reminder?:()=>void; install:(()=>void)|null; archive: () => void; chapters: () => void; cup: () => void; chest: () => void; profile: () => void; info:()=>void; claim: (mission: Mission) => void;
};

export function Home({ coach,week,premiumLink,reminder,install, progress, date, daily, rush, archive, chapters, cup, chest, profile, claim, info }: Props) {
  const t = labels(progress.language);
  const today = progress.daily[date];
  const course=levelOf(dailyTrack(progress,date));
  const [board,setBoard] = useState<CupTable>();
  useEffect(()=>{
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/cup",{cache:"no-store",signal:controller.signal});
        setBoard(response.ok ? await response.json() : undefined);
      } catch { if (!controller.signal.aborted) setBoard(undefined); }
    }
    void refresh();
    const timer = setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",refresh);controller.abort();};
  },[date]);
  const mine = board?.date === date && board.today.rows.find(row=>row.mine);
  const steps = dailySteps(progress, date);
  const done = !!today?.completed;
  const ready = done && !today.chestOpened;
  return (
    <div className="dashboard">
      <div className="activities">
        <Notice language={progress.language}/>
        <section className="daily panel">
          <div className="hero">
            <Landscape done={done} />
            <div className="hero-content">
              <div className="date"><CalendarDays size={16} />{dayLabel(date, progress.language)}</div>
              <h1>{t("Sfida del giorno", "Daily Five")}</h1>
              <div className="meta"><Puzzle />{t("5 puzzle", "5 puzzles")} <i /><Clock3 />2 min</div>
              <button className="action start" data-results={done&&!ready||undefined} onClick={ready ? chest : daily}>
                {ready ? <Chest /> : done ? <ResultMedal/> : <Play fill="currentColor" />}
                {ready ? t("Apri forziere", "Open chest") : done ? t("Risultati", "Results") :
                 steps.length===5 ? t("Ripassa","Review") : steps.length ? t("Riprendi", "Resume") + " " + (steps.length+1) + "/5" : <><span className="long-cta">{t("Gioca la sfida di oggi", "Play today’s challenge")}</span><span className="short-cta">{t("Gioca oggi","Play today")}</span></>}
              </button>
            </div>
          </div>
          <div className="journey" aria-label={t(`${steps.length} puzzle su 5`, `${steps.length} of 5 puzzles`)}>
            {[0,1,2,3,4].map(n => <div key={n} className={`stage ${steps[n]==="study" ? "deferred" : steps[n] ? "complete" : n === steps.length ? "current" : ""}`}>
              <span role="img" aria-label={t("Puzzle","Puzzle")+" "+(n+1)+" · "+(steps[n]==="study"?t("Da ripassare","Review"):steps[n]?t("Risolto","Solved"):n===steps.length?t("Corrente","Current"):t("Da fare","To do"))}>{steps[n]==="study" ? <BookOpen/> : steps[n] ? <Check /> : n + 1}</span>
              <small>{steps[n] === "study" ? t("Ripasso","Review") : dailyDifficulty(course ? course-4 : n, progress.language)}</small>
            </div>)}
            <button className={`daily-chest ${ready ? "ready" : ""}`} onClick={chest}
              aria-label={t("Forziere del giorno", "Daily chest")}><Chest open={!!today?.chestOpened}/></button>
          </div>
          {!done&&<div style={{margin:"0 4% 14px"}}><WelcomeWeek progress={progress} date={date}/></div>}
          {done&&<NextDaily progress={progress} twice={Object.values(progress.daily).filter(d=>d?.completed).length>=2} bonus={today.weeklyBonus} reminder={reminder} key={date} date={date} language={progress.language} streak={progress.streak} install={install}/>}
        </section>
        {(done||mobilePort())&&<Sponsor slot="home"/>}
        <Consent language={progress.language}/>
        <h2 className="section-label">{t("Altri modi di giocare","More ways to play")}</h2>
        <button className="cup-entry" onClick={cup}>
          <CupArt/>
          <div>
            <strong>{t("Coppa Pico", "Pico Cup")}</strong>
            <span>{mine ? <>{mine.name} <b className="cup-place">#{mine.rank}</b></> :
              progress.username ? progress.username + " · " + (board?.date === date ? t("Senza posizione","Unranked") : t("Classifica","Rankings")) :
              t("Entra in classifica", "Join the rankings")}</span>
          </div>
          <ChevronRight/>
        </button>
        <CoachLink progress={progress} open={coach}/>
        <div className="modes">
          <button className="mode rush" onClick={rush}>
            <div className="mode-icon"><RushArt/></div>
            <div><h3>Rush</h3><span>{t("3 vite, un record", "3 lives, one record")}</span></div>
            <ChevronRight />
          </button>
          <button className="mode train" onClick={chapters}>
            <div className="mode-icon"><BookArt/></div>
            <div><h3>{t("Impara", "Learn")}</h3><span>{t("Teoria e pratica", "Learn & practise")}</span></div>
            <ChevronRight />
          </button>
        </div>
        <button className="archive" onClick={archive}><CalendarDays size={20}/>{t("Archivio sfide", "Daily archive")}<ChevronRight size={18}/></button>
      </div>
      <aside>
        <h2 className="section-label">{t("I tuoi progressi","Your progress")}</h2>
        <Profile progress={progress} compact />
        <WeekLink date={date} progress={progress} open={week}/>
        {premiumLink}
        <Missions progress={progress} date={date} claim={claim} />
        <button className="panel month-goal" onClick={profile}>
          <Icon name="trophy"/><span>{t("Trofeo del mese","Monthly trophy")}
            <small>{t("Completa 5 sfide del giorno","Complete 5 Daily Fives")}</small></span>
          <b>{Math.min(5,seasonDays(progress,date))}/5</b>
        </button>
        <button className="plain-btn" onClick={info}>{t("Informazioni e regole","Information & rules")}</button>
      </aside>
    </div>
  );
}
