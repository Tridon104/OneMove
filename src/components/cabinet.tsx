import {TitleCrown} from "./art/highlights";
import {AppArt,GameArt} from "./app-art";
import {RoyalBoards} from "./royal-boards";
import {BoardLab,useTrial} from "./video-rewards";
import { useContext,useState,useRef,useEffect,startTransition } from "react";
import { Check, LockKeyhole, Pin, PinOff, Crown, Grid2X2, Shirt, ChevronRight } from "lucide-react";
import { Pico } from "./art/pico";
import { Profile } from "./home";
import { Modal } from "./modal";
import { ChessPiece } from "./chess-piece";
import { seasonDays, type Progress } from "@/lib/progress";
import { labels, localName } from "@/lib/language";
import { badgeCount, badgeInfo } from "@/lib/achievements";
import { ROYAL_TITLE,WELCOME_BOARDS,WELCOME_TITLES,BADGES, LEVEL_BOARDS, RANKS, THEMES, TITLES, type BoardTheme } from "@/lib/rewards";
import { playSound } from "@/lib/sound";
import { Medal } from "./art/medal";
import { Icon } from "./art/icon";

const allTitles=[...TITLES,...WELCOME_TITLES];
type Props = { initialGroup?:"boards"|"scarves"; premium:boolean; progress: Progress; screen: "awards" | "collection"; save: (next: Partial<Progress>) => void };

export function Swatch({ theme }: { theme: BoardTheme }) {
  const renderArt=useContext(GameArt);
  if(renderArt)return renderArt({kind:"swatch",light:theme.light,dark:theme.dark});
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

function TitleGrid({progress,save,premium,lockedInfo,close}:Pick<Props,"progress"|"save"|"premium">&{
  lockedInfo?:(title:string)=>void; close?:()=>void;
}){
  const owned=premium?[...progress.unlockedTitles,ROYAL_TITLE]:progress.unlockedTitles;
  const titles:string[]=allTitles.filter(name=>owned.includes(name)).reverse();
  if(premium)titles.unshift(ROYAL_TITLE);
  if(lockedInfo)titles.push(...allTitles.filter(name=>!owned.includes(name)));
  return <div className="title-grid">{titles.map(name=>{
    const locked=!owned.includes(name);
    const active=(progress.activeTitle===ROYAL_TITLE&&!premium?"Quiet Eye":progress.activeTitle)===name;
    return <button className="panel title-option" key={name} data-locked={locked} aria-pressed={active}
      onClick={()=>{
        if(locked){lockedInfo?.(name);return;}
        save({activeTitle:name});
        playSound("select",progress.muted);
        close?.();
      }}>
      <Icon name="crown"/><span>{localName(name,progress.language)}</span>{locked?<LockKeyhole/>:active&&<Check/>}
    </button>;
  })}</div>;
}

function Awards({ progress, save, premium }: Omit<Props, "screen">) {
  // Reserve the scroll range immediately. Mount the off-screen medals on
  // approach or during idle time, whichever comes first.
  const art=useContext(GameArt);
  const grid=useRef<HTMLDivElement>(null);
  const [renderMedals,setRenderMedals]=useState(()=>!art||typeof IntersectionObserver==="undefined");
  useEffect(()=>{
    if(renderMedals||!grid.current)return;
    const show=()=>startTransition(()=>setRenderMedals(true));
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))show();
    },{rootMargin:"200px 0px"});
    observer.observe(grid.current);
    const timer=setTimeout(show,600);
    return ()=>{observer.disconnect();clearTimeout(timer)};
  },[renderMedals]);
  const [choosingTitle,chooseTitle] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const lang = progress.language;
  const t = labels(lang);
  const badge = selected && badgeInfo(selected, lang);
  const has = (id: string) => progress.badges.includes(id);
  const ordered = !renderMedals?[]:[...BADGES].sort((a,b) => Number(has(b.id)) - Number(has(a.id)));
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
        <div className="player-card">
          <Profile progress={progress} premium={premium}/>
          <button className="title-picker" aria-haspopup="dialog" onClick={()=>chooseTitle(true)}>
            <TitleCrown/><span>{t("Cambia titolo","Change title")}</span>
            <b aria-label={t("Titoli sbloccati","Unlocked titles")}>{progress.unlockedTitles.length+Number(premium)}/{allTitles.length+Number(premium)}</b>
            <ChevronRight size={19} strokeWidth={3} aria-hidden="true"/>
          </button>
        </div>
        <div className="stats">
          {stats.map(([icon,name,value]) => <div key={icon} data-stat={icon}><Icon name={icon}/><strong>{value<1000?value:value.toLocaleString(lang)}</strong><small>{name}</small></div>)}
        </div>
      </div>
      <h2>{t("Medaglie", "Badges")} <small>{progress.badges.length} / {BADGES.length}</small></h2>
      <div ref={grid} className="medal-grid" style={renderMedals?undefined:{minHeight:Math.ceil(BADGES.length/2)*180-14}}>
        {ordered.map(({id}) => {
          const info = badgeInfo(id, lang);
          const pinned = progress.featured === id;
          return (
            <button key={id} onClick={() => setSelected(id)} className={`panel badge-item ${has(id) ? "earned" : ""} ${pinned ? "featured" : ""}`}>
              {pinned && <Pin size={19} fill="currentColor" />}
              <AppArt kind="badge" detail={id}><Medal id={id}/></AppArt>
              <strong>{info.name}</strong>
              {has(id) ? <span><Check size={16}/>{pinned ? t("In evidenza", "Featured") : t("Ottenuta","Earned")}</span> :
                <span><LockKeyhole size={14} />{badgeCount(progress,id)} / {info.goal}</span>}
            </button>
          );
        })}
      </div>
      {choosingTitle&&<Modal title={t("Titolo del profilo","Profile title")} onClose={()=>chooseTitle(false)} closeLabel={t("Chiudi","Close")}>
        <TitleGrid premium={premium} progress={progress} save={save} close={()=>chooseTitle(false)}/>
        {progress.unlockedTitles.length<allTitles.length&&<p className="center">{t("Apri i forzieri giornalieri per trovare altri titoli.","Open daily chests to find more titles.")}</p>}
      </Modal>}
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

