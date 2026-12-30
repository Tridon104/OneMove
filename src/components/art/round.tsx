import {useId} from "react";
import {labels, type Language} from "@/lib/language";

export function RushLives({count,language}:{count:number; language:Language}){
  const id=useId();
  const t=labels(language);
  const heart="M16 28C13 26 2 19 2 11A7.6 7.6 0 0 1 16 7A7.6 7.6 0 0 1 30 11C30 19 19 26 16 28Z";
  return <div className="lives" role="img" aria-label={t(count+" vite su 3",count+" of 3 lives")}>
    {[1,2,3].map(n=><svg key={n} viewBox="0 0 32 32" data-full={n<=count} aria-hidden="true">
      <defs><linearGradient id={id+n} x2="0" y2="1">
        <stop stopColor="#ff8793"/><stop offset=".48" stopColor="#ff405c"/><stop offset="1" stopColor="#ef1649"/>
      </linearGradient></defs>
      <path d={heart} fill="#f3d9ce" stroke="#dfb9a9" strokeWidth="1.6"/>
      <g>
        <path d={heart} fill="#bd2446" transform="translate(0 2)"/>
        <path d={heart} fill={"url(#"+id+n+")"} stroke="#db2048" strokeWidth="1.3"/>
        <path d="M6 11Q7 6.5 11 7" fill="none" stroke="#fff4e9" strokeWidth="3" strokeLinecap="round"/>
        <path d="M21 5Q27 4 28 11Q26 7 21 5" fill="#ffc8c3"/>
      </g>
    </svg>)}
  </div>;
}

export function SendArt(){
  return <svg viewBox="0 0 64 56" aria-hidden="true">
    <ellipse cx="30" cy="50" rx="18" ry="3" fill="#17aa8d" opacity=".17"/>
    <path d="M5 22L57 4Q62 3 60 10L47 46Q45 50 42 48L29 39L20 46L18 31L5 27Q1 25 5 22" fill="#087f7a"/>
    <path d="M5 21L57 3Q62 2 60 7L47 43Q45 47 42 45L19 28L5 24Q1 23 5 21" fill="#19d5ad"/>
    <path d="M18 28L56 6L23 34L20 45Z" fill="#bcfff4"/>
    <path d="M24 33L56 6L31 36L20 45Z" fill="#078d89"/>
    <path d="M57 5L32 36L43 44Q46 46 47 41Z" fill="#04b895"/>
    <path d="M6 22L51 7L14 23Z" fill="#cfffee"/>
  </svg>;
}

export function CloudShield(){
  return <svg viewBox="0 0 84 78" aria-hidden="true">
    <path fill="#90dbff" d="M18 54a15 15 0 1 1-1-30a21 21 0 0 1 40-3a17 17 0 1 1 5 33Z"/>
    <path fill="#fff" d="M18 48a15 15 0 1 1-1-30a21 21 0 0 1 40-3a17 17 0 1 1 5 33Z"/>
    <path fill="#20529f" d="M44 21l26 9q0 33-26 45Q18 63 18 30Z"/>
    <path fill="#348af6" stroke="#bbfaff" strokeWidth="3" d="M44 18l26 9q0 33-26 45Q18 60 18 27Z"/>
    <path fill="#2462d9" d="M44 20v50q23-13 24-42Z"/>
    <path d="M33 43l8 8l15-17" stroke="white" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    <path fill="#ffc331" d="M71 2l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3ZM9 49l2 6l6 2l-6 2l-2 6l-2-6l-6-2l6-2Z"/>
  </svg>;
}
