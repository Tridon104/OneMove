import { Pico } from "./pico";

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-5 0L-3 -38H3L5 0" fill="#488a7f"/>
      <path d="M-22 -24Q-20 -57 0 -81Q18 -62 22 -24Q20 -12 0 -14Q-20 -14 -22 -24" fill="#38b78e"/>
      <path d="M-22 -24Q-20 -57 0 -81Q-5 -56 6 -29Q-10 -25 -22 -24" fill="#65d39c"/>
    </g>
  );
}

function Castle({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M1 -90V-141" stroke="#68b7c8" strokeWidth="4" strokeLinecap="round" />
      <path d="M3 -139Q16 -145 27 -139L42 -136L31 -130L39 -121Q29 -117 21 -121Q13 -125 3 -120" fill="#fa8881"/>
      <path d="M-34 0L-26 -80L-36 -90V-110H-20V-100H-9V-110H9V-100H20V-110H36V-90L26 -80L34 0" fill="#eafff8"/>
      <path d="M4 -80H26L34 0H7Z" fill="#a5dedd"/>
      <path d="M-36 -90H36L26 -79H-26" fill="#90d5d9"/>
      <path d="M-14 -42V-57Q-9 -68 -4 -57V-42Z" fill="#75c2cf" />
    </g>
  );
}

export function Scenery() {
  return (
    <svg viewBox="0 0 680 340" preserveAspectRatio="none" className="scenery" aria-hidden="true">
      <g fill="#fff" opacity=".8" className="clouds">
        <path d="M242 66Q243 43 269 48C287 9 336 22 336 48Q366 39 373 66Z"/>
        <path d="M532 102Q536 85 555 85C558 51 606 57 608 77Q640 70 645 102Z"/>
        <path d="M-40 181Q-12 139 16 153Q38 139 56 160Q95 144 114 181Z"/>
      </g>
      <path fill="#aee7dc" d="M0 228Q60 179 158 218Q214 227 276 179Q322 141 357 182Q403 233 517 193Q635 93 680 129V340H0"/>
      <g opacity=".85">
        <Castle x={623} y={216} scale={1.04} />
        <g className="mid-hill"><Castle x={325} y={222} scale={.65} /></g>
      </g>
      <path fill="#7fd7b4" d="M0 203Q50 185 106 207Q263 272 341 203Q418 143 500 213Q545 156 680 185V340H0"/>
      <Tree x={576} y={223} scale={.77}/><Tree x={661} y={225} scale={.93}/>
      <g className="mid-hill"><Tree x={360} y={228} scale={.52}/><Tree x={335} y={236} scale={.81}/></g>
      <path fill="#ace899" d="M0 253Q113 229 192 245Q288 205 373 233Q519 272 680 190V340H0Z"/>
      <path fill="#84d982" d="M0 281Q146 223 347 290Q514 330 680 229V340H0"/>
      <path fill="#66cd85" d="M0 317Q203 257 361 322Q508 294 680 282V340H0"/>
      <path fill="#47bb83" d="M-4 270Q15 261 23 279Q54 256 73 300Q106 299 111 330L0 345ZM680 230Q642 218 636 258Q586 237 573 291L680 320Z"/>
      <g fill="#95e592">
        <path d="M0 321Q15 291 38 308Q54 287 79 319Q115 302 149 345H0Z"/>
        <path d="M565 343Q568 306 600 309Q610 278 641 286Q650 249 680 258V340Z"/>
      </g>
      {[[21,305],[77,327],[297,290],[276,300],[636,304],[657,288],[590,328]].map(([x,y]) =>
        <g transform={`translate(${x} ${y})`} key={x}>
          <path d="M0 4L-6 10M1 4L5 8" stroke="#2cac72" strokeWidth="4" strokeLinecap="round" />
          <path d="M-4 0H4M0 -4V4" stroke="#fffdea" strokeWidth="6" strokeLinecap="round"/>
          <circle r="3" fill="#ffb628"/>
        </g>)}
    </svg>
  );
}

export function Plinth() {
  return (
    <svg viewBox="0 0 340 142" aria-hidden="true" className="plinth">
      <ellipse cx="166" cy="106" rx="149" ry="30" fill="#147669" opacity=".24" />
      <g strokeLinejoin="round" strokeWidth="12">
        <path d="M15 60V82L175 125L324 82V60" fill="#267f88" stroke="#267f88"/>
        <path d="M15 59V74L175 116L324 74V59" fill="#66c6be" stroke="#66c6be"/>
        <path d="M15 59V74L175 116V88Z" fill="#3ba7a0" stroke="#3ba7a0"/>
        <path d="M15 58L164 16L324 58L175 100Z" fill="#fffcdf" stroke="#fffde8"/>
      </g>
      <g transform="matrix(1 .2625 -.93125 .2625 164 16)">
        {Array.from({ length: 16 }, (_, n) =>
          <rect key={n} x={(n % 4) * 40} y={Math.floor(n / 4) * 40} height="41" width="41"
            fill={(n + Math.floor(n / 4)) % 2 ? "#3a9895" : "#fff3d4"} />)}
      </g>
      <ellipse cx="171" cy="59" rx="99" ry="25" fill="#13516f" opacity=".24"/>
    </svg>
  );
}

export function Landscape({ done }: { done: boolean }) {
  return (
    <div className="landscape" aria-hidden="true">
      <Scenery />
      <div className="hero-art">
        <Plinth />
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
