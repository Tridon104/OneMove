import type { Chess, Square } from "chess.js";

// A verbose Move computes before/after FEN and a second full move list for
// disambiguation. Highlights need just the destination, already present in
// chess.js's SAN string, except for castling.
export function destinations(chess:Chess,from:Square){
  const targets=new Set<Square>();
  for(const san of chess.moves({square:from})){
    const to=(san.startsWith("O-O")?(san.startsWith("O-O-O")?"c":"g")+from[1]:
      san.match(/([a-h][1-8])(?:=[QRBN])?[+#]?$/)?.[1]) as Square|undefined;
    if(to&&chess.get(to)?.type!=="k")targets.add(to);
  }
  return targets;
}
