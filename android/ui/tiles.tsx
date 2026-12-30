import {useId} from "react";
import {ArrowRight} from "lucide-react";
import {CupArt} from "@/components/art/cup";
import {ChessPiece} from "@/components/chess-piece";

const star="M0-12 3.6-4 12-3 6 3 7 11 0 7-7 11-6 3-12-3-3.6-4Z";
const glint="M0-9Q1-1 8 0 1 1 0 9-1 1-8 0-1-1 0-9";

function Emblem({kind,gold,blue}:{kind:string;gold:string;blue:string}){
  switch(kind){
    case "boards":return <>
      <path d="M7 46 48 30 89 46V53L48 69 7 53Z" fill="#08726d"/>
      <path d="M7 46 48 61V66L7 51Z" fill="#35cbb0"/>
      <g transform="matrix(10 3.8 -10 3.8 48 30)">
        <path d="M0 0H4V4H0Z" fill="#fff5ce" stroke="#fff" strokeWidth=".2"/>
        <path d="M0 0h1v1H0ZM2 0h1v1H2ZM1 1h1v1H1ZM3 1h1v1H3ZM0 2h1v1H0ZM2 2h1v1H2ZM1 3h1v1H1ZM3 3h1v1H3Z" fill="#139d91"/>
      </g>
      <ellipse cx="48" cy="50" rx="19" ry="4" fill="#135155" opacity=".32"/>
      <svg x="24" y="1" width="51" height="51"><ChessPiece type="n" color="w"/></svg>
    </>;
    case "titles":return <g transform="rotate(-8 48 40)">
      <path d="M11 25 32 33 48 10 64 33 85 25 73 58Q48 65 23 58Z" fill="#e27a18"/>
      <path d="M11 21 32 29 48 7 64 29 85 21 73 53Q48 60 23 53Z" fill={gold}/>
      <path d="M17 25 34 36 48 13 61 34 76 27" fill="none" stroke="#fff29d" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M25 51Q48 55 71 51" fill="none" stroke="#af581a" strokeWidth="7" strokeLinecap="round"/>
      <path d="M25 49Q48 53 71 49" fill="none" stroke="#ffdf53" strokeWidth="6" strokeLinecap="round"/>
      {[[12,21],[48,9],[84,21]].map(([x,y])=><circle key={x} cx={x} cy={y} r="5" fill={gold}/>)}
      <path d="M48 22 59 35 48 47 37 35Z" fill="#8951dc" stroke="#fff9c9" strokeWidth="3"/>
      <path d="M48 25 56 35 48 34 40 35Z" fill="#e2bcff"/>
    </g>;
    case "scarves":return <g transform="rotate(-10 48 36)">
      <path d="M54 26Q71 36 87 27L82 39 88 47Q69 53 50 42" fill="#bd2649"/>
      <path d="M48 31Q68 41 80 59L61 70 40 39Z" fill="#e82c54"/>
      <path d="m59 61 15-9m-19 4 14-9" stroke="#ffac59" strokeWidth="3"/>
      <ellipse cx="41" cy="30" rx="32" ry="19" fill="#ff6262"/>
      <ellipse cx="41" cy="30" rx="23" ry="11" fill="#9e2351"/>
      <path d="M9 29Q39 50 72 26V43Q44 67 11 45Z" fill="#ca254e"/>
      <path d="M9 25Q36 45 72 25L71 40Q40 59 10 40Z" fill="#ff4859"/>
      <path d="M14 30Q24 37 37 37M20 20Q27 15 38 15" stroke="#ff9991" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <circle cx="55" cy="39" r="13" fill={gold} stroke="#fff2a1" strokeWidth="2"/>
      <path d={star} fill="white" transform="translate(55 39) scale(.74)"/>
    </g>;
    case "target":return <>
      {[30,24,18,12,6].map((r,i)=><circle key={r} cx="42" cy="39" r={r} fill={i%2?"white":i?"#8551e5":"#5435b8"}/>)}
      <path d="M42 40 74 13" stroke="#352276" strokeWidth="6" strokeLinecap="round"/>
      <path d="M42 38 74 11" stroke="#55a9da" strokeWidth="4" strokeLinecap="round"/>
      <path d="M62 21 63 12 77 2 77 11 87 12 74 23Z" fill="#0bbaa0"/>
      <path d="M63 20 77 10 77 2 63 12Z" fill="#59ebc2"/>
    </>;
    case "clock":return <g transform="rotate(12 48 38)">
      <path d="M48 5V17M65 23 73 15" stroke="#225695" strokeWidth="9"/>
      <rect x="36" y="2" width="24" height="8" rx="3" fill={blue}/>
      <circle cx="48" cy="42" r="29" fill="#184587"/>
      <circle cx="48" cy="39" r="29" fill={blue}/>
      <circle cx="48" cy="39" r="22" fill="white"/>
      <path d="M48 19A20 20 0 0 1 67 45L48 39Z" fill="#80e4ff"/>
      <path d="M48 24V39L60 43" stroke="#174e88" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <circle cx="48" cy="39" r="5" fill="#ff9940"/>
    </g>;
    case "puzzle":return <g transform="rotate(-12 48 38)">
      <path d="M18 23Q18 19 23 19H37C30-2 62-2 55 19H69Q74 19 74 24V32C56 25 56 56 74 49V59Q74 64 69 64H23Q18 64 18 59Z" fill="#087e75" stroke="#087e75" strokeWidth="5" strokeLinejoin="round"/>
      <path d="M18 20Q18 16 23 16H37C30-4 62-4 55 16H69Q74 16 74 21V29C56 22 56 53 74 46V56Q74 61 69 61H23Q18 61 18 56Z" fill="#19c9a1"/>
      <path d="M23 35V22H34M42 9Q44 6 48 7" stroke="#99ffe6" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <path d="M28 42 39 51 56 31" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
    </g>;
    case "ticket":return <g transform="rotate(-17 48 38)">
      <path d="M13 18H83V33Q72 40 83 47V62H13V47Q24 40 13 33Z" stroke="#cf691a" strokeWidth="5" strokeLinejoin="round" fill="#cf691a"/>
      <path d="M13 14H83V29Q72 36 83 43V58H13V43Q24 36 13 29Z" stroke="#ffbb27" strokeWidth="4" strokeLinejoin="round" fill={gold}/>
      <path d="M20 20H76M20 52H76" stroke="#fff3a2" strokeWidth="3"/>
      <path d="M61 15V58" stroke="#c46b25" strokeWidth="3" strokeDasharray="5 4"/>
      <path d={star} transform="translate(39 36) scale(1.25)" fill="#fffcdd" stroke="#ef8723" strokeWidth="2"/>
    </g>;
    case "points":return <>
      <path d="M25 36 11 63 25 61 31 71 47 42 65 71 71 61 85 63 71 36Z" fill="#633abe"/>
      <path d="M22 59 37 34M74 59 59 34" stroke="#a57ff6" strokeWidth="6"/>
      <circle cx="48" cy="35" r="29" fill="#c76b14"/>
      <circle cx="48" cy="32" r="29" fill={gold}/>
      <circle cx="48" cy="32" r="22" fill="#fb9621" stroke="#ffef85" strokeWidth="3"/>
      <path d={star} fill="#fff9c6" transform="translate(48 31) scale(1.5)"/>
    </>;
    case "plane":return <>
      <path d="M3 53Q14 71 28 53M7 37Q-2 40 1 50" fill="none" stroke="#9effde" strokeWidth="3" strokeDasharray="5 4"/>
      <path d="M12 32 88 6 62 68 42 51 31 61 30 43Z" fill="#236aa1"/>
      <path d="M11 30 89 6 62 63 42 47 30 57 29 41Z" fill="#fff"/>
      <path d="M29 41 80 12 40 43 30 57Z" fill="#75c5fb"/>
      <path d="M40 43 30 57 46 48Z" fill="#3c8cd2"/>
      <path d="M40 43 80 12 61 59Z" fill="#d2f3ff"/>
    </>;
  }
}

export function TileArt({kind}:{kind:string}){
  const id=useId();
  if(kind==="cup")return <CupArt/>;
  if(kind==="arrow")return <ArrowRight className="game-go" aria-hidden="true"/>;
  return <svg className="tile-art art-icon" data-clock={kind==="clock"||undefined} viewBox="0 0 96 76" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+"g"} x2="0" y2="1">
        <stop stopColor="#fff27b"/><stop offset="1" stopColor="#ffac15"/>
      </linearGradient>
      <linearGradient id={id+"b"} x2="0" y2="1">
        <stop stopColor="#54c5ff"/><stop offset="1" stopColor="#2662cb"/>
      </linearGradient>
    </defs>
    {kind!=="plane"&&<ellipse cx="48" cy="69" rx="29" ry="4" fill="#362356" opacity=".13"/>}
    <Emblem kind={kind} gold={"url(#"+id+"g)"} blue={"url(#"+id+"b)"}/>
    <path d={glint} transform="translate(15 14) scale(.78)" fill="white"/>
    <path d={glint} transform="translate(83 52)" fill="white"/>
    <path d={glint} transform="translate(78 39) scale(.57)" fill="#ffce39"/>
  </svg>;
}
