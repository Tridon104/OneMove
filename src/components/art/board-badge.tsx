import {useId} from "react";
import {ChessPiece} from "../chess-piece";

const shine="M0-9Q1-1 8 0 1 1 0 9-1 1-8 0-1-1 0-9Z";

export function BoardBadge({studio=false,light="#fff6cb",dark="#1ba99c"}:{studio?:boolean;light?:string;dark?:string}){
  const id=useId();
  return <svg className="board-badge" viewBox="0 0 112 90" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#fff493"/><stop offset=".45" stopColor="#ffcf32"/><stop offset="1" stopColor="#ff9713"/>
      </linearGradient>
    </defs>
    <ellipse cx="54" cy="78" rx="39" ry="6" fill="#22205e" opacity=".22"/>
    {studio?<g transform="rotate(-12 49 46)">
      <rect x="14" y="13" width="65" height="65" rx="13" fill="#146c79"/>
      <rect x="14" y="9" width="65" height="65" rx="13" fill="#fffdf4" stroke="#50c5bb" strokeWidth="2"/>
      <path d="M20 24Q20 15 29 15H38V33H20ZM38 33H55V50H38ZM55 15H64Q73 15 73 24V33H55ZM20 50H38V68H29Q20 68 20 59ZM55 50H73V59Q73 68 64 68H55Z" fill="#6a62d8"/>
      <path d="M38 15H55V33H38ZM20 33H38V50H20ZM55 33H73V50H55ZM38 50H55V68H38Z" fill="#e1ddff"/>
      <g transform="rotate(49 75 43)">
        <path d="M68 45 70 3C70-6 79-6 80 3L82 45Z" fill="#be5415"/>
        <path d="M68 45 70 3C70-5 77-5 78 3L79 45Z" fill={`url(#${id})`}/>
        <path d="M74 2V25" stroke="#fff4af" strokeWidth="3" strokeLinecap="round"/>
        <rect x="65" y="37" width="20" height="15" rx="4" fill="#4a72a4"/>
        <rect x="65" y="37" width="15" height="13" rx="3" fill="#ceeaff"/>
        <path d="M69 40V47" stroke="white" strokeWidth="4"/>
        <path d="M68 51H82C96 70 76 80 61 74 72 67 57 66 68 51Z" fill="#ce365b"/>
        <path d="M68 51H79C86 63 77 70 64 73 70 64 59 64 68 51Z" fill="#ff6877"/>
        <path d="M70 56Q67 60 69 63" fill="none" stroke="#ffbac1" strokeWidth="4" strokeLinecap="round"/>
      </g>
    </g>:<>
      <path d="M5 53 53 35 101 53V61L53 80 5 61Z" fill="#124b6d"/>
      <path d="M5 53 53 71V77L5 59Z" fill="#4de3c0"/>
      <path d="M101 53 53 71V77L101 59Z" fill="#159b8d"/>
      <g transform="matrix(11.5 4.5 -11.5 4.5 53 35)">
        <path d="M0 0H4V4H0Z" fill={light} stroke="#fff" strokeWidth=".28" strokeLinejoin="round"/>
        <path d="M0 0H1V1H0ZM2 0H3V1H2ZM1 1H2V2H1ZM3 1H4V2H3ZM0 2H1V3H0ZM2 2H3V3H2ZM1 3H2V4H1ZM3 3H4V4H3Z" fill={dark}/>
      </g>
      <ellipse cx="45" cy="55" rx="23" ry="5" fill="#222056" opacity=".28"/>
      <svg x="14" y="1" width="59" height="59"><ChessPiece type="n" color="w"/></svg>
      <g transform="rotate(10 79 56)">
        <path d="M68 49V38a11 11 0 0 1 22 0" fill="none" stroke="#bd621b" strokeWidth="9" strokeLinecap="round"/>
        <path d="M68 48V36a11 11 0 0 1 22 0" fill="none" stroke="#ffed86" strokeWidth="6" strokeLinecap="round"/>
        <rect x="60" y="46" width="37" height="31" rx="8" fill="#a14d1a"/>
        <rect x="60" y="44" width="37" height="29" rx="7" fill={`url(#${id})`}/>
        <path d="M64 54V51Q64 48 68 48H86" stroke="#fff6b8" fill="none" strokeWidth="3" strokeLinecap="round"/>
        <path d="M76 60a5 5 0 1 1 5 0l1 7h-7Z" fill="#824021"/>
      </g>
    </>}
    <path d={shine} transform="translate(11 28) scale(.8)" fill="#fff"/>
    <path d={shine} transform="translate(76 13)" fill="#ffda54" stroke="#fff" strokeWidth="1.5"/>
    <path d={shine} transform="translate(101 42) scale(.55)" fill="#fff"/>
  </svg>;
}
