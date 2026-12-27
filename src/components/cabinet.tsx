import {BoardLab,useTrial} from "./video-rewards";
import { useState } from "react";
import { Check, LockKeyhole, Pin, PinOff } from "lucide-react";
import { Pico } from "./art/pico";
import { Profile } from "./home";
import { Modal } from "./modal";
import { ChessPiece } from "./chess-piece";
import { seasonDays, type Progress } from "@/lib/progress";
import { labels, localName } from "@/lib/language";
import { badgeCount, badgeInfo } from "@/lib/achievements";
import { BADGES, LEVEL_BOARDS, RANKS, THEMES, TITLES, type BoardTheme } from "@/lib/rewards";
import { playSound } from "@/lib/sound";
import { Medal } from "./art/medal";
import { Icon } from "./art/icon";

type Props = { premium:boolean; progress: Progress; screen: "awards" | "collection"; save: (next: Partial<Progress>) => void };

export function Swatch({ theme }: { theme: BoardTheme }) {
  return (
    <div className="swatch">
      {Array.from({ length: 8 },(_, n) =>
        <i key={n} style={{ background: (n + Math.floor(n / 4)) % 2 ? theme.dark : theme.light }}>
          {n === 2 && <ChessPiece type="p" color="b" />}
          {n === 5 && <ChessPiece type="n" color="w" />}
        </i>)}
    </div>
  );
}

function Awards({ progress, save, premium }: Omit<Props, "screen">) {
  const [selected, setSelected] = useState<string | null>(null);
  const lang = progress.language;
  const t = labels(lang);
  const badge = selected && badgeInfo(selected, lang);
  const has = (id: string) => progress.badges.includes(id);
  const ordered = [...BADGES].sort((a,b) => Number(has(b.id)) - Number(has(a.id)));
  const stats = [
    ["flame", t("Serie attuale", "Day streak"), progress.streak],
    ["star", t("Puzzle risolti", "Puzzles solved"), progress.solves],
    ["bolt", t("Record Rush", "Best Rush"), progress.bestRush],
    ["target", t("Combo Rush", "Rush combo"), progress.bestCombo],
  ] as const;
  return (
    <div className="cabinet">
      <h1>{t("I tuoi traguardi", "Your achievements")}</h1>
      <div className="player-row">
        <Profile progress={progress} premium={premium}/>
        <div className="stats">
          {stats.map(([icon,name,value]) => <div key={icon} data-stat={icon}><Icon name={icon}/><strong>{value.toLocaleString(lang)}</strong><small>{name}</small></div>)}
        </div>
      </div>
      <h2>{t("Medaglie", "Badges")} <small>{progress.badges.length} / {BADGES.length}</small></h2>
      <div className="medal-grid">
        {ordered.map(({id}) => {
          const info = badgeInfo(id, lang);
          const pinned = progress.featured === id;
          return (
            <button key={id} onClick={() => setSelected(id)} className={`panel badge-item ${has(id) ? "earned" : ""} ${pinned ? "featured" : ""}`}>
              {pinned && <Pin size={19} fill="currentColor" />}
              <Medal id={id} />
              <strong>{info.name}</strong>
              {has(id) ? <span><Check size={16}/>{pinned ? t("In evidenza", "Featured") : t("Ottenuta","Earned")}</span> :
                <span><LockKeyhole size={14} />{badgeCount(progress,id)} / {info.goal}</span>}
            </button>
          );
        })}
      </div>
      {badge && <Modal title={badge.name} onClose={() => setSelected(null)} closeLabel={t("Chiudi","Close")}>
        <div className="big-medal"><Medal id={badge.id}/></div>
        <p className="center">{badge.detail}</p>
        {has(badge.id) ?
          <button className="action" onClick={() => {
            save({ featured: progress.featured === badge.id ? null : badge.id });
            playSound("good",progress.muted);
            setSelected(null);
          }}>
            {progress.featured === badge.id ? <><PinOff/>{t("Rimuovi dal profilo","Unpin badge")}</> :
              <><Pin/>{t("Mostra sul profilo","Feature on profile")}</>}
          </button> :
          <div className="locked-info">
            {badgeCount(progress, badge.id)} / {badge.goal}
            <div className="track"><span style={{width: `${badgeCount(progress,badge.id) * 100 / badge.goal}%`}}/></div>
          </div>}
      </Modal>}
    </div>
  );
}

