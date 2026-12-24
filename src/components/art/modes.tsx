import { ChessPiece } from "../chess-piece";

function Spark({x,y}:{x:number;y:number}) {
  return <path className="cup-stars" transform={`translate(${x} ${y})`} fill="#fffdf3" d="M0-12Q2-2 11 0Q2 2 0 12Q-2 2-11 0Q-2-2 0-12"/>;
}

export function RushArt() {
  return <svg viewBox="0 0 144 126" aria-hidden="true">
    <ellipse cx="76" cy="116" rx="45" ry="6" fill="#db802d" opacity=".27"/>
    <g className="cup-prize">
      <path fill="#fa5933" d="M81 33Q40 52 6 25Q10 51 35 60L9 58Q19 81 39 85L19 88Q46 118 92 105Z"/>
      <path fill="#ffb01b" d="M71 52L24 42L51 69L26 67L62 99L90 99Z"/>
      <g transform="rotate(13 84 66)">
        <path stroke="#984125" strokeWidth="13" d="M84 12V34M112 40L121 29"/>
        <rect x="67" y="6" width="34" height="14" rx="6" fill="#ed6333"/>
        <rect x="68" y="5" width="32" height="8" rx="4" fill="#ff9662"/>
        <circle cx="84" cy="70" r="44" fill="#bc4027"/>
        <circle cx="84" cy="65" r="44" fill="#ff7632"/>
        <circle cx="84" cy="65" r="36" fill="#fff9df" stroke="#ffce46" strokeWidth="5"/>
        <path stroke="#f59b36" strokeWidth="5" strokeLinecap="round" d="M56 65h4m48 0h4M64 45l3 3m35 34 3 3"/>
      </g>
      <path d="M91 39L63 70H81L74 96L106 58H88Z" fill="#ffcf19" stroke="#ef7617" strokeLinejoin="round" strokeWidth="5"/>
    </g>
    <Spark x={42} y={28}/><Spark x={127} y={86}/>
  </svg>;
}

export function BookArt() {
  return <svg viewBox="0 0 144 126" aria-hidden="true">
    <ellipse cx="72" cy="116" rx="52" ry="7" fill="#7045c4" opacity=".22"/>
    <path d="M8 53Q38 45 72 62Q105 45 136 53V105Q101 101 72 115Q39 101 8 105Z" fill="#6642b7" stroke="#6642b7" strokeWidth="8" strokeLinejoin="round"/>
    {[false,true].map(flip=><g key={String(flip)} transform={flip?"translate(144 0) scale(-1 1)":undefined}>
      <path d="M13 51Q41 44 72 60V108Q45 94 13 98Z" fill="#adb9ef"/>
      <path d="M17 38Q46 35 72 54V100Q47 85 17 89Z" fill="#fffcf2" stroke="#dcdafa" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M27 67Q46 65 60 75M27 77Q40 76 48 80" fill="none" stroke="#aba4ea" strokeWidth="4" strokeLinecap="round"/>
    </g>)}
    <path d="M96 89L112 87V115L104 108L96 117Z" fill="#0ab99d"/>
    <g className="cup-prize">
      <path d="M48 53V45L56 35V19H48V7H59V14H67V7H77V14H85V7H96V19H88V35L96 45V53Z" fill="#ffcf40" stroke="#d7811a" strokeWidth="6" strokeLinejoin="round"/>
      <path d="M57 21H87M53 45H91" stroke="#ffe98b" strokeWidth="6" strokeLinecap="round"/>
      <path d="M72 25L79 33L72 41L65 33Z" fill="#7451cc"/>
    </g>
    <Spark x={27} y={25}/><Spark x={119} y={20}/>
  </svg>;
}

const colours = ["#298be1","#00a480","#8151de","#db4878","#e67d1e","#463680"];
const pieces = ["p","n","b","r","q","k"] as const;
export function Crest({level}:{level:number}) {
  const tier=Math.floor((level-1)/4);
  return <div className="crest" aria-hidden="true">
    <svg viewBox="0 0 104 104">
      <path fill="#c0791d" d="M7 17L52 2L97 17L94 57Q91 84 52 103Q13 84 10 57Z"/>
      <path fill="#ffce48" d="M7 15L52 0L97 15L94 52Q91 79 52 98Q13 79 10 52Z"/>
      <path fill="#ffefa6" d="M7 15L52 0V98Q13 79 10 52Z"/>
      <path fill={colours[tier]} stroke="#24386b" strokeWidth="3" strokeLinejoin="round" d="M16 21L52 9L88 21L85 52Q83 73 52 88Q21 73 19 52Z"/>
      <path fill="white" opacity=".22" d="M18 22L52 11V86Q21 69 21 51Z"/>
      {tier>0 && <path d="M31 12L27 0L39 6L52 0L65 6L77 0L73 12L52 17Z" fill="#ffce48"/>}
    </svg>
    <ChessPiece type={pieces[level<=6?level-1:2+(level-1)%4]} color="w"/>
    <b>{level}</b>
  </div>;
}
