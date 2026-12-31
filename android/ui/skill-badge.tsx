import {useId} from "react";
import type {Track} from "@/lib/daily-level";

// Visual tiers describe puzzle difficulty, not the player's measured rating.
const tiers = [
  {    edge:"#106553",face:"#12bea0",light:"#81ffe1",rim:"#b9fff0",shadow:"#21a98c", base:"#097269"},
  {edge:"#1c538f",face:"#348df2",light:"#89f1ff",rim:"#d9faff",shadow:"#539cdb", base:"#2751a9"},
  {edge:"#533697",face:"#9758ed",light:"#e4b1ff",rim:"#f1deff",shadow:"#ad73f0", base:"#5524a6"},
  {edge:"#994314",face:"#fa7625",light:"#ffe283",rim:"#fff79c",shadow:"#ffae14", base:"#bd3923"},
  {    edge:"#332376",face:"#6245d6",light:"#c991ff",rim:"#fff797",shadow:"#f59714", base:"#21195f"}
] as const;

const pieces=[
  "M33 59q0-5 5-9l2-6h-3q-3-3 1-5h3a9 9 0 1 1 14 0h3q4 2 1 5h-3l2 6q5 4 5 9Z",
  "M32 58q3-9 13-14l-2-3-9 4-5-7 11-11 1-7 8 4q16 4 15 34Zm9-25a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  "M33 58q1-5 9-9l-1-3q-15-9 5-24a4 4 0 1 1 5 0l3 3-9 12 3 2 9-11q10 12-2 18l-1 3q8 4 9 9Z",
  "M32 58v-4l5-4 1-13-6-4V21h8v6h4v-6h8v6h4v-6h8v12l-6 4 1 13 5 4v4Z",
  "M33 58v-4l4-4-7-21 11 8 7-15 7 15 11-8-7 21 4 4v4Z"
];
export function SkillBadge({track}:{track:Track}){
  const id=useId(),i=track-4,t=tiers[i],winged=i>0;
  const paint=(part:string)=>"url(#"+id+part+")";
  return <svg className="cf-crest" viewBox="0 0 96 88" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+"rim"} x1="0" x2=".28" y1="0" y2="1">
        <stop stopColor="#fff"/><stop offset=".18" stopColor={t.rim}/><stop offset=".46" stopColor={t.shadow}/>
        <stop offset=".52" stopColor={t.rim}/><stop offset="1" stopColor={t.shadow}/>
      </linearGradient>
      <linearGradient id={id+"face"} x1=".2" x2=".7" y1="0" y2="1">
        <stop stopColor={t.light}/><stop offset=".35" stopColor={t.face}/><stop offset="1" stopColor={t.base}/>
      </linearGradient>
      <linearGradient id={id+"piece"} x1=".38" x2=".72" y1=".1" y2="1">
        <stop stopColor="#fff"/><stop offset=".66" stopColor={i===4?"#ffe06c":"#fff"}/>
        <stop offset=".69" stopColor={i===4?"#ffae22":"#cfddf6"}/><stop offset="1" stopColor={i===4?"#ffd644":"#eefbff"}/>
      </linearGradient>
      <path id={id+"shield"} d="M48 6 76 16Q81 18 80 25L77 50Q75 66 48 80 21 66 19 50L16 25Q15 18 20 16Z"/>
    </defs>
    <g strokeLinejoin="round" strokeLinecap="round">
      {winged&&[false,true].map(flip=><g key={String(flip)} transform={flip?"translate(96) scale(-1 1)":undefined}>
        <path d="M26 41 5 35Q5 50 16 53L11 55Q17 66 31 64Z" fill={t.shadow} stroke={t.edge} strokeWidth="3"/>
        <path d="M26 40 5 34Q8 47 24 48M24 55 12 53Q19 61 25 60" fill={paint("rim")}/>
        {i>=2&&<path d="M22 30 3 20Q3 35 23 40Z" stroke={t.edge} strokeWidth="2.5" fill={paint("rim")}/>}
        {i>=3&&<path d="M24 19 11 8Q9 20 23 26Z" stroke={t.edge} strokeWidth="2.5" fill={paint("rim")}/>}
      </g>)}
      <use href={"#"+id+"shield"} y="3" fill={t.edge} stroke={t.edge} strokeWidth="4"/>
      <use href={"#"+id+"shield"} fill={paint("rim")} stroke={t.edge} strokeWidth="2.5"/>
      <path d="M48 13 74 23 71 48Q70 60 48 73 26 60 25 48L22 23Z" fill={paint("face")} stroke={t.edge} strokeWidth="2.4"/>
      <path fill="#fff" opacity=".19" d="M24 24 48 15 72 24 71 33 26 48Z"/>
      <g fill={paint("piece")} stroke={t.edge} strokeWidth="2.7">
        <path fillRule="evenodd" d={pieces[i]}/>
        {i===4&&[30,48,66].map(x=><circle key={x} cx={x} cy={x===48?22:29} r="3.6" fill="#ffef82"/>)}
        <rect x="31" y="55" width="34" height="6" rx="3"/>
      </g>
      {i>1&&<path d="M48 62 54 68 48 74 42 68Z" fill={i===4?"#7effff":"#fff"} stroke={t.edge} strokeWidth="2"/>}
      <path fill="white" d="M24 9Q25 17 32 18 25 19 24 27 23 19 16 18 23 17 24 9"/>
      {i===4&&<path fill="#fff" d="M71 38Q72 45 78 46 72 47 71 54 70 47 64 46 70 45 71 38"/>}
    </g>
  </svg>;
}
