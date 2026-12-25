export type Language = "it" | "en";
export const labels = (language: Language) =>
  (italian: string, english: string) => language === "it" ? italian : english;

const italianNames: Record<string, string> = {
  "Royal Blue":"Blu reale", "Rose Garden":"Roseto", "Pine Grove":"Pineta",
  Iris:"Iris", Honey:"Miele", "Polar Night":"Notte polare",
  "Arena Master": "Maestro d’arena",
  "Elite Master": "Maestro élite",
  "Crown Master": "Maestro reale",
  "Grandmaster": "Grande maestro",
  "Ruby Guard": "Guardia rubino",
  "Sapphire Guard": "Guardia zaffiro",
  "Emerald Guard": "Guardia smeraldo",
  "Diamond Guard": "Guardia diamante",
  "Royal Champion": "Campione reale",
  "Star Champion": "Campione stellare",
  "Solar Champion": "Campione solare",
  "Celestial": "Celestiale",
  "Titan": "Titano",
  "Mythic": "Mitico",
  "Legend": "Leggenda",
  "Immortal": "Immortale",
  "ChessFive Icon": "Icona ChessFive",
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

// Friendly labels for the five progressively harder daily stages.
export function dailyDifficulty(index: number, language: Language) {
  const names = language === "it"
    ? ["Base", "Facile", "Medio", "Difficile", "Esperto"]
    : ["Starter", "Easy", "Medium", "Hard", "Expert"];
  return names[index] ?? labels(language)("Puzzle", "Puzzle");
}
