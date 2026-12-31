import { idea } from "./tactics";
import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import type { Puzzle } from "./puzzles";
import { labels, type Language } from "./language";
import { solutionMove, type Miss } from "./rules";

const pieces = {
  it: { k: "re", q: "regina", r: "torre", b: "alfiere", n: "cavallo", p: "pedone" },
  en: { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" },
};
const article = { k: "il re", q: "la regina", r: "la torre", b: "l’alfiere", n: "il cavallo", p: "il pedone" };

export function pieceLabel(type: PieceSymbol, color: Color, language: Language) {
  const name = pieces[language][type];
  const feminine = type === "q" || type === "r";
  return language === "en" ? `${color === "w" ? "white" : "black"} ${name}` :
    `${name} ${color === "w" ? "bianc" : "ner"}${feminine ? "a" : "o"}`;
}

export function coaching(puzzle: Puzzle, chess: Chess, language: Language) {
  const t = labels(language);
  const answer = solutionMove(puzzle);
  const moving = chess.get(answer.from as Square)!.type;
  const objective = puzzle.tactic ? t("Trova la mossa migliore.", "Find the best move.") : puzzle.theme === "mate" ? t("Trova il matto in una mossa.", "Find mate in one move.") :
    puzzle.theme === "fork" ? t("Attacca due bersagli insieme.", "Attack two targets at once.") :
    t("Guadagna materiale in una mossa.", "Win material in one move.");
  const why = puzzle.tactic ? idea(puzzle.tactic.motif, language) : puzzle.theme === "mate" ?
    t("Il re è sotto scacco e non ha vie di fuga.", "The king is in check with no escape.") :
    puzzle.theme === "fork" ? t("È un doppio! Il cavallo attacca entrambi i pezzi.", "A fork! Your knight attacks both pieces.") :
    t("Nessun avversario può riprendere il tuo pezzo.", "No opponent can recapture your piece.");
  return {
    objective, why, answer,
    first: t(`Seleziona ${article[moving]} sulla casella ${answer.from}.`, `Try the ${pieces.en[moving]} on ${answer.from}.`),
    second: t(`Porta ${article[moving]} da ${answer.from} a ${answer.to}.`, `Move the ${pieces.en[moving]} from ${answer.from} to ${answer.to}.`),
  };
}

export function explainMiss(detail: Miss, language: Language) {
  const t = labels(language);
  switch (detail.kind) {
    case "unrated": return t("Mossa legale. Cerca la combinazione del puzzle.","Legal move. Look for the puzzle combination.");
    case "draw":
      return t("Questa mossa porta alla patta. Cerca una continuazione vincente.", "This draws. Look for a winning continuation.");
    case "counter": {
      const reply = detail.from + " → " + detail.to + (detail.promotion ? "=" + detail.promotion.toUpperCase() : "");
      if (detail.check) return t(`L’avversario può dare scacco con ${reply}. Cerca una mossa più forte.`,
        `Your opponent can give check with ${reply}. Look for a stronger move.`);
      if (detail.captured) return t(`Con ${reply} l’avversario può catturare. Quale minaccia è più urgente?`,
        `Your opponent can capture with ${reply}. Can you create a more urgent threat?`);
      return t(`L’avversario può rispondere con ${reply}. Cerca una variante che forzi un vantaggio.`,
        `Your opponent can reply with ${reply}. Find a line that forces an advantage.`);
    }
    case "noCapture":
      return t("Con questa mossa non catturi nulla. Cerca un pezzo senza difese.",
        "This move captures nothing. Look for an unguarded piece.");
    case "pawn":
      return t("Hai preso un pedone. Puoi guadagnare un pezzo di maggior valore.",
        "You took a pawn. You can win a more valuable piece.");
    case "kingCapture":
      return t("Hai catturato con il re. In questo puzzle devi usare un altro pezzo.",
        "You captured with the king. This puzzle calls for a different piece.");
    case "defended":
      return t(`Il pezzo in ${detail.from} difende ${detail.to}. Cerca una cattura senza rischi.`,
        `The piece on ${detail.from} guards ${detail.to}. Look for a free capture.`);
    case "noCheck":
      return t("Il re avversario non è sotto scacco. Per il matto serve uno scacco senza risposta.",
        "The enemy king isn’t in check. Mate requires a check with no legal reply.");
    case "reply":
      return t(`È scacco, ma l’avversario può rispondere con ${detail.from} → ${detail.to}.`,
        `It’s check, but your opponent can reply with ${detail.from} → ${detail.to}.`);
    case "needKnight":
      return t("Questa mossa non crea il doppio richiesto. Prova con un cavallo.",
        "This move misses the required fork. Try using a knight.");
    case "unsafe":
      return t(`Il cavallo in ${detail.to} può essere catturato da ${detail.from}.`,
        `The knight on ${detail.to} can be captured from ${detail.from}.`);
    case "noKing":
      return t("Da qui il cavallo non attacca il re. Uno dei due bersagli dev’essere il re.",
        "The knight doesn’t attack the king from here. The king must be one of the targets.");
    case "noSecond":
      return t("Il cavallo dà scacco, ma deve attaccare anche una torre o la regina.",
        "The knight gives check, but it must also attack a rook or the queen.");
  }
}

export function counterCaption(reply:Extract<Miss,{kind:"counter"}>,lang:Language,mateInOne=false){
  const t=labels(lang);
  const mover=t(article[reply.piece],"The "+pieces.en[reply.piece]);
  const subject=mover[0].toUpperCase()+mover.slice(1);
  if(reply.mate)return t(`Scacco matto in ${reply.to}. Il tuo re non ha difese.`,`Checkmate on ${reply.to}. Your king has no escape.`);
  if(reply.promotion)return t(`Il pedone arriva in ${reply.to} e promuove.`,`The pawn reaches ${reply.to} and promotes.`);
  if(reply.taken)return t(`${subject} prende ${article[reply.taken]}${reply.check?" con scacco":""}.`,
    `${subject} takes your ${pieces.en[reply.taken]}${reply.check?" with check":""}.`);
  if(mateInOne&&reply.piece==="k")return t(`Il re può scappare in ${reply.to}. Cerca uno scacco che non lasci vie di fuga.`,
    `The king can escape to ${reply.to}. Look for a check that covers every exit.`);
  if(reply.check)return t("Ora sei sotto scacco. Devi prima salvare il re.","You’re in check. Protect your king first.");
  return t(`${subject} va in ${reply.to}. Vedi un modo per forzare il gioco?`,`${subject} moves to ${reply.to}. Can you force a different reply?`);
}
