
export function CupArt() {
  return (
    <svg className="cup-art" viewBox="0 0 220 165" fill="none" aria-hidden="true">
      <ellipse cx="110" cy="152" rx="62" ry="9" fill="#192575" opacity=".36"/>
      <g className="cup-prize">
        {[false,true].map(flip => <g key={String(flip)} transform={flip ? "translate(220 0) scale(-1 1)" : undefined}>
          <path d="M75 64L13 43Q16 68 37 75L25 73Q31 91 50 95L42 96Q57 112 80 103Z" fill="#6daaff"/>
          <path d="M75 58L11 38Q14 61 34 68L25 66Q30 84 50 88L41 89Q56 105 79 96Z" fill="#effaff"/>
          <path d="M33 62L69 74M45 81L74 87" stroke="#bcdeff" strokeWidth="5" strokeLinecap="round"/>
          <path d="M72 38H46Q39 38 42 48Q50 84 83 84" stroke="#d77919" strokeWidth="13" strokeLinejoin="round"/>
          <path d="M72 35H46Q39 35 42 45Q50 81 83 81" stroke="#ffd03a" strokeWidth="10" strokeLinejoin="round"/>
        </g>)}
        <path d="M100 92H120V111Q121 121 135 125H85Q99 121 100 111Z" fill="#ffb01a"/>
        <path d="M105 97V113L101 121" stroke="#ffe483" strokeWidth="6"/>
        <path d="M62 28H158Q155 104 110 104Q65 104 62 28Z" fill="#ee881a"/>
        <path d="M62 25H158Q155 96 110 96Q65 96 62 25Z" fill="#ffc523"/>
        <path d="M70 31Q73 80 103 91Q78 69 84 31Z" fill="#fff092"/>
        <path d="M148 32Q144 68 124 86Q151 73 154 32Z" fill="#ff9d16"/>
        <rect x="57" y="21" width="106" height="14" rx="7" fill="#ea8917"/>
        <rect x="56" y="17" width="108" height="14" rx="7" fill="#ffdf4a"/>
        <path d="M65 21H104" stroke="#fff99a" strokeWidth="5" strokeLinecap="round"/>
        <circle cx="110" cy="62" r="23" fill="#d77d19"/>
        <circle cx="110" cy="60" r="23" fill="#fff5a2"/>
        <circle cx="110" cy="60" r="19" fill="#5851cc"/>
        <path d="M96 53L103 58L110 48L117 58L124 53L120 68H100Z" fill="#ffdc45" stroke="#ffd843" strokeLinejoin="round" strokeWidth="2"/>
        <rect x="80" y="120" width="60" height="12" rx="5" fill="#ffcf32"/>
        <rect x="70" y="129" width="80" height="23" rx="7" fill="#2c3976"/>
        <rect x="70" y="127" width="80" height="19" rx="6" fill="#47559e"/>
        <rect x="90" y="130" width="40" height="13" rx="4" fill="#ffd43b"/>
        <path d="M96 134H118" stroke="#fff59a" strokeWidth="3" strokeLinecap="round"/>
        <path d="M64 7L68 19L80 23L68 27L64 39L60 27L48 23L60 19Z" fill="white"/>
      </g>
      <g className="cup-stars" fill="#fff5a4">
        <path d="M185 9L189 20L200 24L189 28L185 39L181 28L170 24L181 20Z"/>
        <path d="M27 101L30 110L39 113L30 116L27 125L24 116L15 113L24 110Z"/>
        <circle cx="186" cy="113" r="4"/><circle cx="31" cy="22" r="3.5"/>
      </g>
    </svg>
  );
}
