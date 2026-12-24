import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import type { Puzzle } from "./puzzles";
import { labels, type Language } from "./language";
import { loadPuzzle, solutionMove, type MoveAttempt } from "./rules";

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
  const objective = t("Trova la mossa migliore.", "Find the best move.");
  const why = puzzle.theme === "mate" ?
    t("Il re è sotto scacco e non ha vie di fuga.", "The king is in check with no escape.") :
    puzzle.theme === "fork" ? t("È un doppio! Il cavallo attacca entrambi i pezzi.", "A fork! Your knight attacks both pieces.") :
    t("Nessun avversario può riprendere il tuo pezzo.", "No opponent can recapture your piece.");
  const retry = puzzle.theme === "mate" ? t("Il re può salvarsi. Chiudi ogni via di fuga.", "The king can escape. Cover every exit.") :
    puzzle.theme === "fork" ? t("Cerca una casella da cui colpire entrambi i pezzi.", "Look for a square that attacks both pieces.") :
    t("Cerca il pezzo che puoi catturare senza perderne uno.", "Look for a piece you can take for free.");
  return {
    objective, why, retry, answer,
    first: t(`Seleziona ${article[moving]} sulla casella ${answer.from}.`, `Try the ${pieces.en[moving]} on ${answer.from}.`),
    second: t(`Porta ${article[moving]} da ${answer.from} a ${answer.to}.`, `Move the ${pieces.en[moving]} from ${answer.from} to ${answer.to}.`),
  };
}

export function explainMiss(puzzle: Puzzle, attempt: MoveAttempt, language: Language) {
  const t = labels(language);
  const chess = loadPuzzle(puzzle);
  const move = chess.move(attempt);
  const replies = chess.moves({ verbose: true });
  const capture = replies.find(reply => reply.to === move.to && reply.captured);
  if (puzzle.theme === "mate") {
    return chess.isCheck()
      ? t("È scacco, ma non matto: l’avversario può rispondere con ", "Check, but not mate: the opponent can reply with ") + replies[0]?.san + "."
      : t("Questa mossa non mette il re sotto scacco.", "This move does not give check.");
  }
  if (capture) return t("Il tuo pezzo può essere catturato con ", "Your piece can be captured with ") + capture.san + ".";
  if (puzzle.theme === "hanging") return move.captured
    ? t("Questa cattura non soddisfa l’obiettivo tattico. Cerca un pezzo di valore non difeso.", "This capture does not meet the tactical goal. Look for an undefended valuable piece.")
    : t("Non hai catturato un pezzo. Cerca una cattura vantaggiosa.", "You did not capture a piece. Look for a profitable capture.");
  return t("La mossa non crea il doppio attacco richiesto.", "This move does not create the required fork.");
}
