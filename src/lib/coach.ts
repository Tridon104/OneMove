import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import type { Puzzle } from "./puzzles";
import { labels, type Language } from "./language";
import { solutionMove } from "./rules";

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
  const target = chess.get(answer.to as Square)?.type;
  const rook = chess.board().flat().some(piece => piece?.color !== chess.turn() && piece?.type === "r");
  const prize = rook ? "r" : "q";
  const objective = puzzle.theme === "mate" ? t("Dai scacco matto in una mossa.", "Find checkmate in one move.") :
    puzzle.theme === "fork" ? t(`Attacca il re e ${article[prize]} con il cavallo.`,
      `Fork the king and ${pieces.en[prize]} with your knight.`) :
    t(`Cattura ${article[target!]} senza difesa.`, `Capture the undefended ${pieces.en[target!]}.`);
  const why = puzzle.theme === "mate" ?
    t("Il re è sotto scacco e non ha vie di fuga.", "The king is in check with no escape.") :
    puzzle.theme === "fork" ? t("È un doppio! Il cavallo attacca entrambi i pezzi.", "A fork! Your knight attacks both pieces.") :
    t("Nessun avversario può riprendere il tuo pezzo.", "No opponent can recapture your piece.");
  const retry = puzzle.theme === "mate" ? t("Il re può salvarsi. Chiudi ogni via di fuga.", "The king can escape. Cover every exit.") :
    puzzle.theme === "fork" ? t("Cerca una casella da cui colpire entrambi i pezzi.", "Look for a square that attacks both pieces.") :
    t("Cerca il pezzo che puoi catturare senza perderne uno.", "Look for a piece you can take for free.");
  return {
    objective, why, retry, answer,
    first: t(`Prova a muovere ${article[moving]} in ${answer.from}.`, `Try the ${pieces.en[moving]} on ${answer.from}.`),
    second: t(`Porta ${article[moving]} da ${answer.from} a ${answer.to}.`, `Move the ${pieces.en[moving]} from ${answer.from} to ${answer.to}.`),
  };
}
