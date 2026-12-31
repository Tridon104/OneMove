import {SkillBadge} from "./skill-badge";
import {TileArt} from "./tiles";
import {QuestArt,ProfileArt,FriendsArt} from "./controls";
import type {AppScene} from "@/components/app-art";
import {Pico} from "@/components/art/pico";
import {Chest} from "@/components/art/chest";
import {BookArt} from "@/components/art/modes";
import {CupArt} from "@/components/art/cup";
import {Icon} from "@/components/art/icon";
import {CalendarArt} from "./home";
import {todayKey} from "@/lib/schedule";

function Scenery(){return <div className="scenery" aria-hidden="true"/>}
function Plinth(){return <div className="plinth" aria-hidden="true"/>}

// A stadium in the same valley as the daily chessboard.
function Arena(){
  return <svg className="stadium" viewBox="0 0 400 196" preserveAspectRatio="none" aria-hidden="true">
    <g fill="#fff" opacity=".58">
      <path d="M75 26q3-11 13-9 13-24 32-1 16-3 18 10Z"/>
      <path d="M258 39q6-15 17-11 15-24 31 0 12-5 18 11Z"/>
    </g>
    <g fill="#a69dec">
      <path d="M0 114q66-1 113 27t101-2q74-60 186-49v106H0Z"/>
      <path d="M0 130q147 42 264-3t136-4v73H0" fill="#897ce2"/>
    </g>
    {[0,1].map(side=><g key={side} transform={side?"translate(400 0) scale(-1 1)":""}>
      <path d="M0 142q95 42 160 32v22H0Z" fill="#6857c7"/>
      <path d="M0 145q95 42 168 31" fill="none" stroke="#f6efff" strokeWidth="5"/>
      <path d="M0 165q78 30 142 30" fill="none" stroke="#5049b8" strokeWidth="8"/>
    </g>)}
    <path d="M169 -6Q272 64 406 0" fill="none" stroke="#957dd4" strokeWidth="2"/>
    {[[198,10,19],[229,21,12],[263,28,5],[298,31,0],[334,27,-11],[367,17,-20]].map(([x,y,a],i)=>
      <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M-9 0H9L0 17Z" fill={["#ff8196","#fff7bb","#9670ec"][i%3]}/>)}
    <ellipse cx="303" cy="158" rx="81" ry="15" fill="#5147ac"/>
    <path d="M222 143h162v9c0 21-162 21-162 0Z" fill="#6252c7"/>
    <ellipse cx="303" cy="142" rx="81" ry="16" fill="#f3e5ff" stroke="#fff" strokeWidth="4"/>
    <ellipse cx="303" cy="143" rx="51" ry="9" fill="#c6a9e3"/>
  </svg>;
}

function BadgeArt({kind}:{kind:string}){
  if(kind==="quests")return <QuestArt/>;
  if(kind==="learn")return <BookArt/>;
  if(kind==="archive")return <CalendarArt day={todayKey().slice(-2)}/>;
  if(kind==="trophy")return <CupArt/>;
  if(kind==="training")return <Pico mood="think"/>;
  if(kind==="profile"||kind==="account"||kind==="settings"||kind==="info")return <Pico mood={kind==="profile"?"cheer":"wave"}/>;
  return <Icon name={kind==="xp"?"gem":kind==="streak"?"flame":kind==="lessons"?"target":"star"}/>;
}
export function Illustration({kind,title,detail,light,dark}:AppScene){
  if(kind.startsWith("tile-"))return <TileArt kind={kind.slice(5)}/>;
  if(kind==="course-path")return <span className="path-art" data-course-path={detail} aria-hidden="true"/>;
  if(kind==="badge")return <span className="medal" data-medal={detail} aria-hidden="true"/>;
  if(kind==="swatch")return <div className="swatch" aria-hidden="true"
    style={{background:"conic-gradient("+dark+" 25%, "+light+" 0 50%, "+dark+" 0 75%, "+light+" 0) 0 0/50% 100%"}}>
    <i data-stone="bp"/><i data-stone="wn"/>
  </div>;
  if(/^skill-[4-8]$/.test(kind))return <SkillBadge track={Number(kind.slice(-1)) as 4|5|6|7|8}/>;
  if(kind==="theme-fork"||kind==="theme-mate"||kind==="theme-hanging")return <span className="coach-token" data-kind={kind}>
    <i data-stone={kind==="theme-fork"?"wn":kind==="theme-mate"?"bk":"wr"}/>
  </span>;
  if(kind==="profile-icon")return <ProfileArt/>;
  if(kind==="friends-icon")return <FriendsArt/>;
  if(kind==="arena")return <Arena/>;
  if(kind==="plinth")return <Plinth/>;
  if(kind==="meadow")return <Scenery/>;
  if(kind==="profile"||kind==="collection")return <div className="summit" data-art={kind}>
    <Scenery/>
    <div className="summit-copy"><span><Icon name={kind==="profile"?"star":"crown"}/>{detail}</span><h1>{title}</h1></div>
    <div className="summit-art" aria-hidden="true"><Plinth/>{kind==="profile"?<Pico mood="cheer"/>:<Chest open/>}</div>
  </div>;
  return <div className="sheet-scene" data-art={kind} aria-hidden="true">
    <Scenery/><div className="sheet-art"><BadgeArt kind={kind}/></div>
  </div>;
}
