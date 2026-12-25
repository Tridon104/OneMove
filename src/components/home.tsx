import { AnimatedNumber } from "./animated-number";
import { livePresence } from "./use-online-players";
import { RankLadder } from "./rank-ladder";
import { CupArt } from "./art/cup";
import { useState, useEffect } from "react";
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
import { LEVEL_BOARDS, RANKS, nextRank, rankForXp } from "@/lib/rewards";
import { dailySteps } from "@/lib/session";

export type Screen = "home" | "cup" | "friends" | "awards" | "collection";
type Navigate = (to: Screen) => void;

function LanguageFlag({ language }: { language: Language }) {
  const italian = language === "en";
  const label = italian ? "Passa all’italiano" : "Switch to English";
  return (
    <button className="language-flag" aria-label={label} title={label} lang={italian ? "it" : "en"}
      onClick={() => saveProgress({ ...loadProgress(), language: italian ? "it" : "en", languageChosen: true })}>
      <span aria-hidden="true">{language.toUpperCase()}</span><svg viewBox="0 0 36 24" aria-hidden="true">
        {italian ? <>
          <path fill="#fff" d="M0 0h36v24H0z"/>
          <path fill="#00966b" d="M0 0h12v24H0z"/>
          <path fill="#ef4355" d="M24 0h12v24H24z"/>
        </> : <>
          <path fill="#24498a" d="M0 0h36v24H0z"/>
          <path stroke="white" strokeWidth="5" d="m0 0 36 24M36 0 0 24"/>
          <path stroke="#e23f55" strokeWidth="2" d="m0 0 36 24M36 0 0 24"/>
          <path stroke="white" strokeWidth="8" d="M18 0v24M0 12h36"/>
          <path stroke="#e23f55" strokeWidth="5" d="M18 0v24M0 12h36"/>
        </>}
      </svg>
    </button>
  );
}

function Navigation({progress,screen,navigate,mobile=false}:{progress:Progress;screen:Screen;navigate:Navigate;mobile?:boolean}) {
  const t=labels(progress.language);
  const links = [
    ["home", "house", t("Gioca", "Play")],
    ["cup", "trophy", t("Coppa", "Cup")],
    ["friends", "users", t("Amici", "Friends")],
    ["awards", "star", t("Profilo", "Profile")],
  ] as const;

  return <nav className={mobile?"bottom-navigation":"desktop-navigation"} aria-label={t("Menu principale", "Main menu")}>
          {links.map(([id, icon, title]) =>
            <button key={id} onClick={() => navigate(id)} aria-current={(screen === id || (screen === "collection" && id === "awards")) ? "page" : undefined}>
              {icon === "users" ? <Users color="#7956d2" strokeWidth={3}/> : <Icon name={icon} />}{title}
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
        <div className="identity">
          <button className="brand" aria-label="OneMove" onClick={() => navigate("home")}><Icon name="rook" />One<span>Move</span></button>
          {online && <small className="online-players" title={livePresence
            ? t("Browser attivi negli ultimi 2 minuti", "Active browsers in the last 2 minutes")
            : t("Simulazione in base all’ora locale", "Simulation based on local time")}>
            <span>{t("Giocatori online", "Online players")} · </span>{online}<em>online</em>
          </small>}
        </div>
        <Navigation progress={progress} screen={screen} navigate={navigate}/>
        <div className="wallet">
          <button onClick={streak} aria-label={t(`Serie di ${progress.streak} giorni`, `${progress.streak} day streak`)}><Icon name="flame" />{progress.streak}</button>
          <button onClick={xp} aria-label={`${progress.xp} XP · ${t("Dettaglio XP","XP details")}`}><Icon name="gem" /><AnimatedNumber value={progress.xp} still={progress.reducedMotion} compact language={progress.language}/><span>XP</span></button>
          <LanguageFlag language={progress.language} />
          <button className="icon-btn" onClick={settings} aria-label={t("Impostazioni", "Settings")}><Settings /></button>
        </div>
      </div>
    </header>
  );
}

export function Profile({ progress, compact = false }: { progress: Progress; compact?: boolean }) {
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
    <button className={"panel profile" + (compact ? " ascent" : " rank-pass")} data-tier={Math.floor((level-1)/4)} onClick={()=>setOpen(true)}>
      {!compact && <div className="pass-top"><span>ONEMOVE ✦ {t("RANGO","RANK")}</span><b>{progress.username ?? t("Giocatore","Player")}</b></div>}
      {compact ? <div className="route">
        <Crest level={level}/>
        <div><small>{t("Livello","Level")} {level}</small><h2>{localName(rank.title,lang)}</h2></div>
        {upcoming && <><ChevronRight size={19}/><div><small>{t("Prossimo","Next")} · {level+1}</small><h2>{localName(upcoming.title,lang)}</h2></div>
          <Crest level={level+1}/></>}
      </div> : <div className="level">
        <Crest level={level}/>
        <div>
          <small>{t("Livello", "Level")} {level}</small>
          <h2>{localName(rank.title, lang)}</h2>
          <p>{localName(progress.activeTitle, lang)}</p>
          {progress.featured && <p className="pinned-name"><Medal id={progress.featured}/>{badgeInfo(progress.featured,lang).name}</p>}
        </div>
        <ChevronRight className="profile-link" />
      </div>}
      <div className="track" role="progressbar" aria-label={t("Progresso livello","Level progress")} aria-valuenow={Math.floor(pct)}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="xp-line">
        <b>{upcoming ? (upcoming.minXp - progress.xp) + t(" XP mancanti", " XP to go") : t("Livello massimo", "Max level")}</b>
        {!compact && upcoming && <strong>→ {localName(upcoming.title,lang)}</strong>}
        {compact && reward && <span className="preview-board"><i style={{background:`conic-gradient(${reward.dark} 25%,${reward.light} 0 50%,${reward.dark} 0 75%,${reward.light} 0)`}}/>
          {localName(reward.name,lang)}</span>}
      </div>
      {!compact && reward && <div className="preview-board"><i style={{background:`conic-gradient(${reward.dark} 25%,${reward.light} 0 50%,${reward.dark} 0 75%,${reward.light} 0)`}}/>
        {t("Scacchiera", "Board")} · {localName(reward.name,lang)}</div>}
      {!compact && <div className="pass-foot"><b>{progress.xp.toLocaleString(lang)} XP</b>{t("Tutti i livelli","All levels")} →</div>}
    </button>
    {open && <RankLadder progress={progress} close={()=>setOpen(false)}/>}
    </>
  );
}

