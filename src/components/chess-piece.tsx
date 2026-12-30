import {memo} from "react";
import type { Color, PieceSymbol } from "chess.js";

// One continuous silhouette per man, including the foot. The outer ivory
// keyline keeps dark pieces legible even on a dark square.
const shapes: Record<PieceSymbol, string> = {
  p: "M16 53Q16 49 21 47Q28 39 26 33Q21 32 22 28Q13 12 32 9Q51 12 42 28Q43 32 38 33Q36 39 43 47Q48 49 48 53V55Q48 58 45 58H19Q16 58 16 55Z",
  r: "M10 55Q10 51 15 48L19 44L20 26L14 21V8H23V15H28V8H36V15H41V8H50V21L44 26L45 44L49 48Q54 51 54 55V57H10Z",
  b: "M10 56Q10 50 18 48L23 43V39Q7 27 28 13C23 5 41 5 36 13Q57 27 41 39V43L46 48Q54 50 54 56V57H10Z",
  n: "M11 57V54Q11 50 17 47Q18 41 26 35Q32 31 30 25L24 31L17 32Q12 39 7 30L8 25L19 12L18 5L28 10C46 9 54 29 49 47Q54 50 54 54V57Z",
  q: "M11 56Q11 51 17 48L19 40L10 21C2 21 4 11 10 12C14 12 15 16 13 19L23 26L30 12C23 8 28 3 32 3C37 3 41 9 34 12L41 26L51 19C49 16 50 12 54 12C60 11 62 21 54 21L45 40L47 48Q53 51 53 56V57H11Z",
  k: "M11 57V54Q11 50 18 47L19 41C2 29 9 12 28 21L29 14H24V8H29V3H35V8H40V14H35L36 21C55 12 62 29 45 41L46 47Q53 50 53 54V57Z",
};

const details: Record<PieceSymbol, string> = {
  p: "M25 32H39M21 47H43",
  r: "M19 26H45M19 43H45M16 48H48",
  b: "M40 19L31 28M23 39H41M23 44H41M18 48H46",
  n: "M35 17Q45 21 44 38M17 47H49",
  q: "M18 38Q32 34 46 38M19 42H45M17 48H47",
  k: "M28 21Q32 23 32 33Q32 23 36 21M19 41Q32 36 45 41M18 47H46",
};

export const ChessPiece=memo(function ChessPiece({ type, color }: { type: PieceSymbol; color: Color }) {
  const dark = color === "b";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      {dark && <path d={shapes[type]} fill="none" stroke="#fffdf3" strokeWidth="5.6" />}
      <path d={shapes[type]} fill={dark ? "#23304a" : "#fffef9"} stroke="#101c33" strokeWidth="3.1" />
      <path d={type === "p" ? "M18 54H46" : "M13 54H51"} stroke={dark ? "#131e36" : "#c4d2df"} strokeWidth="3.4" />
      <g fill="none" stroke={dark ? "#dae5f4" : "#1c2b43"} strokeWidth="2.55">
        <path d={details[type]} />
        {type === "n" && <path d="M22 18L23 17M13 28H13.4" strokeWidth="3.5" />}
      </g>
    </svg>
  );
});
