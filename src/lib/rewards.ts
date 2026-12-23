export type Rank = {
  id: string;
  title: string;
  minXp: number;
};

export const RANKS: Rank[] = [
  { id: "pawn", title: "Pawn", minXp: 0 },
  { id: "knight", title: "Knight", minXp: 120 },
  { id: "bishop", title: "Bishop", minXp: 320 },
  { id: "rook", title: "Rook", minXp: 640 },
  { id: "queen", title: "Queen", minXp: 1100 },
  { id: "king", title: "King", minXp: 1700 },
  { id: "master", title: "Club Master", minXp: 2500 },
];

export type Badge = {
  id: string;
  name: string;
  detail: string;
};

export const BADGES: Badge[] = [
  { id: "first-solve", name: "First Spark", detail: "Solve your first position." },
  { id: "daily-debut", name: "Morning Board", detail: "Finish your first Daily Five." },
  { id: "perfect-daily", name: "Clean Sweep", detail: "Clear a Daily Five on first tries." },
  { id: "streak-3", name: "Three-Day Flame", detail: "Keep a 3-day streak." },
  { id: "streak-7", name: "Week of Sight", detail: "Keep a 7-day streak." },
  { id: "combo-5", name: "Hot Hands", detail: "Reach a 5-solve combo in Rush." },
  { id: "combo-10", name: "Unbroken", detail: "Reach a 10-solve combo in Rush." },
  { id: "rush-10", name: "Ten Deep", detail: "Solve 10 positions in one Rush." },
  { id: "rush-20", name: "Deep Run", detail: "Solve 20 positions in one Rush." },
  { id: "mate-10", name: "Mate Artist", detail: "Deliver 10 checkmates." },
  { id: "fork-8", name: "Fork Finder", detail: "Land 8 knight forks." },
  { id: "hanging-15", name: "Loose Piece Hawk", detail: "Win 15 hanging pieces." },
  { id: "collector", name: "Cabinet Keeper", detail: "Unlock 4 board themes." },
  { id: "chest-5", name: "Lucky Lid", detail: "Open 5 daily chests." },
];

export type ThemeId = "walnut" | "midnight" | "tournament" | "marble" | "ember" | "aurora";

export type BoardTheme = {
  id: ThemeId;
  name: string;
  light: string;
  dark: string;
  rim: string;
};

export const THEMES: BoardTheme[] = [
  { id: "walnut", name: "Walnut Club", light: "#f0d9b5", dark: "#b58863", rim: "#6b4a2b" },
  { id: "midnight", name: "Midnight Hall", light: "#c5d0e0", dark: "#4d5d78", rim: "#1c2433" },
  { id: "tournament", name: "Tournament Green", light: "#eeeed2", dark: "#769656", rim: "#3f5c32" },
  { id: "marble", name: "Marble Court", light: "#f4f1ea", dark: "#8d99a8", rim: "#4d5966" },
  { id: "ember", name: "Ember Table", light: "#f6d7b0", dark: "#c4653a", rim: "#7a2e16" },
  { id: "aurora", name: "Aurora Glass", light: "#d7f3ef", dark: "#3d8f86", rim: "#1d4f4a" },
];

export const TITLES = [
  "Quiet Eye",
  "Board Sniper",
  "Tactic Spark",
  "Daily Regular",
  "Rush Runner",
  "Pattern Hunter",
  "Checkmate Poet",
  "Fork Captain",
] as const;

export function rankForXp(xp: number) {
  return [...RANKS].reverse().find((rank) => xp >= rank.minXp) ?? RANKS[0];
}

export function nextRank(xp: number) {
  return RANKS.find((rank) => rank.minXp > xp) ?? null;
}

export function themeById(id: string) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
