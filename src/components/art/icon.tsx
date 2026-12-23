const symbols = {
  house: <>
    <rect x="11" y="24" width="42" height="35" rx="6" fill="#138e83"/>
    <rect x="11" y="22" width="42" height="32" rx="6" fill="#2cce9f"/>
    <path d="M32 14L52 29V36L32 21L11 36V29Z" fill="#00a386"/>
    <path d="M6 29L32 7L58 29" stroke="#009d86" strokeWidth="10"/>
    <path d="M6 26L32 6L58 26" stroke="#48dab3" strokeWidth="8"/>
    <path d="M25 57V42C25 33 39 33 39 42V57Z" fill="#fffdf3"/>
  </>,
  trophy: <>
    <path d="M20 33Q4 33 5 13H18M44 33Q60 33 59 13H46" stroke="#ec9019" strokeWidth="6"/>
    <path d="M32 36V48" stroke="#ef9714" strokeWidth="9" />
    <rect x="19" y="47" width="26" height="8" rx="4" fill="#ffb628"/>
    <rect x="14" y="52" width="36" height="9" rx="4" fill="#a9543b"/>
    <path fill="#f39415" d="M13 8H51V23C51 50 13 50 13 23Z" />
    <path fill="#ffd13a" d="M14 8H47V22C47 45 14 46 14 22Z" />
    <rect x="11" y="5" width="42" height="7" rx="3" fill="#ffdf62"/>
    <path d="M31 13L34 20L42 21L36 26L37 33L31 29L25 33L26 26L20 21L28 20Z" fill="#fffbe0"/>
  </>,
  bag: <>
    <rect x="24" y="5" width="16" height="12" rx="5" stroke="#693ebb" strokeWidth="6"/>
    <rect x="4" y="32" width="56" height="23" rx="7" fill="#6539c3"/>
    <rect x="10" y="11" width="44" height="49" rx="13" fill="#8155e2"/>
    <rect x="11" y="10" width="42" height="42" rx="13" fill="#a17bfa"/>
    <path d="M18 22Q20 16 26 16" stroke="#cdb7ff" strokeWidth="4"/>
    <rect x="17" y="35" width="30" height="20" rx="6" fill="#653eca" />
    <rect x="17" y="33" width="30" height="18" rx="6" fill="#8357e8" />
    <path d="M18 39H46" stroke="#ffce43" strokeWidth="4" />
    <path d="M39 39V44" stroke="#fff094" strokeWidth="4" />
    <path d="M27 24L32 19L37 24L32 29Z" fill="#fff" />
  </>,
  flame: <>
    <path fill="#ff6729" d="M19 11C19 27 5 29 9 44C14 67 52 66 56 41C59 25 41 8 28 2Q30 19 25 23Z" />
    <path fill="#ff9e1d" d="M20 14C19 30 9 30 12 43C15 61 46 61 50 42Q54 27 30 6C32 20 24 30 20 26Z" />
    <path fill="#ffe763" d="M32 26Q13 47 27 54Q40 61 44 45L38 48Q40 38 32 26"/>
  </>,
  gem: <>
    <path fill="#1974d5" d="M5 18L32 3L59 18V47L32 62L5 47Z"/>
    <path fill="#3ba5ff" d="M5 16L32 1L59 16V42L32 57L5 42Z"/>
    <path fill="#78dcff" d="M5 16L32 1L59 16L32 31Z"/>
    <path fill="#218af6" d="M32 31L59 16V42L32 57Z"/>
    <path fill="#bff6ff" d="M12 16L32 5L40 10L20 21Z"/>
    <path fill="#5bcaff" d="M20 23L32 16L44 23V37L32 44L20 37Z"/>
  </>,
  bolt: <>
    <path d="M22 9L54 9L39 29H54L18 60L25 38H10Z" fill="#eb7a17" stroke="#eb7a17" strokeWidth="6"/>
    <path d="M21 5H53L36 25H53L17 56L24 34H9Z" fill="#ffc11a" stroke="#ffc11a" strokeWidth="6"/>
    <path d="M24 7H42L20 31H13Z" fill="#ffe675"/>
    <path d="M32 28H46L22 49Z" fill="#ffdf49"/>
  </>,
  target: <>
    <circle cx="29" cy="36" r="26" fill="#5941bf" />
    <circle cx="29" cy="32" r="26" fill="#9571f3" />
    <circle cx="29" cy="32" r="19" fill="#fff" />
    <circle cx="29" cy="32" r="13" fill="#8a60ed"/>
    <circle cx="29" cy="32" r="6" fill="#fff" />
    <path d="M30 33L54 9" stroke="#433299" strokeWidth="5"/>
    <path d="M44 19V10L54 1V9H63L54 19Z" fill="#31d4c2"/>
  </>,
  star: <>
    <path d="M32 8L40 25L58 27L45 40L48 57L32 49L16 57L19 40L6 27L24 25Z" fill="#f09014" stroke="#f09014" strokeWidth="7" />
    <path d="M32 4L40 21L58 23L45 36L48 53L32 45L16 53L19 36L6 23L24 21Z" fill="#ffcd33" stroke="#ffcd33" strokeWidth="7" />
    <path d="M31 9L26 23L11 26" stroke="#fff389" strokeWidth="4" />
  </>,
  crown: <>
    <path fill="#ec8716" d="M5 17L20 29L32 9L44 29L59 17L52 53Q32 61 12 53Z" />
    <path fill="#ffcc2a" d="M5 14L20 26L32 6L44 26L59 14L52 48Q32 56 12 48Z" />
    <path fill="#ffe464" d="M5 14L20 26L32 6L22 49L12 48Z"/>
    <path d="M32 24L39 33L32 42L25 33Z" fill="#ff6470" stroke="#fff1a7" strokeWidth="2"/>
    <g fill="#ffc437"><circle cx="6" cy="14" r="5"/><circle cx="32" cy="7" r="6"/><circle cx="58" cy="14" r="5"/></g>
  </>,
  rook: <>
    <path fill="#008471" d="M7 6H19V15H26V6H38V15H45V6H57V23L50 30L53 49Q60 50 60 59H4Q4 50 11 49L14 30L7 23Z" stroke="#008471" strokeWidth="5"/>
    <path fill="#13c59b" d="M7 5H19V14H26V5H38V14H45V5H57V21L50 28L53 46H11L14 28L7 21Z" stroke="#13c59b" strokeWidth="5"/>
    <rect x="5" y="48" width="54" height="9" rx="4" fill="#19c59b"/>
    <path d="M11 20H32" stroke="#6de6bd" strokeWidth="4"/>
    <path d="M23 32V38M41 32V38" stroke="#143f51" strokeWidth="6"/>
  </>,
};

export type IconName = keyof typeof symbols;
export function Icon({ name }: { name: IconName }) {
  return <svg className={`art-icon art-${name}`} aria-hidden="true" viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round">{symbols[name]}</svg>;
}
