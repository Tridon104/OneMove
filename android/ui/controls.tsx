// Simple silhouettes and two-tone edges match the home mode illustrations.
export function QuestArt(){
  return <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g transform="rotate(-8 32 32)">
      <rect x="10" y="9" width="43" height="52" rx="8" fill="#326397"/>
      <rect x="10" y="6" width="43" height="51" rx="8" fill="#469fe8"/>
      <rect x="15" y="12" width="33" height="40" rx="4" fill="#d3eaff"/>
      <rect x="15" y="11" width="33" height="38" rx="4" fill="#fffdf3"/>
      <rect x="21" y="5" width="21" height="11" rx="4" fill="#d98a22"/>
      <path d="M22 13V6h4a5.5 5.5 0 0111 0h4v7Z" fill="#ffca42"/>
      <circle cx="31.5" cy="6" r="2" fill="#fff5c3"/>
      <path d="M21 25l2.5 3 5-6M21 37l2.5 3 5-6" stroke="#00ab87" strokeWidth="3.5"/>
      <path d="M34 25h8M34 37h7" stroke="#85a6ca" strokeWidth="3.5"/>
    </g>
    <circle cx="49" cy="48" r="13" fill="#008870"/>
    <circle cx="49" cy="46" r="13" fill="#14c39a"/>
    <path d="M43 46l4.3 4.5L55 42" stroke="#fff" strokeWidth="4.3"/>
  </svg>;
}

export function ProfileArt(){
  return <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M6 48Q8 30 32 30T58 48V54Q58 60 32 60T6 54Z" fill="#cf6516"/>
    <path d="M6 48Q8 30 32 30T58 48V50Q58 56 32 56T6 50Z" fill="#ffae25"/>
    <path d="M13 44Q16 38 22 38M17 49h.2" stroke="#ffdc71" strokeWidth="4" strokeLinecap="round"/>
    <circle cx="32" cy="21" r="17" fill="#e17f12"/>
    <circle cx="32" cy="18" r="16" fill="#ffca39"/>
    <path d="M23 15Q24 10 30 9" stroke="#fff0a7" strokeWidth="5" fill="none" strokeLinecap="round"/>
  </svg>;
}

export function FriendsArt(){
  return <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M26 48Q27 30 44 30T63 48V53Q45 57 26 53Z" fill="#5f46b8"/>
    <path d="M26 45Q27 27 44 27T63 45V49Q45 53 26 49Z" fill="#9881f4"/>
    <circle cx="44" cy="19" r="12" fill="#7455dc"/><circle cx="44" cy="16" r="11.5" fill="#aa96ff"/>
    <path d="M1 52Q1 33 23 33T46 52V57Q22 63 1 57Z" fill="#5230a8"/>
    <path d="M1 48Q3 30 23 30T46 48V53Q23 59 1 53Z" fill="#7e56ee"/>
    <circle cx="23" cy="22" r="15" fill="#5e39bd"/><circle cx="23" cy="19" r="14" fill="#916cff"/>
    <path d="M15 17Q16 12 21 12M9 47Q10 43 14 42" stroke="#cbb7ff" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
  </svg>;
}
