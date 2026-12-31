import {useId} from "react";

const shine="M0-9Q1-1 8 0 1 1 0 9-1 1-8 0-1-1 0-9";
const star="M0-15 4.7-5 15-3 7 4 9 15 0 10-9 15-7 4-15-3-4.7-5Z";

export function ResultMedal(){
  const id=useId();
  return <svg className="art-icon result-medal" aria-hidden="true" viewBox="0 0 88 78">
    <defs>
      <linearGradient id={id} x2=".28" y2="1">
        <stop stopColor="#fffbb4"/><stop offset=".46" stopColor="#ffe254"/><stop offset="1" stopColor="#ffac23"/>
      </linearGradient>
    </defs>
    <ellipse cx="43" cy="72" rx="26" ry="3" fill="#075a69" opacity=".3"/>
    <g transform="rotate(-11 44 38)" strokeLinejoin="round">
      <path d="M27 41 16 67 27 65 34 74 45 45 54 74 61 65 72 67 61 41" fill="#b32756"/>
      <path d="M27 38 16 63 27 61 34 70 45 43 54 70 61 61 72 63 61 38" fill="#ff5364"/>
      <path d="m33 45-7 16m29-16 7 16" stroke="#ffb772" strokeWidth="4"/>
      <circle cx="44" cy="34" r="26" fill="#b9651b"/>
      <circle cx="44" cy="30" r="26" fill={'url(#'+id+')'} stroke="#fff399" strokeWidth="2"/>
      <circle cx="44" cy="30" r="20" fill="#ff9b1d"/>
      <circle cx="44" cy="32" r="19" fill="#ffbf29"/>
      <path d={star} fill="#df7816" stroke="#df7816" strokeWidth="3" transform="translate(44 32)"/>
      <path d={star} fill="#fff5a0" stroke="#fff5a0" strokeWidth="3" transform="translate(44 29)"/>
      <path d="M44 14 49 24 59 26 44 30 35 44 37 33 29 26 39 24Z" fill="#fff"/>
    </g>
    <path d={shine} transform="translate(15 21)" fill="white"/>
    <path d={shine} transform="translate(76 44) scale(.8)" fill="#fff498"/>
    <path d="m70 9 5-5m1 12 6-1M8 48l-4 3" stroke="#ffe765" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

export function TitleCrown(){
  const id=useId();
  return <svg className="art-icon title-crown" aria-hidden="true" viewBox="0 0 92 70" strokeLinejoin="round">
    <defs>
      <linearGradient id={id} x2=".4" y2="1">
        <stop stopColor="#fff49a"/><stop offset=".56" stopColor="#ffcf32"/><stop offset="1" stopColor="#ff9517"/>
      </linearGradient>
    </defs>
    <ellipse cx="46" cy="62" rx="35" ry="5" fill="#e0a545" opacity=".4"/>
    <path d="M12 43Q47 37 80 43L77 52 81 60Q47 67 11 60L15 51Z" fill="#5932a1"/>
    <path d="M11 42Q45 33 81 42L77 50Q47 56 15 50Z" fill="#a372fb"/>
    <path d="M14 51Q46 58 78 51" fill="none" stroke="#ffcf4c" strokeWidth="3"/>
    <g transform="rotate(-8 45 31)">
      <path d="M17 16 33 26 45 9 58 26 75 16 67 45Q45 51 24 45Z" fill={'url(#'+id+')'} stroke="#ec8a0f" strokeWidth="2.5"/>
      <path d="m22 22 5 15 7-1-3-7Z" fill="#fff496"/>
      <path d="M25 42Q46 47 67 42" stroke="#d56d13" strokeWidth="9" strokeLinecap="round"/>
      <path d="M25 40Q46 45 67 40" stroke="#ffde47" strokeWidth="6" strokeLinecap="round"/>
      {[[17,16],[45,9],[75,16]].map(([x,y])=><circle key={x} cx={x} cy={y} r="5" fill={'url(#'+id+')'} stroke="#f69917"/>)}
      <path d="m45 21 9 10-9 9-9-9Z" stroke="#fff6b8" strokeWidth="2.5" fill="#9044d8"/>
      <path d="m45 23 6 8h-12Z" fill="#e9baff"/>
    </g>
    <path d={shine} transform="translate(10 32) scale(.75)" fill="#ffad00"/>
    <path d={shine} transform="translate(80 29)" fill="white"/>
  </svg>;
}

// The background stretches with the card. The towers and trees keep their proportions.
export function RankValley(){
  return <span aria-hidden="true" className="rank-valley">
    <svg className="art-icon" viewBox="0 0 360 128" preserveAspectRatio="none">
      <path d="M56 34q5-10 15-8 14-24 32 0 10-2 15 8M224 48q4-9 13-7 10-23 27-2 9-3 15 9M309 24q6-10 16-9 14-18 25 0 12-1 15 9" fill="#fff" opacity=".8"/>
      <path d="M0 83Q46 38 101 92T227 86Q266 56 293 67L317 50 360 84V128H0Z" fill="#89d8ce"/>
      <path d="M0 92Q64 72 137 99T269 83T360 65V128H0Z" fill="#89da95"/>
      <path d="M0 97Q51 72 131 103T279 100T360 82V128H0Z" fill="#beec95"/>
      <path d="M0 105Q60 89 128 115T287 109T360 103V128H0Z" fill="#66ce98"/>
    </svg>
    <svg className="art-icon" viewBox="0 0 112 116">
      <path d="M58 84V9" stroke="#496599" strokeWidth="3"/>
      <path d="M59 8Q72 1 88 9L82 15 89 22Q76 16 59 22Z" fill="#ff5c69"/>
      <path d="M42 77V39H38V28H46V34H54V28H62V34H70V28H78V39H74V77Z" fill="#fff7d9"/>
      <path d="M59 77V41H74V77" fill="#c1d9ff"/>
      <path d="M54 55v-7a4 4 0 0 1 8 0v7" fill="#5486bb"/>
      <path d="M28 80V51H23V42H30V46H36V42H43V46H49V42H56V51H51V60H68V51H63V42H70V46H76V42H83V46H89V42H96V51H91V80" fill="#fffdf0"/>
      <path d="M28 52H51M68 52H91M51 61H68" stroke="#c1d9ff" strokeWidth="3"/>
      <path d="M35 64v-6a3 3 0 0 1 6 0v6M77 64v-6a3 3 0 0 1 6 0v6M53 80v-8a6 6 0 0 1 12 0v8" fill="#5f92c3"/>
      <path d="M0 99Q44 54 112 72V116H0Z" fill="#87d877"/>
      <path d="M30 116Q120 97 59 78Q92 82 66 93T0 116Z" fill="#ffea9d"/>
      {[[20,88,.8],[89,89,1.08],[102,95,.75],[11,100,.66]].map(([x,y,k])=><g key={x} transform={'translate('+x+' '+y+') scale('+k+')'}>
        <path d="M0 3V-11" stroke="#936940" strokeWidth="4"/>
        <path d="M0-39 9-19H6L13-5H-13L-6-19H-10Z" fill="#139e82"/>
        <path d="M0-39 9-19H6L13-5H0Z" fill="#41c18c"/>
      </g>)}
      <path d={shine} transform="translate(23 24)" fill="white"/>
    </svg>
  </span>;
}