export function Cabinet({progress, screen, save, date, premium}: Props & {date:string}) {
  const lang = progress.language;
  const t = labels(lang);
  const [lockedInfo,setLockedInfo] = useState<{title:string;requirement:string;progressText?:string}|null>(null);
  const trial=useTrial();
  if (screen === "awards") return <Awards progress={progress} save={save} premium={premium}/>;
  const months = new Set(Object.keys(progress.daily).map(key=>key.slice(0,7)));
  const trophies = [...months].filter(month=>seasonDays(progress,month)>=5).sort().reverse();
  const scarves = [
    ["red",t("Corallo","Coral"),true],
    ["mint",t("Menta","Mint"),progress.xp>=120],
    ["violet",t("Viola","Violet"),progress.bestCombo>=5],
    ["polar",t("Polare","Polar"),trophies.length>0],
  ] as const;
  return <div className="cabinet">
    <h1>{t("La tua collezione", "Your collection")}</h1>
    <p>{t("I forzieri sbloccano nuovi colori e titoli. Tocca quelli che hai trovato per usarli.", "Chests unlock new colours and titles. Tap an unlocked item to equip it.")}</p>
    <h2>{t("Le sciarpe di Pico","Pico’s scarves")}</h2>
    <div className="scarves">{scarves.map(([id,name,open],i)=>
      <button className="panel" key={id} data-scarf={id} data-locked={!open} aria-pressed={(progress.scarf??"red")===id}
        onClick={()=>open?save({scarf:id}):setLockedInfo({title:name,progressText:["",Math.min(progress.xp,120)+"/120 XP",Math.min(progress.bestCombo,5)+"/5",Math.min(seasonDays(progress,date),5)+"/5"][i],requirement:["","120 XP",t("Combo di 5 in Rush","Rush combo of 5"),t("Completa 5 sfide nello stesso mese","Complete 5 Daily Fives in one month")][i]})}>
        <Pico mood={open?"wave":"idle"}/>{name}
        {!open && <small><LockKeyhole size={14}/>{["","120 XP","Rush ×5",t("Trofeo","Trophy")][i]}</small>}
      </button>)}</div>
    <p>{t("Trofeo mensile · Completa 5 sfide giornaliere","Monthly trophy · Finish 5 Daily Fives")} · {Math.min(seasonDays(progress,date),5)}/5</p>
    {trophies.length>0 && <div className="prize"><Icon name="trophy"/>{trophies.join(" · ")}</div>}
    <h2>{t("Scacchiere", "Boards")} <small>{progress.unlockedThemes.length} / {THEMES.length + LEVEL_BOARDS.length}</small></h2>
    <BoardLab/>
    <div className="theme-grid">{[...THEMES, ...LEVEL_BOARDS].map(theme => {
      const locked = !progress.unlockedThemes.includes(theme.id);
      return <button key={theme.id} data-locked={locked} aria-pressed={!trial&&theme.id === progress.activeTheme}
        className="panel board-option" onClick={() => { if(locked){setLockedInfo({title:localName(theme.name,lang),progressText:LEVEL_BOARDS.includes(theme)?Math.min(progress.xp,RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp)+"/"+RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp+" XP":t("Forzieri aperti: ","Chests opened: ")+progress.chestsOpened,requirement:LEVEL_BOARDS.includes(theme)?RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp+" XP":t("Apri i forzieri giornalieri per trovare questa scacchiera.","Open daily chests to find this board.")});return;} save({activeTheme: theme.id,videos:progress.videos?{...progress.videos,equipped:undefined,updated:Date.now()}:undefined}); playSound("select",progress.muted); }}>
        <Swatch theme={theme}/>
        <span>{localName(theme.name,lang)}{locked && LEVEL_BOARDS.includes(theme) && " · " + RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp + " XP"} {locked ? <LockKeyhole /> : theme.id === progress.activeTheme && <Check/>}</span>
      </button>;
    })}</div>
    <h2>{t("Titoli", "Titles")} <small>{progress.unlockedTitles.length} / {TITLES.length}</small></h2>
    <div className="title-grid">{TITLES.map(name => {
      const locked = !progress.unlockedTitles.includes(name);
      return <button className="panel title-option" data-locked={locked} key={name} aria-pressed={progress.activeTitle === name}
        onClick={() => { if(locked){setLockedInfo({title:localName(name,lang),progressText:t("Forzieri aperti: ","Chests opened: ")+progress.chestsOpened,requirement:t("Apri i forzieri giornalieri per trovare questo titolo.","Open daily chests to find this title.")});return;} save({ activeTitle:name }); playSound("select",progress.muted); }}>
        {localName(name,lang)} {locked ? <LockKeyhole /> : name === progress.activeTitle && <Check/>}
      </button>;
    })}</div>
    {lockedInfo && <Modal title={lockedInfo.title} closeLabel={t("Chiudi","Close")} onClose={()=>setLockedInfo(null)}><p><LockKeyhole size={18}/> {t("Come sbloccare","How to unlock")}</p><p>{lockedInfo.requirement}</p>{lockedInfo.progressText&&<p><strong>{lockedInfo.progressText}</strong></p>}<button className="action" onClick={()=>setLockedInfo(null)}>{t("Ho capito","Got it")}</button></Modal>}
  </div>;
}
