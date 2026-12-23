export function Chest({ open = false }: { open?: boolean }) {
  return (
    <svg viewBox="0 0 116 100" className={`chest ${open ? "unlatched" : ""}`} aria-hidden="true" strokeLinejoin="round">
      <ellipse cx="58" cy="92" rx="51" ry="6" fill="#293d66" opacity=".12" />
      <rect x="11" y="39" width="94" height="51" rx="11" fill="#8d4229" />
      <rect x="12" y="42" width="92" height="42" rx="8" fill="#cd6533"/>
      <path stroke="#a84a26" strokeWidth="3" d="M12 69H104"/>
      {[16,86].map(x=><g key={x}><rect x={x} y="43" width="14" height="47" rx="4" fill="#e28c1d"/>
        <rect x={x} y="43" width="14" height="42" rx="3" fill="#ffcd3f"/>
        <circle cx={x + 7} cy="76" r="2.8" fill="#e38e1c"/></g>)}
      <rect x="11" y="40" width="94" height="19" rx="6" fill="#79302a" />
      <rect x="7" y="49" width="102" height="11" rx="5" fill="#ffc632"/>
      <g className="lid">
        <path fill="#b75327" d="M9 49V33Q9 11 31 11H85Q107 11 107 33V49Z"/>
        <path fill="#ee8740" d="M9 43V31Q9 12 30 12H86Q107 12 107 31V43Z"/>
        <path stroke="#f8a450" strokeWidth="6" d="M19 23H98" />
        <path stroke="#c1612c" strokeWidth="3" d="M14 34H100" />
        <path fill="#ffd445" d="M9 44V29Q9 10 29 10H42Q29 15 29 29V44ZM107 44V29Q107 10 87 10H74Q87 15 87 29V44Z"/>
        <path d="M14 28Q15 17 26 15M90 15Q100 17 101 28" stroke="#fff496" strokeWidth="4" strokeLinecap="round" fill="none" />
        <rect x="6" y="39" width="104" height="11" rx="4" fill="#e6931b" />
        <rect x="6" y="39" width="104" height="7" rx="3" fill="#ffdc51" />
        <rect x="40" y="34" width="36" height="36" rx="9" fill="#97472d"/>
        <rect x="40" y="31" width="36" height="36" rx="9" fill="#e99118"/>
        <rect x="40" y="29" width="36" height="34" rx="9" fill="#ffdb4f"/>
        <path d="M46 39Q46 34 52 34H63" stroke="#fff393" strokeWidth="4" strokeLinecap="round" fill="none"/>
        <path d="M55 48A6 6 0 1 1 61 48L63 57H53Z" fill="#74412d"/>
      </g>
    </svg>
  );
}
