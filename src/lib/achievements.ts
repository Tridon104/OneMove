import { BADGES } from "./rewards";
import type { Language } from "./language";
import type { Progress } from "./progress";

type Milestone = {
  it: string;
  detail: string;
  stat: keyof Pick<Progress, "solves" | "mates" | "forks" | "hanging" | "bestCombo" |
    "bestStreak" | "bestRush" | "perfectDailies" | "cleanSolves" | "chestsOpened" | "bestCup" | "bestCupWeek"> | "themes" | "tactics";
  goal: number;
  icon: "star" | "crown" | "target" | "flame" | "bolt" | "bag" | "gem" | "rook" | "trophy";
  tint: "blue" | "mint" | "violet" | "rose";
};

const milestones: Record<string, Milestone> = {
  "cup-eight": { it: "Otto su otto", detail: "Risolvi tutti gli 8 puzzle in una partita di Coppa Pico.", stat: "bestCup", goal: 8, icon: "trophy", tint: "blue" },
  "cup-week": { it: "Tripla corona", detail: "Risolvi almeno 4 puzzle di Coppa in 3 giorni diversi della stessa settimana.", stat: "bestCupWeek", goal: 3, icon: "crown", tint: "violet" },
  "first-solve": { it: "Prima scintilla", detail: "Risolvi il tuo primo puzzle.", stat: "solves", goal: 1, icon: "star", tint: "blue" },
  "daily-debut": { it: "Buongiorno, re!", detail: "Completa la prima sfida del giorno.", stat: "bestStreak", goal: 1, icon: "crown", tint: "mint" },
  "perfect-daily": { it: "Cinque su cinque", detail: "Completa la sfida del giorno al primo colpo, senza aiuti.", stat: "perfectDailies", goal: 1, icon: "trophy", tint: "violet" },
  "trio": { it: "Tripla minaccia", detail: "Risolvi almeno un puzzle per ogni tattica.", stat: "tactics", goal: 3, icon: "target", tint: "mint" },
  "clean-10": { it: "Occhio di falco", detail: "Risolvi 10 puzzle senza aiuti o errori.", stat: "cleanSolves", goal: 10, icon: "gem", tint: "rose" },
  "solves-50": { it: "Mente tattica", detail: "Risolvi 50 puzzle.", stat: "solves", goal: 50, icon: "rook", tint: "violet" },
  "streak-3": { it: "Tre giorni di fuoco", detail: "Raggiungi una serie di 3 giorni.", stat: "bestStreak", goal: 3, icon: "flame", tint: "rose" },
  "streak-7": { it: "Settimana d’oro", detail: "Raggiungi una serie di 7 giorni.", stat: "bestStreak", goal: 7, icon: "flame", tint: "violet" },
  "combo-5": { it: "Inarrestabile", detail: "Raggiungi una combo di 5 in Rush.", stat: "bestCombo", goal: 5, icon: "bolt", tint: "mint" },
  "combo-10": { it: "Invincibile", detail: "Raggiungi una combo di 10 in Rush.", stat: "bestCombo", goal: 10, icon: "bolt", tint: "rose" },
  "rush-10": { it: "Lancio perfetto", detail: "Risolvi 10 puzzle in una sola Rush.", stat: "bestRush", goal: 10, icon: "star", tint: "violet" },
  "rush-20": { it: "Fuoriclasse", detail: "Risolvi 20 puzzle in una sola Rush.", stat: "bestRush", goal: 20, icon: "trophy", tint: "rose" },
  "mate-10": { it: "Scacco d’autore", detail: "Dai scacco matto 10 volte.", stat: "mates", goal: 10, icon: "crown", tint: "blue" },
  "fork-8": { it: "Doppio gioco", detail: "Esegui 8 doppi di cavallo.", stat: "forks", goal: 8, icon: "target", tint: "blue" },
  "hanging-15": { it: "Presa sicura", detail: "Cattura 15 pezzi indifesi.", stat: "hanging", goal: 15, icon: "rook", tint: "blue" },
  "collector": { it: "Collezionista", detail: "Sblocca 4 scacchiere.", stat: "themes", goal: 4, icon: "bag", tint: "mint" },
  "chest-5": { it: "Cercatesori", detail: "Apri 5 forzieri.", stat: "chestsOpened", goal: 5, icon: "gem", tint: "violet" },
};

export function badgeInfo(id: string, language: Language) {
  const badge = BADGES.find(b => b.id === id) ?? BADGES[0];
  const info = milestones[badge.id];
  return { ...info, id: badge.id, name: language === "it" ? info.it : badge.name,
    detail: language === "it" ? info.detail : badge.detail };
}

export function badgeCount(progress: Progress, id: string) {
  const { stat, goal } = milestones[id];
  const current = stat === "themes" ? progress.unlockedThemes.length :
    stat === "tactics" ? [progress.mates, progress.forks, progress.hanging].filter(Boolean).length :
    progress[stat];
  return progress.badges.includes(id) ? goal : Math.min(current, goal);
}
