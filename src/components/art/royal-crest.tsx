import {useId} from "react";

// One emblem for the membership card, the profile and the Home shortcut.
export function RoyalCrest(){
  const id=useId();
  const gold="url(#"+id+"-gold)",enamel="url(#"+id+"-enamel)";
  return <svg className="royal-crest" aria-hidden="true" viewBox="0 0 200 162" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+"-gold"} x2=".28" y2="1">
        <stop stopColor="#fffbb3"/><stop offset=".38" stopColor="#ffd55c"/>
        <stop offset=".73" stopColor="#ffae25"/><stop offset="1" stopColor="#ffe17a"/>
      </linearGradient>
      <linearGradient id={id+"-enamel"} x2=".25" y2="1">
        <stop stopColor="#997dff"/><stop offset=".43" stopColor="#6446d8"/><stop offset="1" stopColor="#30237b"/>
      </linearGradient>
    </defs>
    {[0,1].map(side=><g key={side} transform={side?"translate(200) scale(-1 1)":undefined}>
      <path d="M88 146Q21 129 20 69" fill="none" stroke="#f1a337" strokeWidth="3" strokeLinecap="round"/>
      <g fill={gold}>
        <path d="M21 83Q5 68 19 43Q33 62 21 83Z"/>
        <path d="M26 101Q7 96 2 76Q23 81 26 101Z"/>
        <path d="M37 118Q14 120 7 102Q29 101 37 118Z"/>
        <path d="M54 133Q32 140 21 126Q41 120 54 133Z"/>
        <path d="M77 144Q54 157 39 144Q60 133 77 144Z"/>
        <path d="M25 92Q21 75 37 61Q41 80 25 92M32 107Q27 90 43 80Q48 98 32 107M47 125Q34 110 49 98Q58 115 47 125M66 138Q49 130 58 115Q73 125 66 138"/>
      </g>
    </g>)}
    <path d="M100 8L161 27L155 85Q151 127 100 149Q49 127 45 85L39 27Z" fill="#b55b28" stroke="#532972" strokeWidth="6"/>
    <path d="M100 4L161 23L155 81Q151 123 100 145Q49 123 45 81L39 23Z" fill={gold} stroke="#fff1a4" strokeWidth="3"/>
    <path d="M100 14L152 30L146 80Q143 115 100 135Q57 115 54 80L48 30Z" fill={enamel} stroke="#c7771a" strokeWidth="3"/>
    <path d="M53 33L100 19L147 33L145 51Q77 50 61 95Q57 82 53 33" fill="#fff" opacity=".14"/>
    <path d="M100 23V126Q67 110 62 84L58 36Z" fill="#c6a9ff" opacity=".13"/>
    <g transform="translate(0 3)">
      <path d="M64 51L85 64L100 39L115 64L136 51L127 94Q100 100 73 94Z" fill="#e08016" stroke="#442375" strokeWidth="5"/>
      <path d="M64 47L85 60L100 35L115 60L136 47L127 88Q100 94 73 88Z" fill={gold} stroke="#ffed88" strokeWidth="3"/>
      <path d="M66 50L85 62L100 38L89 87L75 86Z" fill="#fff8ab" opacity=".62"/>
      <path d="M75 85Q100 90 125 85" fill="none" stroke="#d87916" strokeWidth="3"/>
      <path d="M100 55L111 68L100 81L89 68Z" fill="#f34169" stroke="#fffbd0" strokeWidth="3"/>
      <path d="M100 58V68H92Z" fill="#ffa8aa"/>
      {[[64,47],[100,35],[136,47]].map(([x,y])=><g key={x}>
        <circle cx={x} cy={y} r="7" fill="#ffb632"/><circle cx={x-1} cy={y-2} r="5.6" fill="#ffe47c"/>
        <circle cx={x-2} cy={y-4} r="2.7" fill="#fffdda"/>
      </g>)}
    </g>
    <path fill="#fff2a1" d="M100 104L103 111L111 114L103 117L100 124L97 117L89 114L97 111Z"/>
  </svg>;
}
