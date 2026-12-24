import styles from "./pico.module.css";

type Mood = "wave" | "cheer" | "think" | "idle";

export function Pico({ mood = "wave" }: { mood?: Mood }) {
  const cheer = mood === "cheer";
  return (
    <svg data-pico="" viewBox="0 0 250 255" aria-hidden="true" className={styles.pico}>
      <g className={styles[mood]}>
        {/* Feet */}
        <path fill="#dc7726" d="M56 207Q17 222 44 241Q68 252 109 237L139 237Q176 248 199 235Q211 220 181 206Z" />
        <path fill="#ffb534" d="M58 203C30 209 25 239 56 239Q89 241 111 229L138 230Q170 241 194 232Q212 221 185 202Z" />
        {/* Scarf tails and flippers */}
        <path fill="#df4146" d="M154 144Q195 171 239 148L232 165L245 177Q205 190 164 160Z" />
        <path fill="#ff6262" d="M164 146Q211 143 226 119L227 138L244 143Q206 167 177 161Z" />
        <path fill="#192d49" d={cheer
          ? "M69 163C-2 158 3 65 34 106L70 141Z"
          : "M55 139C16 149 0 204 29 198Q52 192 74 168Z"} />
        <path className={mood === "wave" ? styles.flipper : undefined} fill="#192d49" d={mood === "idle" || mood === "think"
          ? "M164 136Q198 137 218 175C247 224 185 206 165 159Z"
          : "M156 136Q194 138 216 106C248 62 254 163 186 172Z"} />
        {/* Body and bib */}
        <path fill="#172c49" d="M48 124C28 184 40 234 119 234C208 234 206 174 186 118Z" />
        <path fill="#f3faff" d="M62 192C62 143 167 144 174 194C178 232 63 239 62 192" />
        <path fill="#d2e6ef" d="M63 188C70 216 146 228 174 196C177 233 57 238 63 188" />
        <g className={styles.head}>
          <path fill="#203859" d="M38 115Q38 44 115 38C169 32 202 62 201 115C200 180 38 183 38 115Z" />
          <path fill="#34517a" d="M46 81Q66 35 132 39Q153 40 171 53C127 37 78 52 46 81" />
          <path fill="#fffef7" d="M42 117C41 76 81 59 107 84Q113 91 119 83C148 53 187 78 189 112C194 172 42 167 42 117Z" />
          <g fill="#ffa1a0">
            <ellipse cx="62" cy="128" rx="12" ry="6" />
            <ellipse cx="166" cy="126" rx="12" ry="6" />
          </g>
          {cheer ? <path d="M67 113Q79 94 91 113M135 113Q147 94 159 113" stroke="#142b44" strokeWidth="7" strokeLinecap="round" fill="none" /> :
            <g className={styles.blink}>
              {[81, 146].map(x => <g key={x}>
                <ellipse cx={x} cy="110" rx="10" ry="14" fill="#13243e" />
                <ellipse cx={x-3} cy="105" rx="3.7" ry="4.3" fill="white" />
                <circle cx={x+3} cy="116" r="2" fill="#6997b5" />
              </g>)}
            </g>
          }
          {mood === "think" && <path d="M70 87L87 92M137 92L154 86" stroke="#203859" strokeWidth="5" strokeLinecap="round" />}
          <path fill="#b94826" d={cheer ? "M95 123Q114 168 132 123Z" : "M96 124Q114 151 131 124Z"} />
          <path fill="#ff8d32" d="M96 124Q113 114 131 124Q114 144 96 124" />
          <path fill="#ffbc27" d="M96 122Q113 106 131 122C141 132 85 132 96 122" />
          <path d="M106 119L111 117" stroke="#fff195" strokeWidth="3" strokeLinecap="round" />
          <g transform="rotate(-10 112 39)">
            <path fill="#e79212" stroke="#e79212" strokeWidth="6" strokeLinejoin="round" d="M78 17L96 30L113 9L130 30L149 17L142 49Q114 55 85 49Z"/>
            <path fill="#ffc222" stroke="#ffc222" strokeWidth="4" strokeLinejoin="round" d="M78 16L96 28L113 8L130 28L149 16L142 44Q114 49 85 44Z"/>
            <path fill="#ffe269" d="M79 16L96 28L113 8L103 45L85 44Z" />
            {[[78,16],[113,8],[149,16]].map(([x,y]) => <g key={x}>
              <circle cx={x} cy={y} r="7" fill="#f4a91c" /><circle cx={x-1} cy={y-2} r="5.6" fill="#ffdb4e" />
              <circle cx={x-2} cy={y-4} r="2.6" fill="#fff6b8" />
            </g>)}
            <path d="M113 25L122 34L113 44L104 34Z" fill="#ff6464" stroke="#fff1a7" strokeWidth="2.5" />
          </g>
        </g>
        <path fill="#cd3845" d="M45 142Q111 167 190 137Q207 142 191 165Q121 190 48 164Q36 148 45 142"/>
        <path fill="#ff5655" d="M44 140Q105 164 186 136Q202 135 194 151Q111 185 43 154Q36 146 44 140"/>
        <path d="M57 147Q81 155 94 154" stroke="#ff9892" strokeWidth="5" strokeLinecap="round" fill="none"/>
        <circle cx="158" cy="164" r="15" fill="#d98620"/>
        <circle cx="158" cy="161" r="14" fill="#ffce39" stroke="#ffe985" strokeWidth="3"/>
        <path fill="#fff8d5" d="M158 151L161 157L168 158L163 163L164 170L158 166L152 170L153 163L148 158L155 157Z"/>
        {mood === "think" && <path fill="#244062" d="M51 179Q38 156 82 141Q111 134 99 155Q78 191 51 179" />}
      </g>
    </svg>
  );
}