export function Cabinet({initialGroup,progress, screen, save, date, premium}: Props & {date:string}) {
  const lang = progress.language;
  const t = labels(lang);
  const [lockedInfo,setLockedInfo] = useState<{title:string;requirement:string;progressText?:string}|null>(null);
  const trial=useTrial();
  const [group,select]=useState<"boards"|"titles"|"scarves">(initialGroup??"boards");
  if (screen === "awards") return <Awards progress={progress} save={save} premium={premium}/>;
  const months = new Set(Object.keys(progress.daily).map(key=>key.slice(0,7)));
  const trophies = [...months].filter(month=>seasonDays(progress,month)>=5).sort().reverse();
  const scarves = [
    ["red",t("Corallo","Coral"),true],
    ["mint",t("Menta","Mint"),progress.xp>=120],
    ["violet",t("Viola","Violet"),progress.bestCombo>=5],
    ["polar",t("Polare","Polar"),trophies.length>0],
    ...premium?([["solar",t("Oro reale","Royal gold"),true],["ocean",t("Oceano","Ocean"),true]] as const):[],
  ] as const;
  const boards=[...THEMES,...LEVEL_BOARDS,...WELCOME_BOARDS];
  const unlocked=boards.filter(b=>progress.unlockedThemes.includes(b.id)).reverse();
  const lockedBoards=boards.filter(b=>!progress.unlockedThemes.includes(b.id));
  const groups=[
    ["boards",t("Scacchiere","Boards"),Grid2X2,unlocked.length,boards.length],
    ["titles",t("Titoli","Titles"),Crown,progress.unlockedTitles.length+Number(premium),allTitles.length+Number(premium)],
    ["scarves",t("Sciarpe","Scarves"),Shirt,scarves.filter(([, ,owned])=>owned).length,scarves.length],
  ] as const;
  return <div className="cabinet">
    <h1>{t("La tua collezione", "Your collection")}</h1>
    <div className="collection-groups">
      {groups.map(([id,label,GroupIcon,count,total])=>
        <button key={id} className="panel" data-group={id} aria-pressed={group===id} onClick={()=>select(id)}>
          <AppArt kind={"tile-"+id}><GroupIcon size={23}/></AppArt><b>{label}</b><small>{count} / {total}</small>
        </button>)}
    </div>
    {group==="scarves"&&<>
    <h2>{t("Le sciarpe di Pico","Pico’s scarves")}</h2>
    <div className="scarves">{scarves.map(([id,name,open],i)=>
      <button className="panel" key={id} data-scarf={id} data-locked={!open} aria-pressed={(progress.scarf??"red")===id}
        onClick={()=>open?save({scarf:id}):setLockedInfo({title:name,progressText:["",Math.min(progress.xp,120)+"/120 XP",Math.min(progress.bestCombo,5)+"/5",Math.min(seasonDays(progress,date),5)+"/5"][i],requirement:["","120 XP",t("Combo di 5 in Rush","Rush combo of 5"),t("Completa 5 sfide nello stesso mese","Complete 5 Daily Fives in one month")][i]})}>
        <Pico mood={open?"wave":"idle"}/>{name}
        {!open && <small><LockKeyhole size={14}/>{["","120 XP","Rush ×5",t("Trofeo","Trophy")][i]}</small>}
      </button>)}</div>
    <p>{t("Trofeo mensile · Completa 5 sfide giornaliere","Monthly trophy · Finish 5 Daily Fives")} · {Math.min(seasonDays(progress,date),5)}/5</p>
    {trophies.length>0 && <div className="prize"><Icon name="trophy"/>{trophies.join(" · ")}</div>}
    </>}
    {group==="boards"&&<>
    {premium&&<RoyalBoards progress={progress} member/>}
    <BoardLab/>
    <p>{t("Scegli una scacchiera. Trovi nuovi colori nei forzieri e salendo di livello.","Choose a board. Unlock new colours in chests and as you level up.")}</p>
    <div className="theme-grid">{[...unlocked,...lockedBoards].map(theme => {
      const locked = !progress.unlockedThemes.includes(theme.id);
      return <button key={theme.id} data-locked={locked} aria-pressed={!trial&&theme.id === progress.activeTheme}
        className="panel board-option" onClick={() => { if(locked&&WELCOME_BOARDS.includes(theme)){
          setLockedInfo({title:localName(theme.name,lang),requirement:t("Percorso di benvenuto · Tappa ","Welcome journey · Step ")+(theme.id==="tidal"?2:7)});return;
        } if(locked){setLockedInfo({title:localName(theme.name,lang),progressText:LEVEL_BOARDS.includes(theme)?Math.min(progress.xp,RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp)+"/"+RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp+" XP":t("Forzieri aperti: ","Chests opened: ")+progress.chestsOpened,requirement:LEVEL_BOARDS.includes(theme)?RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp+" XP":t("Apri i forzieri giornalieri per trovare questa scacchiera.","Open daily chests to find this board.")});return;} save({activeTheme: theme.id,videos:progress.videos?{...progress.videos,equipped:undefined,updated:Date.now()}:undefined}); playSound("select",progress.muted); }}>
        <Swatch theme={theme}/>
        <span>{localName(theme.name,lang)}{locked && LEVEL_BOARDS.includes(theme) && " · " + RANKS[LEVEL_BOARDS.indexOf(theme)+1].minXp + " XP"} {locked ? <LockKeyhole /> : !trial && theme.id === progress.activeTheme && <Check/>}</span>
      </button>;
    })}</div>
    </>}
    {group==="titles"&&<>
      <p>{t("Tocca un titolo per mostrarlo sul profilo. Ne trovi altri nei forzieri giornalieri.","Tap a title to show it on your profile. Find more in daily chests.")}</p>
      <TitleGrid premium={premium} progress={progress} save={save} lockedInfo={name=>setLockedInfo(WELCOME_TITLES.some(s=>s===name)?{
        title:localName(name,lang),requirement:t("Percorso di benvenuto · Tappa ","Welcome journey · Step ")+(name===WELCOME_TITLES[0]?3:6)
      }:{
        title:localName(name,lang),progressText:t("Forzieri aperti · ","Chests opened · ")+progress.chestsOpened,
        requirement:t("Apri i forzieri giornalieri per trovare questo titolo.","Open daily chests to find this title.")
      })}/>
    </>}
    {lockedInfo && <Modal title={lockedInfo.title} closeLabel={t("Chiudi","Close")} onClose={()=>setLockedInfo(null)}><p><LockKeyhole size={18}/> {t("Come sbloccare","How to unlock")}</p><p>{lockedInfo.requirement}</p>{lockedInfo.progressText&&<p><strong>{lockedInfo.progressText}</strong></p>}<button className="action" onClick={()=>setLockedInfo(null)}>{t("Ho capito","Got it")}</button></Modal>}
  </div>;
}
