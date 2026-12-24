export type Language = "it" | "en";
export const labels = (language: Language) =>
  (italian: string, english: string) => language === "it" ? italian : english;

const italianNames: Record<string, string> = {
  "Royal Blue":"Blu reale", "Rose Garden":"Roseto", "Pine Grove":"Pineta",
  Iris:"Iris", Honey:"Miele", "Polar Night":"Notte polare",
  Pawn: "Pedone", Knight: "Cavallo", Bishop: "Alfiere", Rook: "Torre", Queen: "Regina",
  King: "Re", "Club Master": "Maestro",
  "Quiet Eye": "Occhio attento", "Board Sniper": "Tiratore scelto",
  "Tactic Spark": "Scintilla tattica", "Daily Regular": "Sempre presente",
  "Rush Runner": "Velocista", "Pattern Hunter": "Cacciatore di schemi",
  "Checkmate Poet": "Poeta del matto", "Fork Captain": "Re del doppio",
  "Ivory Club": "Laguna", "Midnight Hall": "Mezzanotte", "Tournament Green": "Prato",
  "Marble Court": "Marmo", "Ember Table": "Tramonto", "Aurora Glass": "Aurora",
};

export function localName(value: string, language: Language) {
  return language === "it" ? italianNames[value] ?? value : value;
}
