import {ChessPiece} from "../chess-piece";

export function DuelArt(){
  return <div className="duel-art" aria-hidden="true">
    <svg viewBox="0 0 180 128" fill="none">
      <ellipse cx="90" cy="111" rx="76" ry="10" fill="#148281" opacity=".18"/>
      <path d="M7 86L42 68H138L173 86V98L142 112H38L7 98Z" fill="#0b827f"/>
      <path d="M7 86L42 68H138L173 86L142 101H38Z" fill="#fffada"/>
      <path d="M7 86H48L69 68H42ZM90 86V68H116L132 86ZM48 86H90V101H59ZM132 86H173L142 101H120Z" fill="#56c6b0"/>
      <path d="M38 101H142V106H38Z" fill="#47b39d"/>
      <path d="M20 6L23 14L31 17L23 20L20 28L17 20L9 17L17 14ZM154 6L157 12L163 15L157 18L154 24L151 18L145 15L151 12Z" fill="#fff"/>
    </svg>
    <div><ChessPiece type="n" color="w"/></div>
    <div><ChessPiece type="n" color="b"/></div>
    <svg className="duel-bolt" viewBox="0 0 180 128">
      <path d="M94 10L68 58H88L79 95L114 42H94L106 10Z" fill="#ee931d" stroke="#fff9cd" strokeWidth="6" strokeLinejoin="round"/>
      <path d="M94 8L68 54H90L79 91L114 38H94L106 8Z" fill="#ffbf1d" stroke="#e9910e" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M95 11L73 50H81L101 11Z" fill="#ffed81"/>
    </svg>
  </div>;
}
