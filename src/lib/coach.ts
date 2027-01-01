import { idea } from "./tactics";
import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import type { Puzzle } from "./puzzles";
import { labels, type Language } from "./language";
import { solutionMove, type Miss } from "./rules";

const pieces = {
  es: { k:"rey", q:"dama", r:"torre", b:"alfil", n:"caballo", p:"peón" },
  fr: { k:"roi", q:"dame", r:"tour", b:"fou", n:"cavalier", p:"pion" },
  pt: { k:"rei", q:"dama", r:"torre", b:"bispo", n:"cavalo", p:"peão" },
  it: { k: "re", q: "regina", r: "torre", b: "alfiere", n: "cavallo", p: "pedone" },
  en: { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" },
};
const article = { k: "il re", q: "la regina", r: "la torre", b: "l’alfiere", n: "il cavallo", p: "il pedone" };

export function pieceLabel(type: PieceSymbol, color: Color, language: Language) {
  const name = pieces[language][type];
  const feminine = type === "q" || type === "r";
  if(language==="fr") return name+" "+(color==="w"?(feminine?"blanche":"blanc"):(feminine?"noire":"noir"));
  if(language==="es"||language==="pt") return name+" "+(language==="es"?(color==="w"?"blanc":"negr"):(color==="w"?"branc":"pret"))+(feminine?"a":"o");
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
    first: t(`Seleziona ${article[moving]} sulla casella ${answer.from}.`, "Try the {0} on {1}.", pieces.en[moving], answer.from),
    second: t(`Porta ${article[moving]} da ${answer.from} a ${answer.to}.`, "Move the {0} from {1} to {2}.", pieces.en[moving], answer.from, answer.to),
  };
}

export function explainMiss(detail: Miss, language: Language) {
  const t = labels(language);
  switch (detail.kind) {
    case "unrated": return t("Mossa legale. Cerca la combinazione del puzzle.","Legal move. Look for the puzzle combination.");
    case "draw":
      return t("Questa mossa porta alla patta. Cerca una continuazione vincente.", "This draws. Look for a winning continuation.");
    case "counter": {
      if (detail.taken) return t("Con questa mossa "+article[detail.piece]+" può prendere "+article[detail.taken]+" in "+detail.to+".",
        "Your opponent’s {0} can take your {1} on {2}.",pieces.en[detail.piece],pieces.en[detail.taken],detail.to);
      if (detail.check) return t("L’avversario può dare scacco.","Your opponent can give check.");
      if (detail.captured) return t("L’avversario può recuperare materiale.","Your opponent can win material back.");
      return t("L’avversario ha una risposta. Vuoi vederla?","Your opponent has a reply. Want to see it?");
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
        "The piece on {0} guards {1}. Look for a free capture.", detail.from, detail.to);
    case "noCheck":
      return t("Il re avversario non è sotto scacco. Per il matto serve uno scacco senza risposta.",
        "The enemy king isn’t in check. Mate requires a check with no legal reply.");
    case "reply":
      return t(`È scacco, ma l’avversario può rispondere con ${detail.from} → ${detail.to}.`,
        "It’s check, but your opponent can reply with {0} → {1}.", detail.from, detail.to);
    case "needKnight":
      return t("Questa mossa non crea il doppio richiesto. Prova con un cavallo.",
        "This move misses the required fork. Try using a knight.");
    case "unsafe":
      return t(`Il cavallo in ${detail.to} può essere catturato da ${detail.from}.`,
        "The knight on {0} can be captured from {1}.", detail.to, detail.from);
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
  if(reply.mate)return t(`Scacco matto in ${reply.to}. Il tuo re non ha difese.`,"Checkmate on {0}. Your king has no escape.", reply.to);
  if(reply.promotion)return t(`Il pedone arriva in ${reply.to} e promuove.`,"The pawn reaches {0} and promotes.", reply.to);
  if(reply.taken)return t(`${subject} prende ${article[reply.taken]}${reply.check?" con scacco":""}.`,
    "{0} takes your {1}{2}.", subject, pieces.en[reply.taken], reply.check?" with check":"");
  if(mateInOne&&reply.piece==="k")return t(`Il re può scappare in ${reply.to}. Cerca uno scacco che non lasci vie di fuga.`,
    "The king can escape to {0}. Look for a check that covers every exit.", reply.to);
  if(reply.check)return t("Ora sei sotto scacco. Devi prima salvare il re.","You’re in check. Protect your king first.");
  return t(`${subject} va in ${reply.to}. Vedi un modo per forzare il gioco?`,"{0} moves to {1}. Can you force a different reply?", subject, reply.to);
}