function Missions({ progress, date, claim }: { progress: Progress; date: string; claim: (mission: Mission) => void }) {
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
            <Icon name={icons[id]} />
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
  tutorial: () => void; progress: Progress; date: string; daily: () => void; rush: () => void;
  archive: () => void; chapters: () => void; cup: () => void; chest: () => void; profile: () => void; info:()=>void; claim: (mission: Mission) => void;
};

export function Home({ tutorial, progress, date, daily, rush, archive, chapters, cup, chest, profile, claim, info }: Props) {
  const t = labels(progress.language);
  const today = progress.daily[date];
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
        <section className="daily panel">
          <div className="hero">
            <Landscape done={done} />
            <div className="hero-content">
              <div className="date"><CalendarDays size={16} />{dayLabel(date, progress.language)}</div>
              <h1>{t("Sfida del giorno", "Daily Five")}</h1>
              <div className="meta"><Puzzle />{t("5 puzzle", "5 puzzles")} <i /><Clock3 />2 min</div>
              <button className="action start" onClick={ready ? chest : daily}>
                {ready ? <Chest /> : <Play fill="currentColor" />}
                {ready ? t("Apri il forziere", "Open chest") : done ? t("Risultati", "Results") :
                 steps.length===5 ? t("Lezioni","Lessons") : steps.length ? t("Riprendi", "Resume") + " · " + steps.length + "/5" : <><span className="long-cta">{t("Gioca la sfida di oggi", "Play today’s challenge")}</span><span className="short-cta">{t("Gioca oggi","Play today")}</span></>}
              </button>
            </div>
          </div>
          <div className="journey" aria-label={t(`${steps.length} puzzle su 5`, `${steps.length} of 5 puzzles`)}>
            {[0,1,2,3,4].map(n => <div key={n} className={`stage ${steps[n]==="study" ? "deferred" : steps[n] ? "complete" : n === steps.length ? "current" : ""}`}>
              <span aria-label={t("Puzzle","Puzzle")+" "+(n+1)+" · "+(steps[n]==="study"?t("Da ripassare","Review"):steps[n]?t("Risolto","Solved"):n===steps.length?t("Corrente","Current"):t("Da fare","To do"))}>{steps[n]==="study" ? <BookOpen/> : steps[n] ? <Check /> : n + 1}</span>
              <small>{dailyDifficulty(n, progress.language)}</small>
            </div>)}
            <button className={`daily-chest ${ready ? "ready" : ""}`} onClick={chest}
              aria-label={t("Forziere del giorno", "Daily chest")}><Chest open={!!today?.chestOpened}/></button>
          </div>
          {steps.length>0 && <p className="journey-legend">✓ {t("Risolto","Solved")} · {t("Libro: da ripassare","Book: review")} · {t("Cerchio verde: corrente","Green ring: current")}</p>}
        </section>
        <button className="learn" onClick={tutorial}>
          <Icon name="star"/>{t("Impara le basi con Pico","Learn the basics with Pico")}<ChevronRight size={18}/>
        </button>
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
        <div className="modes">
          <button className="mode rush" onClick={rush}>
            <div className="mode-icon"><RushArt/></div>
            <div><h3>Rush</h3><span>{t("3 vite, un record", "3 lives, one record")}</span></div>
            <ChevronRight />
          </button>
          <button className="mode train" onClick={chapters}>
            <div className="mode-icon"><BookArt/></div>
            <div><h3>{t("Capitoli", "Chapters")}</h3><span>{t("Teoria e pratica", "Learn & practise")}</span></div>
            <ChevronRight />
          </button>
        </div>
        <button className="archive" onClick={archive}><CalendarDays size={20}/>{t("Archivio sfide", "Daily archive")}<ChevronRight size={18}/></button>
      </div>
      <aside>
        <h2 className="section-label">{t("I tuoi progressi","Your progress")}</h2>
        <Profile progress={progress} compact />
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
