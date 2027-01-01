import type { Puzzle, PuzzleTheme } from "./puzzles";
import { labels,type Language } from "./language";

const ideas = {
  mateIn1: ["Il re è sotto scacco e non ha difese.", "The king is in check with no legal escape."],
  mateIn2: ["Hai forzato il matto alla prossima mossa.", "You forced mate on your next move."],
  mateIn3: ["La difesa non può evitare il matto in tre.", "The defence cannot prevent mate in three."],
  mateIn4: ["La difesa non può evitare il matto in quattro.", "The defence cannot prevent mate in four."],
  fork: ["Doppio. Due minacce insieme costringono a cedere materiale.", "A fork creates two threats. The defence has to give up material."],
  pin: ["Inchiodatura. Spostare un difensore esporrebbe un bersaglio dietro di lui.", "A pin ties a defender to a target behind it."],
  skewer: ["Infilata. Il primo bersaglio si sposta e scopre quello dietro.", "A skewer forces the front target away, exposing the one behind it."],
  deflection: ["Deviazione. Un difensore deve abbandonare il suo compito.", "Deflection draws a defender away from its task."],
  discoveredAttack: ["Attacco di scoperta. Un pezzo si sposta e apre la linea a un altro.", "A discovered attack moves one piece to open a line for another."],
  attraction: ["Adescamento. Attiri un pezzo su una casa vulnerabile.", "Attraction draws a piece onto a vulnerable square."],
  trappedPiece: ["Pezzo intrappolato. Le vie di fuga sicure sono chiuse.", "A trapped piece has no safe escape square."],
  sacrifice: ["Sacrificio. Cedi materiale per guadagnarne di più nella sequenza.", "A sacrifice gives up material to win more in the sequence."],
  clearance: ["Sgombero. Liberi una casa o una linea per un altro pezzo.", "Clearance frees a square or a line for another piece."],
  intermezzo: ["Mossa intermedia. Prima di riprendere, crei una minaccia più urgente.", "An intermediate move creates a more urgent threat before recapturing."],
  quietMove: ["Mossa tranquilla. Una minaccia senza scacco né cattura decide la combinazione.", "A quiet threat without check or capture decides the combination."],
  capturingDefender: ["Eliminazione del difensore. Una cattura lascia un altro bersaglio scoperto.", "Removing a defender leaves another target exposed."],
  advancedPawn: ["Pedone avanzato. La minaccia di promozione impegna la difesa.", "An advanced pawn threatens promotion and ties down the defence."],
  hangingPiece: ["Pezzo indifeso. La sequenza sfrutta un pezzo che manca di protezione.", "The sequence exploits a piece that lacks protection."],
};

export type Motif = keyof typeof ideas;
export type TacticRow = [id: string, fen: string, rating: number, motif: Motif, last: string, line: string, replies: string];

export function idea(motif: Motif, language: Language) {
  return labels(language)(ideas[motif][0],ideas[motif][1]);
}

// Each UTC day selects one complete set. Rows are ordered by increasing puzzle rating.
export function ratedSet(rows: TacticRow[], date: string, size: number): Puzzle[] {
  const count = rows.length / size;
  const day = Date.parse(date + "T00:00:00Z") / 86400000;
  // Keep old invite dates immutable. Insert 59 fresh sets after the last
  // published day, then resume the previous 31 in their original order.
  const launch = Date.UTC(2026,11,26)/86400000;
  const legacy=31;
  const elapsed=((day-launch)%count+count)%count;
  const slot = day<launch ? ((day%legacy)+legacy)%legacy :
    elapsed<count-legacy ? legacy+elapsed : (launch+elapsed-(count-legacy))%legacy;
  const offset=slot*size;
  return rows.slice(offset, offset + size).map(tacticPuzzle);
}

export function tacticPuzzle([id, fen, rating, motif, last, line, replies]:TacticRow):Puzzle {
  const theme: PuzzleTheme = motif === "mateIn1" ? "mate" : "tactic";
  return {
    id: "lichess-" + id, fen, rating, solution: line.slice(0, 4), theme,
    difficulty: rating < 1100 ? 1 : rating < 1700 ? 2 : 3,
    tactic: { motif, last, line, replies },
  };
}
