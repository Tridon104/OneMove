import {AppArt} from "../app-art";
import {Scenery,Plinth} from "./landscape-layers";
import { Pico } from "./pico";

export function Landscape({ done }: { done: boolean }) {
  return (
    <div className="landscape" aria-hidden="true">
      <AppArt kind="meadow"><Scenery /></AppArt>
      <div className="hero-art">
        <AppArt kind="plinth"><Plinth /></AppArt>
        <div className="king-pico"><Pico mood={done ? "cheer" : "wave"} /></div>
        <svg viewBox="0 0 340 330" className="winks">
          {[[56,114,1.3],[290,54,1.08],[268,87,.5],[28,143,.55],[306,199,.8],[50,227,.76]].map(([x,y,s]) =>
            <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
              <path className="glint" style={{ animationDelay: `-${x * 17}ms` }} fill="#ffcf44" stroke="#fffceb" strokeWidth="2" d="M0 -17Q2 -2 14 0Q2 2 0 17Q-2 2 -14 0Q-2 -2 0 -17"/>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
