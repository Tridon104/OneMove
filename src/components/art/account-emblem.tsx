import {useId} from "react";

export function AccountEmblem(){
  const id=useId();
  return <svg className="account-emblem" aria-hidden="true" viewBox="0 0 100 81">
    <defs>
      <linearGradient id={id} x2=".28" y2="1">
        <stop stopColor="#53ebcd"/><stop offset=".5" stopColor="#0dc5a5"/><stop offset="1" stopColor="#008779"/>
      </linearGradient>
    </defs>
    <circle cx="49" cy="42" r="37" fill="#08726e"/>
    <circle cx="49" cy="39" r="37" fill={"url(#"+id+")"}/>
    <circle cx="49" cy="39" r="30" fill="#00867c" stroke="#88ffdb" strokeWidth="2"/>
    <path d="M22 22Q32 6 50 6" fill="none" stroke="#c1ffed" strokeLinecap="round" strokeWidth="3"/>
    <path d="M22 44L68 16Q40 0 23 25Z" fill="#40d5b3" opacity=".24"/>
    <circle cx="49" cy="32" r="12" fill="#b4e9f4"/>
    <circle cx="49" cy="29" r="12" fill="#fff"/>
    <path d="M27 57Q31 46 49 46Q67 46 71 57Q62 68 49 68Q36 68 27 57Z" fill="#b4e9f4"/>
    <path d="M27 54Q31 43 49 43Q67 43 71 54Q62 64 49 64Q36 64 27 54Z" fill="white"/>
    <path d="M79 3L83 12L93 16L83 20L79 29L75 20L65 16L75 12Z" stroke="#fff9cd" strokeWidth="2.5" strokeLinejoin="round" fill="#ffbf27"/>
    <path d="M13 46L16 53L23 56L16 59L13 66L10 59L3 56L10 53Z" fill="#ffcd3f"/>
  </svg>;
}
