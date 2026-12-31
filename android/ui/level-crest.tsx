import {useId} from "react";
import {ChessPiece} from "@/components/chess-piece";
import type {Track} from "@/lib/daily-level";

// Rounded bounds around each of the five Daily Five puzzle pools.
export const bands={
  4:{piece:"p",range:"700–900",light:"#32dbba",dark:"#007c73",trim:"#bff9ed"},
  5:{piece:"n",range:"1050–1250",light:"#59ceff",dark:"#1358bd",trim:"#c1ebff"},
  6:{piece:"b",range:"1400–1600",light:"#b392ff",dark:"#5233b5",trim:"#efe4ff"},
  7:{piece:"r",range:"1750–1950",light:"#ff9165",dark:"#c12d46",trim:"#ffe0ac"},
  8:{piece:"q",range:"2100–2300",light:"#534da2",dark:"#15194b",trim:"#ffcb45"}
} as const;

export function LevelCrest({track}:{track:Track}){
  const id=useId();
  const {piece,light,dark,trim}=bands[track];
  const shield="M36 5 Q51 6 62 12 L60 38 Q57 55 36 63 Q15 55 12 38 L10 12 Q21 6 36 5Z";
  return <svg className="cf-crest" aria-hidden="true" viewBox="0 0 72 70">
    <defs>
      <linearGradient id={id} x2=".28" y2="1">
        <stop stopColor={light}/><stop offset="1" stopColor={dark}/>
      </linearGradient>
    </defs>
    {track>=7&&<path d="M16 24L1 17Q0 24 6 29L2 28Q4 38 16 42M56 24L71 17Q72 24 66 29L70 28Q68 38 56 42" fill="#ffce55" stroke="#dc8821" strokeWidth="1.5"/>}
    <path d={shield} transform="translate(0 3)" fill={dark} stroke={dark} strokeWidth="3"/>
    <path d={shield} fill={trim} stroke={track===8?"#db8e26":dark} strokeWidth="2"/>
    <path d={shield} transform="translate(5.4 4.7) scale(.85)" fill={"url(#"+id+")"} stroke="#ffffffb5" strokeWidth="2"/>
    <path d="M16 16Q30 10 54 15L18 37Z" fill="#ffffff30"/>
    <g transform="translate(12 7) scale(.6667)"><ChessPiece type={piece} color="w"/></g>
    {Array.from({length:track>=7?3:1},(_,i)=>
      <path key={i} transform={`translate(${track>=7?27+i*9:36} ${track>=7&&i!==1?49:52})`}
        fill={track>=6?"#ffd14a":"#fff"} d="M0 -4L4 0L0 4L-4 0Z"/>)}
  </svg>;
}
