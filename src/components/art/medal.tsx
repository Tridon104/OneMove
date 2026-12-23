import type { CSSProperties } from "react";
import { Icon } from "./icon";
import { badgeInfo } from "@/lib/achievements";

const colors = {
  blue: ["#398fef", "#155eb5", "#e5f7ff"],
  mint: ["#10cba5", "#009c86", "#e0fff3"],
  violet: ["#9a70fb", "#653cc2", "#efe8ff"],
  rose: ["#ff7587", "#d64560", "#ffe4ea"],
};

export function Medal({ id }: { id: string }) {
  const { icon, tint } = badgeInfo(id, "it");
  const [ribbon, shadow, surface] = colors[tint];
  return (
    <span className="medal" aria-hidden="true">
      <svg viewBox="0 0 90 104">
        <path d="M22 51L6 96L22 91L32 103L48 57M68 51L84 96L68 91L58 103L42 57" fill={shadow} />
        <path d="M26 51L11 91L24 86L31 96L44 57M64 51L79 91L66 86L59 96L46 57" fill={ribbon}/>
        <circle cx="45" cy="45" r="41" fill="#d98318"/>
        <circle cx="45" cy="42" r="41" fill="#ffbf29"/>
        <path d="M6 48Q3 12 36 4L69 10L18 68" fill="#ffde5c"/>
        <circle cx="45" cy="42" r="33" stroke="#fff094" strokeWidth="4" fill={shadow}/>
        <circle cx="45" cy="44" r="30" fill={surface}/>
        <path d="M17 16L20 9L23 16L30 19L23 22L20 29L17 22L10 19Z" fill="#fffdf3"/>
      </svg>
      <Icon name={icon}/>
    </span>
  );
}

export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) =>
        <i key={i} style={{
          "--x": `${Math.round(Math.cos(i * 2.4) * (92 + i * 4))}px`,
          "--y": `${-35 - (i * 19) % 106}px`,
          backgroundColor: ["#ffc530", "#ff687d", "#27d3ac", "#9872ff", "#45b7fb"][i%5],
          animationDelay: `${(i%4)*65}ms`,
        } as CSSProperties}/>)}
    </div>
  );
}
