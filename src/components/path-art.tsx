import {useId} from "react";
import type {PieceSymbol} from "chess.js";
import {ChessPiece} from "./chess-piece";

const skies=[
  ["#88e4fa","#e0ffcf","#67ce82","#1e9e7c"],
  ["#61baff","#c4f6ff","#61aecf","#3475ab"],
  ["#9f9af7","#ffc7b0","#8868be","#5c4ba7"],
  ["#5347aa","#ed9bf4","#8c59b7","#53378f"],
  ["#ff909b","#ffe7b0","#e57486","#ab4974"],
  ["#20396c","#9278bc","#5c5591","#36335f"]
];

// Six small landscapes share the silhouettes used on the actual board.
export function PathArt({level,piece}:{level:number;piece:PieceSymbol}){
  const id=useId();
  return <span className="path-art" aria-hidden="true">
    <PathDrawing level={level} id={id}/>
    <span><ChessPiece type={piece} color="w"/></span>
  </span>;
}

export function PathDrawing({level,id}:{level:number;id:string}){
  const [sky,horizon,hill,shadow]=skies[level];
  const night=level===3||level===5;
  return <svg viewBox="0 0 120 114" fill="none">
      <defs><linearGradient id={id} x2="0" y2="1">
        <stop stopColor={sky}/><stop offset="1" stopColor={horizon}/>
      </linearGradient></defs>
      <rect x="0" y="0" width="120" height="114" fill={"url(#"+id+")"}/>
      <circle cx="92" cy="27" r="20" fill="#fff" opacity=".23"/>
      <circle cx="92" cy="27" r="14" fill={night?"#fff1c4":"#ffe792"}/>
      {!night&&<path d="M-5 36Q-5 27 5 27C7 11 27 12 30 25Q42 22 44 36M80 48Q81 39 95 39C95 27 114 28 116 38Q123 36 126 48" fill="white" opacity=".8"/>}
      {(level===1||level===3||level===5)&&<><path d="M-20 78L23 24L70 78L97 37L133 76" fill={hill}/>
        <path d="M7 44L23 24L42 46L28 40L23 44L18 39ZM85 55L97 37L112 53L100 50L97 54L94 50Z" fill="#f3f5ff"/></>}
      <path d="M0 68Q22 45 63 65Q99 49 120 60V114H0" fill={hill}/>
      <path d="M0 70Q39 85 77 69T120 61V114H0" fill={shadow}/>
      {(level===0||level===1||level===4)&&[8,19,108].map((x,i)=><g key={x} transform={"translate("+x+" "+(i===1?52:63)+")"}>
        <rect x="-2" width="4" height="13" fill="#744672"/><path d="M-8 5L-4 -5H-7L0 -23L7 -5H4L9 5Z" fill={level===4?"#af3864":"#137570"}/>
        <path d="M0 -23V5H-8L-4 -5H-7Z" fill="#fff" opacity=".26"/></g>)}
      {(level===2||level===5)&&[7,94].map(x=><g key={x} transform={"translate("+x+" 47)"}>
        <path d="M10 0V-26" stroke="#573d64" strokeWidth="2"/><path d="M11 -26L26 -22L11 -16Z" fill="#ffb238"/>
        <path d="M0 26V-8H5V-3H9V-8H13V-3H17V-8H21V26" fill="#fff4dd"/>
        <path d="M8 8Q10 1 13 8V14H8Z" fill={shadow}/></g>)}
      {/* Enamel shields with a different sky and landscape at each level. */}
      <path d="M60 10L100 26V58Q99 91 60 108Q21 91 20 58V26Z" fill="#142d55" opacity=".5"/>
      <path d="M60 8L99 23V55Q98 88 60 104Q22 88 21 55V23Z" fill="#df8328"/>
      <path d="M60 6L99 21V53Q98 84 60 101Q22 84 21 53V21Z" fill="#ffcc47" stroke="#fff1a0" strokeWidth="2"/>
      <path d="M60 6L99 21L60 46L21 21Z" fill="#fff4b1"/>
      <path d="M60 14L92 26V54Q92 78 60 93Q28 78 28 54V26Z" fill={shadow} stroke="#b86926" strokeWidth="2"/>
      <path d="M60 15L91 27V54Q91 76 60 92Z" fill={hill}/>
      <path d="M32 28L60 18L87 28" fill="none" stroke="#fff" strokeWidth="2" opacity=".48"/>
      {[1,-1].map(dir=><g key={dir} transform={'translate(60 0) scale('+dir+' 1)'}>
        <path d="M20 88Q41 81 48 53" fill="none" stroke="#ffcb47" strokeWidth="2"/>
        <path d="M44 65Q43 48 53 43Q56 56 44 65M39 74Q46 60 58 61Q54 73 39 74M30 84Q39 73 54 77Q46 86 30 84M18 90Q31 84 43 90Q32 98 18 90" fill="#ffe379" stroke="#f3a12f" strokeWidth="1.3"/>
      </g>)}
      <ellipse cx="60" cy="85" rx="18" ry="3" fill="#102046" opacity=".24"/>
      {[[31,18,1],[95,66,.85],[18,87,.55],[76,12,.5]].map(([x,y,s])=><path key={x} transform={"translate("+x+" "+y+") scale("+s+")"} d="M0 -9L3 -2L9 0L3 3L0 9L-3 3L-9 0L-3 -2Z" fill="#ffcd3c" stroke="white" strokeWidth="1.5"/>)}
    </svg>;
}
